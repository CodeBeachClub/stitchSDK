import { MultichainContract, MultichainClient } from '@eil-protocol/sdk';
import { UNISWAP_FACTORY_ADDRESSES } from '../addresses';
import { UNISWAP_FACTORY_ABI } from './abi';

export class MultichainUniswapFactory extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, UNISWAP_FACTORY_ABI, UNISWAP_FACTORY_ADDRESSES);
  }
}
