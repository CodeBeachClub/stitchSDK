import { DynamicCallAction } from 'chain-abstraction';
import { getAddress, Hex } from 'viem';
import { AaveSupply } from './AaveSupplyAction';
import { validateAaveSupplyActionBaseProps } from '../utils';
import { AAVE_POOL_ABI } from './abi';

export type AaveSupplyWithPermit = AaveSupply & {
  permit: {
    deadline: bigint;
    v: number;
    r: Hex;
    s: Hex;
  };
};

export class AaveSupplyWithPermitAction extends DynamicCallAction {
  constructor(p: AaveSupplyWithPermit) {
    validateAaveSupplyActionBaseProps(p);

    const permit = p.permit;
    if (!permit || typeof permit.v !== 'number' || !permit.r || !permit.s) {
      throw new Error('missing permit signature (v,r,s)');
    }

    super({
      target: getAddress(p.pool),
      abi: AAVE_POOL_ABI,
      functionName: 'supplyWithPermit',
      args: [p.asset, p.amount, p.onBehalfOf, p.refCode ?? 0, permit.deadline, permit.v, permit.r, permit.s],
      value: 0n,
    });
  }
}
