import { zeroAddress, ethAddress } from 'viem';

export function isNativeToken(tokenAddress: string) {
  return new Set<string>([zeroAddress, ethAddress]).has(tokenAddress.toLowerCase());
}
