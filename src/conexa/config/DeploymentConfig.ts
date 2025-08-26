import { Address } from 'viem';

// Deployment configuration extracted from deployment.json
// This provides a centralized place for all deployment addresses and URLs

export interface ChainDeployment {
  chainId: number;
  nodeUrl: string;
  bundlerUrl: string;
  paymaster: Address;
  accountFactory: Address;
  entryPoint: Address;
}

export const DEPLOYMENT_CONFIG: ChainDeployment[] = [
  {
    chainId: 1, // Ethereum Mainnet
    nodeUrl: 'http://localhost:8500',
    bundlerUrl: 'http://localhost:3000',
    paymaster: '0xcE738d2C34aa53Feb41A8CE06BB21e35D1F64F9D' as Address,
    accountFactory: '0xA778Ec8829817967caA30562dC91032f2F4e6B51' as Address,
    entryPoint: '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address
  },
  {
    chainId: 10, // Optimism
    nodeUrl: 'http://localhost:8503',
    bundlerUrl: 'http://localhost:3003',
    paymaster: '0xcE738d2C34aa53Feb41A8CE06BB21e35D1F64F9D' as Address,
    accountFactory: '0xA778Ec8829817967caA30562dC91032f2F4e6B51' as Address,
    entryPoint: '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address
  },
  {
    chainId: 8453, // Base
    nodeUrl: 'http://localhost:8502',
    bundlerUrl: 'http://localhost:3002',
    paymaster: '0xcE738d2C34aa53Feb41A8CE06BB21e35D1F64F9D' as Address,
    accountFactory: '0xA778Ec8829817967caA30562dC91032f2F4e6B51' as Address,
    entryPoint: '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address
  },
  {
    chainId: 42161, // Arbitrum
    nodeUrl: 'http://localhost:8501',
    bundlerUrl: 'http://localhost:3001',
    paymaster: '0xcE738d2C34aa53Feb41A8CE06BB21e35D1F64F9D' as Address,
    accountFactory: '0xA778Ec8829817967caA30562dC91032f2F4e6B51' as Address,
    entryPoint: '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address
  }
];

// Helper functions to get deployment data
export const getDeploymentByChainId = (chainId: number): ChainDeployment | undefined => {
  return DEPLOYMENT_CONFIG.find(deployment => deployment.chainId === chainId);
};

export const getPaymasterAddress = (chainId: number): Address => {
  const deployment = getDeploymentByChainId(chainId);
  if (!deployment) {
    throw new Error(`No deployment configuration found for chain ${chainId}`);
  }
  return deployment.paymaster;
};

export const getAccountFactoryAddress = (chainId: number): Address => {
  const deployment = getDeploymentByChainId(chainId);
  if (!deployment) {
    throw new Error(`No deployment configuration found for chain ${chainId}`);
  }
  return deployment.accountFactory;
};

export const getEntryPointAddress = (chainId: number): Address => {
  const deployment = getDeploymentByChainId(chainId);
  if (!deployment) {
    throw new Error(`No deployment configuration found for chain ${chainId}`);
  }
  return deployment.entryPoint;
};

export const getBundlerUrl = (chainId: number): string => {
  const deployment = getDeploymentByChainId(chainId);
  if (!deployment) {
    throw new Error(`No deployment configuration found for chain ${chainId}`);
  }
  return deployment.bundlerUrl;
};

export const getNodeUrl = (chainId: number): string => {
  const deployment = getDeploymentByChainId(chainId);
  if (!deployment) {
    throw new Error(`No deployment configuration found for chain ${chainId}`);
  }
  return deployment.nodeUrl;
}; 