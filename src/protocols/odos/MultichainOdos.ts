import { Abi } from 'viem';
import { MultichainContract, MultichainClient, type AddressPerChain } from 'chain-abstraction';
import { SWAP_ABI } from './abi';
import { SWAP_ADDRESSES } from '../addresses';

export class MultichainOdos extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, SWAP_ABI as Abi, SWAP_ADDRESSES);
  }

  // Static method to create a vault multichain contract
  static createMultichainContract(client: MultichainClient, deployments: AddressPerChain) {
    return new MultichainContract(client, SWAP_ABI as Abi, deployments);
  }
}
