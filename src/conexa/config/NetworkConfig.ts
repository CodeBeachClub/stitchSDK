import { Address } from 'viem';
import { mainnet, arbitrum, base, optimism } from 'viem/chains';
import { getDeployment } from 'chain-abstraction/dist/src/deployments/DeploymentFile';

export const SUPPORTED_CHAINS = {
  ETH: mainnet.id,
  ARB: arbitrum.id,
  BASE: base.id,
  OPTIMISM: optimism.id,
} as const;

export type SupportedChainId = typeof mainnet.id | typeof arbitrum.id | typeof base.id | typeof optimism.id;

// Try different possible paths for deployment file
const findDeploymentFile = () => {
  const possiblePaths = [
    './deployment/deployment.json',
    '../deployment/deployment.json',
    '../../deployment/deployment.json',
    './src/deployment/deployment.json'
  ];
  
  // For now, return the most likely path
  // In production, you might want to check if file exists
  return possiblePaths[0];
};

export const DEPLOYMENT_FILE = findDeploymentFile();

export const PAYMASTER_ADDRESSES: Record<SupportedChainId, Address> = {
  [mainnet.id]: getDeployment(DEPLOYMENT_FILE, mainnet.id).paymaster,
  [arbitrum.id]: getDeployment(DEPLOYMENT_FILE, arbitrum.id).paymaster,
  [base.id]: getDeployment(DEPLOYMENT_FILE, base.id).paymaster,
  [optimism.id]: getDeployment(DEPLOYMENT_FILE, optimism.id).paymaster,
} as const;

export const ACCOUNT_FACTORY_ADDRESS = getDeployment(DEPLOYMENT_FILE, arbitrum.id).accountFactory;

export const BUNDLER_URLS: Record<SupportedChainId, string> = {
  [mainnet.id]: 'http://localhost:3000',
  [arbitrum.id]: 'http://localhost:3001',
  [base.id]: 'http://localhost:3002',
  [optimism.id]: 'http://localhost:3003',
} as const;
