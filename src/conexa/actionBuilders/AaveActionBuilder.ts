import { Address } from 'viem';
import { MultichainToken } from 'chain-abstraction';
import { BaseActionBuilder } from './BaseActionBuilder';
import { ActionManager } from '../ActionManager';
import { OutputAsset } from '../../types';
import { AaveSupplyAction, MultichainAavePool } from '../../protocols';

export class AaveActionBuilder extends BaseActionBuilder {
  constructor(
    private aavePool: MultichainAavePool,
    private actionManager: ActionManager,
  ) {
    super();
  }

  createAction(outputAsset: OutputAsset, token: MultichainToken, getAccountAddress: (chainId: number) => Address): AaveSupplyAction {
    console.log('Creating AaveSupplyAction with outputAsset:', outputAsset);

    const aaveReceiverAddress = getAccountAddress(outputAsset.chainId);
    const aavePoolAddress = this.aavePool.addressOn(BigInt(outputAsset.chainId));

    if (!aavePoolAddress) {
      throw new Error(`Aave pool not available on chain ${outputAsset.chainId}`);
    }

    outputAsset.protocolAddress = aavePoolAddress!;

    return new AaveSupplyAction(this.aavePool, token, outputAsset.amount, aaveReceiverAddress, 0);
  }
}
