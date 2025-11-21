import { CrossChainExecutor, ExecCallbackData } from 'chain-abstraction';

/**
 * Executes the signed batch and logs all exec callback events.
 *
 * A helper used in tests to keep the code clean and avoid duplication.
 * Logs basic execution info (type, txHash, chainId, requestIds, index, revertReason)
 * but omits the full UserOperation object for readability.
 *
 * @param exec - The object returned by builder.buildAndSign(), containing the execute() method.
 * @returns Promise resolving when execution is complete.
 */
export async function executeWithLogs(exec: CrossChainExecutor) {
  return exec.execute(({ type, index, txHash, requestIds, userOp, revertReason }: ExecCallbackData) => {
    console.log(type, { txHash, chainId: userOp.chainId, userOp: undefined }, requestIds, index, revertReason);
  });
}
