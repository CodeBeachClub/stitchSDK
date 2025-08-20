import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { LIDO_ABI } from '../../abi';
import { toDeployments } from '../../../utils';
import { LIDO_ADDRESSES } from '../../addresses';

export class MultichainLido extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, LIDO_ABI, toDeployments(LIDO_ADDRESSES));
  }
}
