import { CrossChainConfig, MultichainClient } from 'chain-abstraction';
import { ChainIds } from '../enums/ChainIds';
import { ChainDeployment } from 'conexa/config/ChainDeployment';

export function createCrossChainConfig(deployments: Record<ChainIds, ChainDeployment>) {
  const chainsInfoOverride = [
    {
      chainId: BigInt(ChainIds.ETH),
      publicClient: deployments[ChainIds.ETH].getPublicClient(),
      paymasterAddress: deployments[ChainIds.ETH].paymaster,
      bundlerUrl: deployments[ChainIds.ETH].bundlerUrl,
    },
    {
      chainId: BigInt(ChainIds.ARB),
      publicClient: deployments[ChainIds.ARB].getPublicClient(),
      paymasterAddress: deployments[ChainIds.ARB].paymaster,
      bundlerUrl: deployments[ChainIds.ARB].bundlerUrl,
    },
    {
      chainId: BigInt(ChainIds.BASE),
      publicClient: deployments[ChainIds.BASE].getPublicClient(),
      paymasterAddress: deployments[ChainIds.BASE].paymaster,
      bundlerUrl: deployments[ChainIds.BASE].bundlerUrl,
    },
    {
      chainId: BigInt(ChainIds.OPTIMISM),
      publicClient: deployments[ChainIds.OPTIMISM].getPublicClient(),
      paymasterAddress: deployments[ChainIds.OPTIMISM].paymaster,
      bundlerUrl: deployments[ChainIds.OPTIMISM].bundlerUrl,
    },
  ];

  const crossChainConfig: CrossChainConfig = {
    chainsInfoOverride,
    expireTimeSeconds: 3600,
    execTimeoutSeconds: 1000,
  };

  const multichainClient = new MultichainClient(chainsInfoOverride.map((c) => c.publicClient));

  return { crossChainConfig, multichainClient };
}
