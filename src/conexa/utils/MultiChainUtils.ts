import { CrossChainConfig, MultichainClient } from 'chain-abstraction';
import { ChainIds } from '../enums/ChainIds';
import { ChainDeployment } from 'conexa/config/ChainDeployment';

export function createCrossChainConfig(deployments: Record<ChainIds, ChainDeployment>) {
  const chains = [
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
  ];

  const crossChainConfig: CrossChainConfig = {
    chains,
    preferredProviders: [],
    expireTimeSeconds: 3600,
    execTimeoutSeconds: 100,
  };

  const multichainClient = new MultichainClient(chains.map((c) => c.publicClient));

  return { crossChainConfig, multichainClient };
}
