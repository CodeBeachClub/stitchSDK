import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { UNISWAP_V2_ROUTER_ADDRESSES } from '../addresses';
import { UNISWAP_V2_ROUTER_ABI } from '../abis/router-abi';

export class MultichainUniswapRouter extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, UNISWAP_V2_ROUTER_ABI, UNISWAP_V2_ROUTER_ADDRESSES);
  }
}
