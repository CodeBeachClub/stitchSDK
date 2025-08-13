import { type Address, getAddress, zeroAddress } from 'viem';
import { DynamicCallAction } from 'chain-abstraction';
import { LIDO_ABI } from './abi';

export type LidoSupply = {
  address: Address;
  amountWei: bigint;
  referral?: Address;
};

export class LidoSupplyAction extends DynamicCallAction {
  constructor(p: LidoSupply) {
    if (p.amountWei <= 0n) throw new Error('amountWei must be > 0');

    super({
      target: getAddress(p.address),
      abi: LIDO_ABI,
      functionName: 'submit',
      args: [p.referral ? getAddress(p.referral) : zeroAddress],
      value: p.amountWei,
    });
  }
}
