import { type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract, MultichainToken, RuntimeVar, prepareCallWithRuntimeVars } from 'chain-abstraction';

export class EigenSupplyAction implements BaseAction {
  constructor(
    private readonly strategyManager: MultichainContract,
    private readonly strategyAddress: Address,
    private readonly token: MultichainToken,
    private readonly amount: bigint | RuntimeVar,
  ) {
    if (typeof amount === 'bigint' && amount <= 0n) throw new Error('assets must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const strategyManagerAddress = this.strategyManager.addressOn(chainId);
    if (!strategyManagerAddress) {
      throw new Error(`Eigen Strategy contract address not found on chain ${chainId}`);
    }

    const assetAddress = this.token.addressOn(chainId);
    if (!assetAddress) {
      throw new Error(`Asset address not found on chain ${chainId} for AaveSupply`);
    }

    const call = {
      target: strategyManagerAddress,
      abi: this.strategyManager.abi,
      functionName: 'depositIntoStrategy',
      args: [[this.strategyAddress, assetAddress, this.amount]],
    };

    return [prepareCallWithRuntimeVars(call, batch)];
  }
}
