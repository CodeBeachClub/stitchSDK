//like "transfer": helper for ERC20 "approve" action.
import { BaseAction } from "./BaseAction.js";
import { MultichainToken } from "../MultichainToken.js";
import { Address, Call, erc20Abi } from "viem";
import { encodeAbiCall } from "../SdkUtils.js";
import { BatchBuilder } from "../BatchBuilder.js";

export class ApproveAction implements BaseAction {
  constructor (readonly data: {
    token: MultichainToken
    spender: Address
    value: bigint
  }) {
  }

  async encodeCall (batch: BatchBuilder): Promise<Call[]> {
    const tokenAddress = this.data.token.addressOn(batch.chainId);
    if (!tokenAddress) {
      throw new Error(`Token address not found on chain ${batch.chainId} for Transfer`);
    }
    return [encodeAbiCall(tokenAddress, erc20Abi, 'approve', [this.data.spender, this.data.value], 0n)]
  }
}
