import { MultichainToken } from 'chain-abstraction';
import { InputAsset, OutputAsset, ExecutionGraph, ExecutionGraphNode, ExecutionState } from '../../types';
import { TokenManager } from '../tokens/TokenManager';
import { requiresMultichainToken } from '../../utils/protocolUtils';

export class ExecutionGraphBuilder {
  constructor(
    private tokenManager: TokenManager
  ) {}

  buildExecutionGraph(inputs: InputAsset[], outputs: OutputAsset[]): (ExecutionGraph | ExecutionGraphNode)[] | string {
    if (inputs.length === 0 || outputs.length === 0) {
      return `Execution Graph: ${inputs.length} inputs, ${outputs.length} outputs`;
    }

    // For now, we only support single output asset
    const outputAsset = outputs[0];
    
    const executionGraph: (ExecutionGraph | ExecutionGraphNode)[] = [];
    
    // Create the root output node with id = 1
    const outputNode: ExecutionGraph = {
      type: 'output',
      protocol: outputAsset.protocol,
      protocolAddress: outputAsset.protocolAddress || '',
      tokenAddress: outputAsset.tokenAddress || '',
      chainId: outputAsset.chainId,
      amount: outputAsset.amount,
      id: 1,
      symbol: outputAsset.symbol,
      decimals: outputAsset.decimals,
      apy: outputAsset.apy,
      tvl: outputAsset.tvl,
    };
    executionGraph.push(outputNode);

    let nextId = 2; // Start from 2 since output has id = 1

    // Create MultichainToken for output only if protocol requires it
    let outputMultichainToken: MultichainToken | null = null;
    if (requiresMultichainToken(outputAsset.protocol)) {
      try {
        outputMultichainToken = this.tokenManager.createMultichainTokenForOutput(outputAsset);
      } catch (error) {
        console.error('Error creating MultichainToken for output:', error);
        return `Error creating MultichainToken for output: ${error instanceof Error ? error.message : 'Unknown error'}`;
      }
    }

    // Check if we have cross-chain inputs
    const hasCrossChainInputs = inputs.some(input => input.chainId !== outputAsset.chainId);
    
    if (hasCrossChainInputs && requiresMultichainToken(outputAsset.protocol) && outputMultichainToken) {
      // Create single bridge for all cross-chain inputs
      const bridgeId = nextId;
      const bridgeNode: ExecutionGraphNode = {
        type: 'bridge',
        id: bridgeId,
        parentId: 1, // Bridge connects to output
        fromChainId: inputs[0].chainId, // Use first input's chain as source
        toChainId: outputAsset.chainId,
        address: outputAsset.tokenAddress || '',
        amount: outputAsset.amount, // Bridge amount from outputAsset
        decimals: outputAsset.decimals,
        symbol: outputAsset.symbol,
        price: outputAsset.price
      };
      executionGraph.push(bridgeNode);
      nextId++;

      // Add all inputs under the bridge
      inputs.forEach(input => {
        const inputNode: ExecutionGraphNode = {
          type: 'input',
          id: nextId,
          parentId: bridgeId, // All inputs connect to bridge
          chainId: input.chainId,
          address: input.address || '',
          amount: input.amount,
          decimals: input.decimals,
          symbol: input.symbol,
          price: input.price
        };
        executionGraph.push(inputNode);
        nextId++;
      });
    } else {
      // Same chain - add all inputs directly to output
      inputs.forEach(input => {
        const inputNode: ExecutionGraphNode = {
          type: 'input',
          id: nextId,
          parentId: 1, // Direct connection to output
          chainId: input.chainId,
          address: input.address || '',
          amount: input.amount,
          decimals: input.decimals,
          symbol: input.symbol,
          price: input.price
        };
        executionGraph.push(inputNode);
        nextId++;
      });
    }

    return executionGraph;
  }
} 