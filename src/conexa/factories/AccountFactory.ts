import { LocalAccount } from 'viem';
import { toSimpleSmartAccount } from 'permissionless/accounts';
import { MultiChainSmartAccount } from 'chain-abstraction';
import { getEntryPointAddress, getAccountFactoryAddress } from '../config/DeploymentConfig';
import { ENTRY_POINT_CONFIG } from '../config/EntryPointConfig';
import { ClientFactory } from './ClientFactory';
import { mainnet, arbitrum, base, optimism } from 'viem/chains';

export class AccountFactory {
  static createMultiChainAccount(owner: LocalAccount, accounts: any[]): MultiChainSmartAccount {
    // Simply create and return the MultiChainSmartAccount
    // Accounts will be added later in ConexaSDK.execute if needed
    return new MultiChainSmartAccount(owner, accounts);
  }

  // Helper method to create individual chain accounts (used in ConexaSDK.execute)
  static async createChainAccounts(owner: LocalAccount): Promise<any[]> {
    const clients = ClientFactory.createAllClients();

    const accounts = await Promise.all([
      toSimpleSmartAccount({
        owner,
        client: clients[arbitrum.id],
        entryPoint: {
          ...ENTRY_POINT_CONFIG,
          address: getEntryPointAddress(arbitrum.id),
        },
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
        entryPoint: {
          ...ENTRY_POINT_CONFIG,
          address: getEntryPointAddress(base.id),
        },
        factoryAddress: getAccountFactoryAddress(base.id),
      }),
      toSimpleSmartAccount({
        owner,
        client: clients[optimism.id],
        entryPoint: {
          ...ENTRY_POINT_CONFIG,
          address: getEntryPointAddress(optimism.id),
        },
        factoryAddress: getAccountFactoryAddress(optimism.id),
      }),
    ]);

    return accounts;
  }
}
