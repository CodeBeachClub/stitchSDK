import { describe, beforeAll, it, expect } from 'vitest';
import { Address, createPublicClient, defineChain, formatUnits, http, maxUint256, parseAbiItem, PublicClient, zeroAddress } from 'viem';
import {
  ApproveAction,
  CrossChainConfig,
  CrossChainSdk,
  debugSetTokenAmount,
  ExecCallbackData,
  MultichainClient,
  MultiChainSmartAccount,
  MultichainToken,
  runtimeVar,
  SetVarAction,
} from 'chain-abstraction';

import { getDeployment } from 'chain-abstraction/dist/src/deployments/DeploymentFile';
import { debugMintAndDeposit, fund } from 'chain-abstraction/dist/src/sdk/testnet';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { entryPoint08Abi, EntryPointVersion } from 'viem/account-abstraction';
import { toSimpleSmartAccount } from 'permissionless/accounts';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

import path from 'path';

import {
  MultichainAavePool,
  MultichainBeefy,
  MultichainEigen,
  MultichainLido,
  MultichainLimitless,
  MultichainMorpho,
  MultichainOdos,
  MultichainOriginEther,
  MultichainPendle,
  MultichainTenderize,
  MultichainUniswapFactory,
  MultichainUniswapRouter,
  MultichainWeth,
  MultichainYearn,
  AaveSupplyAction,
  BeefySupplyAction,
  EigenSupplyAction,
  LidoSupplyAction,
  LimitlessSupplyAction,
  MorphoSupplyAction,
  OriginEtherSupplyAction,
  PendleSupplyAction,
  TenderizeSupplyAction,
  YearnSupplyAction,
  OdosSwapAction,
  WrapAction,
  UnwrapAction,
  UniswapAddLiquidityAction,
  OutcomeIndex,
} from '../../src';

const asAddr = (s: string) => s as Address;

// Deployment (produced by docker compose)
const deploymentFile = path.resolve('node_modules/chain-abstraction/docker/deployment/deployment.json');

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

const WST_ETH_ADDRESSES = [
  { chainId: BigInt(mainnet.id), address: asAddr('0x7f39C581F595B53c5cb19bD0b3f8dA6c935E2Ca0') },
  { chainId: BigInt(arbitrum.id), address: asAddr('0x5979D7b546E38E414F7E9822514be443A4800529') },
  { chainId: BigInt(base.id), address: asAddr('0xc1CBa3fCea344f92D9239c08C0568f6F2F0ee452') },
  { chainId: BigInt(optimism.id), address: asAddr('0x1F32b1c2345538c0c6f582fCB022739c4A194Ebb') },
];

const WETH_ADDRESSES = [
  { chainId: BigInt(mainnet.id), address: asAddr('0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2') },
  { chainId: BigInt(arbitrum.id), address: asAddr('0x82aF49447D8a07e3bd95BD0d56f35241523fBab1') },
  { chainId: BigInt(base.id), address: asAddr('0x4200000000000000000000000000000000000006') },
  { chainId: BigInt(optimism.id), address: asAddr('0x4200000000000000000000000000000000000006') },
];

const DAI_ADDRESSES = [
  { chainId: BigInt(mainnet.id), address: asAddr('0x6b175474e89094c44da98b954eedeac495271d0f') },
  { chainId: BigInt(arbitrum.id), address: asAddr('0xda10009cbd5d07dd0cecc66161fc93d7c9000da1') },
  { chainId: BigInt(base.id), address: asAddr('0x50c5725949a6f0c72e6c4a641f24049a917db0cb') },
  { chainId: BigInt(optimism.id), address: asAddr('0xda10009cbd5d07dd0cecc66161fc93d7c9000da1') },
];

const MATIC_ADDRESSES = [{ chainId: BigInt(mainnet.id), address: asAddr('0x7D1AfA7B718fb893dB30A3aBc0Cfc608AaCfeBB0') }];

const entryPoint = {
  version: '0.8' as EntryPointVersion,
  address: entryPointAddress as Address,
  abi: entryPoint08Abi,
};

