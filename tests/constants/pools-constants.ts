import { Address } from 'viem';
import { EntryPointVersion } from 'viem/account-abstraction';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';
import { getDeployment } from 'chain-abstraction/dist/src/deployments/DeploymentFile';
import { entryPoint08Abi } from 'viem/account-abstraction';

export const asAddr = (s: string) => s as Address;

export const deploymentFile = './deployment/deployment.json';

export const ETH = BigInt(mainnet.id);
export const ARB = BigInt(arbitrum.id);
export const BASE = BigInt(base.id);
export const OPT = BigInt(optimism.id);

export const paymasterEth: Address = getDeployment(deploymentFile, mainnet.id).paymaster;
export const paymasterArb: Address = getDeployment(deploymentFile, arbitrum.id).paymaster;
export const paymasterBase: Address = getDeployment(deploymentFile, base.id).paymaster;
export const paymasterOpt: Address = getDeployment(deploymentFile, optimism.id).paymaster;
export const accountFactoryAddress: Address = getDeployment(deploymentFile, arbitrum.id).accountFactory;

export const urlEth = getDeployment(deploymentFile, mainnet.id).nodeUrl;
export const urlArb = getDeployment(deploymentFile, arbitrum.id).nodeUrl;
export const urlBase = getDeployment(deploymentFile, base.id).nodeUrl;
export const urlOpt = getDeployment(deploymentFile, optimism.id).nodeUrl;

export const bundlerUrlEth = getDeployment(deploymentFile, mainnet.id).bundlerUrl;
export const bundlerUrlArb = getDeployment(deploymentFile, arbitrum.id).bundlerUrl;
export const bundlerUrlBase = getDeployment(deploymentFile, base.id).bundlerUrl;
export const bundlerUrlOpt = getDeployment(deploymentFile, optimism.id).bundlerUrl;

export const entryPointAddress = getDeployment(deploymentFile, optimism.id).entryPoint;

export const USDC_ADDRESSES = [
  { chainId: BigInt(mainnet.id), address: asAddr('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48') },
  { chainId: BigInt(arbitrum.id), address: asAddr('0xaf88d065e77c8cC2239327C5EDb3A432268e5831') },
  { chainId: BigInt(base.id), address: asAddr('0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913') },
  { chainId: BigInt(optimism.id), address: asAddr('0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85') },
];

export const USDT_ADDRESSES = [
  { chainId: BigInt(mainnet.id), address: asAddr('0xdac17f958d2ee523a2206206994597c13d831ec7') },
  { chainId: BigInt(arbitrum.id), address: asAddr('0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9') },
  { chainId: BigInt(base.id), address: asAddr('0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2') },
  { chainId: BigInt(optimism.id), address: asAddr('0x94b008aa00579c1307b0ef2c499ad98a8ce58e58') },
];

export const entryPoint = {
  version: '0.8' as EntryPointVersion,
  address: entryPointAddress as Address,
  abi: entryPoint08Abi,
};

export const ethLocal = {
  ...mainnet,
  rpcUrls: { public: { http: [urlEth] }, default: { http: [urlEth] } },
};

export const arbLocal = {
  ...arbitrum,
  rpcUrls: { public: { http: [urlArb] }, default: { http: [urlArb] } },
};

export const baseLocal = {
  ...base,
  rpcUrls: { public: { http: [urlBase] }, default: { http: [urlBase] } },
};

export const optLocal = {
  ...optimism,
  rpcUrls: { public: { http: [urlOpt] }, default: { http: [urlOpt] } },
};

export const crossChainConfig = {
  preferredProviders: [],
  expireTimeSeconds: 3600,
  execTimeoutSeconds: 100,
};

export const FUNDING_AMOUNT_ETH = 1000000000000000000n; // 1 ETH
export const FUNDING_AMOUNT_TOKENS = 100000000n;

export const chainConfigs = [
  { chainId: ETH, paymasterAddress: paymasterEth, bundlerUrl: bundlerUrlEth },
  { chainId: ARB, paymasterAddress: paymasterArb, bundlerUrl: bundlerUrlArb },
  { chainId: BASE, paymasterAddress: paymasterBase, bundlerUrl: bundlerUrlBase },
  { chainId: OPT, paymasterAddress: paymasterOpt, bundlerUrl: bundlerUrlOpt },
];
