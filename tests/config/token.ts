import { Address } from 'viem';
import { ETH, ARB, BASE, OPT } from './chains';

export const MATIC_ADDRESSES = [{ chainId: ETH, address: '0x7D1AfA7B718fb893dB30A3aBc0Cfc608AaCfeBB0' as Address }];

export const USDC_ADDRESSES = [
  { chainId: ETH, address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' as Address },
  { chainId: ARB, address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831' as Address },
  { chainId: BASE, address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' as Address },
  { chainId: OPT, address: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85' as Address },
];

export const USDT_ADDRESSES = [
  { chainId: ETH, address: '0xdac17f958d2ee523a2206206994597c13d831ec7' as Address },
  { chainId: ARB, address: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9' as Address },
  { chainId: BASE, address: '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2' as Address },
  { chainId: OPT, address: '0x94b008aa00579c1307b0ef2c499ad98a8ce58e58' as Address },
];

export const WST_ETH_ADDRESSES = [
  { chainId: ETH, address: '0x7f39C581F595B53c5cb19bD0b3f8dA6c935E2Ca0' as Address },
  { chainId: ARB, address: '0x5979D7b546E38E414F7E9822514be443A4800529' as Address },
  { chainId: BASE, address: '0xc1CBa3fCea344f92D9239c08C0568f6F2F0ee452' as Address },
  { chainId: OPT, address: '0x1F32b1c2345538c0c6f582fCB022739c4A194Ebb' as Address },
];

export const WETH_ADDRESSES = [
  { chainId: ETH, address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2' as Address },
  { chainId: ARB, address: '0x82aF49447D8a07e3bd95BD0d56f35241523fBab1' as Address },
  { chainId: BASE, address: '0x4200000000000000000000000000000000000006' as Address },
  { chainId: OPT, address: '0x4200000000000000000000000000000000000006' as Address },
];
