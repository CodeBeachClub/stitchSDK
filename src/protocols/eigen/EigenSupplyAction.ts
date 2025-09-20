import { type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract, MultichainToken } from 'chain-abstraction';

export type EigenSupply = {
  strategyManager: MultichainContract;
  strategyAddress: Address;
  token: MultichainToken;
  amount: bigint;
};

export class EigenSupplyAction implements BaseAction {
  constructor(readonly supplyData: EigenSupply) {
    if (supplyData.amount <= 0n) throw new Error('assets must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const strategyManagerAddress = this.supplyData.strategyManager.addressOn(chainId);
    if (!strategyManagerAddress) {
      throw new Error(`Eigen Strategy contract address not found on chain ${chainId}`);
    }

    const assetAddress = this.supplyData.token.addressOn(chainId);
    if (!assetAddress) {
      throw new Error(`Asset address not found on chain ${chainId} for AaveSupply`);
    }

    return [
      {
        to: strategyManagerAddress,
        data: this.supplyData.strategyManager.encodeFunctionData('depositIntoStrategy', [
          this.supplyData.strategyAddress,
          assetAddress,
          this.supplyData.amount,
        ]),
        value: 0n,
      },
    ];
  }
}
