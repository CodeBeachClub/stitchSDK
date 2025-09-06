import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { toDeployments } from '../../utils';
import { AAVE_PROTOCOL_DATA_PROVIDER_ADDRESSES } from '../addresses';
import { AAVE_PROTOCOL_DATA_PROVIDER_ABI } from './abi';

export class MultichainAaveProtocolDataProvider extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_PROTOCOL_DATA_PROVIDER_ABI, toDeployments(AAVE_PROTOCOL_DATA_PROVIDER_ADDRESSES));
  }
}
