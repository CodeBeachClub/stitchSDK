import { Address } from 'viem';
import { MultichainContract, MultichainToken } from 'chain-abstraction';
import { OutputAsset, SupplyAction } from '../../types';
import {
  AaveSupplyAction,
  EigenSupplyAction,
  LidoSupplyAction,
  MorphoSupplyAction,
  MultichainAavePool,
  MultichainEigen,
  MultichainLido,
  MultichainMorpho,
} from '../../protocols';

import { SupportedProtocols } from '../enums/SupportedProtocols';

type CreateActionFunction = (outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address) => SupplyAction;

export class ProtocolActionBuilder {
  public readonly protocolBuilders: Record<SupportedProtocols, CreateActionFunction>;

  constructor(
    private readonly aavePool: MultichainAavePool,
    private readonly eigen: MultichainEigen,
    private readonly lido: MultichainLido,
    private readonly morpho: MultichainMorpho,
  ) {
    this.protocolBuilders = {
      [SupportedProtocols.AAVE]: this.createAaveAction.bind(this),
      [SupportedProtocols.AAVE_PERMIT]: this.createAaveAction.bind(this),
      [SupportedProtocols.EIGEN]: this.createEigenAction.bind(this),
      [SupportedProtocols.LIDO]: this.createLidoAction.bind(this),
      [SupportedProtocols.MORPHO]: this.createMorphoAction.bind(this),
    };
  }

  createAaveAction(outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address): AaveSupplyAction {
    if (!token) throw new Error('Token is required for Aave action');
    if (!getAccountAddress) throw new Error('Account address getter is required for Aave action');
    console.log('Creating AaveSupplyAction with outputAsset:', outputAsset);

    const aaveReceiverAddress = getAccountAddress(outputAsset.chainId);
    const aavePoolAddress = this.aavePool.addressOn(BigInt(outputAsset.chainId));

    if (!aavePoolAddress) {
      throw new Error(`Aave pool not available on chain ${outputAsset.chainId}`);
    }

    outputAsset.protocolAddress = aavePoolAddress!;

    return new AaveSupplyAction(this.aavePool, token, outputAsset.amount, aaveReceiverAddress, 0);
  }

  createEigenAction(outputAsset: OutputAsset, token?: MultichainToken | null): EigenSupplyAction {
    if (!token) throw new Error('Token is required for Eigen action');
    console.log('Creating EigenSupplyAction with outputAsset:', outputAsset);

    const strategyAddress = outputAsset.protocolAddress;
    outputAsset.protocolAddress = this.eigen.addressOn(BigInt(outputAsset.chainId));

    return new EigenSupplyAction(this.eigen, strategyAddress as Address, token, outputAsset.amount);
  }

  createLidoAction(outputAsset: OutputAsset, token?: MultichainToken | null): LidoSupplyAction {
    console.log('Creating LidoSupplyAction with outputAsset:', outputAsset);

    return new LidoSupplyAction(this.lido, outputAsset.amount);
  }

  createMorphoAction(outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address): MorphoSupplyAction {
    if (!token) throw new Error('Token is required for Morpho action');
    if (!getAccountAddress) throw new Error('Account address getter is required for Morpho action');
    console.log('Creating MorphoSupplyAction with outputAsset:', outputAsset);

    const vaultAddress = outputAsset.protocolAddress;
    if (!vaultAddress) {
      throw new Error('Morpho vault address not provided in protocolAddress');
    }

    const receiverAddress = getAccountAddress(outputAsset.chainId);
    const morphoVaultContract = this.createMorphoVaultContract(vaultAddress, outputAsset.chainId);

    return new MorphoSupplyAction(morphoVaultContract, outputAsset.amount, receiverAddress);
  }

  private createMorphoVaultContract(vaultAddress: string, chainId: number): MultichainContract {
    return MultichainMorpho.createMultichainContract({} as any, [
      {
        chainId,
        address: vaultAddress,
      },
    ]);
  }

  createAction(
    protocol: SupportedProtocols,
    outputAsset: OutputAsset,
    outputMultichainToken: MultichainToken | null,
    getAccountAddress: (chainId: number) => Address,
  ): SupplyAction {
    return this.protocolBuilders[protocol](outputAsset, outputMultichainToken, getAccountAddress);
  }
}
