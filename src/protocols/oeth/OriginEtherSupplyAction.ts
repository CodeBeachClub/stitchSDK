import { type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract, MultichainToken } from 'chain-abstraction';

export class OriginEtherSupplyAction implements BaseAction {
  constructor(
    private readonly vault: MultichainContract,
    private readonly token: MultichainToken,
    private readonly amount: bigint,
    private readonly minOusdAmount: bigint,
  ) {
    if (!token) throw new Error('asset must be defined');
    if (amount <= 0n) throw new Error('amount must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const vaultAddress = this.vault.addressOn(chainId);
    if (!vaultAddress) {
      throw new Error(`Origin Ether Vault contract address not found on chain ${chainId}`);
    }

    const tokenAddress = this.token.addressOn(chainId);
    if (!tokenAddress) {
      throw new Error(`Token address not found on chain ${chainId}`);
    }

    return [
      {
        to: vaultAddress,
        data: this.vault.encodeFunctionData('mint', [tokenAddress, this.amount, this.minOusdAmount]),
        value: 0n,
      },
    ];
  }
}
