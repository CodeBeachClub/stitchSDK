import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { UNISWAP_FACTORY_ADDRESSES } from '../addresses';
import { UNISWAP_FACTORY_ABI } from '../abis/factory-abi';

export class MultichainUniswapFactory extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, UNISWAP_FACTORY_ABI, UNISWAP_FACTORY_ADDRESSES);
  }
}
