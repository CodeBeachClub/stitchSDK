import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { LIDO_ABI } from 'protocols/abi';
import { LIDO_ADDRESSES } from 'protocols/addresses';
import { toDeployments } from 'utils';
import { Abi } from 'viem';

export class Lido extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, LIDO_ABI as Abi, toDeployments(LIDO_ADDRESSES));
  }
}
