import { Address } from 'viem';
import { MultichainToken } from 'chain-abstraction';
import { OutputAsset, SupplyAction, SupplyActionData } from '../../types';

export abstract class BaseActionBuilder {
  abstract validate(data: SupplyActionData, outputAsset?: OutputAsset, token?: MultichainToken | null): void;
  abstract createAction(outputAsset: OutputAsset, token?: MultichainToken | null, getAccountAddress?: (chainId: number) => Address): SupplyAction;
}
