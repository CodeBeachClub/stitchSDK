import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { Abi } from 'viem';
import { AAVE_UI_INCENTIVE_ABI } from '../../abi';
import { AAVE_UI_INCENTIVE_DATA_PROVIDER_ADDRESSES } from '../../addresses';
import { toDeployments } from '../../../utils';

export class MultichainAaveUiIncentiveDataProvider extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, AAVE_UI_INCENTIVE_ABI as Abi, toDeployments(AAVE_UI_INCENTIVE_DATA_PROVIDER_ADDRESSES));
  }
}
