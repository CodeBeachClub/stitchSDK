import { type Address, decodeFunctionData } from 'viem';
import { BaseAction, BatchBuilder, FunctionCall, MultichainContract, prepareCallWithRuntimeVars } from '@eil-protocol/sdk';

export class OdosSwapAction implements BaseAction {
  constructor(
    private readonly router: MultichainContract,
    private readonly data: string,
    private readonly value?: bigint,
  ) {
    if (!data) {
      throw new Error('transaction data is required');
    }
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const routerAddress = this.router.addressOn(chainId);
    if (!routerAddress) {
      throw new Error(`Router contract address not found on chain ${chainId}`);
    }

    return [
      {
        to: routerAddress,
        data: this.data as Address,
        value: this.value ?? 0n,
      },
    ];
  }
}
