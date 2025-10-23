import { Address, Chain, createPublicClient, defineChain, http, LocalAccount, PublicClient } from 'viem';
import { mainnet, arbitrum, base, optimism } from 'viem/chains';
import { ChainIds } from '../enums/ChainIds';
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

  async getSimpleSmartAccount(owner: LocalAccount): Promise<SmartAccount> {
    return await toSimpleSmartAccount({
      owner,
      client: this.getPublicClient(),
      entryPoint: ENTRY_POINT_CONFIG,
      factoryAddress: this.accountFactory,
    });
  }
}

export const deployments = {
  [ChainIds.ETH]: new ChainDeployment(
    mainnet,
    '"https://virtual.rpc.tenderly.co/stitchApp/project/private/mainnet/26861127-7b19-4ca7-a863-6efc78ec9f78',
    'http://localhost:3000',
    '0x43d341B5aAdd95A975C3B4EB4f2EDA4eA79b19ec' as Address,
    '0x595D7dd57B0143314005B27348caD395b11C96Be' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
  [ChainIds.ARB]: new ChainDeployment(
    arbitrum,
    'https://virtual.rpc.tenderly.co/stitchApp/project/private/arbitrum/f495a4ab-154e-4e97-8e37-761:30fbeb7d',
    'http://localhost:3001',
    '0x43d341B5aAdd95A975C3B4EB4f2EDA4eA79b19ec' as Address,
    '0x595D7dd57B0143314005B27348caD395b11C96Be' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
  [ChainIds.BASE]: new ChainDeployment(
    base,
    'https://virtual.rpc.tenderly.co/stitchApp/project/private/base/79a38043-ba1c-4c00-8d77-011e73cd3f77',
    'http://localhost:3002',
    '0x43d341B5aAdd95A975C3B4EB4f2EDA4eA79b19ec' as Address,
    '0x595D7dd57B0143314005B27348caD395b11C96Be' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
  [ChainIds.OPTIMISM]: new ChainDeployment(
    optimism,
    'https://virtual.rpc.tenderly.co/stitchApp/project/private/OP/38bbbed7-aa90-40e9-8db1-4700a057ddd8',
    'http://localhost:3003',
    '0x43d341B5aAdd95A975C3B4EB4f2EDA4eA79b19ec' as Address,
    '0x595D7dd57B0143314005B27348caD395b11C96Be' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
} as Record<ChainIds, ChainDeployment>;
