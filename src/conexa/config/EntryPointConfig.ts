import { entryPoint08Abi, entryPoint08Address, EntryPointVersion } from 'viem/account-abstraction';

export const ENTRY_POINT_CONFIG = {
  version: '0.8' as EntryPointVersion,
  address: entryPoint08Address,
  abi: entryPoint08Abi,
} as const;
