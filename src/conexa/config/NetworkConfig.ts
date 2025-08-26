import { Address } from 'viem';
import { mainnet, arbitrum, base, optimism } from 'viem/chains';
import { 
  getPaymasterAddress, 
  getAccountFactoryAddress, 
  getBundlerUrl 
} from './DeploymentConfig';

export const SUPPORTED_CHAINS = {
  ETH: mainnet.id,
  ARB: arbitrum.id,
  BASE: base.id,
  OPTIMISM: optimism.id,
} as const;

export type SupportedChainId = typeof mainnet.id | typeof arbitrum.id | typeof base.id | typeof optimism.id;

export const PAYMASTER_ADDRESSES: Record<SupportedChainId, Address> = {
  [mainnet.id]: getPaymasterAddress(mainnet.id),
  [arbitrum.id]: getPaymasterAddress(arbitrum.id),
  [base.id]: getPaymasterAddress(base.id),
  [optimism.id]: getPaymasterAddress(optimism.id),
} as const;

export const ACCOUNT_FACTORY_ADDRESS = getAccountFactoryAddress(arbitrum.id);

export const BUNDLER_URLS: Record<SupportedChainId, string> = {
  [mainnet.id]: getBundlerUrl(mainnet.id),
  [arbitrum.id]: getBundlerUrl(arbitrum.id),
  [base.id]: getBundlerUrl(base.id),
  [optimism.id]: getBundlerUrl(optimism.id),
} as const;
