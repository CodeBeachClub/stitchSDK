import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { AAVE_ORACLE_ABI } from 'protocols/abi';
import { AAVE_ORACLE_ADDRESSES } from 'protocols/addresses';
import { toDeployments } from 'utils';
import { Abi } from 'viem';

export class AaveOracle extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_ORACLE_ABI as Abi, toDeployments(AAVE_ORACLE_ADDRESSES));
  }
}
