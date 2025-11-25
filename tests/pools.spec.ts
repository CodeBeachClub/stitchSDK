import { describe, beforeAll, it, expect } from 'vitest';
import { formatUnits, maxUint256 } from 'viem';
import { ApproveAction, CrossChainSdk, debugSetTokenAmount, MultichainToken, fund, MultichainClient } from '@eil-protocol/sdk';
import { MultiChainSmartAccount } from '@eil-protocol/accounts';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

import { executeWithLogs, MultichainUniswapFactory, MultichainUniswapRouter, UniswapAddLiquidityAction } from '../src';

import { crossChainConfig } from './config/deployment';
import { ARB, BASE, ETH, OPT } from './config/chains';
import { USDC_ADDRESSES, USDT_ADDRESSES } from './config/token';

describe('Pool Supply Actions', () => {
  let sdk: CrossChainSdk;
  let multichainClient: MultichainClient;
  let account: MultiChainSmartAccount;

  let USDC: MultichainToken;
  let USDT: MultichainToken;
  let uniswapFactory: MultichainUniswapFactory;
  let uniswapRouter: MultichainUniswapRouter;

  beforeAll(async () => {
    const owner = privateKeyToAccount(generatePrivateKey());

    sdk = new CrossChainSdk(crossChainConfig);

    account = await MultiChainSmartAccount.create(owner, sdk);
    multichainClient = sdk.networkEnv.chains;

    USDC = sdk.createToken('USDC', USDC_ADDRESSES);
    USDT = sdk.createToken('USDT', USDT_ADDRESSES);

    uniswapFactory = new MultichainUniswapFactory(multichainClient);
    uniswapRouter = new MultichainUniswapRouter(multichainClient);

    account = await MultiChainSmartAccount.create(owner, sdk);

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
      const onBehalf = account.addressOn(BASE);

      const amountADesired = 200000n;
      const amountBDesired = 100000n;
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 5); // 5 minutes

      const [balanceUsdcBefore, balanceUsdtBefore] = await Promise.all([USDC.balanceOf(BASE, onBehalf), USDT.balanceOf(BASE, onBehalf)]);

      builder
        .startBatch(BASE)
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

      const exec = await builder.useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const [balanceUsdcAfter, balanceUsdtAfter] = await Promise.all([USDC.balanceOf(BASE, onBehalf), USDT.balanceOf(BASE, onBehalf)]);

      expect(Number(formatUnits(balanceUsdcBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdcAfter, 18)));
      expect(Number(formatUnits(balanceUsdtBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdtAfter, 18)));
    });

    it('cross-chain + addLiquidity', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);

      const amountADesired = 400000n;
      const amountBDesired = 300000n;
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 5); // 5 minutes

      const [balanceUsdcBefore, balanceUsdtBefore] = await Promise.all([USDC.balanceOf(ARB, onBehalf), USDT.balanceOf(BASE, onBehalf)]);

      builder.startBatch(ARB).addVoucherRequest({
        ref: 'usdc-arb-req-id',
        tokens: [{ token: USDC, amount: amountADesired }],
        destinationChainId: ETH,
      });

      builder.startBatch(BASE).addVoucherRequest({
        ref: 'usdt-arb-req-id',
        tokens: [{ token: USDT, amount: amountBDesired }],
        destinationChainId: ETH,
      });

      builder
        .startBatch(ETH)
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

      const exec = await builder.useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const [balanceUsdcAfter, balanceUsdtAfter] = await Promise.all([USDC.balanceOf(ARB, onBehalf), USDT.balanceOf(BASE, onBehalf)]);

      expect(Number(formatUnits(balanceUsdcBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdcAfter, 18)));
      expect(Number(formatUnits(balanceUsdtBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdtAfter, 18)));
    });
  });
});
