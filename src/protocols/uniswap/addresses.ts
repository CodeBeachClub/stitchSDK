import { mainnet, arbitrum, base, optimism } from 'viem/chains';
import { type AddressPerChain } from 'chain-abstraction';

export const UNISWAP_V2_ROUTER_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D' },
  { chainId: BigInt(arbitrum.id), address: '0x4752ba5dbc23f44d87826276bf6fd6b1c372ad24' },
  { chainId: BigInt(base.id), address: '0x4752ba5dbc23f44d87826276bf6fd6b1c372ad24' },
  { chainId: BigInt(optimism.id), address: '0x4A7b5Da61326A6379179b40d00F57E5bbDC962c2' },
];

export const UNISWAP_FACTORY_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0x5C69bEe701ef814a2B6a3EDD4B1652CB9cc5aA6f' },
  { chainId: BigInt(arbitrum.id), address: '0xf1D7CC64Fb4452F05c498126312eBE29f30Fbcf9' },
  { chainId: BigInt(base.id), address: '0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6' },
  { chainId: BigInt(optimism.id), address: '0x0c3c1c532F1e39EdF36BE9Fe0bE1410313E074Bf' },
];
