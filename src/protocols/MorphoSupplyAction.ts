import { type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract } from 'chain-abstraction';

export type MorphoSupply = {
  vault: MultichainContract;
  assets: bigint;
  receiver: Address;
};

export class MorphoSupplyAction implements BaseAction {
  constructor(readonly supplyData: MorphoSupply) {
    if (supplyData.assets <= 0n) throw new Error('assets must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const vaultAddress = this.supplyData.vault.addressOn(chainId);
    if (!vaultAddress) {
      throw new Error(`Morpho Vault contract address not found on chain ${chainId}`);
    }

    return [
      {
        to: vaultAddress,
        data: this.supplyData.vault.encodeFunctionData('deposit', [
          this.supplyData.assets, this.supplyData.receiver
        ]),
        value: 0n,
      },
    ];
  }
}
