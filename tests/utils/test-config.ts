import { Address } from 'viem';
import { EntryPointVersion } from 'viem/account-abstraction';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';
import { getDeployment } from 'chain-abstraction/dist/src/deployments/DeploymentFile';
import { entryPoint08Abi } from 'viem/account-abstraction';

export const asAddr = (s: string) => s as Address;

// Deployment configuration
export const DEPLOYMENT_FILE = './deployment/deployment.json';

// Chain IDs
export const CHAIN_IDS = {
  ETH: BigInt(mainnet.id),
  ARB: BigInt(arbitrum.id),
  BASE: BigInt(base.id),
  OPT: BigInt(optimism.id),
} as const;

// Token addresses
export const TOKEN_ADDRESSES = {
  USDC: [
    { chainId: CHAIN_IDS.ETH, address: asAddr('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48') },
    { chainId: CHAIN_IDS.ARB, address: asAddr('0xaf88d065e77c8cC2239327C5EDb3A432268e5831') },
    { chainId: CHAIN_IDS.BASE, address: asAddr('0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913') },
    { chainId: CHAIN_IDS.OPT, address: asAddr('0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85') },
  ],
  USDT: [
    { chainId: CHAIN_IDS.ETH, address: asAddr('0xdac17f958d2ee523a2206206994597c13d831ec7') },
    { chainId: CHAIN_IDS.ARB, address: asAddr('0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9') },
    { chainId: CHAIN_IDS.BASE, address: asAddr('0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2') },
    { chainId: CHAIN_IDS.OPT, address: asAddr('0x94b008aa00579c1307b0ef2c499ad98a8ce58e58') },
  ],
} as const;

// Deployment addresses and URLs
export const getPaymasterAddresses = () => ({
  eth: getDeployment(DEPLOYMENT_FILE, mainnet.id).paymaster as Address,
  arb: getDeployment(DEPLOYMENT_FILE, arbitrum.id).paymaster as Address,
  base: getDeployment(DEPLOYMENT_FILE, base.id).paymaster as Address,
  opt: getDeployment(DEPLOYMENT_FILE, optimism.id).paymaster as Address,
});

export const getNodeUrls = () => ({
  eth: getDeployment(DEPLOYMENT_FILE, mainnet.id).nodeUrl,
  arb: getDeployment(DEPLOYMENT_FILE, arbitrum.id).nodeUrl,
  base: getDeployment(DEPLOYMENT_FILE, base.id).nodeUrl,
  opt: getDeployment(DEPLOYMENT_FILE, optimism.id).nodeUrl,
});

export const getBundlerUrls = () => ({
  eth: getDeployment(DEPLOYMENT_FILE, mainnet.id).bundlerUrl,
  arb: getDeployment(DEPLOYMENT_FILE, arbitrum.id).bundlerUrl,
  base: getDeployment(DEPLOYMENT_FILE, base.id).bundlerUrl,
  opt: getDeployment(DEPLOYMENT_FILE, optimism.id).bundlerUrl,
});

export const getAccountFactoryAddress = () => getDeployment(DEPLOYMENT_FILE, arbitrum.id).accountFactory as Address;

export const getEntryPointAddress = () => getDeployment(DEPLOYMENT_FILE, optimism.id).entryPoint as Address;

export const getEntryPointConfig = () => ({
  version: '0.8' as EntryPointVersion,
  address: getEntryPointAddress(),
  abi: entryPoint08Abi,
});

// Test constants
export const TEST_AMOUNTS = {
  FUNDING_ETH: 1000000000000000000n, // 1 ETH
  TOKEN_FUNDING: 100000000n,
  LIQUIDITY_A_DESIRED: 200000n,
  LIQUIDITY_B_DESIRED: 100000n,
  CROSS_CHAIN_A_DESIRED: 400000n,
  CROSS_CHAIN_B_DESIRED: 300000n,
} as const;

export const TEST_CONFIG = {
  DEADLINE_MINUTES: 5,
  EXPIRE_TIME_SECONDS: 3600,
  EXEC_TIMEOUT_SECONDS: 100,
} as const;
