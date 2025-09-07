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