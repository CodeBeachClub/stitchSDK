import { type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract } from 'chain-abstraction';

export class LimitlessSupplyAction implements BaseAction {
  constructor(
    private readonly market: MultichainContract,
    private readonly assets: bigint,
    private readonly outcomeIndex: bigint, // 0 = YES, 1 = NO
    private readonly minOutcomeTokensToBuy: bigint,
  ) {
    if (assets <= 0n) throw new Error('assets must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const marketAddress = this.market.addressOn(chainId);
    if (!marketAddress) {
      throw new Error(`Limitless market contract address not found on chain ${chainId}`);
    }

    return [
      {
        to: marketAddress,
        data: this.market.encodeFunctionData('buy', [this.assets, this.outcomeIndex, this.minOutcomeTokensToBuy]),
        value: 0n,
      },
    ];
  }
}
