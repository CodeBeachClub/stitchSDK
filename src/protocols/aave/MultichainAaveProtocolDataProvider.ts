import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { AAVE_PROTOCOL_DATA_PROVIDER_ADDRESSES } from '../addresses';
import { AAVE_PROTOCOL_DATA_PROVIDER_ABI } from './abi';

export class MultichainAaveProtocolDataProvider extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_PROTOCOL_DATA_PROVIDER_ABI, AAVE_PROTOCOL_DATA_PROVIDER_ADDRESSES);
  }
}
