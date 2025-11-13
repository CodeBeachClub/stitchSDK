import { describe, beforeAll, it, expect } from 'vitest';
import { Address, createPublicClient, defineChain, http, maxUint256, parseAbiItem, PublicClient } from 'viem';
import {
  ApproveAction,
  CallbackType,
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

import path from 'path';

import { getDeployment } from 'chain-abstraction/dist/src/deployments/DeploymentFile';
import { fund } from 'chain-abstraction/dist/src/sdk/testnet';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { entryPoint08Abi, EntryPointVersion } from 'viem/account-abstraction';
import { toSimpleSmartAccount } from 'permissionless/accounts';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

import { MultichainMorpho, MorphoSupplyAction, OdosSwapAction, MultichainOdos, MultichainPendle, PendleSupplyAction } from '../../src';

const asAddr = (s: string) => s as Address;

// Deployment (produced by docker compose)
const deploymentFile = path.resolve('node_modules/chain-abstraction/docker/deployment/deployment.json');

const ETH = BigInt(mainnet.id);
const ARB = BigInt(arbitrum.id);
const OPT = BigInt(optimism.id);

const paymasterEth: Address = getDeployment(deploymentFile, mainnet.id).paymaster;
const paymasterArb: Address = getDeployment(deploymentFile, arbitrum.id).paymaster;
const paymasterOpt: Address = getDeployment(deploymentFile, optimism.id).paymaster;
const accountFactoryAddress: Address = getDeployment(deploymentFile, arbitrum.id).accountFactory;

// Local RPCs & Bundlers
const urlEth = getDeployment(deploymentFile, mainnet.id).nodeUrl;
const urlArb = getDeployment(deploymentFile, arbitrum.id).nodeUrl;
const urlOpt = getDeployment(deploymentFile, optimism.id).nodeUrl;

const bundlerUrlEth = getDeployment(deploymentFile, mainnet.id).bundlerUrl;
const bundlerUrlArb = getDeployment(deploymentFile, arbitrum.id).bundlerUrl;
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
  let clientOpt: PublicClient;
  let multichain: MultichainClient;

  let odosSwap: MultichainOdos;
  let pendle: MultichainPendle;

  let USDC: MultichainToken;
  let USDT: MultichainToken;
  let WST_ETH: MultichainToken;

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
    const optLocal = defineChain({
      ...optimism,
      rpcUrls: { public: { http: [urlOpt] }, default: { http: [urlOpt] } },
    });

    clientEth = createPublicClient({ chain: ethLocal, transport: http(urlEth) }) as any;
    clientArb = createPublicClient({ chain: arbLocal, transport: http(urlArb) }) as any;
    clientOpt = createPublicClient({ chain: optLocal, transport: http(urlOpt) }) as any;

    multichain = new MultichainClient([clientEth, clientArb, clientOpt]);

    USDC = new MultichainToken(multichain, USDC_ADDRESSES);
    USDT = new MultichainToken(multichain, USDT_ADDRESSES);
    WST_ETH = new MultichainToken(multichain, WST_ETH_ADDRESSES);

    odosSwap = new MultichainOdos(multichain);
    pendle = new MultichainPendle(multichain);

    const config: CrossChainConfig = {
      chains: [
        { chainId: ETH, publicClient: clientEth, paymasterAddress: paymasterEth, bundlerUrl: bundlerUrlEth },
        { chainId: ARB, publicClient: clientArb, paymasterAddress: paymasterArb, bundlerUrl: bundlerUrlArb },
        { chainId: OPT, publicClient: clientOpt, paymasterAddress: paymasterOpt, bundlerUrl: bundlerUrlOpt },
      ],
      preferredProviders: [],
      expireTimeSeconds: 3600,
      execTimeoutSeconds: 100,
    };

    const accounts = await Promise.all([
      toSimpleSmartAccount({ owner, client: clientArb, entryPoint, factoryAddress: accountFactoryAddress }),
      toSimpleSmartAccount({ owner, client: clientEth, entryPoint, factoryAddress: accountFactoryAddress }),
      toSimpleSmartAccount({ owner, client: clientOpt, entryPoint, factoryAddress: accountFactoryAddress }),
    ]);

    account = new MultiChainSmartAccount(owner, accounts);

    sdk = new CrossChainSdk(account, config);
  });

  describe('Big amounts', () => {
    const providerEOA: Address = asAddr('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');

    const usdcVaultEth = '0xdd0f28e19C1780eb6396170735D45153D261490d';
    const arbMarketAddress = '0xf78452e0f5c0b95fc5dc8353b8cd1e06e53fa25b';

    const swapDataArb =
      '0x83bd37f90008000a039896800398ab6d00c49b000103222a2b261a12091bBE271e763A7E26b64E25e200014396723133fF5E977DEb7e8014399dcD3A5730400001e2090b10833c946798cC74CBB7665320Ef7610080000000003010203004e0101000102007ffffff0ff000000000000000000000000000000004396723133ff5e977deb7e8014399dcd3a573040fd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9000000000000000000000000000000000000000000000000';
    const swapDataOpt =
      '0x83bd37f9000000010b2c639c533813f4aa9d7837caf62653d097ff85087ce66c50e28400000507f8c60fd90147ae0001B8fc6Bf89E16e66b5FA9aA44b8393a588Cf1e77c00000001e2090b10833c946798cC74CBB7665320Ef761008000000000301020300060101021100010102ff00000000000000000000000000000000000042000000000000000000000000000000000000060b2c639c533813f4aa9d7837caf62653d097ff85000000000000000000000000000000000000000000000000';

    const usdcVaultEthContract = MultichainMorpho.createMultichainContract(multichain, [{ chainId: ETH, address: usdcVaultEth }]);

    const morphoDepositEventAbi = parseAbiItem('event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)');
    const pendleDepositEventAbi = parseAbiItem(
      'event AddLiquiditySingleToken(address indexed caller, address indexed market, address indexed token, address receiver, uint256 netTokenIn, uint256 netLpOut, uint256 netSyInterm)',
    );

    it('swap with large amount -> cross-chain -> deposit Morpho', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = sdk.account.addressOn(ARB);
      const swapWallet = '0xe2090b10833c946798cC74CBB7665320Ef761008'; //wallet in swap data

      const ethAmount = 9000000000000000000n;

      await Promise.all([fund(clientEth, onBehalf), fund(clientArb, onBehalf), fund(clientOpt, onBehalf, ethAmount), fund(clientOpt, swapWallet, ethAmount)]);

      await debugSetTokenAmount(clientArb, USDT, onBehalf, 100000000n);

      builder
        .createBatch(OPT)
        .addAction(new OdosSwapAction(odosSwap, swapDataOpt, ethAmount))
        .addAction(
          new SetVarAction({
            setVar: `bal${OPT}`,
            target: USDC,
            functionName: 'balanceOf',
            args: [account],
          }),
        )
        .addVoucherRequest({
          tokens: [{ token: USDC, amount: runtimeVar(`bal${OPT}`) }],
          destinationChainId: ETH,
        });

      builder
        .createBatch(ARB)
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ARB),
            value: maxUint256,
          }),
        )
        .addAction(new OdosSwapAction(odosSwap, swapDataArb, 0n))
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
        .createBatch(ETH)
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
            value: 0n,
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
      await new Promise<void>((resolve, reject) => {
        exec
          .execute(async ({ type, index, txHash, revertReason }: ExecCallbackData) => {
            console.log(type, { txHash, userOp: undefined }, index, revertReason);

            if (type === CallbackType.Failed) {
              const msg = `UserOp failed at index ${index} : ${revertReason || 'Unknown'}`;
              console.error(msg);
              reject(new Error(msg));
            }
          })
          .then(resolve)
          .catch(reject);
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
      expect(assets).to.be.gt(0);
    });

    it('destination chain: has insufficient input -> resolved by voucher -> deposit Pendle', async () => {
      const builder = sdk.createBuilder();

      const voucherAmount = 7000000000000000000n;
      const supplyAmount = 14000000000000000000n;

      await Promise.all([
        debugSetTokenAmount(clientEth, WST_ETH, account.addressOn(ETH), 10000000000000000000n),
        debugSetTokenAmount(clientOpt, WST_ETH, account.addressOn(OPT), 10000000000000000000n),

        debugSetTokenAmount(clientArb, WST_ETH, paymasterArb, 100000000000000000000n),
        debugSetTokenAmount(clientArb, WST_ETH, providerEOA, 100000000000000000000n),
      ]);

      const balanceBeforeArbPms = await WST_ETH.balanceOf(ARB, paymasterArb);

      console.log({ balanceBeforeArbPms });

      builder.createBatch(ETH).addVoucherRequest({
        tokens: [{ token: WST_ETH, amount: voucherAmount }],
        destinationChainId: ARB,
      });

      builder.createBatch(OPT).addVoucherRequest({
        tokens: [{ token: WST_ETH, amount: voucherAmount }],
        destinationChainId: ARB,
      });

      const onBehalf = sdk.account.addressOn(ARB);

      builder
        .createBatch(ARB)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: WST_ETH,
            spender: pendle.addressOn(ARB),
            value: maxUint256,
          }),
        )
        .addAction(new PendleSupplyAction(pendle, arbMarketAddress, WST_ETH, supplyAmount, onBehalf, 0n));

      const exec = await builder.buildAndSign();
      await new Promise<void>((resolve, reject) => {
        exec
          .execute(async ({ type, index, txHash, revertReason }: ExecCallbackData) => {
            console.log(type, { txHash, userOp: undefined }, index, revertReason);

            if (type === CallbackType.Failed) {
              const msg = `UserOp failed at index ${index} : ${revertReason || 'Unknown'}`;
              console.error(msg);
              reject(new Error(msg));
            }
          })
          .then(resolve)
          .catch(reject);
      });

      const balanceAfterArbPms = await WST_ETH.balanceOf(ARB, paymasterEth);

      console.log({ balanceAfterArbPms });

      const logs = await clientArb.getLogs({
        address: pendle.addressOn(ARB),
        event: pendleDepositEventAbi,
        fromBlock: BigInt(await clientArb.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { caller, market, netLpOut, netSyInterm, netTokenIn, receiver, token } = logs[0].args;

      expect(caller?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(receiver?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(market?.toLowerCase()).to.be.equal(arbMarketAddress.toLowerCase());
      expect(token?.toLowerCase()).to.be.equal(WST_ETH.addressOn(ARB).toLowerCase());
      expect(netTokenIn).to.be.equal(supplyAmount);
      expect(netSyInterm).to.be.equal(supplyAmount);
      expect(netLpOut).to.be.gt(0);
    });
  });
});
