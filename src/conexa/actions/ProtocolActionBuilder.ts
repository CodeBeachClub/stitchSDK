import { Address } from 'viem';
import { MultichainToken, MultichainContract } from 'chain-abstraction';
import { OutputAsset, SupportedProtocol } from '../../types';
import { 
  MultichainAavePool,
  MultichainEigen,
  MultichainLido,
  MultichainMorpho
} from '../../protocols';
import { ActionManager } from '../ActionManager';

export class ProtocolActionBuilder {
  constructor(
    private actionManager: ActionManager,
    private aavePool: MultichainAavePool,
    private eigen: MultichainEigen,
    private lido: MultichainLido,
    private morpho: MultichainMorpho,
    private multichainClient: any
  ) {}

  createAction(
    protocol: SupportedProtocol,
    outputAsset: OutputAsset,
    outputMultichainToken: MultichainToken | null,
    getAccountAddress: (chainId: number) => Address
  ): string {
    switch (protocol) {
      case 'morpho':
        return this.createMorphoAction(outputAsset, getAccountAddress);
      
      case 'aave':
        if (!outputMultichainToken) {
          throw new Error('MultichainToken is required for Aave protocol');
        }
        return this.createAaveAction(outputAsset, outputMultichainToken, getAccountAddress);
      
      case 'lido':
        return this.createLidoAction(outputAsset);
      
      case 'eigen':
        if (!outputMultichainToken) {
          throw new Error('MultichainToken is required for Eigen protocol');
        }
        return this.createEigenAction(outputAsset, outputMultichainToken);
      
      default:
        throw new Error(`Unsupported protocol: ${protocol}`);
    }
  }

  private createMorphoAction(outputAsset: OutputAsset, getAccountAddress: (chainId: number) => Address): string {
    console.log('Creating MorphoSupplyAction with outputAsset:', outputAsset);
    
    const vaultAddress = outputAsset.protocolAddress;
    if (!vaultAddress) {
      throw new Error('Morpho vault address not provided in protocolAddress');
    }
    
    const morphoVaultContract = this.createMorphoVaultContract(vaultAddress as Address, outputAsset.chainId);
    const receiverAddress = getAccountAddress(outputAsset.chainId);

    const morphoData = {
      vault: morphoVaultContract,
      assets: outputAsset.amount,
      receiver: receiverAddress,
    };

    return this.actionManager.addAction('morpho', morphoData);
  }

  private createAaveAction(
    outputAsset: OutputAsset, 
    outputMultichainToken: MultichainToken,
    getAccountAddress: (chainId: number) => Address
  ): string {
    console.log('Creating AaveSupplyAction with outputAsset:', outputAsset);
    
    const aaveReceiverAddress = getAccountAddress(outputAsset.chainId);

    // Get the correct Aave pool address for the chain
    const aavePoolAddress = this.aavePool.addressOn(BigInt(outputAsset.chainId));
    if (!aavePoolAddress) {
      throw new Error(`Aave pool not available on chain ${outputAsset.chainId}`);
    }

    const aaveData = {
      pool: this.aavePool,
      asset: outputMultichainToken,
      amount: outputAsset.amount,
      onBehalfOf: aaveReceiverAddress,
      refCode: 0,
    };

    outputAsset.protocolAddress = aavePoolAddress;

    return this.actionManager.addAction('aave', aaveData);
  }

  private createLidoAction(outputAsset: OutputAsset): string {
    console.log('Creating LidoSupplyAction with outputAsset:', outputAsset);

    // Validate that Lido is only used on Ethereum mainnet
    if (outputAsset.chainId !== 1) {
      throw new Error('Lido protocol only supports Ethereum mainnet (chainId: 1)');
    }

    // Validate that the amount is in wei (native ETH)
    if (outputAsset.amount <= 0n) {
      throw new Error('Lido amount must be greater than 0');
    }

    const lidoData = {
      lido: this.lido,
      amountWei: outputAsset.amount, // amount is already in wei for native ETH
    };

    return this.actionManager.addAction('lido', lidoData);
  }

  private createEigenAction(outputAsset: OutputAsset, outputMultichainToken: MultichainToken): string {
    console.log('Creating EigenSupplyAction with outputAsset:', outputAsset);
    
    // Get the correct Eigen strategy manager address for the chain
    const eigenStrategyManagerAddress = this.eigen.addressOn(BigInt(outputAsset.chainId));
    if (!eigenStrategyManagerAddress) {
      throw new Error(`Eigen strategy manager not available on chain ${outputAsset.chainId}`);
    }

    const strategyAddress = outputAsset.protocolAddress;
    if (!strategyAddress) {
      throw new Error('Eigen strategy address not provided in protocolAddress');
    }
    
    const eigenData = {
      strategyManager: this.eigen,
      strategyAddress: strategyAddress as Address,
      token: outputMultichainToken,
      assets: outputAsset.amount,
    };

    outputAsset.protocolAddress = eigenStrategyManagerAddress;

    return this.actionManager.addAction('eigen', eigenData);
  }

  private createMorphoVaultContract(vaultAddress: Address, chainId: number): MultichainContract {
    const deployments: Array<[bigint, Address]> = [
      [BigInt(chainId), vaultAddress]
    ];
    return MultichainMorpho.createMultichainContract(this.multichainClient, deployments);
  }
}
