import { type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract } from 'chain-abstraction';

export class TenderizeSupplyAction implements BaseAction {
  constructor(
    private readonly market: MultichainContract,
    private readonly assets: bigint,
    private readonly receiver: Address,
  ) {
    if (assets <= 0n) throw new Error('assets must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const marketAddress = this.market.addressOn(chainId);
    if (!marketAddress) {
      throw new Error(`Tenderize Market contract address not found on chain ${chainId}`);
    }

    return [
      {
        to: marketAddress,
        data: this.market.encodeFunctionData('deposit', [this.receiver, this.assets]),
        value: 0n,
      },
    ];
  }
}
