import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { Abi } from 'viem';
import { MORPHO_ABI } from '../../abi';
import { toDeployments } from '../../../utils';
import { MORPHO_ADDRESSES } from '../../addresses';

export class MultichainMorpho extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, MORPHO_ABI as Abi, toDeployments(MORPHO_ADDRESSES));
  }
}
