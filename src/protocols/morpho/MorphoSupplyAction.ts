import { type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract, RuntimeVar, prepareCallWithRuntimeVars } from '@eil-protocol/sdk';

export class MorphoSupplyAction implements BaseAction {
  constructor(
    private readonly vault: MultichainContract,
    private readonly assets: bigint | RuntimeVar,
    private readonly receiver: Address,
  ) {
    if (typeof assets === 'bigint' && assets <= 0n) throw new Error('assets must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const vaultAddress = this.vault.addressOn(chainId);
    if (!vaultAddress) {
      throw new Error(`Morpho Vault contract address not found on chain ${chainId}`);
    }

    const call = {
      target: vaultAddress,
      abi: this.vault.abi,
      functionName: 'deposit',
      args: [this.assets, this.receiver],
    };

    return [prepareCallWithRuntimeVars(call, batch)];
  }
}
