import { BaseAction, BatchBuilder, MultichainContract, MultichainToken, RuntimeVar, prepareCallWithRuntimeVars } from '@eil-protocol/sdk';
import { Address, Hex } from 'viem';

const UINT16_MAX = 65_535;

export class AaveSupplyAction implements BaseAction {
  constructor(
    private readonly pool: MultichainContract,
    private readonly asset: MultichainToken,
    private readonly amount: bigint | RuntimeVar,
    private readonly onBehalfOf: Address,
    private readonly refCode?: number,
    private readonly permit?: {
      deadline: bigint;
      v: number;
      r: Hex;
      s: Hex;
    },
  ) {
    if (typeof amount === 'bigint' && amount <= 0n) throw new Error('amount must be > 0');
    if (refCode != null && (refCode < 0 || refCode > UINT16_MAX)) {
      throw new Error('refCode must fit uint16');
    }

    if (permit && (!permit.r || !permit.s || !permit.v || !permit.deadline)) {
      throw new Error('Missing permit signature (v, r, s)');
    }
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const poolAddress = this.pool.addressOn(chainId);
    if (!poolAddress) {
      throw new Error(`Pool address not found on chain ${chainId} for AaveSupplyWithPermit`);
    }

    const assetAddress = this.asset.addressOn(chainId);
    if (!assetAddress) {
      throw new Error(`Asset address not found on chain ${chainId} for AaveSupplyWithPermit`);
    }

    let dataArgs = [assetAddress, this.amount, this.onBehalfOf, this.refCode ?? 0];

    let functionName = 'supply';
    if (this.permit) {
      const { deadline, v, r, s } = this.permit;
      dataArgs = [...dataArgs, deadline, v, r, s];

      functionName = 'supplyWithPermit';
    }

    if (typeof this.amount === 'bigint') {
      return [{ to: poolAddress, data: this.pool.encodeFunctionData(functionName, dataArgs), value: 0n }];
    }

    const call = {
      target: poolAddress,
      abi: this.pool.abi,
      functionName: functionName,
      args: dataArgs,
    };

    return [prepareCallWithRuntimeVars(call, batch)];
  }
}
