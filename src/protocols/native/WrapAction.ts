import { BaseAction, BatchBuilder, MultichainContract, RuntimeVar } from 'chain-abstraction';

export class WrapAction implements BaseAction {
  constructor(
    private readonly contract: MultichainContract,
    private readonly amount: bigint | RuntimeVar,
  ) {
    if (typeof amount === 'bigint' && amount <= 0n) throw new Error('amount must be > 0');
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
        data: this.contract.encodeFunctionData('deposit', []),
        value: typeof this.amount === 'bigint' ? this.amount : 0n,
      },
    ];
  }
}
