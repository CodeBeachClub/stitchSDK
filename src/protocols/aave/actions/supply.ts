import { Address, Hex, getAddress } from 'viem';
import { DynamicCallAction } from 'chain-abstraction';
import { AAVE_POOL_ADDRESSES } from '../address';
import { AAVE_POOL_ABI } from '../abi';

export type AaveSupplyActionProps = {
  chainId: number;
  asset: Address;
  amount: bigint;
  onBehalfOf: Address;
  refCode?: number; // uint16
  address?: string; // optional pool override
};

export type AaveSupplyWithPermitProps = AaveSupplyActionProps & {
  permit: {
    deadline: bigint;
    v: number;
    r: Hex;
    s: Hex;
  };
};

const UINT16_MAX = 65_535;

function validateBase({ amount, refCode }: { amount: bigint; refCode?: number }) {
  if (amount <= 0n) throw new Error('amount must be > 0');
  if (refCode != null && (refCode < 0 || refCode > UINT16_MAX)) {
    throw new Error('refCode must fit uint16');
  }
}

function resolvePool(chainId: number, override?: string): Address {
  const mapped = AAVE_POOL_ADDRESSES[chainId as keyof typeof AAVE_POOL_ADDRESSES];
  const target = mapped ?? override;
  if (!target) throw new Error('Unknown Aave Pool address');
  return getAddress(target);
}

export class AaveSupplyAction extends DynamicCallAction {
  constructor(p: AaveSupplyActionProps) {
    validateBase(p);
    super({
      target: resolvePool(p.chainId, p.address),
      abi: AAVE_POOL_ABI,
      functionName: 'supply',
      args: [p.asset, p.amount, p.onBehalfOf, p.refCode ?? 0],
      value: 0n,
    });
  }
}

export class AaveSupplyWithPermitAction extends DynamicCallAction {
  constructor(p: AaveSupplyWithPermitProps) {
    validateBase(p);
    const permit = p.permit;
    if (!permit || typeof permit.v !== 'number' || !permit.r || !permit.s) {
      throw new Error('missing permit signature (v,r,s)');
    }

    super({
      target: resolvePool(p.chainId, p.address),
      abi: AAVE_POOL_ABI,
      functionName: 'supplyWithPermit',
      args: [p.asset, p.amount, p.onBehalfOf, p.refCode ?? 0, permit.deadline, permit.v, permit.r, permit.s],
      value: 0n,
    });
  }
}
