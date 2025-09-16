import { BaseActionBuilder } from './BaseActionBuilder';
import { ActionManager } from '../ActionManager';
import { OutputAsset, SupplyActionData } from '../../types';
import { LidoSupplyAction, MultichainLido } from '../../protocols';

export class LidoActionBuilder extends BaseActionBuilder {
  constructor(
    private lido: MultichainLido,
    private actionManager: ActionManager,
  ) {
    super();
  }

  validate(data: SupplyActionData, outputAsset: OutputAsset): void {
    if (outputAsset.chainId !== 1) {
      throw new Error('Lido protocol only supports Ethereum mainnet (chainId: 1)');
    }

    // Validate that the amount is in wei (native ETH)
    if (outputAsset.amount <= 0n) {
      throw new Error('Lido amount must be greater than 0');
    }

    const isValid = 'lido' in data && 'amountWei' in data;

    if (!isValid) {
      throw new Error(`Invalid data for protocol Lido`);
    }
  }

  createAction(outputAsset: OutputAsset): string {
    console.log('Creating LidoSupplyAction with outputAsset:', outputAsset);

    const lidoData = {
      lido: this.lido,
      amountWei: outputAsset.amount, // amount is already in wei for native ETH
    };

    // validate before registering
    this.validate(lidoData, outputAsset);

    return this.actionManager.addAction('lido', new LidoSupplyAction(lidoData));
  }
}
