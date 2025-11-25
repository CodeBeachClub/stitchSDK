import { type Address, getAddress, zeroAddress } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract, RuntimeVar } from '@eil-protocol/sdk';

export class LidoSupplyAction implements BaseAction {
  constructor(
    private readonly contract: MultichainContract,
    private readonly amountWei: bigint | RuntimeVar,
    private readonly referral?: Address,
  ) {
    if (typeof amountWei === 'bigint' && amountWei <= 0n) throw new Error('amountWei must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const lidoAddress = this.contract.addressOn(chainId);
    if (!lidoAddress) {
      throw new Error(`Lido contract address not found on chain ${chainId}`);
    }

    return [
      {
        to: lidoAddress,
        data: this.contract.encodeFunctionData('submit', [
          // optional
          this.referral ? getAddress(this.referral) : zeroAddress,
        ]),
        value: typeof this.amountWei === 'bigint' ? this.amountWei : 0n,
      },
    ];
  }
}
