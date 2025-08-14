import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { AAVE_PROTOCOL_DATA_PROVIDER_ABI } from 'protocols/abi';
import { AAVE_PROTOCOL_DATA_PROVIDER_ADDRESSES } from 'protocols/addresses';
import { toDeployments } from 'utils';
import { Abi } from 'viem';

export class AaveProtocolDataProvider extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_PROTOCOL_DATA_PROVIDER_ABI as Abi, toDeployments(AAVE_PROTOCOL_DATA_PROVIDER_ADDRESSES));
  }
}
