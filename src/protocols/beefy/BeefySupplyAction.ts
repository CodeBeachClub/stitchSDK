import { BaseAction, BatchBuilder, MultichainContract } from 'chain-abstraction';

export class BeefySupplyAction implements BaseAction {
  constructor(
    private readonly vault: MultichainContract,
    private readonly assets: bigint,
  ) {
    if (assets <= 0n) throw new Error('assets must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const vaultAddress = this.vault.addressOn(chainId);
    if (!vaultAddress) {
      throw new Error(`Beefy Vault contract address not found on chain ${chainId}`);
    }

    return [
      {
        to: vaultAddress,
        data: this.vault.encodeFunctionData('deposit', [this.assets]),
        value: 0n,
      },
    ];
  }
}
