import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { Abi } from 'viem';
import { LIDO_ABI } from '../../abi';
import { toDeployments } from '../../../utils';
import { LIDO_ADDRESSES } from '../../addresses';

export class MultichainLido extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, LIDO_ABI as Abi, toDeployments(LIDO_ADDRESSES));
  }
}
