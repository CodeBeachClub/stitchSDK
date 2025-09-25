import { Address } from 'viem';
import { MultichainContract, MultichainToken } from 'chain-abstraction';
import { OutputAsset, SupplyAction } from '../../types';
import {
  AaveSupplyAction,
  BeefySupplyAction,
  EigenSupplyAction,
  LidoSupplyAction,
  MorphoSupplyAction,
  YearnSupplyAction,
  MultichainAavePool,
  MultichainBeefy,
  MultichainEigen,
  MultichainLido,
  MultichainMorpho,
  MultichainYearn,
} from '../../protocols';

import { SupportedProtocols } from '../enums/SupportedProtocols';

type CreateActionFunction = (outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address) => SupplyAction;

export class ProtocolActionBuilder {
  public readonly protocolBuilders: Record<SupportedProtocols, CreateActionFunction>;

  constructor(
    private readonly aavePool: MultichainAavePool,
    private readonly beefy: MultichainBeefy,
    private readonly eigen: MultichainEigen,
    private readonly lido: MultichainLido,
    private readonly morpho: MultichainMorpho,
  ) {
    this.protocolBuilders = {
      [SupportedProtocols.AAVE]: this.createAaveAction.bind(this),
      [SupportedProtocols.AAVE_PERMIT]: this.createAaveAction.bind(this),
      [SupportedProtocols.BEEFY]: this.createBeefyAction.bind(this),
      [SupportedProtocols.EIGEN]: this.createEigenAction.bind(this),
      [SupportedProtocols.LIDO]: this.createLidoAction.bind(this),
      [SupportedProtocols.MORPHO]: this.createMorphoAction.bind(this),
      [SupportedProtocols.YEARN]: this.createMorphoAction.bind(this),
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

  createBeefyAction(outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address): BeefySupplyAction {
    if (!token) throw new Error('Token is required for Beefy action');
    if (!getAccountAddress) throw new Error('Account address getter is required for Beefy action');
    console.log('Creating BeefySupplyAction with outputAsset:', outputAsset);

    const vaultAddress = outputAsset.protocolAddress;
    if (!vaultAddress) {
      throw new Error('Beefy vault address not provided in protocolAddress');
    }

    const beefyVaultContract = this.createVaultContract(MultichainBeefy, vaultAddress, outputAsset.chainId);

    return new BeefySupplyAction(beefyVaultContract, outputAsset.amount);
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
    const morphoVaultContract = this.createVaultContract(MultichainMorpho, vaultAddress, outputAsset.chainId);

    return new MorphoSupplyAction(morphoVaultContract, outputAsset.amount, receiverAddress);
  }

  createYearnAction(outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address): YearnSupplyAction {
    if (!token) throw new Error('Token is required for Yearn action');
    if (!getAccountAddress) throw new Error('Account address getter is required for Yearn action');
    console.log('Creating YearnSupplyAction with outputAsset:', outputAsset);

    const vaultAddress = outputAsset.protocolAddress;
    if (!vaultAddress) {
      throw new Error('Morpho vault address not provided in protocolAddress');
    }

    const receiverAddress = getAccountAddress(outputAsset.chainId);
    const yearnVaultContract = this.createVaultContract(MultichainYearn, vaultAddress, outputAsset.chainId);

    return new YearnSupplyAction(yearnVaultContract, outputAsset.amount, receiverAddress);
  }

  private createVaultContract(
    factory: typeof MultichainMorpho | typeof MultichainBeefy | typeof MultichainYearn,
    vaultAddress: string,
    chainId: number,
  ): MultichainContract {
    return factory.createMultichainContract({} as any, [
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
