import { mainnet, sepolia, arbitrum, base, optimism } from 'viem/chains';

import { type AddressPerChain } from '@eil-protocol/sdk';

export const AAVE_POOL_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2' },
  { chainId: BigInt(sepolia.id), address: '0x6Ae43d3271ff6888e7Fc43Fd7321a503ff738951' },
  { chainId: BigInt(arbitrum.id), address: '0x794a61358D6845594F94dc1DB02A252b5b4814aD' },
  { chainId: BigInt(base.id), address: '0xA238Dd80C259a72e81d7e4664a9801593F98d1c5' },
  { chainId: BigInt(optimism.id), address: '0x794a61358D6845594F94dc1DB02A252b5b4814aD' },
];

export const AAVE_UI_INCENTIVE_DATA_PROVIDER_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0xe3dFf4052F0bF6134ACb73bEaE8fe2317d71F047' },
  { chainId: BigInt(sepolia.id), address: '0x69529987FA4A075D0C00B0128fa848dc9ebbE9CE' },
  { chainId: BigInt(arbitrum.id), address: '0x14496b405D62c24F91f04Cda1c69Dc526D56fDE5' },
  { chainId: BigInt(base.id), address: '0xC4Fcf9893072d61Cc2899C0054877Cb752587981' },
  { chainId: BigInt(optimism.id), address: '0x14496b405D62c24F91f04Cda1c69Dc526D56fDE5' },
];

export const AAVE_PROTOCOL_DATA_PROVIDER_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0x497a1994c46d4f6C864904A9f1fac6328Cb7C8a6' },
  { chainId: BigInt(sepolia.id), address: '0x3e9708d80f7B3e43118013075F7e95CE3AB31F31' },
  { chainId: BigInt(arbitrum.id), address: '0x14496b405D62c24F91f04Cda1c69Dc526D56fDE5' },
  { chainId: BigInt(base.id), address: '0xC4Fcf9893072d61Cc2899C0054877Cb752587981' },
  { chainId: BigInt(optimism.id), address: '0x14496b405D62c24F91f04Cda1c69Dc526D56fDE5' },
];

export const AAVE_ORACLE_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0x54586bE62E3c3580375aE3723C145253060Ca0C2' },
  { chainId: BigInt(sepolia.id), address: '0x2da88497588bf89281816106C7259e31AF45a663' },
  { chainId: BigInt(arbitrum.id), address: '0xb56c2F0B653B2e0b10C9b928C8580Ac5Df02C7C7' },
  { chainId: BigInt(base.id), address: '0x2Cc0Fc26eD4563A5ce5e8bdcfe1A2878676Ae156' },
  { chainId: BigInt(optimism.id), address: '0xD81eb3728a631871a7eBBaD631b5f424909f0c77' },
];

export const BEEFY_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0xc9C61194682a3A5f56BF9Cd5B59EE63028aB6041' },
  { chainId: BigInt(arbitrum.id), address: '0x3f5eddad52C665A4AA011cd11A21E1d5107d7862' },
  { chainId: BigInt(base.id), address: '0x1A07DceEfeEbBA3D1873e2B92BeF190d2f11C3cB' },
  { chainId: BigInt(optimism.id), address: '0x4ABa01FB8E1f6BFE80c56Deb367f19F35Df0f4aE' },
];

export const EIGEN_LAYER_ADDRESSES: AddressPerChain = [{ chainId: BigInt(mainnet.id), address: '0x858646372CC42E1A627fcE94aa7A7033e7CF075A' }];

export const LIDO_ADDRESSES: AddressPerChain = [{ chainId: BigInt(mainnet.id), address: '0xae7ab96520de3a18e5e111b5eaab095312d7fe84' }];
export const LIMITLESS_ADDRESSES: AddressPerChain = [{ chainId: BigInt(base.id), address: '0xC9c98965297Bc527861c898329Ee280632B76e18' }];

export const MORPHO_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb' },
  { chainId: BigInt(arbitrum.id), address: '0x6c247b1F6182318877311737BaC0844bAa518F5e' },
  { chainId: BigInt(base.id), address: '0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb' },
];

export const ORIGIN_ETHER_ADDRESSES: AddressPerChain = [{ chainId: BigInt(mainnet.id), address: '0x39254033945AA2E4809Cc2977E7087BEE48bd7Ab' }];

export const PENDLE_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0x888888888889758F76e7103c6CbF23ABbF58F946' },
  { chainId: BigInt(arbitrum.id), address: '0x888888888889758F76e7103c6CbF23ABbF58F946' },
  { chainId: BigInt(base.id), address: '0x888888888889758F76e7103c6CbF23ABbF58F946' },
  { chainId: BigInt(optimism.id), address: '0x888888888889758F76e7103c6CbF23ABbF58F946' },
];

export const TENDERIZE_ADDRESSES: AddressPerChain = [{ chainId: BigInt(mainnet.id), address: '0x3A7432E481f4cDFfb129dEdA6C4F148d0d53c92F' }];

export const YEARN_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0x0bc529c00c6401aef6d220be8c6ea1667f6ad93e' },
  { chainId: BigInt(arbitrum.id), address: '0x29b0Da86e484E1C0029B56e817912d778ac0EC69' },
  { chainId: BigInt(base.id), address: '0x9EaF8C1E34F05a589EDa6BAfdF391Cf6Ad3CB239' },
  { chainId: BigInt(optimism.id), address: '0x9046D36440290FfDE54FE0DD84Db8b1CfEE9107D' },
];

export const SWAP_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0xCf5540fFFCdC3d510B18bFcA6d2b9987b0772559' },
  { chainId: BigInt(arbitrum.id), address: '0xa669e7A0d4b3e4Fa48af2dE86BD4CD7126Be4e13' },
  { chainId: BigInt(base.id), address: '0x19cEeAd7105607Cd444F5ad10dd51356436095a1' },
  { chainId: BigInt(optimism.id), address: '0xCa423977156BB05b13A2BA3b76Bc5419E2fE9680' },
];

export const WETH_ADDRESSES: AddressPerChain = [
  { chainId: BigInt(mainnet.id), address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2' },
  { chainId: BigInt(arbitrum.id), address: '0x82aF49447D8a07e3bd95BD0d56f35241523fBab1' },
  { chainId: BigInt(base.id), address: '0x4200000000000000000000000000000000000006' },
  { chainId: BigInt(optimism.id), address: '0x4200000000000000000000000000000000000006' },
];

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
