const UINT16_MAX = 65_535;

export function validateAaveSupplyActionBaseProps({ amount, refCode }: { amount: bigint; refCode?: number }) {
  if (amount <= 0n) throw new Error('amount must be > 0');
  if (refCode != null && (refCode < 0 || refCode > UINT16_MAX)) {
    throw new Error('refCode must fit uint16');
  }
}
