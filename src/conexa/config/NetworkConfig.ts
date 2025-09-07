import { mainnet, arbitrum, base, optimism } from 'viem/chains';

export const SUPPORTED_CHAINS = {
  ETH: mainnet.id,
  ARB: arbitrum.id,
  BASE: base.id,
  OPTIMISM: optimism.id,
} as const;

export type SupportedChainId = typeof mainnet.id | typeof arbitrum.id | typeof base.id | typeof optimism.id;
