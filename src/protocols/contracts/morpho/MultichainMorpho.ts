import { Abi, type Address } from 'viem';
import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { MORPHO_VAULT_V2_ABI } from '../../abi';
import { toDeployments } from '../../../utils';
import { MORPHO_ADDRESSES } from '../../addresses';

export class MultichainMorpho extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, MORPHO_VAULT_V2_ABI as Abi, toDeployments(MORPHO_ADDRESSES));
  }

  // Static method to create a vault multichain contract
  static createMultichainContract(client: MultichainClient, deployments: Array<[bigint, Address]>) {
    return new MultichainContract(client, MORPHO_VAULT_V2_ABI as Abi, deployments);
  }
}
