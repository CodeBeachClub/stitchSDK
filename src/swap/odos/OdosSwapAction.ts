import { type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract } from 'chain-abstraction';

export type SwapTransaction = {
  router: MultichainContract;
  data: string;
  value?: bigint;
};

export class OdosSwapAction implements BaseAction {
  constructor(readonly swapTx: SwapTransaction) {
    if (!swapTx.data) {
      throw new Error('transaction data is required');
    }
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const routerAddress = this.swapTx.router.addressOn(chainId);
    if (!routerAddress) {
      throw new Error(`Router contract address not found on chain ${chainId}`);
    }

    return [
      {
        to: routerAddress,
        data: this.swapTx.data as Address,
        value: this.swapTx.value ?? 0n,
      },
    ];
  }
}
