import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { Abi } from 'viem';
import { EIGEN_LAYER_ABI } from '../../abi';
import { toDeployments } from '../../../utils';
import { EIGEN_LAYER_ADDRESSES } from '../../addresses';

export class Eigen extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, EIGEN_LAYER_ABI as Abi, toDeployments(EIGEN_LAYER_ADDRESSES));
  }
}
