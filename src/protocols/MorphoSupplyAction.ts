import { type Address } from 'viem';
import { DynamicCallAction } from 'chain-abstraction';
import { MORPHO_VAULT_V2_ABI } from './abi';

export type MorphoSupply = {
  vault: Address;
  assets: bigint;
  receiver: Address;
};

export class MorphoSupplyAction extends DynamicCallAction {
  constructor(readonly supplyData: MorphoSupply) {
    if (supplyData.assets <= 0n) throw new Error('assets must be > 0');

    // Ensure addresses are properly typed as Address
    const target = supplyData.vault as Address;
    const receiver = supplyData.receiver as Address;

    super({
      target,
      abi: MORPHO_VAULT_V2_ABI,
      functionName: 'deposit',
      args: [supplyData.assets, receiver],
      value: 0n,
    });
  }
}
