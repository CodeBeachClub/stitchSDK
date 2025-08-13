import { Address, getAddress } from 'viem';
import { DynamicCallAction } from 'chain-abstraction';
import { validateAaveSupplyActionBaseProps } from '../utils';
import { AAVE_POOL_ABI } from './abi';

export type AaveSupply = {
  pool: Address;
  asset: Address;
  amount: bigint;
  onBehalfOf: Address;
  refCode?: number;
};

export class AaveSupplyAction extends DynamicCallAction {
  constructor(p: AaveSupply) {
    validateAaveSupplyActionBaseProps(p);
    super({
      target: getAddress(p.pool),
      abi: AAVE_POOL_ABI,
      functionName: 'supply',
      args: [p.asset, p.amount, p.onBehalfOf, p.refCode ?? 0],
      value: 0n,
    });
  }
}
