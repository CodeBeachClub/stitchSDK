import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { AAVE_ORACLE_ADDRESSES } from '../addresses';
import { AAVE_ORACLE_ABI } from './abi';

export class MultichainAaveOracle extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_ORACLE_ABI, AAVE_ORACLE_ADDRESSES);
  }
}
