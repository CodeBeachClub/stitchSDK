import { describe, beforeAll, it, expect } from 'vitest';
import { Address, createPublicClient, defineChain, formatUnits, http, maxUint256, PublicClient } from 'viem';
import {
  ApproveAction,
  CrossChainConfig,
  CrossChainSdk,
  debugSetTokenAmount,
  ExecCallbackData,
  MultichainClient,
  MultiChainSmartAccount,
  MultichainToken,
} from 'chain-abstraction';

import { getDeployment } from 'chain-abstraction/dist/src/deployments/DeploymentFile';
import { fund } from 'chain-abstraction/dist/src/sdk/testnet';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { entryPoint08Abi, EntryPointVersion } from 'viem/account-abstraction';
import { toSimpleSmartAccount } from 'permissionless/accounts';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

import { MultichainUniswapFactory, MultichainUniswapRouter, UniswapAddLiquidityAction } from '../../src';

const asAddr = (s: string) => s as Address;

// Deployment (produced by docker compose)
const deploymentFile = './deployment/deployment.json';

const ETH = BigInt(mainnet.id);
const ARB = BigInt(arbitrum.id);
const BASE = BigInt(base.id);
const OPT = BigInt(optimism.id);

const paymasterEth: Address = getDeployment(deploymentFile, mainnet.id).paymaster;
const paymasterArb: Address = getDeployment(deploymentFile, arbitrum.id).paymaster;
const paymasterBase: Address = getDeployment(deploymentFile, base.id).paymaster;
const paymasterOpt: Address = getDeployment(deploymentFile, optimism.id).paymaster;
const accountFactoryAddress: Address = getDeployment(deploymentFile, arbitrum.id).accountFactory;

// Local RPCs & Bundlers
const urlEth = getDeployment(deploymentFile, mainnet.id).nodeUrl;
const urlArb = getDeployment(deploymentFile, arbitrum.id).nodeUrl;
const urlBase = getDeployment(deploymentFile, base.id).nodeUrl;
const urlOpt = getDeployment(deploymentFile, optimism.id).nodeUrl;

const bundlerUrlEth = getDeployment(deploymentFile, mainnet.id).bundlerUrl;
const bundlerUrlArb = getDeployment(deploymentFile, arbitrum.id).bundlerUrl;
const bundlerUrlBase = getDeployment(deploymentFile, base.id).bundlerUrl;
const bundlerUrlOpt = getDeployment(deploymentFile, optimism.id).bundlerUrl;

const entryPointAddress = getDeployment(deploymentFile, optimism.id).entryPoint;

const USDC_ADDRESSES = [
  { chainId: BigInt(mainnet.id), address: asAddr('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48') },
  { chainId: BigInt(arbitrum.id), address: asAddr('0xaf88d065e77c8cC2239327C5EDb3A432268e5831') },
  { chainId: BigInt(base.id), address: asAddr('0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913') },
  { chainId: BigInt(optimism.id), address: asAddr('0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85') },
];

const USDT_ADDRESSES = [
  { chainId: BigInt(mainnet.id), address: asAddr('0xdac17f958d2ee523a2206206994597c13d831ec7') },
  { chainId: BigInt(arbitrum.id), address: asAddr('0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9') },
  { chainId: BigInt(base.id), address: asAddr('0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2') },
  { chainId: BigInt(optimism.id), address: asAddr('0x94b008aa00579c1307b0ef2c499ad98a8ce58e58') },
];

const entryPoint = {
  version: '0.8' as EntryPointVersion,
  address: entryPointAddress as Address,
  abi: entryPoint08Abi,
};

describe('Pool Supply Actions', () => {
  let sdk: CrossChainSdk;
  let account: MultiChainSmartAccount;
  let clientEth: PublicClient;
  let clientArb: PublicClient;
  let clientBase: PublicClient;
  let clientOpt: PublicClient;
  let multichain: MultichainClient;

  let USDC: MultichainToken;
  let USDT: MultichainToken;
  let uniswapFactory: MultichainUniswapFactory;
  let uniswapRouter: MultichainUniswapRouter;

  beforeAll(async () => {
    const owner = privateKeyToAccount(generatePrivateKey());

    const ethLocal = defineChain({
      ...mainnet,
      rpcUrls: { public: { http: [urlEth] }, default: { http: [urlEth] } },
    });
    const arbLocal = defineChain({
      ...arbitrum,
      rpcUrls: { public: { http: [urlArb] }, default: { http: [urlArb] } },
    });
    const baseLocal = defineChain({
      ...base,
      rpcUrls: { public: { http: [urlBase] }, default: { http: [urlBase] } },
    });
    const optLocal = defineChain({
      ...optimism,
      rpcUrls: { public: { http: [urlOpt] }, default: { http: [urlOpt] } },
    });

    clientEth = createPublicClient({ chain: ethLocal, transport: http(urlEth) }) as any;
    clientArb = createPublicClient({ chain: arbLocal, transport: http(urlArb) }) as any;
    clientBase = createPublicClient({ chain: baseLocal, transport: http(urlBase) }) as any;
    clientOpt = createPublicClient({ chain: optLocal, transport: http(urlOpt) }) as any;

    multichain = new MultichainClient([clientEth, clientArb, clientBase, clientOpt]);

    USDC = new MultichainToken(multichain, USDC_ADDRESSES);
    USDT = new MultichainToken(multichain, USDT_ADDRESSES);

    uniswapFactory = new MultichainUniswapFactory(multichain);
    uniswapRouter = new MultichainUniswapRouter(multichain);

    const config: CrossChainConfig = {
      chainsInfoOverride: [
        { chainId: ETH, publicClient: clientEth, paymasterAddress: paymasterEth, bundlerUrl: bundlerUrlEth },
        { chainId: ARB, publicClient: clientArb, paymasterAddress: paymasterArb, bundlerUrl: bundlerUrlArb },
        { chainId: BASE, publicClient: clientBase, paymasterAddress: paymasterBase, bundlerUrl: bundlerUrlBase },
        { chainId: OPT, publicClient: clientOpt, paymasterAddress: paymasterOpt, bundlerUrl: bundlerUrlOpt },
      ],
      expireTimeSeconds: 3600,
      execTimeoutSeconds: 100,
    };

    const accounts = await Promise.all([
      toSimpleSmartAccount({ owner, client: clientArb, entryPoint, factoryAddress: accountFactoryAddress }),
      toSimpleSmartAccount({ owner, client: clientEth, entryPoint, factoryAddress: accountFactoryAddress }),
      toSimpleSmartAccount({ owner, client: clientBase, entryPoint, factoryAddress: accountFactoryAddress }),
      toSimpleSmartAccount({ owner, client: clientOpt, entryPoint, factoryAddress: accountFactoryAddress }),
    ]);

    account = new MultiChainSmartAccount(owner, accounts);

    sdk = new CrossChainSdk(account, config);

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
      await exec.execute(({ type, index, txHash, requestIds, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, requestIds, index, revertReason);
      });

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
      await exec.execute(({ type, index, txHash, requestIds, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, requestIds, index, revertReason);
      });

      const [balanceUsdcAfter, balanceUsdtAfter] = await Promise.all([USDC.balanceOf(ARB, onBehalf), USDT.balanceOf(BASE, onBehalf)]);

      expect(Number(formatUnits(balanceUsdcBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdcAfter, 18)));
      expect(Number(formatUnits(balanceUsdtBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdtAfter, 18)));
    });
  });
});
