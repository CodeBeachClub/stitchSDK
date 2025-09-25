import { MultichainContract, MultichainClient, type AddressPerChain } from 'chain-abstraction';
import { PENDLE_ADDRESSES } from '../addresses';
import { PENDLE_ROUTER_ABI } from './abi';

export class MultichainPendle extends MultichainContract {
  constructor(client: MultichainClient) {
    super(client, PENDLE_ROUTER_ABI, PENDLE_ADDRESSES);
  }
}
