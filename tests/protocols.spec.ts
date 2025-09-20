import { describe, beforeAll, it, expect } from 'vitest';
import { Address, createPublicClient, defineChain, http, maxUint256, parseAbiItem, PublicClient, zeroAddress } from 'viem';
import {
  ApproveAction,
  CrossChainConfig,
  CrossChainSdk,
  debugSetTokenAmount,
  MultichainClient,
  MultiChainSmartAccount,
  MultichainToken,
} from 'chain-abstraction';

import { getDeployment } from 'chain-abstraction/dist/src/deployments/DeploymentFile';
import { debugMintAndDeposit, fund } from 'chain-abstraction/dist/src/sdk/testnet';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { entryPoint08Abi, entryPoint08Address, EntryPointVersion } from 'viem/account-abstraction';
import { toSimpleSmartAccount } from 'permissionless/accounts';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

import {
  MultichainAavePool,
  MultichainEigen,
  MultichainLido,
  MultichainMorpho,
  AaveSupplyAction,
  EigenSupplyAction,
  LidoSupplyAction,
  MorphoSupplyAction,
  MultichainOdos,
  OdosSwapAction,
} from '../src';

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

// Local bundler RPCs
const urlEth = 'http://localhost:3000';
const urlArb = 'http://localhost:3001';
const urlBase = 'http://localhost:3002';
const urlOpt = 'http://localhost:3003';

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
  address: entryPoint08Address as Address,
  abi: entryPoint08Abi,
};

