import { PublicClient } from 'viem';
import { CrossChainConfig, MultichainClient } from 'chain-abstraction';
import { SupportedChainId } from '../config';
import { mainnet, arbitrum, base } from 'viem/chains';
import { DEPLOYMENTS } from '../config/ChainDeployment';
import { ChainIds } from '../enums/ChainIds';

export class CrossChainSdkFactory {
  static createConfig(): CrossChainConfig {
    return {
      chains: [
        {
          chainId: BigInt(ChainIds.ETH),
          publicClient: DEPLOYMENTS[ChainIds.ETH].getPublicClient(),
          paymasterAddress: DEPLOYMENTS[ChainIds.ETH].paymaster,
        },
        {
          chainId: BigInt(ChainIds.ETH),
          publicClient: DEPLOYMENTS[ChainIds.ARB].getPublicClient(),
          paymasterAddress: DEPLOYMENTS[ChainIds.ARB].paymaster,
        },
        {
          chainId: BigInt(ChainIds.ETH),
          publicClient: DEPLOYMENTS[ChainIds.BASE].getPublicClient(),
          paymasterAddress: DEPLOYMENTS[ChainIds.BASE].paymaster,
        },
      ],
      preferredProviders: [],
      expireTimeSeconds: 3600,
    };
  }

  static createMultichainClient(): MultichainClient {
    const publicClients = this.createConfig().chains.map((chain) => chain.publicClient);

    return new MultichainClient(publicClients);
  }
}
