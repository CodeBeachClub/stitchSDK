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
    'http://localhost:8500',
    'http://localhost:3000',
    '0x15c72ECA73644a73CA9De976d7bBcB3076559AD6' as Address,
    '0x64F64fB3706c4c4bc01D11C2BaAF0D3dfF216931' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
  [ChainIds.ARB]: new ChainDeployment(
    arbitrum,
    'http://localhost:8501',
    'http://localhost:3001',
    '0x15c72ECA73644a73CA9De976d7bBcB3076559AD6' as Address,
    '0x64F64fB3706c4c4bc01D11C2BaAF0D3dfF216931' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
  [ChainIds.BASE]: new ChainDeployment(
    base,
    'http://localhost:8502',
    'http://localhost:3002',
    '0x15c72ECA73644a73CA9De976d7bBcB3076559AD6' as Address,
    '0x64F64fB3706c4c4bc01D11C2BaAF0D3dfF216931' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
  [ChainIds.OPTIMISM]: new ChainDeployment(
    optimism,
    'http://localhost:8503',
    'http://localhost:3003',
    '0x15c72ECA73644a73CA9De976d7bBcB3076559AD6' as Address,
    '0x64F64fB3706c4c4bc01D11C2BaAF0D3dfF216931' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
} as Record<ChainIds, ChainDeployment>;
