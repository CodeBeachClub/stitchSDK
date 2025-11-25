import { MultichainContract, MultichainClient, type AddressPerChain } from '@eil-protocol/sdk';
import { TENDERIZE_ADDRESSES } from '../addresses';
import { TENDERIZE_ABI } from './abi';

export class MultichainTenderize extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, TENDERIZE_ABI, TENDERIZE_ADDRESSES);
  }

  // Static method to create a vault multichain contract
  static createMultichainContract(client: MultichainClient, deployments: AddressPerChain) {
    return new MultichainContract(client, TENDERIZE_ABI, deployments);
  }
}
