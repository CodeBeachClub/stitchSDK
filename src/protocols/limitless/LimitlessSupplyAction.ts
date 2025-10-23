import { BaseAction, BatchBuilder, MultichainContract, RuntimeVar, prepareCallWithRuntimeVars } from 'chain-abstraction';
import { OutcomeIndex } from '../../types';

export class LimitlessSupplyAction implements BaseAction {
  constructor(
    private readonly market: MultichainContract,
    private readonly amount: bigint | RuntimeVar,
    private readonly outcomeIndex: OutcomeIndex,
    private readonly minOutcomeTokensToBuy: bigint,
  ) {
    if (typeof amount === 'bigint' && amount <= 0n) throw new Error('amount must be > 0');
    if (!Object.values(OutcomeIndex).includes(outcomeIndex)) throw new Error('Invalid outcome index');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const marketAddress = this.market.addressOn(chainId);
    if (!marketAddress) {
      throw new Error(`Limitless market contract address not found on chain ${chainId}`);
    }

    const call = {
      target: marketAddress,
      abi: this.market.abi,
      functionName: 'buy',
      args: [this.amount, BigInt(this.outcomeIndex), this.minOutcomeTokensToBuy],
    };

    return [prepareCallWithRuntimeVars(call, batch)];
  }
}
