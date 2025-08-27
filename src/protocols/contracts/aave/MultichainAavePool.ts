import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { toDeployments } from '../../../utils';
import { AAVE_POOL_ABI } from '../../abi';
import { AAVE_POOL_ADDRESSES } from '../../addresses';

export class MultichainAavePool extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_POOL_ABI, toDeployments(AAVE_POOL_ADDRESSES));
  }
}
