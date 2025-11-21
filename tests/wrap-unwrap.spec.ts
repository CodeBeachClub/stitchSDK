import { describe, beforeAll, it, expect } from 'vitest';
import { formatUnits } from 'viem';
import { CrossChainSdk, debugSetTokenAmount, MultiChainSmartAccount, MultichainToken } from 'chain-abstraction';

import { fund } from 'chain-abstraction/dist/src/sdk/testnet';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { toSimpleSmartAccount } from 'permissionless/accounts';

import { MultichainLido, MultichainWeth, LidoSupplyAction, WrapAction, UnwrapAction, executeWithLogs } from '../src';
import { ARB, BASE, ETH, OPT } from './config/chains';
import { WETH_ADDRESSES } from './config/token';

import { accountFactoryAddress, clientArb, clientBase, clientEth, clientOpt, crossChainConfig, entryPoint, multichain } from './config/deployment';

describe('Wrap/Unwrap Actions', () => {
  let sdk: CrossChainSdk;
  let account: MultiChainSmartAccount;

  let WETH: MultichainToken;

  let lido: MultichainLido;
  let weth: MultichainWeth;

  beforeAll(async () => {
    const owner = privateKeyToAccount(generatePrivateKey());

    WETH = new MultichainToken(multichain, WETH_ADDRESSES);

    lido = new MultichainLido(multichain);
    weth = new MultichainWeth(multichain);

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

    for (const token of [WETH]) {
      for (const chainId of [ETH, ARB, BASE, OPT]) {
        const tokenAddress = token.deployments.get(chainId);
        if (!tokenAddress) continue;

        const clientWrapper = sdk.config.chains.on(chainId);
        await debugSetTokenAmount(clientWrapper, token, account, 10000000000000000000n);
      }
    }
  });

  describe('WrapAndUnwrapAction', () => {
    it('wrap action', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);

      const depositAmount = 1000000000000004n;

      const beforeBalance = await WETH.balanceOf(ETH, onBehalf);

      builder.createBatch(ETH).addAction(new WrapAction(weth, depositAmount));

      const exec = await builder.buildAndSign();
      await executeWithLogs(exec);

      const afterBalance = await WETH.balanceOf(ETH, onBehalf);

      expect(Number(formatUnits(afterBalance, 18))).to.be.gt(Number(formatUnits(beforeBalance, 18)));
    });

    it('unwrap action', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);

      const depositAmount = 1000000000000022n;

      const beforeBalance = await clientEth.getBalance({ address: onBehalf });

      builder.createBatch(ETH).addAction(new UnwrapAction(weth, depositAmount));

      const exec = await builder.buildAndSign();
      await executeWithLogs(exec);

      const afterBalance = await clientEth.getBalance({ address: onBehalf });

      expect(Number(formatUnits(afterBalance, 18))).to.be.gt(Number(formatUnits(beforeBalance, 18)));
    });

    it('wrap + unwrap + cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);

      const depositAmount = 1000000000000004n;

      const beforeBalance = await WETH.balanceOf(ETH, onBehalf);

      builder
        .createBatch(ARB)
        .addAction(new WrapAction(weth, depositAmount))
        .addVoucherRequest({
          tokens: [{ token: WETH, amount: depositAmount }],
          destinationChainId: ETH,
        });

      builder.createBatch(ETH).useAllVouchers().addAction(new UnwrapAction(weth, depositAmount)).addAction(new LidoSupplyAction(lido, depositAmount));

      const exec = await builder.buildAndSign();
      await executeWithLogs(exec);

      const afterBalance = await WETH.balanceOf(ETH, onBehalf);

      expect(Number(formatUnits(afterBalance, 18))).to.be.equal(Number(formatUnits(beforeBalance, 18)));
    });
  });
});
