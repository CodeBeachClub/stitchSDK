import { describe, beforeAll, it, expect } from 'vitest';
import { formatUnits } from 'viem';
import { CrossChainSdk, debugSetTokenAmount, MultichainToken, fund, MultichainClient } from '@eil-protocol/sdk';
import { MultiChainSmartAccount } from '@eil-protocol/accounts';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

import { MultichainLido, MultichainWeth, LidoSupplyAction, WrapAction, UnwrapAction, executeWithLogs } from '../src';

import { crossChainConfig } from './config/deployment';
import { ARB, BASE, ETH, OPT } from './config/chains';
import { WETH_ADDRESSES } from './config/token';

describe('Wrap/Unwrap Actions', () => {
  let sdk: CrossChainSdk;
  let multichainClient: MultichainClient;
  let account: MultiChainSmartAccount;

  let WETH: MultichainToken;

  let lido: MultichainLido;
  let weth: MultichainWeth;

  beforeAll(async () => {
    const owner = privateKeyToAccount(generatePrivateKey());

    sdk = new CrossChainSdk(crossChainConfig);

    account = await MultiChainSmartAccount.create(owner, sdk);
    multichainClient = sdk.networkEnv.chains;

    WETH = sdk.createToken('WETH', WETH_ADDRESSES);

    lido = new MultichainLido(multichainClient);
    weth = new MultichainWeth(multichainClient);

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

    for (const token of [WETH]) {
      for (const chainId of [ETH, ARB, BASE, OPT]) {
        const tokenAddress = token.deployments.get(chainId);
        if (!tokenAddress) continue;

        const clientWrapper = sdk.networkEnv.chains.clientOn(chainId);
        await debugSetTokenAmount(clientWrapper, token, account, 10000000000000000000n);
      }
    }
  });

  describe('WrapAndUnwrapAction', () => {
    it('wrap action', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);

      const depositAmount = 1000000000000004n;

      const beforeBalance = await WETH.balanceOf(ETH, onBehalf);

      builder.startBatch(ETH).addAction(new WrapAction(weth, depositAmount));

      const exec = await builder.useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const afterBalance = await WETH.balanceOf(ETH, onBehalf);

      expect(Number(formatUnits(afterBalance, 18))).to.be.gt(Number(formatUnits(beforeBalance, 18)));
    });

    it('unwrap action', async () => {
      const builder = sdk.createBuilder();
      const clientEth = sdk.networkEnv.chains.clientOn(ETH);
      const onBehalf = account.addressOn(ETH);

      const depositAmount = 1000000000000022n;

      const beforeBalance = await clientEth.getBalance({ address: onBehalf });

      builder.startBatch(ETH).addAction(new UnwrapAction(weth, depositAmount));

      const exec = await builder.useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const afterBalance = await clientEth.getBalance({ address: onBehalf });

      expect(Number(formatUnits(afterBalance, 18))).to.be.gt(Number(formatUnits(beforeBalance, 18)));
    });

    it('wrap + unwrap + cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);

      const depositAmount = 1000000000000004n;

      const beforeBalance = await WETH.balanceOf(ETH, onBehalf);

      builder
        .startBatch(ARB)
        .addAction(new WrapAction(weth, depositAmount))
        .addVoucherRequest({
          ref: 'weth-arb-ref-id',
          tokens: [{ token: WETH, amount: depositAmount }],
          destinationChainId: ETH,
        });

      builder.startBatch(ETH).useAllVouchers().addAction(new UnwrapAction(weth, depositAmount)).addAction(new LidoSupplyAction(lido, depositAmount));

      const exec = await builder.useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const afterBalance = await WETH.balanceOf(ETH, onBehalf);

      expect(Number(formatUnits(afterBalance, 18))).to.be.equal(Number(formatUnits(beforeBalance, 18)));
    });
  });
});
