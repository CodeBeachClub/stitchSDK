import { describe, beforeAll, it, expect } from 'vitest';
import { maxUint256, parseAbiItem } from 'viem';
import { ApproveAction, CrossChainSdk, debugSetTokenAmount, MultichainToken, fund } from '@eil-protocol/sdk';
import { MultiChainSmartAccount } from '@eil-protocol/accounts';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

import { MultichainLimitless, LimitlessSupplyAction, OutcomeIndex, executeWithLogs } from '../src';

import { crossChainConfig } from './config/deployment';
import { ARB, BASE, ETH, OPT } from './config/chains';
import { USDC_ADDRESSES } from './config/token';

describe('Limitless Buy Actions', () => {
  let sdk: CrossChainSdk;
  let account: MultiChainSmartAccount;

  let USDC: MultichainToken;

  beforeAll(async () => {
    const owner = privateKeyToAccount(generatePrivateKey());

    sdk = new CrossChainSdk(crossChainConfig);

    account = await MultiChainSmartAccount.create(owner, sdk);
    USDC = sdk.createToken('USDC', USDC_ADDRESSES);

    // TEMP: fund the source chain account with a bit of ETH for the first op
    const ethClientWrapper = sdk.networkEnv.chains.clientOn(ETH);
    const arbClientWrapper = sdk.networkEnv.chains.clientOn(ARB);
    const baseClientWrapper = sdk.networkEnv.chains.clientOn(BASE);
    const optClientWrapper = sdk.networkEnv.chains.clientOn(OPT);

    await Promise.all([
      fund(ethClientWrapper, account.addressOn(ETH), 1000000000000000000n),
      fund(arbClientWrapper, account.addressOn(ARB), 1000000000000000000n),
      fund(baseClientWrapper, account.addressOn(BASE), 1000000000000000000n),
      fund(optClientWrapper, account.addressOn(OPT), 1000000000000000000n),
    ]);

    // Give the account some USDC notionally
    await Promise.all([
      debugSetTokenAmount(ethClientWrapper, USDC, account, 1000000000000n),
      debugSetTokenAmount(arbClientWrapper, USDC, account, 1000000000000n),
      debugSetTokenAmount(baseClientWrapper, USDC, account, 1000000000000n),
      debugSetTokenAmount(optClientWrapper, USDC, account, 1000000000000n),
    ]);
  });

  // Provide actual active market address
  describe('LimitlessSupplyAction', () => {
    it('deposit', async () => {
      const baseMarketAddress = '0x73e8C110a472BBfA91864B398D636CD455EecAdf'; // From https://api.limitless.exchange/markets/active?page=1&limit=25

      const baseMarketContract = MultichainLimitless.createMultichainContract(sdk.networkEnv.chains, [{ chainId: BASE, address: baseMarketAddress }]);
      const limitlessDepositEventAbi = parseAbiItem(
        'event FPMMBuy(address indexed buyer, uint256 investmentAmount, uint256 feeAmount, uint256 indexed outcomeIndex, uint256 outcomeTokensBought)',
      );

      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(BASE);
      const clientBase = sdk.networkEnv.chains.clientOn(BASE);

      const supplyAmount = 10000001n;
      const yesOutcomeIndex = OutcomeIndex.yes;

      builder
        .startBatch(BASE)
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: baseMarketContract.addressOn(BASE),
            value: maxUint256,
          }),
        )
        .addAction(new LimitlessSupplyAction(baseMarketContract, supplyAmount, yesOutcomeIndex, 0n));

      const exec = await builder.useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientBase.getLogs({
        address: baseMarketContract.addressOn(BASE),
        event: limitlessDepositEventAbi,
        fromBlock: BigInt(await clientBase.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { buyer, investmentAmount, outcomeIndex } = logs[0].args;

      expect(buyer?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(investmentAmount).to.be.equal(supplyAmount);
      expect(outcomeIndex).to.be.equal(BigInt(yesOutcomeIndex));
    });
  });
});
