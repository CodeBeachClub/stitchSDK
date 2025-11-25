import { MultichainContract, MultichainClient, type AddressPerChain } from '@eil-protocol/sdk';
import { YEARN_ADDRESSES } from '../addresses';
import { YEARN_VAULT_ABI } from './abi';

export class MultichainYearn extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, YEARN_VAULT_ABI, YEARN_ADDRESSES);
  }

  // Static method to create a vault multichain contract
  static createMultichainContract(client: MultichainClient, deployments: AddressPerChain) {
    return new MultichainContract(client, YEARN_VAULT_ABI, deployments);
  }
}
