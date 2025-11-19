import { createPublicClient, defineChain, http, PublicClient } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { toSimpleSmartAccount } from 'permissionless/accounts';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';
import { CrossChainConfig, CrossChainSdk, debugSetTokenAmount, MultichainClient, MultiChainSmartAccount, MultichainToken } from 'chain-abstraction';
import { fund } from 'chain-abstraction/dist/src/sdk/testnet';

import { MultichainUniswapFactory, MultichainUniswapRouter } from '../../src';
import {
  CHAIN_IDS,
  TOKEN_ADDRESSES,
  getPaymasterAddresses,
  getNodeUrls,
  getBundlerUrls,
  getAccountFactoryAddress,
  getEntryPointConfig,
  TEST_AMOUNTS,
  TEST_CONFIG,
} from './test-config';

export interface TestEnvironment {
  sdk: CrossChainSdk;
  account: MultiChainSmartAccount;
  clients: {
    eth: PublicClient;
    arb: PublicClient;
    base: PublicClient;
    opt: PublicClient;
  };
  multichain: MultichainClient;
  tokens: {
    USDC: MultichainToken;
    USDT: MultichainToken;
  };
  uniswap: {
    factory: MultichainUniswapFactory;
    router: MultichainUniswapRouter;
  };
}

export async function setupTestEnvironment(): Promise<TestEnvironment> {
  const owner = privateKeyToAccount(generatePrivateKey());
  const nodeUrls = getNodeUrls();
  const entryPointConfig = getEntryPointConfig();
  const accountFactoryAddress = getAccountFactoryAddress();

  // Create local chain configurations
  const chains = {
    ethLocal: defineChain({
      ...mainnet,
      rpcUrls: { public: { http: [nodeUrls.eth] }, default: { http: [nodeUrls.eth] } },
    }),
    arbLocal: defineChain({
      ...arbitrum,
      rpcUrls: { public: { http: [nodeUrls.arb] }, default: { http: [nodeUrls.arb] } },
    }),
    baseLocal: defineChain({
      ...base,
      rpcUrls: { public: { http: [nodeUrls.base] }, default: { http: [nodeUrls.base] } },
    }),
    optLocal: defineChain({
      ...optimism,
      rpcUrls: { public: { http: [nodeUrls.opt] }, default: { http: [nodeUrls.opt] } },
    }),
  };

  // Create public clients
  const clients = {
    eth: createPublicClient({ chain: chains.ethLocal, transport: http(nodeUrls.eth) }) as PublicClient,
    arb: createPublicClient({ chain: chains.arbLocal, transport: http(nodeUrls.arb) }) as PublicClient,
    base: createPublicClient({ chain: chains.baseLocal, transport: http(nodeUrls.base) }) as PublicClient,
    opt: createPublicClient({ chain: chains.optLocal, transport: http(nodeUrls.opt) }) as PublicClient,
  };

  // Create multichain client and tokens
  const multichain = new MultichainClient([clients.eth, clients.arb, clients.base, clients.opt]);

  const tokens = {
    USDC: new MultichainToken(multichain, TOKEN_ADDRESSES.USDC),
    USDT: new MultichainToken(multichain, TOKEN_ADDRESSES.USDT),
  };

  const uniswap = {
    factory: new MultichainUniswapFactory(multichain),
    router: new MultichainUniswapRouter(multichain),
  };

  // Create smart accounts
  const accounts = await Promise.all([
    toSimpleSmartAccount({ owner, client: clients.arb, entryPoint: entryPointConfig, factoryAddress: accountFactoryAddress }),
    toSimpleSmartAccount({ owner, client: clients.eth, entryPoint: entryPointConfig, factoryAddress: accountFactoryAddress }),
    toSimpleSmartAccount({ owner, client: clients.base, entryPoint: entryPointConfig, factoryAddress: accountFactoryAddress }),
    toSimpleSmartAccount({ owner, client: clients.opt, entryPoint: entryPointConfig, factoryAddress: accountFactoryAddress }),
  ]);

  const account = new MultiChainSmartAccount(owner, accounts);

  // Create cross-chain configuration
  const paymasters = getPaymasterAddresses();
  const bundlerUrls = getBundlerUrls();

  const config: CrossChainConfig = {
    chains: [
      { chainId: CHAIN_IDS.ETH, publicClient: clients.eth, paymasterAddress: paymasters.eth, bundlerUrl: bundlerUrls.eth },
      { chainId: CHAIN_IDS.ARB, publicClient: clients.arb, paymasterAddress: paymasters.arb, bundlerUrl: bundlerUrls.arb },
      { chainId: CHAIN_IDS.BASE, publicClient: clients.base, paymasterAddress: paymasters.base, bundlerUrl: bundlerUrls.base },
      { chainId: CHAIN_IDS.OPT, publicClient: clients.opt, paymasterAddress: paymasters.opt, bundlerUrl: bundlerUrls.opt },
    ],
    preferredProviders: [],
    expireTimeSeconds: TEST_CONFIG.EXPIRE_TIME_SECONDS,
    execTimeoutSeconds: TEST_CONFIG.EXEC_TIMEOUT_SECONDS,
  };

  const sdk = new CrossChainSdk(account, config);

  // Fund accounts
  await fundAccounts(sdk, account);
  await fundTokens(sdk, account, tokens);

  return {
    sdk,
    account,
    clients,
    multichain,
    tokens,
    uniswap,
  };
}

async function fundAccounts(sdk: CrossChainSdk, account: MultiChainSmartAccount): Promise<void> {
  const clientWrappers = [
    sdk.config.chains.on(CHAIN_IDS.ETH),
    sdk.config.chains.on(CHAIN_IDS.ARB),
    sdk.config.chains.on(CHAIN_IDS.BASE),
    sdk.config.chains.on(CHAIN_IDS.OPT),
  ];

  const addresses = [account.addressOn(CHAIN_IDS.ETH), account.addressOn(CHAIN_IDS.ARB), account.addressOn(CHAIN_IDS.BASE), account.addressOn(CHAIN_IDS.OPT)];

  await Promise.all(clientWrappers.map((wrapper, index) => fund(wrapper, addresses[index], TEST_AMOUNTS.FUNDING_ETH)));
}

async function fundTokens(sdk: CrossChainSdk, account: MultiChainSmartAccount, tokens: { USDC: MultichainToken; USDT: MultichainToken }): Promise<void> {
  const clientWrappers = [
    sdk.config.chains.on(CHAIN_IDS.ETH),
    sdk.config.chains.on(CHAIN_IDS.ARB),
    sdk.config.chains.on(CHAIN_IDS.BASE),
    sdk.config.chains.on(CHAIN_IDS.OPT),
  ];

  for (const token of Object.values(tokens)) {
    await Promise.all(clientWrappers.map((wrapper) => debugSetTokenAmount(wrapper, token, account, TEST_AMOUNTS.TOKEN_FUNDING)));
  }
}

export function createDeadline(minutes: number = TEST_CONFIG.DEADLINE_MINUTES): bigint {
  return BigInt(Math.floor(Date.now() / 1000) + 60 * minutes);
}
