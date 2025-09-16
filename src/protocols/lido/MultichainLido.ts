import { MultichainContract, MultichainClient } from 'chain-abstraction';
import { LIDO_ADDRESSES } from '../addresses';
import { LIDO_ABI } from './abi';

export class MultichainLido extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, LIDO_ABI, LIDO_ADDRESSES);
  }
}
