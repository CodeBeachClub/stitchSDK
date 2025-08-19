import {BaseAction, BatchBuilder, DynamicCallAction} from 'chain-abstraction';
import { getAddress, Hex, zeroAddress } from 'viem';
import { AaveSupply } from './AaveSupplyAction';
import { validateAaveSupplyActionBaseData } from '../utils';

export type AaveSupplyWithPermit = AaveSupply & {
  permit: {
    deadline: bigint;
    v: number;
    r: Hex;
    s: Hex;
  };
};

export class AaveSupplyWithPermitAction implements BaseAction {
  constructor(readonly supplyData: AaveSupplyWithPermit) {
    validateAaveSupplyActionBaseData(supplyData);

    const permit = supplyData.permit;
    if (!permit || !permit.r || !permit.s) {
      throw new Error('Missing permit signature (v, r, s)');
    }
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const poolAddress = this.supplyData.pool.addressOn(chainId);
    if (!poolAddress) {
      throw new Error(`Pool address not found on chain ${chainId} for AaveSupplyWithPermit`);
    }

    const assetAddress = this.supplyData.asset.addressOn(chainId);
    if (!assetAddress) {
      throw new Error(`Asset address not found on chain ${chainId} for AaveSupplyWithPermit`);
    }

    const { deadline, v, r, s } = this.supplyData.permit;

    return [
      {
        to: poolAddress,
        data: this.supplyData.pool.encodeFunctionData('supplyWithPermit', [
          assetAddress,
          this.supplyData.amount,
          this.supplyData.onBehalfOf,
          this.supplyData.refCode ?? 0,
          deadline,
          v,
          r,
          s,
        ]),
        value: 0n,
      },
    ];
  }
}
