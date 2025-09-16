import { Abi } from 'viem';
import { MultichainContract, MultichainClient, type AddressPerChain } from 'chain-abstraction';
import { MORPHO_ADDRESSES } from '../addresses';
import { MORPHO_VAULT_V2_ABI } from './abi';

export class MultichainMorpho extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, MORPHO_VAULT_V2_ABI as Abi, MORPHO_ADDRESSES);
  }

  // Static method to create a vault multichain contract
  static createMultichainContract(client: MultichainClient, deployments: AddressPerChain) {
    return new MultichainContract(client, MORPHO_VAULT_V2_ABI as Abi, deployments);
  }
}
