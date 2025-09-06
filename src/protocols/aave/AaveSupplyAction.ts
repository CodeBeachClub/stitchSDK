import { Address, Call } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract, MultichainToken } from 'chain-abstraction';
import { validateAaveSupplyActionBaseData } from '../../utils';

export type AaveSupply = {
  pool: MultichainContract;
  asset: MultichainToken;
  amount: bigint;
  onBehalfOf: Address;
  refCode?: number;
};

export class AaveSupplyAction implements BaseAction {
  constructor(readonly supplyData: AaveSupply) {
    validateAaveSupplyActionBaseData(supplyData);
  }

  async encodeCall(batch: BatchBuilder): Promise<Call[]> {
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
