import { LocalAccount } from 'viem';
import { toSimpleSmartAccount } from 'permissionless/accounts';
import { MultiChainSmartAccount } from 'chain-abstraction';
import { entryPoint08Abi, entryPoint08Address, EntryPointVersion } from 'viem/account-abstraction';
import { DEPLOYMENTS } from '../config/ChainDeployment';
import { ChainIds } from '../enums/ChainIds';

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

    return await Promise.all([
      toSimpleSmartAccount({
        owner,
        client: DEPLOYMENTS[ChainIds.ARB].getPublicClient(),
        entryPoint: ENTRY_POINT_CONFIG,
        factoryAddress: DEPLOYMENTS[ChainIds.ARB].accountFactory,
      }),
      toSimpleSmartAccount({
        owner,
        client: DEPLOYMENTS[ChainIds.ETH].getPublicClient(),
        entryPoint: ENTRY_POINT_CONFIG,
        factoryAddress: DEPLOYMENTS[ChainIds.ETH].accountFactory,
      }),
      toSimpleSmartAccount({
        owner,
        client: DEPLOYMENTS[ChainIds.BASE].getPublicClient(),
        entryPoint: ENTRY_POINT_CONFIG,
        factoryAddress: DEPLOYMENTS[ChainIds.BASE].accountFactory,
      }),
      toSimpleSmartAccount({
        owner,
        client: DEPLOYMENTS[ChainIds.OPTIMISM].getPublicClient(),
        entryPoint: ENTRY_POINT_CONFIG,
        factoryAddress: DEPLOYMENTS[ChainIds.OPTIMISM].accountFactory,
      }),
    ]);
  }
}
