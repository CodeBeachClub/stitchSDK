import { Address } from 'viem';
import { MultichainContract, MultichainToken } from 'chain-abstraction';
import { OutputAsset, SupplyAction, MultichainContractFactory, OutcomeIndex } from '../../types';
import {
  AaveSupplyAction,
  BeefySupplyAction,
  EigenSupplyAction,
  LidoSupplyAction,
  LimitlessSupplyAction,
  MorphoSupplyAction,
  OriginEtherSupplyAction,
  PendleSupplyAction,
  TenderizeSupplyAction,
  UnwrapAction,
  WrapAction,
  YearnSupplyAction,
  MultichainAavePool,
  MultichainBeefy,
  MultichainEigen,
  MultichainLido,
  MultichainLimitless,
  MultichainMorpho,
  MultichainOriginEther,
  MultichainPendle,
  MultichainTenderize,
  MultichainYearn,
  MultichainWeth,
} from '../../protocols';

import { SupportedProtocols } from '../enums/SupportedProtocols';

type CreateActionFunction = (outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address) => SupplyAction;
type ApproveReceiverFn = (outputAsset: OutputAsset, chainId: bigint) => Address;

export class ProtocolActionBuilder {
  public readonly protocolBuilders: Record<SupportedProtocols, CreateActionFunction>;
  public readonly approveReceivers: Record<SupportedProtocols, ApproveReceiverFn>;

  constructor(
    private readonly aavePool: MultichainAavePool,
    private readonly eigen: MultichainEigen,
    private readonly lido: MultichainLido,
    private readonly pendle: MultichainPendle,
    private readonly weth: MultichainWeth,
  ) {
    this.protocolBuilders = {
      [SupportedProtocols.AAVE]: this.createAaveAction.bind(this),
      [SupportedProtocols.AAVE_PERMIT]: this.createAaveAction.bind(this),
      [SupportedProtocols.BEEFY]: this.createBeefyAction.bind(this),
      [SupportedProtocols.EIGEN]: this.createEigenAction.bind(this),
      [SupportedProtocols.LIDO]: this.createLidoAction.bind(this),
      [SupportedProtocols.LIMITLESS]: this.createLimitlessAction.bind(this),
      [SupportedProtocols.MORPHO]: this.createMorphoAction.bind(this),
      [SupportedProtocols.OETH]: this.createOriginEtherAction.bind(this),
      [SupportedProtocols.PENDLE]: this.createPendleAction.bind(this),
      [SupportedProtocols.TENDERIZE]: this.createTenderizeAction.bind(this),
      [SupportedProtocols.YEARN]: this.createYearnAction.bind(this),
      [SupportedProtocols.WRAP]: this.createWrapAction.bind(this),
      [SupportedProtocols.UNWRAP]: this.createUnwrapAction.bind(this),
    };

    this.approveReceivers = {
      [SupportedProtocols.PENDLE]: (_, chainId) => this.pendle.addressOn(chainId),
      [SupportedProtocols.EIGEN]: (_, chainId) => this.eigen.addressOn(chainId),
      [SupportedProtocols.AAVE]: (asset) => asset.protocolAddress as Address,
      [SupportedProtocols.AAVE_PERMIT]: (asset) => asset.protocolAddress as Address,
      [SupportedProtocols.BEEFY]: (asset) => asset.protocolAddress as Address,
      [SupportedProtocols.LIDO]: (asset) => asset.protocolAddress as Address,
      [SupportedProtocols.LIMITLESS]: (asset) => asset.protocolAddress as Address,
      [SupportedProtocols.MORPHO]: (asset) => asset.protocolAddress as Address,
      [SupportedProtocols.OETH]: (asset) => asset.protocolAddress as Address,
      [SupportedProtocols.TENDERIZE]: (asset) => asset.protocolAddress as Address,
      [SupportedProtocols.YEARN]: (asset) => asset.protocolAddress as Address,
      [SupportedProtocols.WRAP]: (_, chainId) => this.weth.addressOn(chainId),
      [SupportedProtocols.UNWRAP]: (_, chainId) => this.weth.addressOn(chainId),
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

  createLimitlessAction(outputAsset: OutputAsset, token?: MultichainToken | null): LimitlessSupplyAction {
    console.log('Creating LimitlessSupplyAction with outputAsset:', outputAsset);

    if (outputAsset.outcomeIndex === undefined || outputAsset.outcomeIndex === null || !Object.values(OutcomeIndex).includes(outputAsset.outcomeIndex)) {
      throw new Error('Outcome index is required and must be a valid OutcomeIndex value');
    }

    const marketAddress = outputAsset.protocolAddress;
    if (!marketAddress) {
      throw new Error('Morpho vault address not provided in protocolAddress');
    }

    const marketContract = this.createMultichainContract(MultichainLimitless, marketAddress, outputAsset.chainId);

    return new LimitlessSupplyAction(marketContract, outputAsset.amount, outputAsset.outcomeIndex, 0n);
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

    const vaultContract = this.createMultichainContract(MultichainOriginEther, vaultAddress, outputAsset.chainId);
    const minSuplyAmount = outputAsset.amount - outputAsset.amount / 100n;

    return new OriginEtherSupplyAction(vaultContract, token, outputAsset.amount, minSuplyAmount);
  }

  createPendleAction(outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address): PendleSupplyAction {
    if (!token) throw new Error('Token is required for Pendle action');
    if (!getAccountAddress) throw new Error('Account address getter is required for Pendle action');
    console.log('Creating PendleSupplyAction with outputAsset:', outputAsset);

    const marketAddress = outputAsset.protocolAddress as Address;
    if (!marketAddress) {
      throw new Error('Pendle contract address not provided in protocolAddress');
    }

    const receiverAddress = getAccountAddress(outputAsset.chainId);

    return new PendleSupplyAction(this.pendle, marketAddress, token, outputAsset.amount, receiverAddress, 0n);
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

  createWrapAction(outputAsset: OutputAsset): WrapAction {
    return new WrapAction(this.weth, outputAsset.amount);
  }

  createUnwrapAction(outputAsset: OutputAsset): UnwrapAction {
    return new UnwrapAction(this.weth, outputAsset.amount);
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
