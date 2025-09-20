import { type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract } from 'chain-abstraction';

export class MorphoSupplyAction implements BaseAction {
  constructor(
    private readonly vault: MultichainContract,
    private readonly assets: bigint,
    private readonly receiver: Address,
  ) {
    if (assets <= 0n) throw new Error('assets must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const vaultAddress = this.vault.addressOn(chainId);
    if (!vaultAddress) {
      throw new Error(`Morpho Vault contract address not found on chain ${chainId}`);
    }

    return [
      {
        to: vaultAddress,
        data: this.vault.encodeFunctionData('deposit', [this.assets, this.receiver]),
        value: 0n,
      },
    ];
  }
}
