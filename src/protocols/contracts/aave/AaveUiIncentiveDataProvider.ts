import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { AAVE_UI_INCENTIVE_ABI } from 'protocols/abi';
import { AAVE_UI_INCENTIVE_DATA_PROVIDER_ADDRESSES } from 'protocols/addresses';
import { toDeployments } from 'utils';
import { Abi } from 'viem';

export class AaveUiIncentiveDataProvider extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_UI_INCENTIVE_ABI as Abi, toDeployments(AAVE_UI_INCENTIVE_DATA_PROVIDER_ADDRESSES));
  }
}
