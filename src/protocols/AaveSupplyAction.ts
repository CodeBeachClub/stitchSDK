import { Address, getAddress, zeroAddress } from 'viem';
import { BatchBuilder, DynamicCallAction, MultichainContract, MultichainToken } from 'chain-abstraction';
import { validateAaveSupplyActionBaseData } from '../utils';

export type AaveSupply = {
  pool: MultichainContract;
  asset: MultichainToken;
  amount: bigint;
  onBehalfOf: Address;
  refCode?: number;
};

export class AaveSupplyAction extends DynamicCallAction {
  constructor(readonly supplyData: AaveSupply) {
    validateAaveSupplyActionBaseData(supplyData);
    super({
      target: zeroAddress,
      abi: supplyData.pool.abi,
      functionName: 'supply',
      args: [],
      value: 0n,
    });
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const poolAddress = this.supplyData.pool.addressOn(chainId);
    if (!poolAddress) {
      throw new Error(`Pool address not found on chain ${chainId} for AaveSupply`);
    }

    const assetAddress = this.supplyData.asset.addressOn(chainId);
    if (!assetAddress) {
      throw new Error(`Asset address not found on chain ${chainId} for AaveSupply`);
    }

    return [
      {
        to: poolAddress,
        data: this.supplyData.pool.encodeFunctionData('supply', [
          assetAddress,
          this.supplyData.amount,
          this.supplyData.onBehalfOf,
          this.supplyData.refCode ?? 0,
        ]),
        value: 0n,
      },
    ];
  }
}
