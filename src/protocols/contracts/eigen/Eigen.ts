import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { Abi, type Address } from 'viem';
import { EIGEN_LAYER_ABI } from '../../abi';
import { toDeployments } from '../../../utils';
import { EIGEN_LAYER_ADDRESSES } from '../../addresses';

export class MultichainEigen extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, EIGEN_LAYER_ABI as Abi, toDeployments(EIGEN_LAYER_ADDRESSES));
  }

  // Static method to create a strategy multichain contract
  static createMultichainContract(client: MultichainClient, deployments: Array<[bigint, Address]>) {
    return new MultichainContract(client, EIGEN_LAYER_ABI as Abi, deployments);
  }
}
