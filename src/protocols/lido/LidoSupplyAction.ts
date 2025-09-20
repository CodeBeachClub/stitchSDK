import { type Address, getAddress, zeroAddress } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract } from 'chain-abstraction';

export type LidoSupply = {
  contract: MultichainContract;
  amountWei: bigint;
  referral?: Address;
};

export class LidoSupplyAction implements BaseAction {
  constructor(readonly supplyData: LidoSupply) {
    if (supplyData.amountWei <= 0n) {
      throw new Error('amountWei must be > 0');
    }
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const lidoAddress = this.supplyData.contract.addressOn(chainId);
    if (!lidoAddress) {
      throw new Error(`Lido contract address not found on chain ${chainId}`);
    }

    return [
      {
        to: lidoAddress,
        data: this.supplyData.contract.encodeFunctionData('submit', [
          // optional
          this.supplyData.referral ? getAddress(this.supplyData.referral) : zeroAddress,
        ]),
        value: this.supplyData.amountWei,
      },
    ];
  }
}
