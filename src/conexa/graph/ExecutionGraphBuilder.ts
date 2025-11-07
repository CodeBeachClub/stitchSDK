import { InputAsset, OutputAsset, ExecutionGraph, ExecutionGraphNode, NodeType } from '../../types';
import { CHAIN_NAMES } from '../utils/constants/chain-names';

export class ExecutionGraphBuilder {
  constructor() {}

  buildExecutionGraph(inputs: InputAsset[], output: OutputAsset): Array<ExecutionGraph | ExecutionGraphNode> {
    if (inputs.length === 0 || !output) {
      return [];
    }

    const executionGraph: Array<ExecutionGraph | ExecutionGraphNode> = [];
    const outputAmount = typeof output.amount === 'bigint' ? output.amount : 0n;

    const outputNode: ExecutionGraph = {
      id: 1,
      type: NodeType.output,
      protocol: output.protocol,
      protocolAddress: output.protocolAddress || '',
      tokenAddress: output.tokenAddress || '',
      chainId: output.chainId,
      chain: CHAIN_NAMES[output.chainId] ?? `chain ${output.chainId}`,
      amount: outputAmount,
      symbol: output.symbol,
      decimals: output.decimals,
      apy: output.apy,
      tvl: output.tvl,
      price: output.price,
    };

    executionGraph.push(outputNode);

    let nextId = 2; // Start from 2 since output has id = 1

    const hasCrossChainInputs = inputs.some((input) => input.chainId !== output.chainId);

    if (hasCrossChainInputs) {
      const bridgeId = nextId;
      const bridgeNode: ExecutionGraphNode = {
        type: NodeType.bridge,
        id: bridgeId,
        parentId: 1, // Bridge connects to output
        fromChainId: inputs[0].chainId, // Use first input's chain as source
        toChainId: output.chainId,
        address: output.tokenAddress || '',
        amount: outputAmount, // Bridge amount from outputAsset
        decimals: output.decimals,
        symbol: output.symbol,
        price: output.price,
      };

      executionGraph.push(bridgeNode);
      nextId++;

      // Add all inputs under the bridge
      inputs.forEach((input) => {
        const inputNode: ExecutionGraphNode = {
          type: NodeType.input,
          id: nextId,
          parentId: bridgeId, // All inputs connect to bridge
          chainId: input.chainId,
          chain: CHAIN_NAMES[input.chainId] ?? `chain ${input.chainId}`,
          address: input.address || '',
          amount: input.amount,
          decimals: input.decimals,
          symbol: input.symbol,
          price: input.price,
        };
        executionGraph.push(inputNode);
        nextId++;
      });
    } else {
      // Same chain - add all inputs directly to output
      inputs.forEach((input) => {
        const inputNode: ExecutionGraphNode = {
          type: NodeType.input,
          id: nextId,
          parentId: 1, // Direct connection to output
          chainId: input.chainId,
          address: input.address || '',
          amount: input.amount,
          decimals: input.decimals,
          symbol: input.symbol,
          price: input.price,
        };

        executionGraph.push(inputNode);
        nextId++;
      });
    }

    return executionGraph;
  }
}
