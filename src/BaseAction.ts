import { Call } from "viem";
import { BatchBuilder } from "../BatchBuilder.js";

/**
 * Base interface for all actions.
 * An action represents a single operation that can be executed on-chain.
 * Each action must be able to encode itself into a sequence of Call objects.
 */
export interface BaseAction {

  /**
   * Encodes an action as an array of {@link Call} objects.
   * @param batch The batch this operation is part of, including the chainId for the current chain.
   * @returns - a Promise resolving to an array of Call objects.
   * @throws - If the action cannot be encoded as a call.
   */
  encodeCall (batch: BatchBuilder): Promise<Call[]>;
}
