import { describe, beforeAll, it, expect } from 'vitest';
import { formatUnits, maxUint256 } from 'viem';
import { ApproveAction, CrossChainSdk, debugSetTokenAmount, MultiChainSmartAccount, MultichainToken } from 'chain-abstraction';

import { fund } from 'chain-abstraction/dist/src/sdk/testnet';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { toSimpleSmartAccount } from 'permissionless/accounts';

import { executeWithLogs, MultichainUniswapFactory, MultichainUniswapRouter, UniswapAddLiquidityAction } from '../src';
import { ARB, BASE, ETH, OPT } from './config/chains';
import { USDC_ADDRESSES, USDT_ADDRESSES } from './config/token';

import { accountFactoryAddress, clientArb, clientBase, clientEth, clientOpt, entryPoint, multichain, crossChainConfig } from './config/deployment';

describe('Pool Supply Actions', () => {
  let sdk: CrossChainSdk;
  let account: MultiChainSmartAccount;

  let USDC: MultichainToken;
  let USDT: MultichainToken;
  let uniswapFactory: MultichainUniswapFactory;
  let uniswapRouter: MultichainUniswapRouter;

  beforeAll(async () => {
    const owner = privateKeyToAccount(generatePrivateKey());

    USDC = new MultichainToken(multichain, USDC_ADDRESSES);
    USDT = new MultichainToken(multichain, USDT_ADDRESSES);

    uniswapFactory = new MultichainUniswapFactory(multichain);
    uniswapRouter = new MultichainUniswapRouter(multichain);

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

    for (const token of [USDC, USDT]) {
      await Promise.all([
        debugSetTokenAmount(ethClientWrapper, token, account, 100000000n),
        debugSetTokenAmount(arbClientWrapper, token, account, 100000000n),
        debugSetTokenAmount(baseClientWrapper, token, account, 100000000n),
        debugSetTokenAmount(optClientWrapper, token, account, 100000000n),
      ]);
    }
  });

  describe('V2UniswapAddLiquidityAction', () => {
    it('addLiquidity', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(BASE);

      const amountADesired = 200000n;
      const amountBDesired = 100000n;
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 5); // 5 minutes

      const [balanceUsdcBefore, balanceUsdtBefore] = await Promise.all([USDC.balanceOf(BASE, onBehalf), USDT.balanceOf(BASE, onBehalf)]);

      builder
        .createBatch(BASE)
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: uniswapRouter.addressOn(BASE),
            value: maxUint256,
          }),
        )
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: uniswapRouter.addressOn(BASE),
            value: maxUint256,
          }),
        )
        .addAction(
          new UniswapAddLiquidityAction(
            uniswapRouter,
            uniswapFactory,
            onBehalf,
            USDC.addressOn(BASE),
            USDT.addressOn(BASE),
            amountADesired,
            amountBDesired,
            0n,
            0n,
            deadline,
          ),
        );

      const exec = await builder.buildAndSign();
      await executeWithLogs(exec);

      const [balanceUsdcAfter, balanceUsdtAfter] = await Promise.all([USDC.balanceOf(BASE, onBehalf), USDT.balanceOf(BASE, onBehalf)]);

      expect(Number(formatUnits(balanceUsdcBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdcAfter, 18)));
      expect(Number(formatUnits(balanceUsdtBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdtAfter, 18)));
    });

    it('cross-chain + addLiquidity', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);

      const amountADesired = 400000n;
      const amountBDesired = 300000n;
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 5); // 5 minutes

      const [balanceUsdcBefore, balanceUsdtBefore] = await Promise.all([USDC.balanceOf(ARB, onBehalf), USDT.balanceOf(BASE, onBehalf)]);

      builder.createBatch(ARB).addVoucherRequest({
        tokens: [{ token: USDC, amount: amountADesired }],
        destinationChainId: ETH,
      });

      builder.createBatch(BASE).addVoucherRequest({
        tokens: [{ token: USDT, amount: amountBDesired }],
        destinationChainId: ETH,
      });

      builder
        .createBatch(ETH)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: uniswapRouter.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: uniswapRouter.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(
          new UniswapAddLiquidityAction(
            uniswapRouter,
            uniswapFactory,
            onBehalf,
            USDC.addressOn(ETH),
            USDT.addressOn(ETH),
            amountADesired,
            amountBDesired,
            0n,
            0n,
            deadline,
          ),
        );

      const exec = await builder.buildAndSign();
      await executeWithLogs(exec);

      const [balanceUsdcAfter, balanceUsdtAfter] = await Promise.all([USDC.balanceOf(ARB, onBehalf), USDT.balanceOf(BASE, onBehalf)]);

      expect(Number(formatUnits(balanceUsdcBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdcAfter, 18)));
      expect(Number(formatUnits(balanceUsdtBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdtAfter, 18)));
    });
  });
});
