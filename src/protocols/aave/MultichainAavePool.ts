import { MultichainContract, MultichainClient } from '@eil-protocol/sdk';
import { AAVE_POOL_ADDRESSES } from '../addresses';
import { AAVE_POOL_ABI } from './abi';

export class MultichainAavePool extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_POOL_ABI, AAVE_POOL_ADDRESSES);
  }
}
