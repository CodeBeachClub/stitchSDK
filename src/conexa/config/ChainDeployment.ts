import { Address, Chain, createPublicClient, defineChain, http, LocalAccount, PublicClient } from 'viem';
import { toSimpleSmartAccount } from 'permissionless/accounts';
import { entryPoint08Abi, entryPoint08Address, EntryPointVersion, SmartAccount } from 'viem/account-abstraction';

export const ENTRY_POINT_CONFIG = {
  version: '0.8' as EntryPointVersion,
  address: entryPoint08Address,
  abi: entryPoint08Abi,
};

export class ChainDeployment {
  constructor(
    public chain: Chain,
    public nodeUrl: string,
    public bundlerUrl: string,
    public paymaster: Address,
    public accountFactory: Address,
    public entryPoint: Address,
  ) {}

  public getPublicClient(): PublicClient {
    const localChain = defineChain({
      ...this.chain,
      rpcUrls: {
        public: { http: [this.bundlerUrl] },
        default: { http: [this.bundlerUrl] },
      },
    });

    return createPublicClient({
      chain: localChain,
      transport: http(this.bundlerUrl),
    }) as any;
  }

  async getSimpleSmartAccount(owner: LocalAccount, entryPointAddress: Address): Promise<SmartAccount> {
    return await toSimpleSmartAccount({
      owner,
      client: this.getPublicClient(),
      factoryAddress: this.accountFactory,
      entryPoint: {
        ...ENTRY_POINT_CONFIG,
        address: entryPointAddress,
      },
    });
  }
}
