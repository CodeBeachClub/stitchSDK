import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { AAVE_ORACLE_ABI } from '../../abi';
import { toDeployments } from '../../../utils';
import { AAVE_ORACLE_ADDRESSES } from '../../addresses';

export class MultichainAaveOracle extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_ORACLE_ABI, toDeployments(AAVE_ORACLE_ADDRESSES));
  }
}
