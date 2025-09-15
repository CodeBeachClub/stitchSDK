import { Address } from 'viem';
import { MultichainToken } from 'chain-abstraction';
import { BaseActionBuilder } from './BaseActionBuilder';
import { ActionManager } from '../ActionManager';
import { OutputAsset, SupplyActionData } from '../../types';
import { AaveSupplyAction, MultichainAavePool } from '../../protocols';

export class AaveActionBuilder extends BaseActionBuilder {
  constructor(
    private aavePool: MultichainAavePool,
    private actionManager: ActionManager,
  ) {
    super();
  }

  validate(data: SupplyActionData, outputAsset: OutputAsset, token?: MultichainToken | null): void {
    if (!token) {
      throw new Error('MultichainToken is required for Aave protocol');
    }

    const isValid = 'pool' in data && 'asset' in data && 'amount' in data && 'onBehalfOf' in data;

    if (!isValid) {
      throw new Error(`Invalid data for protocol AAVE`);
    }
  }

  createAction(outputAsset: OutputAsset, token: MultichainToken, getAccountAddress: (chainId: number) => Address): string {
    console.log('Creating AaveSupplyAction with outputAsset:', outputAsset);

    const aaveReceiverAddress = getAccountAddress(outputAsset.chainId);
    const aavePoolAddress = this.aavePool.addressOn(BigInt(outputAsset.chainId));

    if (!aavePoolAddress) {
      throw new Error(`Aave pool not available on chain ${outputAsset.chainId}`);
    }

    const aaveData = {
      pool: this.aavePool,
      asset: token,
      amount: outputAsset.amount,
      onBehalfOf: aaveReceiverAddress,
      refCode: 0,
    };

    // validate before registering
    this.validate(aaveData, outputAsset, token);

    outputAsset.protocolAddress = aavePoolAddress!;

    return this.actionManager.addAction('aave', new AaveSupplyAction(aaveData));
  }
}
