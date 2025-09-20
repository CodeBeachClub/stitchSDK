import { CrossChainConfig, MultichainClient } from 'chain-abstraction';
import { deployments } from '../config/ChainDeployment';
import { ChainIds } from '../enums/ChainIds';

export class CrossChainSdkFactory {
  static createConfig(): CrossChainConfig {
    return {
      chains: [
        {
          chainId: BigInt(ChainIds.ETH),
          publicClient: deployments[ChainIds.ETH].getPublicClient(),
          paymasterAddress: deployments[ChainIds.ETH].paymaster,
        },
        {
          chainId: BigInt(ChainIds.ARB),
          publicClient: deployments[ChainIds.ARB].getPublicClient(),
          paymasterAddress: deployments[ChainIds.ARB].paymaster,
        },
        {
          chainId: BigInt(ChainIds.BASE),
          publicClient: deployments[ChainIds.BASE].getPublicClient(),
          paymasterAddress: deployments[ChainIds.BASE].paymaster,
        },
        {
          chainId: BigInt(ChainIds.OPTIMISM),
          publicClient: deployments[ChainIds.OPTIMISM].getPublicClient(),
          paymasterAddress: deployments[ChainIds.OPTIMISM].paymaster,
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
