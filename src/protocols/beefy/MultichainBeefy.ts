import { MultichainContract, MultichainClient, type AddressPerChain } from '@eil-protocol/sdk';
import { BEEFY_ADDRESSES } from '../addresses';
import { BEEFY_VAULT_ABI } from './abi';

export class MultichainBeefy extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, BEEFY_VAULT_ABI, BEEFY_ADDRESSES);
  }

  // Static method to create a vault multichain contract
  static createMultichainContract(client: MultichainClient, deployments: AddressPerChain) {
    return new MultichainContract(client, BEEFY_VAULT_ABI, deployments);
  }
}
