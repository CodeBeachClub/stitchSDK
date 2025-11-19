import { describe, beforeAll, it, expect } from 'vitest';
import { formatUnits, maxUint256 } from 'viem';
import { ApproveAction, CrossChainSdk, debugSetTokenAmount, ExecCallbackData, MultiChainSmartAccount } from 'chain-abstraction';

import { fund } from 'chain-abstraction/dist/src/sdk/testnet';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { toSimpleSmartAccount } from 'permissionless/accounts';

import { UniswapAddLiquidityAction } from '../../src';
import { ETH, ARB, BASE, OPT, accountFactoryAddress, entryPoint, FUNDING_AMOUNT_ETH, FUNDING_AMOUNT_TOKENS } from '../constants/pools-constants';
import { clientEth, clientArb, clientBase, clientOpt, USDC, USDT, uniswapFactory, uniswapRouter, crossChainConfigWithClients } from '../utils/pools-setup';

describe('Pool Supply Actions', () => {
  let sdk: CrossChainSdk;
  let account: MultiChainSmartAccount;

  beforeAll(async () => {
    const owner = privateKeyToAccount(generatePrivateKey());

    const config = crossChainConfigWithClients;

    const accounts = await Promise.all([
      toSimpleSmartAccount({ owner, client: clientArb, entryPoint, factoryAddress: accountFactoryAddress }),
      toSimpleSmartAccount({ owner, client: clientEth, entryPoint, factoryAddress: accountFactoryAddress }),
      toSimpleSmartAccount({ owner, client: clientBase, entryPoint, factoryAddress: accountFactoryAddress }),
      toSimpleSmartAccount({ owner, client: clientOpt, entryPoint, factoryAddress: accountFactoryAddress }),
    ]);

    account = new MultiChainSmartAccount(owner, accounts);
    sdk = new CrossChainSdk(account, config);

    const ethClientWrapper = sdk.config.chains.on(ETH);
    const arbClientWrapper = sdk.config.chains.on(ARB);
    const baseClientWrapper = sdk.config.chains.on(BASE);
    const optClientWrapper = sdk.config.chains.on(OPT);

    await Promise.all([
      fund(ethClientWrapper, account.addressOn(ETH), FUNDING_AMOUNT_ETH),
      fund(arbClientWrapper, account.addressOn(ARB), FUNDING_AMOUNT_ETH),
      fund(baseClientWrapper, account.addressOn(BASE), FUNDING_AMOUNT_ETH),
      fund(optClientWrapper, account.addressOn(OPT), FUNDING_AMOUNT_ETH),
    ]);

    for (const token of [USDC, USDT]) {
      await Promise.all([
        debugSetTokenAmount(ethClientWrapper, token, account, FUNDING_AMOUNT_TOKENS),
        debugSetTokenAmount(arbClientWrapper, token, account, FUNDING_AMOUNT_TOKENS),
        debugSetTokenAmount(baseClientWrapper, token, account, FUNDING_AMOUNT_TOKENS),
        debugSetTokenAmount(optClientWrapper, token, account, FUNDING_AMOUNT_TOKENS),
      ]);
    }
  });

  describe('V2UniswapAddLiquidityAction', () => {
    // it('addLiquidity', async () => {
    //   const builder = sdk.createBuilder();
    //   const onBehalf = sdk.account.addressOn(BASE);
    //
    //   const amountADesired = 200000n;
    //   const amountBDesired = 100000n;
    //   const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 5); // 5 minutes
    //
    //   const [balanceUsdcBefore, balanceUsdtBefore] = await Promise.all([USDC.balanceOf(BASE, onBehalf), USDT.balanceOf(BASE, onBehalf)]);
    //
    //   builder
    //     .createBatch(BASE)
    //     .addAction(
    //       new ApproveAction({
    //         token: USDC,
    //         spender: uniswapRouter.addressOn(BASE),
    //         value: maxUint256,
    //       }),
    //     )
    //     .addAction(
    //       new ApproveAction({
    //         token: USDT,
    //         spender: uniswapRouter.addressOn(BASE),
    //         value: maxUint256,
    //       }),
    //     )
    //     .addAction(
    //       new UniswapAddLiquidityAction(
    //         uniswapRouter,
    //         uniswapFactory,
    //         onBehalf,
    //         USDC.addressOn(BASE),
    //         USDT.addressOn(BASE),
    //         amountADesired,
    //         amountBDesired,
    //         0n,
    //         0n,
    //         deadline,
    //       ),
    //     );
    //
    //   const exec = await builder.buildAndSign();
    //   await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
    //     console.log(type, { txHash, userOp: undefined }, index, revertReason);
    //   });
    //
    //   const [balanceUsdcAfter, balanceUsdtAfter] = await Promise.all([USDC.balanceOf(BASE, onBehalf), USDT.balanceOf(BASE, onBehalf)]);
    //
    //   expect(Number(formatUnits(balanceUsdcBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdcAfter, 18)));
    //   expect(Number(formatUnits(balanceUsdtBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdtAfter, 18)));
    // });

    it('cross-chain + addLiquidity', async () => {
      const builder = sdk.createBuilder();
      const accountAddress = sdk.account.addressOn(ETH);

      const amountADesired = 400000n;
      const amountBDesired = 300000n;
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 5); // 5 minutes

      const [balanceUsdcBefore, balanceUsdtBefore] = await Promise.all([USDC.balanceOf(ARB, accountAddress), USDT.balanceOf(BASE, accountAddress)]);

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
            accountAddress,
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
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const [balanceUsdcAfter, balanceUsdtAfter] = await Promise.all([USDC.balanceOf(ARB, accountAddress), USDT.balanceOf(BASE, accountAddress)]);

      expect(Number(formatUnits(balanceUsdcBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdcAfter, 18)));
      expect(Number(formatUnits(balanceUsdtBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdtAfter, 18)));
    });
  });
});
