import { BaseAction, BatchBuilder, MultichainContract } from 'chain-abstraction';

export class UnwrapAction implements BaseAction {
  constructor(
    private readonly contract: MultichainContract,
    private readonly amount: bigint,
  ) {
    if (amount <= 0n) throw new Error('amount must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const contractAddress = this.contract.addressOn(chainId);
    if (!contractAddress) {
      throw new Error(`Native contract address not found on chain ${chainId}`);
    }

    return [
      {
        to: contractAddress,
        data: this.contract.encodeFunctionData('withdraw', [this.amount]),
        value: 0n,
      },
    ];
  }
}
