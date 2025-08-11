import { aave } from './protocols/aave';
import { lido } from './protocols/lido';
import { morpho } from './protocols/morpho';

export const protocols = {
  aave,
  lido,
  morpho,
} as const;

export * from './protocols/aave';
export * from './protocols/lido';
export * from './protocols/morpho';
