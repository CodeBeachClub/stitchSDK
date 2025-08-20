import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { AAVE_UI_INCENTIVE_ABI } from '../../abi';
import { AAVE_UI_INCENTIVE_DATA_PROVIDER_ADDRESSES } from '../../addresses';
import { toDeployments } from '../../../utils';

export class MultichainAaveUiIncentiveDataProvider extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_UI_INCENTIVE_ABI, toDeployments(AAVE_UI_INCENTIVE_DATA_PROVIDER_ADDRESSES));
  }
}
