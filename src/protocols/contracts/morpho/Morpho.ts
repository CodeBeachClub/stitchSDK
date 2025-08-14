import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { MORPHO_ABI } from 'protocols/abi';
import { MORPHO_ADDRESSES } from 'protocols/addresses';
import { toDeployments } from 'utils';
import { Abi } from 'viem';

export class Morpho extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, MORPHO_ABI as Abi, toDeployments(MORPHO_ADDRESSES));
  }
}
