import { type Address, getAddress, zeroAddress } from 'viem';
import { BatchBuilder, DynamicCallAction, MultichainContract } from 'chain-abstraction';

export type LidoSupply = {
  lido: MultichainContract;
  amountWei: bigint;
  referral?: Address;
};

export class LidoSupplyAction extends DynamicCallAction {
  constructor(readonly supplyData: LidoSupply) {
    if (supplyData.amountWei <= 0n) {
      throw new Error('amountWei must be > 0');
    }

    super({
      target: getAddress('0x0'),
      abi: supplyData.lido.abi,
      functionName: 'submit',
      args: [],
      value: 0n,
    });
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const lidoAddress = this.supplyData.lido.addressOn(chainId);
    if (!lidoAddress) {
      throw new Error(`Lido contract address not found on chain ${chainId}`);
    }

    return [
      {
        to: lidoAddress,
        data: this.supplyData.lido.encodeFunctionData('submit', [
          this.supplyData.referral ? getAddress(this.supplyData.referral) : zeroAddress,
        ]),
        value: this.supplyData.amountWei,
      },
    ];
  }
}
