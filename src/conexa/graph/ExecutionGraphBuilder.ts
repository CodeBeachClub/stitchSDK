import { MultichainToken } from 'chain-abstraction';
import { InputAsset, OutputAsset, ExecutionGraph, ExecutionGraphNode } from '../../types';
import { SwapManager } from '../swap/SwapManager';
import { TokenManager } from '../tokens/TokenManager';
import { requiresMultichainToken, supportsNativeTokens } from '../../utils/protocolUtils';

export class ExecutionGraphBuilder {
  constructor(
    private swapManager: SwapManager,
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

    // Process each input and create appropriate nodes
    inputs.forEach(input => {
      // Create MultichainToken for input only if protocol requires it
      let inputMultichainToken: MultichainToken | null = null;
      if (requiresMultichainToken(outputAsset.protocol)) {
        try {
          inputMultichainToken = this.tokenManager.createMultichainTokenFromAsset(input);
        } catch (error) {
          console.error('Error creating MultichainToken for input:', error);
          return;
        }
      }

      // Check if input is on the same chain as output
      if (input.chainId === outputAsset.chainId) {
        // Same chain - check if swap is needed (only for protocols that require MultichainToken)
        if (requiresMultichainToken(outputAsset.protocol) && 
            outputMultichainToken && 
            inputMultichainToken &&
            this.swapManager.needsSwap(inputMultichainToken, outputMultichainToken, input.chainId)) {
          // Swap needed on same chain
          const swapId = nextId;
          executionGraph.push({
            type: 'swap',
            id: swapId,
            parentId: 1, // Swap connects to output
            chainId: input.chainId,
            fromTokenAddress: input.address || '',
            toTokenAddress: outputAsset.tokenAddress || '',
            amount: input.amount,
            decimals: input.decimals,
            symbol: input.symbol,
            price: input.price,
            swapProvider: 'odos'
          });
          nextId++;

          // Add input node under the swap
          executionGraph.push({
            type: 'input',
            id: nextId,
            parentId: swapId, // Input connects to swap
            chainId: input.chainId,
            address: input.address || '',
            amount: input.amount,
            decimals: input.decimals,
            symbol: input.symbol,
            price: input.price
          });
          nextId++;
        } else {
          // Direct input - same chain and token (or native token for protocols that support it)
          executionGraph.push({
            type: 'input',
            id: nextId,
            parentId: 1, // Direct connection to output
            chainId: input.chainId,
            address: input.address || '',
            amount: input.amount,
            decimals: input.decimals,
            symbol: input.symbol,
            price: input.price
          });
          nextId++;
        }
      } else {
        // Cross-chain input - only for protocols that require MultichainToken
        if (requiresMultichainToken(outputAsset.protocol) && outputMultichainToken && inputMultichainToken) {
          const bridgeId = nextId;
          
          // Check if swap is needed on source chain BEFORE bridge
          if (this.swapManager.needsSwap(inputMultichainToken, outputMultichainToken, input.chainId)) {
            // Swap needed on source chain before bridge
            const swapId = nextId;
            executionGraph.push({
              type: 'swap',
              id: swapId,
              parentId: bridgeId, // Swap happens before bridge
              chainId: input.chainId,
              fromTokenAddress: input.address || '',
              toTokenAddress: outputMultichainToken.addressOn(BigInt(input.chainId)) || '',
              amount: input.amount,
              decimals: input.decimals,
              symbol: input.symbol,
              price: input.price,
              swapProvider: 'odos'
            });
            nextId++;

            // Add bridge node
            executionGraph.push({
              type: 'bridge',
              id: bridgeId,
              parentId: 1, // Bridge connects to output
              fromChainId: input.chainId,
              toChainId: outputAsset.chainId,
              address: outputAsset.tokenAddress || '',
              amount: outputAsset.amount,
              decimals: outputAsset.decimals,
              symbol: outputAsset.symbol,
              price: outputAsset.price
            });
            nextId++;

            // Add input node under the swap
            executionGraph.push({
              type: 'input',
              id: nextId,
              parentId: swapId, // Input connects to swap
              chainId: input.chainId,
              address: input.address || '',
              amount: input.amount,
              decimals: input.decimals,
              symbol: input.symbol,
              price: input.price
            });
            nextId++;
          } else {
            // Direct bridge - same token different chains (NO SWAP AFTER BRIDGE)
            executionGraph.push({
              type: 'bridge',
              id: bridgeId,
              parentId: 1, // Bridge connects to output
              fromChainId: input.chainId,
              toChainId: outputAsset.chainId,
              address: outputAsset.tokenAddress || '',
              amount: outputAsset.amount,
              decimals: outputAsset.decimals,
              symbol: outputAsset.symbol,
              price: outputAsset.price
            });
            nextId++;

            // Add input node under the bridge
            executionGraph.push({
              type: 'input',
              id: nextId,
              parentId: bridgeId, // Input connects to bridge
              chainId: input.chainId,
              address: input.address || '',
              amount: input.amount,
              decimals: input.decimals,
              symbol: input.symbol,
              price: input.price
            });
            nextId++;
          }
        } else {
          // For protocols that don't require MultichainToken (like Lido), 
          // cross-chain operations are not supported
          console.warn(`Cross-chain operations not supported for protocol: ${outputAsset.protocol}`);
        }
      }
    });

    return executionGraph;
  }
} 