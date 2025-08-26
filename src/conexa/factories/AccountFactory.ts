import { LocalAccount, Address } from 'viem';
import { toSimpleSmartAccount } from 'permissionless/accounts';
import { MultiChainSmartAccount } from 'chain-abstraction';
import { ENTRY_POINT_CONFIG, ACCOUNT_FACTORY_ADDRESS } from '../config';
import { ClientFactory } from './ClientFactory';
import { mainnet, arbitrum, base } from 'viem/chains';

export class AccountFactory {
  static async createMultiChainAccount(owner: LocalAccount): Promise<MultiChainSmartAccount> {
    const clients = ClientFactory.createAllClients();

    const account = new MultiChainSmartAccount(owner);

    const accounts = await Promise.all([
      toSimpleSmartAccount({
        owner,
        client: clients[arbitrum.id],
        entryPoint: ENTRY_POINT_CONFIG,
        factoryAddress: ACCOUNT_FACTORY_ADDRESS
      }),
      toSimpleSmartAccount({
        owner,
        client: clients[mainnet.id],
        entryPoint: ENTRY_POINT_CONFIG,
        factoryAddress: ACCOUNT_FACTORY_ADDRESS
      }),
      toSimpleSmartAccount({
        owner,
        client: clients[base.id],
        entryPoint: ENTRY_POINT_CONFIG,
        factoryAddress: ACCOUNT_FACTORY_ADDRESS
      }),
    ]);

    account.addAccounts(accounts);

    return account;
  }
}
