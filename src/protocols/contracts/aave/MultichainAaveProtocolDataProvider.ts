import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { Abi } from 'viem';
import { AAVE_PROTOCOL_DATA_PROVIDER_ABI } from '../../abi';
import { toDeployments } from '../../../utils';
import { AAVE_PROTOCOL_DATA_PROVIDER_ADDRESSES } from '../../addresses';

export class MultichainAaveProtocolDataProvider extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_PROTOCOL_DATA_PROVIDER_ABI as Abi, toDeployments(AAVE_PROTOCOL_DATA_PROVIDER_ADDRESSES));
  }
}
