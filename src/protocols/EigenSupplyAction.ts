import { type Address } from 'viem';
import { mainnet } from 'viem/chains';
import { DynamicCallAction, BatchBuilder } from 'chain-abstraction';

import { EIGEN_LAYER_ABI } from './abi';
import { EIGEN_LAYER_ADDRESSES } from './addresses';

type ValidChainId = keyof typeof EIGEN_LAYER_ADDRESSES;

export type EigenSupply = {
  strategy: Address;
  token: Address;
  assets: bigint;
  chainId?: ValidChainId;
};

export class EigenSupplyAction extends DynamicCallAction {
  constructor(readonly supplyData: EigenSupply) {
    if (supplyData.assets <= 0n) throw new Error('assets must be > 0');

    const chainId: ValidChainId = (supplyData.chainId || 1) as ValidChainId;

    if (!(chainId in EIGEN_LAYER_ADDRESSES)) {
      throw new Error(`EigenLayer address not found for chain ID: ${chainId}`);
    }

    super({
      target: EIGEN_LAYER_ADDRESSES[chainId] as Address,
      abi: EIGEN_LAYER_ABI,
      functionName: 'depositIntoStrategy',
      args: [supplyData.strategy, supplyData.token, supplyData.assets],
      value: 0n,
    });
  }
}
