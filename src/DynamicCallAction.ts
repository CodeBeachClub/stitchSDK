import { Address, Call } from "viem";
import { encodeAbiCall } from "../SdkUtils.js";

import { BaseAction } from "./BaseAction.js";
import { BatchBuilder } from "../BatchBuilder.js";

export type DynamicCall = {
  target: Address
  functionName: string
  args: any[]
  abi: readonly any[]
  value?: bigint
}
//"symbolic" action, using abi
// TODO: currently not "dynamic", as "vars" are not yet supported
export class DynamicCallAction implements BaseAction {
  constructor (readonly data: DynamicCall) {
  }

  async encodeCall (batch: BatchBuilder): Promise<Call[]> {
    return [encodeAbiCall(this.data.target, this.data.abi, this.data.functionName, this.data.args, this.data.value)]
  }
}
