import { MultichainContract, MultichainClient, type AddressPerChain } from '@eil-protocol/sdk';
import { Abi } from 'viem';
import { EIGEN_LAYER_ADDRESSES } from '../addresses';
import { EIGEN_LAYER_ABI } from './abi';

export class MultichainEigen extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, EIGEN_LAYER_ABI as Abi, EIGEN_LAYER_ADDRESSES);
  }

  // Static method to create a strategy multichain contract
  static createMultichainContract(client: MultichainClient, deployments: AddressPerChain) {
    return new MultichainContract(client, EIGEN_LAYER_ABI as Abi, deployments);
  }
}
