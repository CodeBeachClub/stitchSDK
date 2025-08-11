import { type Address, getAddress } from 'viem';
import { DynamicCallAction } from 'chain-abstraction';
import { MORPHO_VAULT_V2_ABI } from '../abi';

export type MorphoSupplyProps = {
  vault: Address;
  assets: bigint;
  receiver: Address;
};

export class MorphoSupplyAction extends DynamicCallAction {
  constructor(p: MorphoSupplyProps) {
    if (p.assets <= 0n) throw new Error('assets must be > 0');

    super({
      target: getAddress(p.vault),
      abi: MORPHO_VAULT_V2_ABI,
      functionName: 'deposit',
      args: [p.assets, p.receiver],
      value: 0n,
    });
  }
}
