import { Address } from 'viem';
import { MultichainToken } from 'chain-abstraction';
import { OutputAsset, SupplyAction } from '../../types';

export abstract class BaseActionBuilder {
  abstract createAction(outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address): SupplyAction;
}
