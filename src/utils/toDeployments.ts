import { getAddress, type Address } from 'viem';

export function toDeployments(map: Record<number, string>): Array<[bigint, Address]> {
  return Object.entries(map).map(([id, addr]) => [BigInt(id), getAddress(addr) as Address]);
}
