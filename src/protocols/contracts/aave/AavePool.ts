import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { AAVE_POOL_ABI } from 'protocols/abi';
import { AAVE_POOL_ADDRESSES } from 'protocols/addresses';
import { toDeployments } from 'utils';
import { Abi } from 'viem';

export class AavePool extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_POOL_ABI as Abi, toDeployments(AAVE_POOL_ADDRESSES));
  }
}
