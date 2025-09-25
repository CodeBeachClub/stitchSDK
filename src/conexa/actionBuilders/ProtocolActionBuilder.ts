import { Address } from 'viem';
import { MultichainContract, MultichainToken } from 'chain-abstraction';
import { OutputAsset, SupplyAction, MultichainContractFactory } from '../../types';
import {
  AaveSupplyAction,
  BeefySupplyAction,
  EigenSupplyAction,
  LidoSupplyAction,
  MorphoSupplyAction,
  OriginEtherSupplyAction,
  TenderizeSupplyAction,
  YearnSupplyAction,
  MultichainAavePool,
  MultichainBeefy,
  MultichainEigen,
  MultichainLido,
  MultichainMorpho,
  MultichainOriginEther,
  MultichainTenderize,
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
      [SupportedProtocols.OETH]: this.createOriginEtherAction.bind(this),
      [SupportedProtocols.TENDERIZE]: this.createTenderizeAction.bind(this),
      [SupportedProtocols.YEARN]: this.createYearnAction.bind(this),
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

    const beefyVaultContract = this.createMultichainContract(MultichainBeefy, vaultAddress, outputAsset.chainId);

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
    const morphoVaultContract = this.createMultichainContract(MultichainMorpho, vaultAddress, outputAsset.chainId);

    return new MorphoSupplyAction(morphoVaultContract, outputAsset.amount, receiverAddress);
  }

  createOriginEtherAction(outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address): OriginEtherSupplyAction {
    if (!token) throw new Error('Token is required for Origin Ether action');
    if (!getAccountAddress) throw new Error('Account address getter is required for Origin Ether action');
    console.log('Creating OriginEtherSupplyAction with outputAsset:', outputAsset);

    const vaultAddress = outputAsset.protocolAddress;
    if (!vaultAddress) {
      throw new Error('Origin Ether vault address not provided in protocolAddress');
    }

    const vaultContract = this.createMultichainContract(MultichainMorpho, vaultAddress, outputAsset.chainId);
    const minSuplyAmount = outputAsset.amount - outputAsset.amount / 100n;

    return new OriginEtherSupplyAction(vaultContract, token, outputAsset.amount, minSuplyAmount);
  }

  createTenderizeAction(outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address): TenderizeSupplyAction {
    if (!token) throw new Error('Token is required for Morpho action');
    if (!getAccountAddress) throw new Error('Account address getter is required for Tenderize action');
    console.log('Creating TenderizeSupplyAction with outputAsset:', outputAsset);

    const marketAddress = outputAsset.protocolAddress;
    if (!marketAddress) {
      throw new Error('Tenderize contract address not provided in protocolAddress');
    }

    const receiverAddress = getAccountAddress(outputAsset.chainId);
    const marketContract = this.createMultichainContract(MultichainTenderize, marketAddress, outputAsset.chainId);

    return new TenderizeSupplyAction(marketContract, outputAsset.amount, receiverAddress);
  }

  createYearnAction(outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address): YearnSupplyAction {
    if (!token) throw new Error('Token is required for Yearn action');
    if (!getAccountAddress) throw new Error('Account address getter is required for Yearn action');
    console.log('Creating YearnSupplyAction with outputAsset:', outputAsset);

    const vaultAddress = outputAsset.protocolAddress;
    if (!vaultAddress) {
      throw new Error('Yearn vault address not provided in protocolAddress');
    }

    const receiverAddress = getAccountAddress(outputAsset.chainId);
    const yearnVaultContract = this.createMultichainContract(MultichainYearn, vaultAddress, outputAsset.chainId);

    return new YearnSupplyAction(yearnVaultContract, outputAsset.amount, receiverAddress);
  }

  private createMultichainContract(factory: MultichainContractFactory, vaultAddress: string, chainId: number): MultichainContract {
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
