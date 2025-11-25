import { BaseAction, BatchBuilder, MultichainContract, RuntimeVar, prepareCallWithRuntimeVars } from '@eil-protocol/sdk';

export class BeefySupplyAction implements BaseAction {
  constructor(
    private readonly vault: MultichainContract,
    private readonly assets: bigint | RuntimeVar,
  ) {
    if (typeof assets === 'bigint' && assets <= 0n) throw new Error('assets must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const vaultAddress = this.vault.addressOn(chainId);
    if (!vaultAddress) {
      throw new Error(`Beefy Vault contract address not found on chain ${chainId}`);
    }

    const call = {
      target: vaultAddress,
      abi: this.vault.abi,
      functionName: 'deposit',
      args: [this.assets],
    };

    return [prepareCallWithRuntimeVars(call, batch)];
  }
}
