//basic token "transfer" action.
// this is a helper on top of DynamicCallAction, with ERC20 ABI.
// uses the "MultiChainToken", so the action's chainId is used to get the address.
import { BaseAction } from "./BaseAction.js";
import { MultichainToken } from "../MultichainToken.js";
import { Address, Call, erc20Abi } from "viem";
import { encodeAbiCall } from "../SdkUtils.js";
import { BatchBuilder } from "../BatchBuilder.js";

export class TransferAction implements BaseAction {
  constructor (readonly data: {
    token: MultichainToken
    recipient: Address
    amount: bigint
  }) {
  }

  async encodeCall (batch: BatchBuilder): Promise<Call[]> {
    const tokenAddress = this.data.token.addressOn(batch.chainId);
    if (!tokenAddress) {
      throw new Error(`Token address not found on chain ${batch.chainId} for Approve`);
    }
    return [encodeAbiCall(this.data.token.addressOn(batch.chainId), erc20Abi, 'transfer', [this.data.recipient, this.data.amount], 0n)]
  }
}
