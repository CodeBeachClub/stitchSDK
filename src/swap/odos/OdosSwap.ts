import { Abi, type Address } from 'viem';
import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { toDeployments } from '../../utils';
import { SWAP_ADDRESSES } from './addresses';
import { SWAP_ABI } from './abi';

export class OdosSwap extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, SWAP_ABI as Abi, toDeployments(SWAP_ADDRESSES));
  }

  // Static method to create a vault multichain contract
  static createMultichainContract(client: MultichainClient, deployments: Array<[bigint, Address]>) {
    return new MultichainContract(client, SWAP_ABI as Abi, deployments);
  }
}
