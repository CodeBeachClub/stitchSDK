import { Abi } from 'viem';
import { MultichainContract, MultichainClient, type AddressPerChain } from 'chain-abstraction';
import { ORIGIN_ETHER_ADDRESSES } from '../addresses';
import { ORIGINAL_ETHER_ABI } from './abi';

export class MultichainOriginEther extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, ORIGINAL_ETHER_ABI as Abi, ORIGIN_ETHER_ADDRESSES);
  }

  // Static method to create a vault multichain contract
  static createMultichainContract(client: MultichainClient, deployments: AddressPerChain) {
    return new MultichainContract(client, ORIGINAL_ETHER_ABI as Abi, deployments);
  }
}
