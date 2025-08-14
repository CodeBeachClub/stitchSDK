import { type Address, getAddress } from 'viem';
import { BatchBuilder, DynamicCallAction, MultichainContract } from 'chain-abstraction';
import { MORPHO_VAULT_V2_ABI } from './abi';

export type MorphoSupply = {
  vault: MultichainContract;
  assets: bigint;
  receiver: Address;
};

export class MorphoSupplyAction extends DynamicCallAction {
  constructor(readonly supplyData: MorphoSupply) {
    if (supplyData.assets <= 0n) throw new Error('assets must be > 0');

    super({
      target: getAddress('0x0'),
      abi: MORPHO_VAULT_V2_ABI,
      functionName: 'deposit',
      args: [],
      value: 0n,
    });
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const vaultAddress = this.supplyData.vault.addressOn(chainId);
    if (!vaultAddress) {
      throw new Error(`Vault address not found on chain ${chainId} for MorphoSupply`);
    }

    return [
      {
        to: vaultAddress,
        data: this.supplyData.vault.encodeFunctionData('deposit', [this.supplyData.assets, this.supplyData.receiver]),
        value: 0n,
      },
    ];
  }
}
