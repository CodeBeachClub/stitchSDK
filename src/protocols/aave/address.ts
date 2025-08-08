import { arbitrum, base, mainnet, optimism, sepolia } from "viem/chains";

export const AAVE_POOL_ADDRESSES: Record<number, string> = {
  [mainnet.id]: "0x6Ae43d3271ff6888e7Fc43Fd7321a503ff738951",
  [sepolia.id]: "0x6Ae43d3271ff6888e7Fc43Fd7321a503ff738951",
  [arbitrum.id]: "0x794a61358D6845594F94dc1DB02A252b5b4814aD",
  [base.id]: "0x794a61358D6845594F94dc1DB02A252b5b4814aD",
  [optimism.id]: "0x794a61358D6845594F94dc1DB02A252b5b4814aD",
};

export const AAVE_UI_INCENTIVE_DATA_PROVIDER_ADDRESSES: Record<number, string> =
  {
    [mainnet.id]: "0xe3dFf4052F0bF6134ACb73bEaE8fe2317d71F047",
    [sepolia.id]: "0x69529987FA4A075D0C00B0128fa848dc9ebbE9CE",
    [arbitrum.id]: "0x14496b405D62c24F91f04Cda1c69Dc526D56fDE5",
    [base.id]: "0xC4Fcf9893072d61Cc2899C0054877Cb752587981",
    [optimism.id]: "0x14496b405D62c24F91f04Cda1c69Dc526D56fDE5",
  };

export const AAVE_PROTOCOL_DATA_PROVIDER_ADDRESSES: Record<number, string> = {
  [mainnet.id]: "0x497a1994c46d4f6C864904A9f1fac6328Cb7C8a6",
  [sepolia.id]: "0x3e9708d80f7B3e43118013075F7e95CE3AB31F31",
  [arbitrum.id]: "0x14496b405D62c24F91f04Cda1c69Dc526D56fDE5",
  [base.id]: "0xC4Fcf9893072d61Cc2899C0054877Cb752587981",
  [optimism.id]: "0x14496b405D62c24F91f04Cda1c69Dc526D56fDE5",
};

export const AAVE_ORACLE_ADDRESSES: Record<number, string> = {
  [mainnet.id]: "0x54586bE62E3c3580375aE3723C145253060Ca0C2",
  [sepolia.id]: "0x2da88497588bf89281816106C7259e31AF45a663",
  [arbitrum.id]: "0xb56c2F0B653B2e0b10C9b928C8580Ac5Df02C7C7",
  [base.id]: "0x2Cc0Fc26eD4563A5ce5e8bdcfe1A2878676Ae156",
  [optimism.id]: "0xD81eb3728a631871a7eBBaD631b5f424909f0c77",
};
