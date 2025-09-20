import { Address } from 'viem';
import { MultichainToken } from 'chain-abstraction';
import { OutputAsset, SupplyAction } from '../../types';
import { ActionManager } from '../ActionManager';
import { MultichainAavePool, MultichainEigen, MultichainLido, MultichainMorpho } from '../../protocols';
import { AaveActionBuilder } from './AaveActionBuilder';
import { BaseActionBuilder } from './BaseActionBuilder';
import { SupportedProtocols } from '../enums/SupportedProtocols';

export class ProtocolActionBuilder {
  private readonly protocolBuilders: Record<SupportedProtocols, BaseActionBuilder>;

  constructor(actionManager: ActionManager, aavePool: MultichainAavePool, eigen: MultichainEigen, lido: MultichainLido, morpho: MultichainMorpho) {
    this.protocolBuilders = {
      [SupportedProtocols.AAVE]: new AaveActionBuilder(aavePool, actionManager),
      [SupportedProtocols.AAVE_PERMIT]: new AaveActionBuilder(aavePool, actionManager),
      [SupportedProtocols.EIGEN]: new AaveActionBuilder(eigen, actionManager),
      [SupportedProtocols.LIDO]: new AaveActionBuilder(lido, actionManager),
      [SupportedProtocols.MORPHO]: new AaveActionBuilder(morpho, actionManager),
    };
  }

  createAction(
    protocol: SupportedProtocols,
    outputAsset: OutputAsset,
    outputMultichainToken: MultichainToken | null,
    getAccountAddress: (chainId: number) => Address,
  ): SupplyAction {
    return this.protocolBuilders[protocol].createAction(outputAsset, outputMultichainToken, getAccountAddress);
  }
}
