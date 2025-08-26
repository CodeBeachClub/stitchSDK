import { Chain, PublicClient, defineChain, createPublicClient, http } from 'viem';
import { mainnet, arbitrum, base, optimism } from 'viem/chains';
import { BUNDLER_URLS, SupportedChainId } from '../config';

export class ClientFactory {
  static createClient(chain: Chain, chainId: SupportedChainId): PublicClient {
    const localChain = defineChain({
      ...chain,
      rpcUrls: {
        public: { http: [BUNDLER_URLS[chainId]] },
        default: { http: [BUNDLER_URLS[chainId]] },
      },
    });

    return createPublicClient({
      chain: localChain,
      transport: http(BUNDLER_URLS[chainId]),
    }) as any;
  }

  static createAllClients(): Record<SupportedChainId, PublicClient> {
    return {
      [mainnet.id]: this.createClient(mainnet, mainnet.id),
      [arbitrum.id]: this.createClient(arbitrum, arbitrum.id),
      [base.id]: this.createClient(base, base.id),
      [optimism.id]: this.createClient(optimism, optimism.id),
    };
  }
}
