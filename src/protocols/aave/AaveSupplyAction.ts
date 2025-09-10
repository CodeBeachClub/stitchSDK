import { BaseAction, BatchBuilder, MultichainContract, MultichainToken } from 'chain-abstraction';
import { Address, Hex } from 'viem';

const UINT16_MAX = 65_535;

export type AaveSupply = {
  pool: MultichainContract;
  asset: MultichainToken;
  amount: bigint;
  onBehalfOf: Address;
  refCode?: number;
  permit?: {
    deadline: bigint;
    v: number;
    r: Hex;
    s: Hex;
  };
};

export class AaveSupplyAction implements BaseAction {
  constructor(readonly supplyData: AaveSupply) {
    if (supplyData.amount <= 0n) throw new Error('amount must be > 0');
    if (supplyData.refCode != null && (supplyData.refCode < 0 || supplyData.refCode > UINT16_MAX)) {
      throw new Error('refCode must fit uint16');
    }

    if (supplyData.permit && (!supplyData.permit.r || !supplyData.permit.s || !supplyData.permit.v || !supplyData.permit.deadline)) {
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

    let dataArgs = [assetAddress, this.supplyData.amount, this.supplyData.onBehalfOf, this.supplyData.refCode ?? 0];

    let functionName = 'supply';
    if (this.supplyData.permit) {
      const { deadline, v, r, s } = this.supplyData.permit;
      dataArgs = [...dataArgs, deadline, v, r, s];

      functionName = 'supplyWithPermit';
    }

    return [
      {
        to: poolAddress,
        data: this.supplyData.pool.encodeFunctionData(functionName, dataArgs),
        value: 0n,
      },
    ];
  }
}
