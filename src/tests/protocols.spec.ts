import { describe, beforeAll, it } from 'vitest';
import { Address, createPublicClient, defineChain, http, PublicClient } from 'viem';
import {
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
import { AavePool, AaveSupplyAction } from '../protocols';

const asAddr = (s: string) => s as Address;

// Deployment (produced by docker compose)
const deploymentFile = './deployment/deployment.json';

// Chain IDs
const ARB = BigInt(arbitrum.id);
const BASE = BigInt(base.id);

const paymasterArb: Address = getDeployment(deploymentFile, arbitrum.id).paymaster;
const paymasterBase: Address = getDeployment(deploymentFile, base.id).paymaster;
const accountFactoryAddress: Address = getDeployment(deploymentFile, arbitrum.id).accountFactory;

// Local bundler RPCs
const urlArb = 'http://localhost:3001';
const urlBase = 'http://localhost:3002';

const USDC_ADDRESSES: Array<[bigint, Address]> = [
  [BigInt(mainnet.id), asAddr('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')],
  [BigInt(arbitrum.id), asAddr('0xaf88d065e77c8cC2239327C5EDb3A432268e5831')],
  [BigInt(base.id), asAddr('0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913')],
  [BigInt(optimism.id), asAddr('0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85')],
];

const entryPoint = {
  version: '0.8' as EntryPointVersion,
  address: entryPoint08Address as Address,
  abi: entryPoint08Abi,
};

describe('DeFi Supply Actions', () => {
  let sdk: CrossChainSdk;
  let account: MultiChainSmartAccount;
  let clientArb: PublicClient;
  let clientBase: PublicClient;
  let USDC: MultichainToken;

  let aavePool: AavePool;

  beforeAll(async () => {
    const owner = privateKeyToAccount(generatePrivateKey());

    const arbLocal = defineChain({
      ...arbitrum,
      rpcUrls: { public: { http: [urlArb] }, default: { http: [urlArb] } },
    });
    const baseLocal = defineChain({
      ...base,
      rpcUrls: { public: { http: [urlBase] }, default: { http: [urlBase] } },
    });

    clientArb = createPublicClient({ chain: arbLocal, transport: http(urlArb) }) as any;
    clientBase = createPublicClient({ chain: baseLocal, transport: http(urlBase) }) as any;

    const multichain = new MultichainClient([clientArb, clientBase]);

    USDC = new MultichainToken(multichain, USDC_ADDRESSES);

    aavePool = new AavePool(multichain);

    const providerEOA: Address = asAddr('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');
    await debugMintAndDeposit(clientArb, paymasterArb, providerEOA, USDC, 1_000_000n);
    await debugMintAndDeposit(clientBase, paymasterBase, providerEOA, USDC, 1_000_000n);

    account = new MultiChainSmartAccount(owner);
    account.addAccounts([
      await toSimpleSmartAccount({ owner, client: clientArb, entryPoint, factoryAddress: accountFactoryAddress }),
    ]);
    account.addAccounts([
      await toSimpleSmartAccount({ owner, client: clientBase, entryPoint, factoryAddress: accountFactoryAddress }),
    ]);

    const config: CrossChainConfig = {
      chains: [
        { chainId: ARB, publicClient: clientArb, paymasterAddress: paymasterArb },
        { chainId: BASE, publicClient: clientBase, paymasterAddress: paymasterBase },
      ],
      preferredProviders: [],
      expireTimeSeconds: 3600,
    };

    sdk = new CrossChainSdk(account, config);

    // TEMP: fund the source chain account with a bit of ETH for the first op
    const arbClientWrapper = sdk.config.chains.on(ARB);
    await fund(arbClientWrapper, account.addressOn(ARB));

    // Give the account some USDC notionally
    await debugSetTokenAmount(arbClientWrapper, USDC, account, 150n);
  });

  it('AaveSupplyAction', async () => {
    const builder = sdk.createBuilder();

    builder.createBatch(ARB).addVoucherRequest({
      tokens: [{ token: USDC, amount: 100n }],
      destinationChainId: BASE,
    });

    const onBehalf = sdk.account.addressOn(BASE);
    builder.createBatch(BASE).useAllVouchers();
    // .addAction(
    //   new AaveSupplyAction({
    //     pool: aavePool,
    //     asset: USDC,
    //     amount: 100n,
    //     onBehalfOf: onBehalf,
    //     refCode: 0,
    //   }),
    // );

    console.log('== create executor');
    const exec = await builder.build();

    //TEMP: currently, the SDK adds a paymaster for all operations on the chain - except for the first one.
    // so we fund the account with some ETH
    //(our CrossChainPaymaster needs resources locked on the source chain to pay on the destination chain,
    // but first transaction is before any such lock can happen)
    await fund(clientArb, account.addressOn(ARB));

    await sdk.account.signUserOps(exec.getUserOpsToSign());

    console.log('== execute batch');
    await exec.execute((type, action, index, revertReason) => {
      console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
    });
  });
});
