import { Address } from 'viem';
import { MultichainToken, MultichainContract } from 'chain-abstraction';
import { BaseActionBuilder } from './BaseActionBuilder';
import { ActionManager } from '../ActionManager';
import { OutputAsset } from '../../types';
import { MorphoSupplyAction, MultichainMorpho } from '../../protocols';

export class MorphoActionBuilder extends BaseActionBuilder {
  constructor(
    private actionManager: ActionManager,
    private multichainClient: any,
  ) {
    super();
  }

  createAction(outputAsset: OutputAsset, token: MultichainToken, getAccountAddress: (chainId: number) => Address): MorphoSupplyAction {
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

    return new MorphoSupplyAction(
      morphoVaultContract,
      outputAsset.amount,
      receiverAddress
    );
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
