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
    '0xD725fFF0b0aE3b1c64d87F9bC340bfb880AC6B1D' as Address,
    '0xdd94fF8651c612A170FD025Ab7bA4Ede1997bEEB' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
  [ChainIds.ARB]: new ChainDeployment(
    arbitrum,
    'http://localhost:8501',
    'http://localhost:3001',
    '0xD725fFF0b0aE3b1c64d87F9bC340bfb880AC6B1D' as Address,
    '0xdd94fF8651c612A170FD025Ab7bA4Ede1997bEEB' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
  [ChainIds.BASE]: new ChainDeployment(
    base,
    'http://localhost:8502',
    'http://localhost:3002',
    '0xD725fFF0b0aE3b1c64d87F9bC340bfb880AC6B1D' as Address,
    '0xdd94fF8651c612A170FD025Ab7bA4Ede1997bEEB' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
  [ChainIds.OPTIMISM]: new ChainDeployment(
    optimism,
    'http://localhost:8503',
    'http://localhost:3003',
    '0xD725fFF0b0aE3b1c64d87F9bC340bfb880AC6B1D' as Address,
    '0xdd94fF8651c612A170FD025Ab7bA4Ede1997bEEB' as Address,
    '0x4337084D9E255Ff0702461CF8895CE9E3b5Ff108' as Address,
  ),
} as Record<ChainIds, ChainDeployment>;
