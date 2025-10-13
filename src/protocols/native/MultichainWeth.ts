import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { WETH_ADDRESSES } from '../addresses';
import { WETH_ABI } from './abi';

export class MultichainWeth extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, WETH_ABI, WETH_ADDRESSES);
  }
}
