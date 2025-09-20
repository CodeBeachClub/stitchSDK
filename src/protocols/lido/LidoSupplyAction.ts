import { type Address, getAddress, zeroAddress } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract } from 'chain-abstraction';

export class LidoSupplyAction implements BaseAction {
  constructor(
    private readonly contract: MultichainContract,
    private readonly amountWei: bigint,
    private readonly referral?: Address,
  ) {
    if (amountWei <= 0n) {
      throw new Error('amountWei must be > 0');
    }
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    if (this.amountWei <= 0n) {
      throw new Error('Lido amount must be greater than 0');
    }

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
        value: this.amountWei,
      },
    ];
  }
}
