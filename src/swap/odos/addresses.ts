import { arbitrum, base, mainnet, optimism } from 'viem/chains';
import { type AddressPerChain } from 'chain-abstraction';

export const SWAP_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0xCf5540fFFCdC3d510B18bFcA6d2b9987b0772559' },
  { chainId: BigInt(arbitrum.id), address: '0xa669e7A0d4b3e4Fa48af2dE86BD4CD7126Be4e13' },
  { chainId: BigInt(base.id), address: '0x19cEeAd7105607Cd444F5ad10dd51356436095a1' },
  { chainId: BigInt(optimism.id), address: '0xCa423977156BB05b13A2BA3b76Bc5419E2fE9680' },
];
