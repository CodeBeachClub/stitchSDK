import { type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract, RuntimeVar, prepareCallWithRuntimeVars } from 'chain-abstraction';

export class TenderizeSupplyAction implements BaseAction {
  constructor(
    private readonly market: MultichainContract,
    private readonly assets: bigint | RuntimeVar,
    private readonly receiver: Address,
  ) {
    if (typeof assets === 'bigint' && assets <= 0n) throw new Error('assets must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const marketAddress = this.market.addressOn(chainId);
    if (!marketAddress) {
      throw new Error(`Tenderize Market contract address not found on chain ${chainId}`);
    }

    const call = {
      target: marketAddress,
      abi: this.market.abi,
      functionName: 'deposit',
      args: [this.receiver, this.assets],
    };

    return [prepareCallWithRuntimeVars(call, batch)];
  }
}