describe('DeFi Supply Actions', () => {
  let sdk: CrossChainSdk;
  let account: MultiChainSmartAccount;
  let clientEth: PublicClient;
  let clientArb: PublicClient;
  let clientBase: PublicClient;
  let clientOpt: PublicClient;
  let multichain: MultichainClient;

  let USDC: MultichainToken;
  let USDT: MultichainToken;
  let WST_ETH: MultichainToken;
  let MATIC: MultichainToken;
  let WETH: MultichainToken;
  let DAI: MultichainToken;

  let aavePool: MultichainAavePool;
  let beefy: MultichainBeefy;
  let eigen: MultichainEigen;
  let lido: MultichainLido;
  let pendle: MultichainPendle;
  let odosSwap: MultichainOdos;
  let weth: MultichainWeth;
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
    WST_ETH = new MultichainToken(multichain, WST_ETH_ADDRESSES);
    WETH = new MultichainToken(multichain, WETH_ADDRESSES);
    MATIC = new MultichainToken(multichain, MATIC_ADDRESSES);
    DAI = new MultichainToken(multichain, DAI_ADDRESSES);

    aavePool = new MultichainAavePool(multichain);
    beefy = new MultichainBeefy(multichain);
    eigen = new MultichainEigen(multichain);
    lido = new MultichainLido(multichain);
    pendle = new MultichainPendle(multichain);
    odosSwap = new MultichainOdos(multichain);
    weth = new MultichainWeth(multichain);
    uniswapFactory = new MultichainUniswapFactory(multichain);
    uniswapRouter = new MultichainUniswapRouter(multichain);

    const providerEOA: Address = asAddr('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');

    const config: CrossChainConfig = {
      chains: [
        { chainId: ETH, publicClient: clientEth, paymasterAddress: paymasterEth, bundlerUrl: bundlerUrlEth },
        { chainId: ARB, publicClient: clientArb, paymasterAddress: paymasterArb, bundlerUrl: bundlerUrlArb },
        { chainId: BASE, publicClient: clientBase, paymasterAddress: paymasterBase, bundlerUrl: bundlerUrlBase },
        { chainId: OPT, publicClient: clientOpt, paymasterAddress: paymasterOpt, bundlerUrl: bundlerUrlOpt },
      ],
      preferredProviders: [],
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
      fund(ethClientWrapper, account.addressOn(ETH), 900000000000000000000n),
      fund(arbClientWrapper, account.addressOn(ARB), 900000000000000000000n),
      fund(baseClientWrapper, account.addressOn(BASE), 900000000000000000000n),
      fund(optClientWrapper, account.addressOn(OPT), 900000000000000000000n),
    ]);

    for (const token of [USDC, USDT]) {
      await debugMintAndDeposit(clientEth, paymasterEth, providerEOA, token, 1000000000000n);
      await debugMintAndDeposit(clientArb, paymasterArb, providerEOA, token, 1000000000000n);
      await debugMintAndDeposit(clientBase, paymasterBase, providerEOA, token, 1000000000000n);
      await debugMintAndDeposit(clientOpt, paymasterOpt, providerEOA, token, 1000000000000n);

      // Give the account some USDC notionally
      await Promise.all([
        debugSetTokenAmount(ethClientWrapper, token, account, 1000000000000n),
        debugSetTokenAmount(arbClientWrapper, token, account, 1000000000000n),
        debugSetTokenAmount(baseClientWrapper, token, account, 1000000000000n),
        debugSetTokenAmount(optClientWrapper, token, account, 1000000000000n),
      ]);
    }

    for (const token of [MATIC, WETH, WST_ETH, DAI]) {
      for (const chainId of [ETH, ARB, BASE, OPT]) {
        const tokenAddress = token.deployments.get(chainId);
        if (!tokenAddress) continue;

        const client = multichain.on(chainId);
        const clientWrapper = sdk.config.chains.on(chainId);
        const paymasterAddress = sdk.config.paymasters.addressOn(chainId);

        await debugMintAndDeposit(client, paymasterAddress, providerEOA, token, 10000000000000000000n);
        await debugSetTokenAmount(clientWrapper, token, paymasterAddress, 10000000000000000000n);
        await debugSetTokenAmount(clientWrapper, token, providerEOA, 10000000000000000000n);
        await debugSetTokenAmount(clientWrapper, token, account, 10000000000000000000n);
      }
    }
  });

  describe('AaveSupplyAction', () => {
    const aaveSupplyEventAbi = parseAbiItem(
      'event Supply(address indexed reserve, address user, address indexed onBehalfOf, uint256 amount, uint16 indexed referralCode)',
    );

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ARB);
      const supplyAmount = 100n;

      builder
        .createBatch(ARB)
        .addAction(new ApproveAction({ token: USDC, spender: aavePool.addressOn(ARB), value: maxUint256 }))
        .addAction(new AaveSupplyAction(aavePool, USDC, supplyAmount, onBehalf, 0));

      const exec = await builder.buildAndSign();

      //TEMP: currently, the SDK adds a paymaster for all operations on the chain - except for the first one.
      // so we fund the account with some ETH
      //(our CrossChainPaymaster needs resources locked on the source chain to pay on the destination chain,
      // but first transaction is before any such lock can happen)
      // await fund(clientArb, account.addressOn(ARB));

      await exec.execute(() => {});

      const logs = await clientArb.getLogs({
        address: aavePool.addressOn(ARB),
        event: aaveSupplyEventAbi,
        fromBlock: BigInt(await clientArb.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { reserve, onBehalfOf, referralCode, user, amount } = logs[0].args;
      expect(reserve).to.be.equal(USDC.addressOn(ARB));
      expect(onBehalfOf).to.be.equal(onBehalf);
      expect(referralCode).to.be.equal(0);
      expect(user).to.be.equal(onBehalf);
      expect(amount).to.be.equal(supplyAmount);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();

      const supplyAmount = 123n;

      builder.createBatch(ARB).addVoucherRequest({
        tokens: [{ token: USDC, amount: supplyAmount }],
        destinationChainId: BASE,
      });

      const onBehalf = sdk.account.addressOn(BASE);

      builder
        .createBatch(BASE)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: aavePool.addressOn(BASE),
            value: maxUint256,
          }),
        )
        .addAction(new AaveSupplyAction(aavePool, USDC, supplyAmount, onBehalf, 0));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientBase.getLogs({
        address: aavePool.addressOn(BASE),
        event: aaveSupplyEventAbi,
        fromBlock: BigInt(await clientBase.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { reserve, onBehalfOf, referralCode, user, amount } = logs[0].args;
      expect(reserve).to.be.equal(USDC.addressOn(BASE));
      expect(onBehalfOf).to.be.equal(onBehalf);
      expect(referralCode).to.be.equal(0);
      expect(user).to.be.equal(onBehalf);
      expect(amount).to.be.equal(supplyAmount);
    });
  });

  describe('MorphoSupplyAction', () => {
    const usdcVaultBase = '0xeE8F4eC5672F09119b96Ab6fB59C27E1b7e44b61';
    const usdcVaultEth = '0xdd0f28e19C1780eb6396170735D45153D261490d';

    const usdcVaultBaseContract = MultichainMorpho.createMultichainContract(multichain, [{ chainId: BASE, address: usdcVaultBase }]);
    const usdcVaultEthContract = MultichainMorpho.createMultichainContract(multichain, [{ chainId: ETH, address: usdcVaultEth }]);

    const morphoDepositEventAbi = parseAbiItem('event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(BASE);
      const supplyAmount = 200000n;

      builder
        .createBatch(BASE)
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultBaseContract.addressOn(BASE),
            value: maxUint256,
          }),
        )
        .addAction(new MorphoSupplyAction(usdcVaultBaseContract, supplyAmount, onBehalf));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientBase.getLogs({
        address: usdcVaultBaseContract.addressOn(BASE),
        event: morphoDepositEventAbi,
        fromBlock: BigInt(await clientBase.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { sender, owner, assets, shares } = logs[0].args;
      expect(sender).to.be.equal(onBehalf);
      expect(owner).to.be.equal(onBehalf);
      expect(shares).to.be.gt(0);
      expect(assets).to.be.equal(supplyAmount);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();

      const supplyAmount = 400001n;

      builder.createBatch(ARB).addVoucherRequest({
        tokens: [{ token: USDC, amount: supplyAmount }],
        destinationChainId: ETH,
      });

      const onBehalf = sdk.account.addressOn(ETH);

      builder
        .createBatch(ETH)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new MorphoSupplyAction(usdcVaultEthContract, supplyAmount, onBehalf));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(ETH),
        event: morphoDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { sender, owner, assets, shares } = logs[0].args;
      expect(sender).to.be.equal(onBehalf);
      expect(owner).to.be.equal(onBehalf);
      expect(shares).to.be.gt(0);
      expect(assets).to.be.equal(supplyAmount);
    });
  });

  describe('LidoSupplyAction', () => {
    const lidoSubmitEventAbi = parseAbiItem('event Submitted(address indexed sender, uint256 amount, address referral)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);
      const supplyAmount = 344444332n;

      builder.createBatch(ETH).addAction(new LidoSupplyAction(lido, supplyAmount));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: lido.addressOn(ETH),
        event: lidoSubmitEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { sender, amount, referral } = logs[0].args;
      expect(sender).to.be.equal(onBehalf);
      expect(amount).to.be.equal(supplyAmount);
      expect(referral).to.be.equal(zeroAddress);
    });
  });

  describe('EigenSupplyAction', () => {
    const strategyAddress = '0x752c665ae29bf52f3a162a944ae26882d03321e3';
    const eigenDepositEventAbi = parseAbiItem('event Deposit(address staker, address strategy, uint256 shares)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);
      const supplyAmount = 200000n;

      builder
        .createBatch(ETH)
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: eigen.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new EigenSupplyAction(eigen, strategyAddress, USDC, supplyAmount));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: eigen.addressOn(ETH),
        event: eigenDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      if (logs.length === 0) {
        throw new Error('No Deposit events found. Transaction may have failed or event was not emitted.');
      }

      const { staker, strategy, shares } = logs[0].args;
      expect(staker?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(strategy?.toLowerCase()).to.be.equal(strategyAddress.toLowerCase());
      expect(shares).to.be.gt(0);
    });
  });

  describe('BeefySupplyAction', () => {
    const usdcVaultEth = '0xbBA4D1CEcc111BDC74bD2f95050Fb11aCB3b8A5E';

    const usdcVaultEthContract = MultichainBeefy.createMultichainContract(multichain, [{ chainId: ETH, address: usdcVaultEth }]);
    const transferEventAbi = parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const supplyAmount = 200000n;

      builder
        .createBatch(ETH)
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new BeefySupplyAction(usdcVaultEthContract, supplyAmount));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(ETH),
        event: transferEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { from, to, value } = logs[0].args;
      expect(from).to.be.equal(zeroAddress);
      expect(to?.toLowerCase()).to.be.equal(sdk.account.addressOn(ETH).toLowerCase());
      expect(value).to.be.gt(0);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();

      const supplyAmount = 100001n;

      builder.createBatch(ARB).addVoucherRequest({
        tokens: [{ token: USDC, amount: supplyAmount }],
        destinationChainId: ETH,
      });

      builder
        .createBatch(ETH)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new BeefySupplyAction(usdcVaultEthContract, supplyAmount));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(ETH),
        event: transferEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { from, to, value } = logs[0].args;
      expect(from).to.be.equal(zeroAddress);
      expect(to?.toLowerCase()).to.be.equal(sdk.account.addressOn(ETH).toLowerCase());
      expect(value).to.be.gt(0);
    });
  });

  describe('YearnSupplyAction', () => {
    const usdcVaultEth = '0x22028E652a2e937c876F2577f8E78f692d6DAA93';

    const usdcVaultEthContract = MultichainYearn.createMultichainContract(multichain, [{ chainId: ETH, address: usdcVaultEth }]);
    const yearnDepositEventAbi = parseAbiItem('event Deposit(address indexed caller, address indexed owner, uint256 assets, uint256 shares)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);

      const supplyAmount = 100001n;

      builder
        .createBatch(ETH)
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new YearnSupplyAction(usdcVaultEthContract, supplyAmount, onBehalf));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(ETH),
        event: yearnDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { caller, owner, assets, shares } = logs[0].args;
      expect(caller?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(owner?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(shares).to.be.gt(0);
      expect(assets).to.be.equal(supplyAmount);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);

      const supplyAmount = 100001n;

      builder.createBatch(ARB).addVoucherRequest({
        tokens: [{ token: USDC, amount: supplyAmount }],
        destinationChainId: ETH,
      });

      builder
        .createBatch(ETH)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new YearnSupplyAction(usdcVaultEthContract, supplyAmount, onBehalf));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(ETH),
        event: yearnDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { caller, owner, assets, shares } = logs[0].args;
      expect(caller?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(owner?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(shares).to.be.gt(0);
      expect(assets).to.be.equal(supplyAmount);
    });
  });

  describe('PendleSupplyAction', () => {
    const ethMarketAddress = '0x34280882267ffa6383b363e278b027be083bbe3b';
    const pendleDepositEventAbi = parseAbiItem(
      'event AddLiquiditySingleToken(address indexed caller, address indexed market, address indexed token, address receiver, uint256 netTokenIn, uint256 netLpOut, uint256 netSyInterm)',
    );

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);

      const supplyAmount = 100001n;

      builder
        .createBatch(ETH)
        .addAction(
          new ApproveAction({
            token: WST_ETH,
            spender: pendle.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new PendleSupplyAction(pendle, ethMarketAddress, WST_ETH, supplyAmount, onBehalf, 0n));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: pendle.addressOn(ETH),
        event: pendleDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { caller, market, netLpOut, netSyInterm, netTokenIn, receiver, token } = logs[0].args;

      expect(caller?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(receiver?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(market?.toLowerCase()).to.be.equal(ethMarketAddress.toLowerCase());
      expect(token?.toLowerCase()).to.be.equal(WST_ETH.addressOn(ETH).toLowerCase());
      expect(netTokenIn).to.be.equal(supplyAmount);
      expect(netSyInterm).to.be.equal(supplyAmount);
      expect(netLpOut).to.be.gt(0);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();

      const supplyAmount = 100001n;

      builder.createBatch(ARB).addVoucherRequest({
        tokens: [{ token: WST_ETH, amount: supplyAmount }],
        destinationChainId: ETH,
      });

      const onBehalf = sdk.account.addressOn(ETH);

      builder
        .createBatch(ETH)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: WST_ETH,
            spender: pendle.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new PendleSupplyAction(pendle, ethMarketAddress, WST_ETH, supplyAmount, onBehalf, 0n));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: pendle.addressOn(ETH),
        event: pendleDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { caller, market, netLpOut, netSyInterm, netTokenIn, receiver, token } = logs[0].args;

      expect(caller?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(receiver?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(market?.toLowerCase()).to.be.equal(ethMarketAddress.toLowerCase());
      expect(token?.toLowerCase()).to.be.equal(WST_ETH.addressOn(ETH).toLowerCase());
      expect(netTokenIn).to.be.equal(supplyAmount);
      expect(netSyInterm).to.be.equal(supplyAmount);
      expect(netLpOut).to.be.gt(0);
    });
  });

  describe('TenderizeSupplyAction', () => {
    const marketEth = '0x05ea9b454677a383fc41c911298389cf188aabad';

    const marketEthContract = MultichainTenderize.createMultichainContract(multichain, [{ chainId: ETH, address: marketEth }]);
    const depositEventAbi = parseAbiItem('event Deposit(address indexed sender, address indexed receiver, uint256 assetsIn, uint256 tTokenOut)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);
      const supplyAmount = 200000n;

      builder
        .createBatch(ETH)
        .addAction(
          new ApproveAction({
            token: MATIC,
            spender: marketEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new TenderizeSupplyAction(marketEthContract, supplyAmount, onBehalf));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: marketEthContract.addressOn(ETH),
        event: depositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { sender, receiver, assetsIn, tTokenOut } = logs[0].args;
      expect(sender?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(receiver?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(assetsIn).to.be.gt(0);
      expect(tTokenOut).to.be.gt(0);
    });
  });

  describe('OriginEtherSupplyAction', () => {
    const oethVaultEth = '0x39254033945AA2E4809Cc2977E7087BEE48bd7Ab';
    const ousdVaultEth = '0xe75d77b1865ae93c7eaa3040b038d7aa7bc02f70';

    const oethVaultEthContract = MultichainOriginEther.createMultichainContract(multichain, [{ chainId: ETH, address: oethVaultEth }]);
    const ousdVaultEthContract = MultichainOriginEther.createMultichainContract(multichain, [{ chainId: ETH, address: ousdVaultEth }]);

    const mintEventAbi = parseAbiItem('event Mint(address _addr, uint256 _value)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);

      const supplyAmount = 100001n;
      const minSuplyAmount = supplyAmount - supplyAmount / 100n;

      builder
        .createBatch(ETH)
        .addAction(
          new ApproveAction({
            token: WETH,
            spender: oethVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new OriginEtherSupplyAction(oethVaultEthContract, WETH, supplyAmount, minSuplyAmount));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: oethVaultEthContract.addressOn(ETH),
        event: mintEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { _addr, _value } = logs[0].args;
      expect(_addr?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(_value).to.be.gt(0);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();

      const supplyAmount = 100002n;
      const minSuplyAmount = supplyAmount - supplyAmount / 100n;

      builder.createBatch(ARB).addVoucherRequest({
        tokens: [{ token: USDC, amount: supplyAmount }],
        destinationChainId: ETH,
      });

      const onBehalf = sdk.account.addressOn(ETH);

      builder
        .createBatch(ETH)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: ousdVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new OriginEtherSupplyAction(ousdVaultEthContract, USDC, supplyAmount, minSuplyAmount));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: ousdVaultEthContract.addressOn(ETH),
        event: mintEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { _addr, _value } = logs[0].args;
      expect(_addr?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(_value).to.be.gt(0);
    });
  });

  /* Provide actual active market address
  describe('LimitlessSupplyAction', () => {
    const baseMarketAddress = '{Active market address}';

    const baseMarketContract = MultichainLimitless.createMultichainContract(multichain, [{ chainId: BASE, address: baseMarketAddress }]);
    const limitlessDepositEventAbi = parseAbiItem(
      'event FPMMBuy(address indexed buyer, uint256 investmentAmount, uint256 feeAmount, uint256 indexed outcomeIndex, uint256 outcomeTokensBought)',
    );

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(BASE);

      const supplyAmount = 100001n;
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
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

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
  */

  describe('OdosSwapAction', () => {
    const usdcVaultEth = '0xdd0f28e19C1780eb6396170735D45153D261490d';
    const strategyAddress = '0x752c665ae29bf52f3a162a944ae26882d03321e3';
    const data =
      '0x3b635ce4000000000000000000000000dac17f958d2ee523a2206206994597c13d831ec700000000000000000000000000000000000000000000000000000000000186a0000000000000000000000000a856139af24e63cc24d888728cd5eef574601374000000000000000000000000a0b86991c6218b36c1d19d4a2e9eb0ce3606eb48000000000000000000000000000000000000000000000000000000000001a785000000000000000000000000000000000000000000000000000000000001925700000000000000000000000047e2d28169738039755586743e2dfcf3bd643f860000000000000000000000000000000000000000000000000000000000000140000000000000000000000000365084b05fa7d5028346bd21d842ed0601bab5b80000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000009801020700030100000102001e026800010304050006ff00000000000000000000a856139af24e63cc24d888728cd5eef574601374dac17f958d2ee523a2206206994597c13d831ec78523bcadcda4bd329435940dcc49a7c4c0a14d94514910771af9ca656af840dff83e8264ecf986caa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48d4fa2d31b7968e448877f69a96de69f5de8cd23e0000000000000000';
    const arbData =
      '0x83bd37f90008000a030186a0030186bc0ccccc000103222a2b261a12091bBE271e763A7E26b64E25e20000000147E2D28169738039755586743E2dfCF3bd643f860000000004010205005301010102030400ff0000000000000000000000000000000000000044ee740a0f80d904df15db2384e0be57985f209afd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9af88d065e77c8cc2239327c5edb3a432268e5831a6d12574efb239fc1d2099732bd8b5dc6306897f00000000000000000000000000000000';

    const usdcVaultEthContract = MultichainMorpho.createMultichainContract(multichain, [{ chainId: ETH, address: usdcVaultEth }]);

    const swapEventAbi = parseAbiItem(
      'event Swap(address sender, uint256 inputAmount, address inputToken, uint256 amountOut, address outputToken, int256 slippage, uint32 referralCode)',
    );
    const morphoDepositEventAbi = parseAbiItem('event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)');
    const eigenDepositEventAbi = parseAbiItem('event Deposit(address staker, address strategy, uint256 shares)');

    it('swap', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);

      const fromTokenAddress = USDT.addressOn(ETH);
      const toTokenAddress = USDC.addressOn(ETH);

      builder
        .createBatch(ETH)
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new OdosSwapAction(odosSwap, data, 0n));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: odosSwap.addressOn(ETH),
        event: swapEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      if (logs.length === 0) {
        throw new Error('No Swap events found.');
      }

      const { sender, inputAmount, inputToken, amountOut, outputToken } = logs[0].args;

      expect(sender?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(inputToken?.toLowerCase()).to.be.equal(fromTokenAddress.toLowerCase());
      expect(outputToken?.toLowerCase()).to.be.equal(toTokenAddress.toLowerCase());
      expect(amountOut).to.be.gt(0);
      expect(inputAmount).to.be.gt(0);
    });

    it('swap + deposit eigen', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);

      const supplyAmount = 200001n;

      builder
        .createBatch(ETH)
        .addAction(new OdosSwapAction(odosSwap, data, 0n))
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: eigen.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new EigenSupplyAction(eigen, strategyAddress, USDC, supplyAmount));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: eigen.addressOn(ETH),
        event: eigenDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      if (logs.length === 0) {
        throw new Error('No Deposit events found. Transaction may have failed or event was not emitted.');
      }

      const { staker, strategy, shares } = logs[0].args;
      expect(staker?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(strategy?.toLowerCase()).to.be.equal(strategyAddress.toLowerCase());
      expect(shares).to.be.gt(0);
    });

    it('swap + cross-chain + deposit morpho', async () => {
      const SOURCE_CHAIN_ID = ARB;
      const DEST_CHAIN_ID = ETH;

      const onBehalf = sdk.account.addressOn(DEST_CHAIN_ID);
      const supplyAmount = 100000n;

      const builder = sdk.createBuilder();

      builder
        .createBatch(SOURCE_CHAIN_ID)
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(SOURCE_CHAIN_ID),
            value: maxUint256,
          }),
        )
        .addAction(new OdosSwapAction(odosSwap, arbData, 0n))
        .addVoucherRequest({
          tokens: [{ token: USDC, amount: supplyAmount }],
          destinationChainId: DEST_CHAIN_ID,
        });

      builder
        .createBatch(DEST_CHAIN_ID)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultEthContract.addressOn(DEST_CHAIN_ID),
            value: maxUint256,
          }),
        )
        .addAction(new MorphoSupplyAction(usdcVaultEthContract, supplyAmount, onBehalf));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(DEST_CHAIN_ID),
        event: morphoDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { sender, owner, assets, shares } = logs[0].args;
      expect(sender).to.be.equal(onBehalf);
      expect(owner).to.be.equal(onBehalf);
      expect(shares).to.be.gt(0);
      expect(assets).to.be.equal(supplyAmount);
    });
  });

  describe('WrapAndUnwrapAction', () => {
    it('wrap action', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ETH);

      const depositAmount = 1000000000000004n;

      const beforeBalance = await WETH.balanceOf(ETH, onBehalf);

      builder.createBatch(ETH).addAction(new WrapAction(weth, depositAmount));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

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
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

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
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const afterBalance = await WETH.balanceOf(ETH, onBehalf);

      expect(Number(formatUnits(afterBalance, 18))).to.be.equal(Number(formatUnits(beforeBalance, 18)));
    });
  });

  describe('OdosSwapAction in several destination batch', () => {
    const usdcVaultEth = '0xdd0f28e19C1780eb6396170735D45153D261490d';
    const ethData =
      '0x84a7f3dd02010001365084B05Fa7d5028346bD21D842eD0601bAB5b80703331b0d9286050001dac17f958d2ee523a2206206994597c13d831ec7030f424000014f493B7dE8aAC7d55F71853688b1F7C8F0243C8500016b175474e89094c44da98b954eedeac495271d0f07038d7ea4c6800000010d0142F28c7C57b041BBF834fd260600a8Ce07bc0001a0b86991c6218b36c1d19d4a2e9eb0ce3606eb48043b9a63460001D89Fee473c8866f36d448010B49C8D43d8158086000000000401030502030201000102011e006702010003040100ff000000000000000000000d0142f28c7c57b041bbf834fd260600a8ce07bc6b175474e89094c44da98b954eedeac495271d0f4f493b7de8aac7d55f71853688b1f7c8f0243c85dac17f958d2ee523a2206206994597c13d831ec700000000000000000000000000000000';
    const baseData =
      '0x83bd37f90001fde4c96c8593536e31f229ea8f37b2ada2699bb20004030f4240030f411c1999990001bF44De8fc9EEEED8615b0b3bc095CB0ddef35e0900000001D89Fee473c8866f36d448010B49C8D43d815808600000000030102030009010101020000000700000100ff0000000000000000000000000000fde4c96c8593536e31f229ea8f37b2ada2699bb2833589fcd6edb6e08f4c7c32d4f71b54bda02913000000000000000000000000000000000000000000000000';
    const arbData =
      '0x84a7f3dd0201000103222a2b261a12091bBE271e763A7E26b64E25e207033311769203870008030f42400000000307038d7ea4c680000000000a043b99d3c30001D89Fee473c8866f36d448010B49C8D43d81580860000000004010305020b0201010200000c020103040000000800000100ff00000000000000d5d1f85e65ce58a4782852f4a845b1d6ca71f1a2da10009cbd5d07dd0cecc66161fc93d7c9000da1fd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9af88d065e77c8cc2239327c5edb3a432268e583100000000000000000000000000000000';

    const usdcVaultEthContract = MultichainMorpho.createMultichainContract(multichain, [{ chainId: ETH, address: usdcVaultEth }]);

    const morphoDepositEventAbi = parseAbiItem('event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)');

    it('swap + cross-chain + deposit morpho', async () => {
      const onBehalf = sdk.account.addressOn(ETH);
      const supplyAmount = 1000000n;

      const builder = sdk.createBuilder();

      builder
        .createBatch(ARB)
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ARB),
            value: 0n,
          }),
        )
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ARB),
            value: maxUint256,
          }),
        )
        .addAction(
          new ApproveAction({
            token: DAI,
            spender: odosSwap.addressOn(ARB),
            value: 0n,
          }),
        )
        .addAction(
          new ApproveAction({
            token: DAI,
            spender: odosSwap.addressOn(ARB),
            value: maxUint256,
          }),
        )
        .addAction(new OdosSwapAction(odosSwap, arbData, 0n))
        .addAction(
          new SetVarAction({
            setVar: `bal${ARB}`,
            target: USDC,
            functionName: 'balanceOf',
            args: [account],
          }),
        )
        .addVoucherRequest({
          tokens: [{ token: USDC, amount: runtimeVar(`bal${ARB}`) }],
          destinationChainId: ETH,
        });

      builder
        .createBatch(BASE)
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(BASE),
            value: 0n,
          }),
        )
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(BASE),
            value: maxUint256,
          }),
        )
        .addAction(new OdosSwapAction(odosSwap, baseData, 0n))
        .addAction(
          new SetVarAction({
            setVar: `bal${BASE}`,
            target: USDC,
            functionName: 'balanceOf',
            args: [account],
          }),
        )
        .addVoucherRequest({
          tokens: [{ token: USDC, amount: runtimeVar(`bal${BASE}`) }],
          destinationChainId: ETH,
        });

      builder
        .createBatch(ETH)
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ETH),
            value: 0n,
          }),
        )
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(
          new ApproveAction({
            token: DAI,
            spender: odosSwap.addressOn(ETH),
            value: 0n,
          }),
        )
        .addAction(
          new ApproveAction({
            token: DAI,
            spender: odosSwap.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new OdosSwapAction(odosSwap, ethData, 0n))
        .useAllVouchers()
        .addAction(
          new SetVarAction({
            setVar: `bal${ETH}`,
            target: USDC,
            functionName: 'balanceOf',
            args: [account],
          }),
        )
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new MorphoSupplyAction(usdcVaultEthContract, runtimeVar(`bal${ETH}`), onBehalf));

      const exec = await builder.buildAndSign();
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(ETH),
        event: morphoDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { sender, owner, assets, shares } = logs[0].args;
      expect(sender).to.be.equal(onBehalf);
      expect(owner).to.be.equal(onBehalf);
      expect(shares).to.be.gt(0);
      expect(assets).to.be.toBeGreaterThanOrEqual(supplyAmount);
    });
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
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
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
      await exec.execute(({ type, index, txHash, revertReason }: ExecCallbackData) => {
        console.log(type, { txHash, userOp: undefined }, index, revertReason);
      });

      const [balanceUsdcAfter, balanceUsdtAfter] = await Promise.all([USDC.balanceOf(ARB, onBehalf), USDT.balanceOf(BASE, onBehalf)]);

      expect(Number(formatUnits(balanceUsdcBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdcAfter, 18)));
      expect(Number(formatUnits(balanceUsdtBefore, 18))).to.be.gt(Number(formatUnits(balanceUsdtAfter, 18)));
    });
  });
});
