import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { MORPHO_ABI } from '../../abi';
import { toDeployments } from '../../../utils';
import { MORPHO_ADDRESSES } from '../../addresses';

export class MultichainMorpho extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, MORPHO_ABI, toDeployments(MORPHO_ADDRESSES));
  }
}
