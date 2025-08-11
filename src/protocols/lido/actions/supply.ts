import { type Address, getAddress, zeroAddress } from 'viem';
import { DynamicCallAction } from 'chain-abstraction';
import { LIDO_ADDRESSES } from '../address';
import { LIDO_ABI } from '../abi';

export type LidoSupplyProps = {
  chainId: number;
  amountWei: bigint;
  referral?: Address;
  address?: string;
};

export class LidoSupplyAction extends DynamicCallAction {
  constructor(p: LidoSupplyProps) {
    if (p.amountWei <= 0n) throw new Error('amountWei must be > 0');

    const mapped = LIDO_ADDRESSES[p.chainId as keyof typeof LIDO_ADDRESSES];
    const target = mapped ?? p.address;
    if (!target) throw new Error('Unknown Lido contract address');

    super({
      target: getAddress(target),
      abi: LIDO_ABI,
      functionName: 'submit',
      args: [p.referral ? getAddress(p.referral) : zeroAddress],
      value: p.amountWei,
    });
  }
}
