import { Address } from 'viem';
import { MultichainToken } from 'chain-abstraction';
import { BaseActionBuilder } from './BaseActionBuilder';
import { ActionManager } from '../ActionManager';
import { OutputAsset, SupplyActionData } from '../../types';
import { EigenSupplyAction, MultichainEigen } from '../../protocols';

export class EigenActionBuilder extends BaseActionBuilder {
  constructor(
    private eigen: MultichainEigen,
    private actionManager: ActionManager,
  ) {
    super();
  }

  validate(data: SupplyActionData, outputAsset: OutputAsset, token?: MultichainToken | null): void {
    if (!token) {
      throw new Error('MultichainToken is required for Eigen protocol');
    }

    // Get the correct Eigen strategy manager address for the chain
    const eigenStrategyManagerAddress = this.eigen.addressOn(BigInt(outputAsset.chainId));
    if (!eigenStrategyManagerAddress) {
      throw new Error(`Eigen strategy manager not available on chain ${outputAsset.chainId}`);
    }

    const isValid = 'strategyManager' in data && 'strategyAddress' in data && 'token' in data && 'assets' in data;

    if (!isValid) {
      throw new Error(`Invalid data for protocol Eigen`);
    }
  }

  createAction(outputAsset: OutputAsset, token: MultichainToken): string {
    console.log('Creating EigenSupplyAction with outputAsset:', outputAsset);

    const strategyAddress = outputAsset.protocolAddress;
    const eigenStrategyManagerAddress = this.eigen.addressOn(BigInt(outputAsset.chainId));

    const eigenData = {
      strategyManager: this.eigen,
      strategyAddress: strategyAddress as Address,
      token: token,
      assets: outputAsset.amount,
    };

    // validate before registering
    this.validate(eigenData, outputAsset, token);

    outputAsset.protocolAddress = eigenStrategyManagerAddress;

    return this.actionManager.addAction('eigen', new EigenSupplyAction(eigenData));
  }
}
