import { Address } from 'viem';
import { MultichainToken, MultichainContract } from 'chain-abstraction';
import { BaseActionBuilder } from './BaseActionBuilder';
import { ActionManager } from '../ActionManager';
import { OutputAsset, SupplyActionData } from '../../types';
import { MorphoSupplyAction, MultichainMorpho } from '../../protocols';

export class MorphoActionBuilder extends BaseActionBuilder {
  constructor(
    private actionManager: ActionManager,
    private multichainClient: any,
  ) {
    super();
  }

  validate(data: SupplyActionData): void {
    const isValid = 'vault' in data && 'assets' in data && 'receiver' in data;

    if (!isValid) {
      throw new Error(`Invalid data for protocol Morpho`);
    }
  }

  createAction(outputAsset: OutputAsset, token: MultichainToken, getAccountAddress: (chainId: number) => Address): string {
    console.log('Creating MorphoSupplyAction with outputAsset:', outputAsset);

    const vaultAddress = outputAsset.protocolAddress;
    if (!vaultAddress) {
      throw new Error('Morpho vault address not provided in protocolAddress');
    }

    const receiverAddress = getAccountAddress(outputAsset.chainId);
    const morphoVaultContract = this.createMorphoVaultContract(vaultAddress, outputAsset.chainId);

    const morphoData = {
      vault: morphoVaultContract,
      assets: outputAsset.amount,
      receiver: receiverAddress,
    };

    // validate before registering
    this.validate(morphoData);

    return this.actionManager.addAction('morpho', new MorphoSupplyAction(morphoData));
  }

  private createMorphoVaultContract(vaultAddress: string, chainId: number): MultichainContract {
    return MultichainMorpho.createMultichainContract(this.multichainClient, [
      {
        chainId,
        address: vaultAddress,
      },
    ]);
  }
}
