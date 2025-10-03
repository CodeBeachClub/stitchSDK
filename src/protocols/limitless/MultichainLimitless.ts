import { Abi } from 'viem';
import { MultichainContract, MultichainClient, type AddressPerChain } from 'chain-abstraction';
import { LIMITLESS_ADDRESSES } from '../addresses';
import { LIMITLESS_MARKET_ABI } from './abi';

export class MultichainLimitless extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, LIMITLESS_MARKET_ABI, LIMITLESS_ADDRESSES);
  }

  // Static method to create a market multichain contract
  static createMultichainContract(client: MultichainClient, deployments: AddressPerChain) {
    return new MultichainContract(client, LIMITLESS_MARKET_ABI, deployments);
  }
}
