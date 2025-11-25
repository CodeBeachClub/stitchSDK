import { MultichainContract, MultichainClient } from '@eil-protocol/sdk';
import { UNISWAP_V2_ROUTER_ADDRESSES } from '../addresses';
import { UNISWAP_V2_ROUTER_ABI } from './abi';

export class MultichainUniswapRouter extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, UNISWAP_V2_ROUTER_ABI, UNISWAP_V2_ROUTER_ADDRESSES);
  }
}
