import { describe, beforeAll, it, expect } from 'vitest';
import { maxUint256, parseAbiItem } from 'viem';
import { ApproveAction, CrossChainSdk, debugSetTokenAmount, MultiChainSmartAccount, MultichainToken } from 'chain-abstraction';

import { fund } from 'chain-abstraction/dist/src/sdk/testnet';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { toSimpleSmartAccount } from 'permissionless/accounts';

import { MultichainLimitless, LimitlessSupplyAction, OutcomeIndex, executeWithLogs } from '../src';
import { ARB, BASE, ETH, OPT } from './config/chains';
import { USDC_ADDRESSES } from './config/token';

import { accountFactoryAddress, clientArb, clientBase, clientEth, clientOpt, entryPoint, multichain, crossChainConfig } from './config/deployment';

describe('Limitless Buy Actions', () => {
  let sdk: CrossChainSdk;
  let account: MultiChainSmartAccount;

  let USDC: MultichainToken;

  beforeAll(async () => {
    const owner = privateKeyToAccount(generatePrivateKey());

    USDC = new MultichainToken(multichain, USDC_ADDRESSES);

    const accounts = await Promise.all([
      toSimpleSmartAccount({ owner, client: clientArb, entryPoint, factoryAddress: accountFactoryAddress }),
      toSimpleSmartAccount({ owner, client: clientEth, entryPoint, factoryAddress: accountFactoryAddress }),
      toSimpleSmartAccount({ owner, client: clientBase, entryPoint, factoryAddress: accountFactoryAddress }),
      toSimpleSmartAccount({ owner, client: clientOpt, entryPoint, factoryAddress: accountFactoryAddress }),
    ]);

    account = new MultiChainSmartAccount(owner, accounts);

    sdk = new CrossChainSdk(account, crossChainConfig);

    // TEMP: fund the source chain account with a bit of ETH for the first op
    const ethClientWrapper = sdk.config.chains.on(ETH);
    const arbClientWrapper = sdk.config.chains.on(ARB);
    const baseClientWrapper = sdk.config.chains.on(BASE);
    const optClientWrapper = sdk.config.chains.on(OPT);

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
    const baseMarketAddress = '{Active market address}'; // From https://api.limitless.exchange/markets/active?page=1&limit=25

    const baseMarketContract = MultichainLimitless.createMultichainContract(multichain, [{ chainId: BASE, address: baseMarketAddress }]);
    const limitlessDepositEventAbi = parseAbiItem(
      'event FPMMBuy(address indexed buyer, uint256 investmentAmount, uint256 feeAmount, uint256 indexed outcomeIndex, uint256 outcomeTokensBought)',
    );

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(BASE);

      const supplyAmount = 10000001n;
      const yesOutcomeIndex = OutcomeIndex.yes;

      builder
        .createBatch(BASE)
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: baseMarketContract.addressOn(BASE),
            value: maxUint256,
          }),
        )
        .addAction(new LimitlessSupplyAction(baseMarketContract, supplyAmount, yesOutcomeIndex, 0n));

      const exec = await builder.buildAndSign();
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
