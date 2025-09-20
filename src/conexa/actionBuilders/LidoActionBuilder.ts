import { BaseActionBuilder } from './BaseActionBuilder';
import { ActionManager } from '../ActionManager';
import { OutputAsset } from '../../types';
import { LidoSupplyAction, MultichainLido } from '../../protocols';

export class LidoActionBuilder extends BaseActionBuilder {
  constructor(
    private lido: MultichainLido,
    private actionManager: ActionManager,
  ) {
    super();
  }

  createAction(outputAsset: OutputAsset): LidoSupplyAction {
    console.log('Creating LidoSupplyAction with outputAsset:', outputAsset);

    return new LidoSupplyAction(this.lido, outputAsset.amount);
  }
}
