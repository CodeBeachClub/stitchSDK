import { Chain, PublicClient } from 'viem';
import { CrossChainConfig, CrossChainSdk, MultichainClient } from 'chain-abstraction';
import { SUPPORTED_CHAINS, PAYMASTER_ADDRESSES, SupportedChainId } from '../config';
import { ClientFactory } from './ClientFactory';
import { mainnet, arbitrum, base } from 'viem/chains';

export class CrossChainSdkFactory {
  static createConfig(clients: Record<SupportedChainId, PublicClient>): CrossChainConfig {
    return {
      chains: [
        {
          chainId: BigInt(SUPPORTED_CHAINS.ETH),
          publicClient: clients[mainnet.id],
          paymasterAddress: PAYMASTER_ADDRESSES[mainnet.id],
        },
        {
          chainId: BigInt(SUPPORTED_CHAINS.ARB),
          publicClient: clients[arbitrum.id],
          paymasterAddress: PAYMASTER_ADDRESSES[arbitrum.id],
        },
        {
          chainId: BigInt(SUPPORTED_CHAINS.BASE),
          publicClient: clients[base.id],
          paymasterAddress: PAYMASTER_ADDRESSES[base.id],
        },
      ],
      preferredProviders: [],
      expireTimeSeconds: 3600,
    };
  }

  static createMultichainClient(): MultichainClient {
    const clients = ClientFactory.createAllClients();
    return new MultichainClient(Object.values(clients));
  }
}
