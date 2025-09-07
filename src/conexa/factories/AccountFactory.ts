import { LocalAccount } from 'viem';
import { toSimpleSmartAccount } from 'permissionless/accounts';
import { MultiChainSmartAccount } from 'chain-abstraction';
import { ClientFactory } from './ClientFactory';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';
import { entryPoint08Abi, entryPoint08Address, EntryPointVersion } from 'viem/account-abstraction';
import { getAccountFactoryAddress, getEntryPointAddress } from '../config';

export const ENTRY_POINT_CONFIG = {
  version: '0.8' as EntryPointVersion,
  address: entryPoint08Address,
  abi: entryPoint08Abi,
};

export class AccountFactory {
  static createMultiChainAccount(owner: LocalAccount, accounts: any[]): MultiChainSmartAccount {
    // Simply create and return the MultiChainSmartAccount
    // Accounts will be added later in ConexaSDK.execute if needed
    return new MultiChainSmartAccount(owner, accounts);
  }

  // Helper method to create individual chain accounts (used in ConexaSDK.execute)
  static async createChainAccounts(owner: LocalAccount): Promise<any[]> {
    const clients = ClientFactory.createAllClients();

    return await Promise.all([
      toSimpleSmartAccount({
        owner,
        client: clients[arbitrum.id],
        entryPoint: ENTRY_POINT_CONFIG,
        factoryAddress: getAccountFactoryAddress(arbitrum.id),
      }),
      toSimpleSmartAccount({
        owner,
        client: clients[mainnet.id],
        entryPoint: {
          ...ENTRY_POINT_CONFIG,
          address: getEntryPointAddress(mainnet.id),
        },
        factoryAddress: getAccountFactoryAddress(mainnet.id),
      }),
      toSimpleSmartAccount({
        owner,
        client: clients[base.id],
        entryPoint: ENTRY_POINT_CONFIG,
        factoryAddress: getAccountFactoryAddress(base.id),
      }),
      toSimpleSmartAccount({
        owner,
        client: clients[optimism.id],
        entryPoint: ENTRY_POINT_CONFIG,
        factoryAddress: getAccountFactoryAddress(optimism.id),
      }),
    ]);
  }
}
