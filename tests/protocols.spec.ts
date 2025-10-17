import { describe, beforeAll, it, expect } from 'vitest';
import { Address, createPublicClient, defineChain, http, maxUint256, parseAbiItem, PublicClient } from 'viem';
import {
  ApproveAction,
  CrossChainConfig,
  CrossChainSdk,
  debugSetTokenAmount,
  MultichainClient,
  MultiChainSmartAccount,
  MultichainToken,
  runtimeVar,
  SetVarAction,
} from 'chain-abstraction';

import { getDeployment } from 'chain-abstraction/dist/src/deployments/DeploymentFile';
import { debugMintAndDeposit, fund } from 'chain-abstraction/dist/src/sdk/testnet';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { entryPoint08Abi, entryPoint08Address, EntryPointVersion } from 'viem/account-abstraction';
import { toSimpleSmartAccount } from 'permissionless/accounts';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

import {
  MultichainAavePool,
  MultichainBeefy,
  MultichainEigen,
  MultichainLido,
  MultichainMorpho,
  MultichainOdos,
  MultichainPendle,
  MorphoSupplyAction,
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
  let multichain: MultichainClient;

  let USDC: MultichainToken;
  let USDT: MultichainToken;

  let aavePool: MultichainAavePool;
  let beefy: MultichainBeefy;
  let eigen: MultichainEigen;
  let lido: MultichainLido;
  let pendle: MultichainPendle;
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
    beefy = new MultichainBeefy(multichain);
    eigen = new MultichainEigen(multichain);
    lido = new MultichainLido(multichain);
    pendle = new MultichainPendle(multichain);
    odosSwap = new MultichainOdos(multichain);

    const providerEOA: Address = asAddr('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');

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
      fund(ethClientWrapper, account.addressOn(ETH)),
      fund(arbClientWrapper, account.addressOn(ARB)),
      fund(baseClientWrapper, account.addressOn(BASE)),
      fund(optClientWrapper, account.addressOn(OPT)),
    ]);

    for (const token of [USDC, USDT]) {
      await debugMintAndDeposit(clientEth, paymasterEth, providerEOA, token, 100000000n);
      await debugMintAndDeposit(clientArb, paymasterArb, providerEOA, token, 100000000n);
      await debugMintAndDeposit(clientBase, paymasterBase, providerEOA, token, 100000000n);
      await debugMintAndDeposit(clientOpt, paymasterOpt, providerEOA, token, 100000000n);

      // Give the account some USDC notionally
      await Promise.all([
        debugSetTokenAmount(ethClientWrapper, token, account, 100000000n),
        debugSetTokenAmount(arbClientWrapper, token, account, 100000000n),
        debugSetTokenAmount(baseClientWrapper, token, account, 100000000n),
        debugSetTokenAmount(optClientWrapper, token, account, 100000000n),
      ]);
    }
  });

  describe('OdosSwapAction', () => {
    const usdcVaultEth = '0xdd0f28e19C1780eb6396170735D45153D261490d';

    const data =
      '0x83bd37f90008000a030f4240030f44b000c49b000103222a2b261a12091bBE271e763A7E26b64E25e20000000147E2D28169738039755586743E2dfCF3bd643f860000000004010205005301010102030400ff0000000000000000000000000000000000000044ee740a0f80d904df15db2384e0be57985f209afd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9af88d065e77c8cc2239327c5edb3a432268e5831a6d12574efb239fc1d2099732bd8b5dc6306897f00000000000000000000000000000000';

    const usdcVaultEthContract = MultichainMorpho.createMultichainContract(multichain, [{ chainId: ETH, address: usdcVaultEth }]);
    const morphoDepositEventAbi = parseAbiItem('event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)');

    it('swap => cross-chain => deposit morpho', async () => {
      const onBehalf = sdk.account.addressOn(ETH);
      const supplyAmount = 1000000n;
      const builder = sdk.createBuilder();

      builder
        .createBatch(ARB)
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ARB),
            value: maxUint256,
          }),
        )
        .addAction(new OdosSwapAction(odosSwap, data, 0n))
        .addVoucherRequest({
          tokens: [{ token: USDC, amount: supplyAmount }],
          destinationChainId: ETH,
        });

      builder
        .createBatch(ETH)
        .useAllVouchers() // If to remove adding the voucher and useAllVouchers, the test will pass without any errors
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new MorphoSupplyAction(usdcVaultEthContract, supplyAmount, onBehalf));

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

  describe('Action fee mechanism', () => {
    const ousdVaultEth = '0xe75d77b1865ae93c7eaa3040b038d7aa7bc02f70';

    it('does not charge fee for ApproveToken action', async () => {
      const builder = sdk.createBuilder();

      builder.createBatch(ETH).addAction(
        new ApproveAction({
          token: USDC,
          spender: ousdVaultEth,
          value: maxUint256,
        }),
      );

      const balanceBefore = await clientEth.getBalance({ address: sdk.account.addressOn(ETH) });

      const exec = await builder.build();
      await sdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute((type, action, index, revertReason) => {
        console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
      });

      const balanceAfter = await clientEth.getBalance({ address: sdk.account.addressOn(ETH) });

      expect(balanceAfter).to.be.equal(balanceBefore);
    });
  });
});