describe('DeFi Supply Actions', () => {
  let sdk: CrossChainSdk;
  let account: MultiChainSmartAccount;
  let clientEth: PublicClient;
  let clientArb: PublicClient;
  let clientBase: PublicClient;
  let clientOpt: PublicClient;
  let USDC: MultichainToken;
  let USDT: MultichainToken;
  let multichain: MultichainClient;

  let aavePool: MultichainAavePool;
  let eigen: MultichainEigen;
  let lido: MultichainLido;
  let odosSwap: MultichainOdos;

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

    aavePool = new MultichainAavePool(multichain);
    eigen = new MultichainEigen(multichain);
    lido = new MultichainLido(multichain);
    odosSwap = new MultichainOdos(multichain);

    const providerEOA: Address = asAddr('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');

    for (const token of [USDC, USDT]) {
      await debugMintAndDeposit(clientEth, paymasterEth, providerEOA, token, 1_000_000n);
      await debugMintAndDeposit(clientArb, paymasterArb, providerEOA, token, 1_000_000n);
      await debugMintAndDeposit(clientBase, paymasterBase, providerEOA, token, 1_000_000n);
      await debugMintAndDeposit(clientOpt, paymasterOpt, providerEOA, token, 1_000_000n);

      const accounts = await Promise.all([
        toSimpleSmartAccount({ owner, client: clientArb, entryPoint, factoryAddress: accountFactoryAddress }),
        toSimpleSmartAccount({ owner, client: clientEth, entryPoint, factoryAddress: accountFactoryAddress }),
        toSimpleSmartAccount({ owner, client: clientBase, entryPoint, factoryAddress: accountFactoryAddress }),
        toSimpleSmartAccount({ owner, client: clientOpt, entryPoint, factoryAddress: accountFactoryAddress }),
      ]);

      account = new MultiChainSmartAccount(owner, accounts);

      const config: CrossChainConfig = {
        chains: [
          { chainId: ETH, publicClient: clientEth, paymasterAddress: paymasterEth },
          { chainId: ARB, publicClient: clientArb, paymasterAddress: paymasterArb },
          { chainId: BASE, publicClient: clientBase, paymasterAddress: paymasterBase },
          { chainId: OPT, publicClient: clientOpt, paymasterAddress: paymasterOpt },
        ],
        preferredProviders: [],
        expireTimeSeconds: 3600,
      };

      sdk = new CrossChainSdk(account, config);

      // TEMP: fund the source chain account with a bit of ETH for the first op
      const ethClientWrapper = sdk.config.chains.on(ETH);
      const arbClientWrapper = sdk.config.chains.on(ARB);
      const baseClientWrapper = sdk.config.chains.on(BASE);
      const optClientWrapper = sdk.config.chains.on(OPT);
      await Promise.all([
        fund(ethClientWrapper, account.addressOn(ETH)),
        fund(arbClientWrapper, account.addressOn(ARB)),
        fund(baseClientWrapper, account.addressOn(BASE)),
        fund(optClientWrapper, account.addressOn(OPT)),
      ]);

      // Give the account some USDC notionally
      await Promise.all([
        debugSetTokenAmount(ethClientWrapper, token, account, 1000000n),
        debugSetTokenAmount(arbClientWrapper, token, account, 1000000n),
        debugSetTokenAmount(baseClientWrapper, token, account, 1000000n),
        debugSetTokenAmount(optClientWrapper, token, account, 1000000n),
      ]);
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
        .addAction(
          new AaveSupplyAction({
            pool: aavePool,
            asset: USDC,
            amount: supplyAmount,
            onBehalfOf: onBehalf,
            refCode: 0,
          }),
        );

      const exec = await builder.build();

      //TEMP: currently, the SDK adds a paymaster for all operations on the chain - except for the first one.
      // so we fund the account with some ETH
      //(our CrossChainPaymaster needs resources locked on the source chain to pay on the destination chain,
      // but first transaction is before any such lock can happen)
      // await fund(clientArb, account.addressOn(ARB));

      await sdk.account.signUserOps(exec.getUserOpsToSign());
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
        .addAction(new ApproveAction({ token: USDC, spender: aavePool.addressOn(BASE), value: maxUint256 }))
        .addAction(
          new AaveSupplyAction({
            pool: aavePool,
            asset: USDC,
            amount: supplyAmount,
            onBehalfOf: onBehalf,
            refCode: 0,
          }),
        );

      const exec = await builder.build();
      await sdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute((type, action, index, revertReason) => {
        console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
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
        .addAction(
          new MorphoSupplyAction({
            vault: usdcVaultBaseContract,
            assets: supplyAmount,
            receiver: onBehalf,
          }),
        );

      const exec = await builder.build();
      await sdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute((type, action, index, revertReason) => {
        console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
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
        .addAction(
          new MorphoSupplyAction({
            vault: usdcVaultEthContract,
            assets: supplyAmount,
            receiver: onBehalf,
          }),
        );

      const exec = await builder.build();
      await sdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute((type, action, index, revertReason) => {
        console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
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

      builder.createBatch(ETH).addAction(
        new LidoSupplyAction({
          contract: lido,
          amountWei: supplyAmount,
        }),
      );

      const exec = await builder.build();
      await sdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute((type, action, index, revertReason) => {
        console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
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
        .addAction(
          new EigenSupplyAction({
            strategyAddress,
            strategyManager: eigen,
            token: USDC,
            amount: supplyAmount,
          }),
        );

      const exec = await builder.build();
      await sdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute((type, action, index, revertReason) => {
        console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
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

  describe('OdosSwapAction', () => {
    const usdcVaultEth = '0xdd0f28e19C1780eb6396170735D45153D261490d';
    const strategyAddress = '0x752c665ae29bf52f3a162a944ae26882d03321e3';
    const data =
      '0x83bd37f90001dac17f958d2ee523a2206206994597c13d831ec70001a0b86991c6218b36c1d19d4a2e9eb0ce3606eb480203e80203e80147ae0001365084B05Fa7d5028346bD21D842eD0601bAB5b8000147B1CEC2D2370E11B049c73aB6732F03E920C71a00017194834115a80b2c86586bCcf4Af1d9B91EB249c00000000030102030044010100010201ff000000000000000000000000000000000000000047b1cec2d2370e11b049c73ab6732f03e920c71adac17f958d2ee523a2206206994597c13d831ec7000000000000000000000000000000000000000000000000';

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
        .addAction(
          new OdosSwapAction({
            router: odosSwap,
            value: 0n,
            data,
          }),
        );

      const exec = await builder.build();
      await sdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute((type, action, index, revertReason) => {
        console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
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
        .addAction(
          new OdosSwapAction({
            router: odosSwap,
            value: 0n,
            data,
          }),
        )
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: eigen.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(
          new EigenSupplyAction({
            strategyAddress,
            strategyManager: eigen,
            token: USDC,
            amount: supplyAmount,
          }),
        );

      const exec = await builder.build();
      await sdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute((type, action, index, revertReason) => {
        console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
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
      const onBehalf = sdk.account.addressOn(ETH);

      const fromTokenAddress = USDT.addressOn(ETH);
      const toTokenAddress = USDC.addressOn(ETH);

      const supplyAmount = 100000n;

      const swapBuilder = sdk.createBuilder();
      const swapBatch = swapBuilder.createBatch(ETH);

      swapBatch
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(
          new OdosSwapAction({
            router: odosSwap,
            value: 0n,
            data,
          }),
        );

      const swapExec = await swapBuilder.build();
      await sdk.account.signUserOps(swapExec.getUserOpsToSign());
      await swapExec.execute((type, action, index, revertReason) => {
        console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
      });

      const swapLogs = await clientEth.getLogs({
        address: odosSwap.addressOn(ETH),
        event: swapEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      if (swapLogs.length === 0) {
        throw new Error('No Swap events found.');
      }

      const { inputAmount, inputToken, amountOut, outputToken } = swapLogs[0].args;

      expect(swapLogs[0].args.sender?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(inputToken?.toLowerCase()).to.be.equal(fromTokenAddress.toLowerCase());
      expect(outputToken?.toLowerCase()).to.be.equal(toTokenAddress.toLowerCase());
      expect(amountOut).to.be.gt(0);
      expect(inputAmount).to.be.gt(0);

      const builder = sdk.createBuilder();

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
        .addAction(
          new MorphoSupplyAction({
            vault: usdcVaultEthContract,
            assets: supplyAmount,
            receiver: onBehalf,
          }),
        );

      const exec = await builder.build();
      await sdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute((type, action, index, revertReason) => {
        console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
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

    /* Get error
    it('swap + cross-chain + deposit morpho', async () => {
      const onBehalf = sdk.account.addressOn(ETH);
      const supplyAmount = 100000n;

      const builder = sdk.createBuilder();

      builder
        .createBatch(ETH)
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(
          new OdosSwapAction({
            router: odosSwap,
            value: 0n,
            data,
          }),
        );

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
        .addAction(
          new MorphoSupplyAction({
            vault: usdcVaultEthContract,
            assets: supplyAmount,
            receiver: onBehalf,
          }),
        );

      const exec = await builder.build();
      await sdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute((type, action, index, revertReason) => {
        console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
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
    });*/
  });
});
