import { BaseAction, BatchBuilder, MultichainContract, RuntimeVar, prepareCallWithRuntimeVars } from 'chain-abstraction';

export class UnwrapAction implements BaseAction {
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

    const call = {
      target: contractAddress,
      abi: this.contract.abi,
      functionName: 'withdraw',
      args: [this.amount],
    };

    return [prepareCallWithRuntimeVars(call, batch)];
  }
}
