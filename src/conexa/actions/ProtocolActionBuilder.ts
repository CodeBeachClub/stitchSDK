import { Address } from 'viem';
import { BaseAction, MultichainToken } from 'chain-abstraction';
import { OutputAsset, SupplyAction, SupportedProtocol } from '../../types';
import { ActionManager } from '../ActionManager';
import { ActionBuilderFactory } from '../factories';
import { MultichainAavePool, MultichainEigen, MultichainLido, MultichainMorpho } from '../../protocols';

export class ProtocolActionBuilder {
  private factory: ActionBuilderFactory;

  constructor(
    private actionManager: ActionManager,
    private multichainClient: any,
    private aavePool: MultichainAavePool,
    private eigen: MultichainEigen,
    private lido: MultichainLido,
    private morpho: MultichainMorpho,
  ) {
    this.factory = new ActionBuilderFactory(actionManager, aavePool, eigen, lido, morpho, multichainClient);
  }

  createAction(
    protocol: SupportedProtocol,
    outputAsset: OutputAsset,
    outputMultichainToken: MultichainToken | null,
    getAccountAddress: (chainId: number) => Address,
  ): SupplyAction {
    const builder = this.factory.getActionBuilder(protocol);

    return builder.createAction(outputAsset, outputMultichainToken, getAccountAddress);
  }
}
