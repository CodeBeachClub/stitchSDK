import { mainnet, arbitrum, base, optimism } from 'viem/chains';

export enum ChainIds {
  ETH = mainnet.id,
  ARB = arbitrum.id,
  BASE = base.id,
  OPTIMISM = optimism.id,
}
