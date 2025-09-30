import { zeroAddress } from 'viem';

export const EMPTY_SWAP = {
  swapType: 0,
  extRouter: zeroAddress,
  extCalldata: '0x',
  needScale: false,
} as const;

export const EMPTY_LIMIT_ORDER = {
  limitRouter: zeroAddress,
  epsSkipMarket: 0n,
  normalFills: [] as never[],
  flashFills: [] as never[],
  optData: '0x',
} as const;

export const DEFAULT_APPROX = {
  guessMin: 0n,
  guessMax: 10n ** 18n,
  guessOffchain: 0n,
  maxIteration: 256n,
  eps: 10n ** 14n,
} as const;
