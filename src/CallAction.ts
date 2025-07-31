import { BaseAction } from "./BaseAction.js";
import { Call } from "viem";

import { BatchBuilder } from "../BatchBuilder.js";

/**
 * A regular call action with a static destination address, value, and calldata.
 */
export class CallAction implements BaseAction {
  constructor (readonly call: Call) {
  }

  async encodeCall (batch: BatchBuilder): Promise<Call[]> {
    return [this.call]
  }
}
