import { type Address, decodeFunctionData } from 'viem';
import { BaseAction, BatchBuilder, FunctionCall, MultichainContract, prepareCallWithRuntimeVars } from 'chain-abstraction';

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

    const decoded = decodeFunctionData({
      abi: this.router.abi,
      data: this.data as Address,
    });

    const call = {
      target: routerAddress,
      abi: this.router.abi,
      ...decoded,
    } as FunctionCall;

    return [prepareCallWithRuntimeVars(call, batch)];
  }
}
