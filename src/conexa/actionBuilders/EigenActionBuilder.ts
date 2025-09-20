import { Address } from 'viem';
import { MultichainToken } from 'chain-abstraction';
import { BaseActionBuilder } from './BaseActionBuilder';
import { ActionManager } from '../ActionManager';
import { OutputAsset } from '../../types';
import { EigenSupplyAction, MultichainEigen } from '../../protocols';

export class EigenActionBuilder extends BaseActionBuilder {
  constructor(
    private eigen: MultichainEigen,
    private actionManager: ActionManager,
  ) {
    super();
  }

  createAction(outputAsset: OutputAsset, token: MultichainToken): EigenSupplyAction {
    console.log('Creating EigenSupplyAction with outputAsset:', outputAsset);

    const strategyAddress = outputAsset.protocolAddress;
    const eigenStrategyManagerAddress = this.eigen.addressOn(BigInt(outputAsset.chainId));

    const eigenData = {
      strategyManager: this.eigen,
      strategyAddress: strategyAddress as Address,
      token: token,
      amount: outputAsset.amount,
    };

    outputAsset.protocolAddress = eigenStrategyManagerAddress;

    return new EigenSupplyAction(
      this.eigen,
      strategyAddress as Address,
      token,
      outputAsset.amount
    );
  }
}
