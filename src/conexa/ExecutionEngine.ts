import { Address } from 'viem';
import { CrossChainSdk, ApproveAction, MultichainClient, MultichainToken } from 'chain-abstraction';
import { ActionManager } from './ActionManager';
import { ProtocolActionBuilder } from './actions/ProtocolActionBuilder';
import { OdosSwapAction } from '../swap/odos/OdosSwapAction';
import { InputAsset, OutputAsset, SupplyAction, ExecutionGraph, ExecutionGraphNode } from '../types';

export class ExecutionEngine {
  private executionDump: string | null = null;
  private isExecuting: boolean = false;
  private crossChainSdk: CrossChainSdk | null = null;
  private multichainClient: MultichainClient | null = null;

  private protocolActionBuilder!: ProtocolActionBuilder;
  private actionManager!: ActionManager;

  // Set the CrossChainSdk instance
  setCrossChainSdk(sdk: CrossChainSdk): void {
    this.crossChainSdk = sdk;
  }

  // Set the MultichainClient instance
  setMultichainClient(client: MultichainClient): void {
    this.multichainClient = client;
  }

  // Set the ProtocolActionBuilder instance
  setProtocolActionBuilder(protocolActionBuilder: ProtocolActionBuilder): void {
    this.protocolActionBuilder = protocolActionBuilder;
  }

  // Set the ActionManager instance
  setActionManager(actionManager: ActionManager): void {
    this.actionManager = actionManager;
  }

  /**
   * Executes a supply operation with the given assets and protocol.
   * @param chainId - Id of chain
   * @param inputAssets - Assets to transfer from source chains.
   * @param outputAsset - Target asset on the destination chain.
   * @param executionGraph - Graph of execution nodes.
   * @param callback - Optional callback for execution updates.
   * @param swapActions - Optional map of swap actions by chain and token.
   * @returns A promise resolving to the operation result.
   */
  async execute(
    chainId: bigint,
    inputAssets: any[],
    outputAsset: any,
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    callback?: Function,
    swapActions?: Map<string, (ApproveAction | OdosSwapAction)[]>,
  ): Promise<string> {
    if (this.isExecuting) {
      throw new Error('Execution already in progress');
    }

    if (!this.crossChainSdk) {
      throw new Error('CrossChainSdk not set. Call setCrossChainSdk() first.');
    }

    this.isExecuting = true;
    this.executionDump = 'execution_state_dump';

    try {
      // Check if this is a cross-chain operation
      const isCrossChain = this.isCrossChainOperation(inputAssets, outputAsset);

      if (isCrossChain) {
        console.log(`Cross-chain operation detected: ${inputAssets[0]?.chainId} → ${outputAsset.chainId}`);
        return this.executeCrossChain(inputAssets, outputAsset, executionGraph, callback, swapActions);
      }

      return this.executeSingleChain(chainId, inputAssets, outputAsset, executionGraph, callback, swapActions);
    } catch (error) {
      // Send failed state for supply operation
      if (callback) {
        const callbackData = {
          status: 'failed',
          id: 2,
          parentId: 1,
          type: 'supply',
          error: error instanceof Error ? error.message : 'Unknown error',
          chainId: chainId.toString(),
        };
        callback(callbackData, undefined, undefined, undefined);
      }
      throw error;
    } finally {
      this.isExecuting = false;
    }
  }

  /**
   * Executes a single-chain operation with the given assets and actions.
   * @param chainId - Id of chain
   * @param inputAssets - Assets to transfer from source chains.
   * @param outputAsset - Target asset on the destination chain.
   * @param executionGraph - Graph of execution nodes.
   * @param callback - Optional callback for execution updates.
   * @param swapActions - Optional map of swap actions by chain and token.
   * @returns A promise resolving to the operation result.
   */
  private async executeSingleChain(
    chainId: bigint,
    inputAssets: InputAsset[],
    outputAsset: OutputAsset,
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    callback?: Function,
    swapActions?: Map<string, (ApproveAction | OdosSwapAction)[]>,
  ): Promise<string> {
    console.log('Executing single-chain operation...');
    console.log('Input assets:', inputAssets);
    console.log('Output asset:', outputAsset);
    // Check if crossChainSdk is available
    if (!this.crossChainSdk) {
      throw new Error('CrossChainSdk not available for cross-chain operation');
    }

    const actionResults = [];

    try {
      // Single chain execution
      console.log(`Executing actions on chain: ${chainId}`);

      // Create builder and add actions
      const builder = this.crossChainSdk.createBuilder();
      const batch = builder.createBatch(chainId);

      if (swapActions && swapActions.size > 0) {
        console.log(`Adding ${swapActions.size} swap actions first`);
        await this.executeSwapActions(inputAssets, outputAsset, swapActions, executionGraph, callback);

        outputAsset.amount = inputAssets.reduce((sum, current) => sum + current.amount, 0n);

        console.log('Updated input assets:', inputAssets);
        console.log('Updated output asset:', outputAsset);
      }

      // Create protocol action
      const action = this.protocolActionBuilder.createAction(outputAsset.protocol, outputAsset, outputAsset.multichainToken!, (chainId: number) =>
        this.getAccountAddress(chainId),
      );

      if (!action) {
        throw new Error('Failed to create protocol action');
      }

      // Add protocol actions AFTER swap actions
      // Add approve action if needed (for token transfers)
      //need approval should be insode the action
      if (this.needsApproval(action)) {
        const approveActions = this.createApproveActions(chainId, inputAssets, outputAsset);

        approveActions.forEach((action) => {
          batch.addAction(action);
        });
      }

      // Add the main action
      batch.addAction(action);

      actionResults.push({
        actionType: action.constructor.name,
        status: 'pending',
        timestamp: new Date().toISOString(),
      });

      // Build and execute
      const exec = await builder.build();
      await this.crossChainSdk.account.signUserOps(exec.getUserOpsToSign());

      const batchLength = exec.builder.batchBuilders.length;

      const inputNodes = executionGraph.filter((node) => node.type === 'input');

      await exec.execute(this.executionCallback(batchLength, inputNodes, new Map<number, ExecutionGraphNode[]>(), callback));

      this.executionDump = JSON.stringify({
        timestamp: new Date().toISOString(),
        status: 'completed',
        actions: actionResults,
        chainId: chainId.toString(),
        type: 'single-chain',
      });
      return 'OK';
    } catch (error) {
      // Send failed state for supply operation
      if (callback) {
        const callbackData = {
          status: 'failed',
          id: 2,
          parentId: 1,
          type: 'supply',
          error: error instanceof Error ? error.message : 'Unknown error',
          chainId: chainId.toString(),
        };
        callback(callbackData, undefined, undefined, undefined);
      }
      throw error;
    } finally {
      this.isExecuting = false;
    }
  }

  /**
   * Executes a cross-chain operation with the given assets and actions.
   * @param inputAssets - Assets to transfer from source chains.
   * @param outputAsset - Target asset on the destination chain.
   * @param executionGraph - Graph of execution nodes.
   * @param callback - Optional callback for execution updates.
   * @param swapActions - Optional map of swap actions by chain and token.
   * @returns A promise resolving to the operation result.
   */
  private async executeCrossChain(
    inputAssets: InputAsset[],
    outputAsset: OutputAsset,
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    callback?: Function,
    swapActions?: Map<string, (ApproveAction | OdosSwapAction)[]>,
  ): Promise<string> {
    console.log('Executing cross-chain operation...');
    console.log('Input assets:', inputAssets);
    console.log('Output asset:', outputAsset);

    // Check if crossChainSdk is available
    if (!this.crossChainSdk) {
      throw new Error('CrossChainSdk not available for cross-chain operation');
    }

    try {
      const actionResults = [];
      if (swapActions?.size) {
        await this.executeSwapActions(inputAssets, outputAsset, swapActions, executionGraph, callback);

        outputAsset.amount = inputAssets.reduce((sum, current) => sum + current.amount, 0n);
        console.log('Updated input assets:', { inputAssets });
        console.log('Updated output asset:', { outputAsset });
      }

      const builder = this.crossChainSdk.createBuilder();

      // Step 1: Group input assets by chainId and create voucher requests for each source chain
      const assetsByChain = this.groupAssetsAndNodes(inputAssets, outputAsset);
      const voucherNodes = new Map<number, ExecutionGraphNode[]>();

      // Create voucher requests for each source chain
      let index = 0;
      for (const [sourceChain, assets] of assetsByChain) {
        console.log(`Creating voucher request for chain ${sourceChain} with ${assets.length} assets`);

        const sourceChainId = BigInt(sourceChain);

        const tokens: { amount: bigint; token: MultichainToken }[] = Object.values(
          assets.reduce<Record<string, { amount: bigint; token: MultichainToken }>>((acc, asset) => {
            console.log('Processing asset for voucher request:', {
              chainId: asset.chainId,
              address: asset.address,
              amount: asset.amount,
              decimals: asset.decimals,
            });

            const token = asset.voucherToken!;
            const tokenAddress = token.addressOn(BigInt(sourceChain)).toLowerCase();

            if (!acc[tokenAddress]) {
              acc[tokenAddress] = {
                token,
                amount: BigInt(asset.amount),
              };
            } else {
              acc[tokenAddress].amount += BigInt(asset.amount);
            }

            return acc;
          }, {}),
        );

        const tokenAddresses = tokens.map((t) => t.token.addressOn(sourceChainId).toLowerCase());
        const inputs = inputAssets
          .filter((asset) => !!asset.voucherToken && tokenAddresses.includes(asset.voucherToken.addressOn(sourceChainId).toLowerCase()))
          .map((asset) => asset.multichainToken?.addressOn(sourceChainId)?.toLowerCase());

        if (!voucherNodes.has(index)) {
          voucherNodes.set(index, []);
        }

        const executionNodes = executionGraph.filter((n) => n.type === 'input' && !!n.address && inputs.includes(n.address.toLowerCase()));
        voucherNodes.get(index)!.push(...executionNodes);
        index++;

        // Create batch for this source chain and add voucher request
        const sourceBatch = builder.createBatch(sourceChainId);
        sourceBatch.addVoucherRequest({
          tokens,
          destinationChainId: BigInt(outputAsset.chainId),
        });

        console.log('Added vouchers:', {
          tokens: tokens.map((x) => ({ address: x.token.addressOn(sourceChainId), amount: x.amount })),
          chainId: outputAsset.chainId,
        });
      }

      // Step 2: Create actions on destination chain
      const destChainId = BigInt(outputAsset.chainId);
      const destBatch = builder.createBatch(destChainId);

      // Use vouchers from all source chains
      destBatch.useAllVouchers();

      // Create protocol action
      const action = this.protocolActionBuilder.createAction(outputAsset.protocol, outputAsset, outputAsset.multichainToken!, (chainId: number) =>
        this.getAccountAddress(chainId),
      );

      if (!action) {
        throw new Error('Failed to create protocol action');
      }

      // Add actions on destination chain
      // Add approve action if needed
      if (this.needsApproval(action)) {
        console.log('Adding ApproveAction...');
        const approveActions = this.createApproveActions(destChainId, inputAssets, outputAsset);

        approveActions.forEach((action) => {
          destBatch.addAction(action);
        });
        console.log('ApproveAction added successfully');
      }

      // Add the main action
      console.log('Adding main action...');
      console.log('Action details:', {
        constructor: action.constructor.name,
        target: (action as any).target,
        functionName: (action as any).functionName,
        args: (action as any).args,
        value: (action as any).value,
      });

      destBatch.addAction(action);
      console.log('Main action added successfully');

      actionResults.push({
        actionType: action.constructor.name,
        status: 'pending',
        timestamp: new Date().toISOString(),
      });

      // Build and execute cross-chain operation
      console.log('Building cross-chain operation...');
      const exec = await builder.build();

      const batchLength = exec.builder.batchBuilders.length;
      const bridgeNodes = executionGraph.filter((node) => node.type === 'bridge');

      console.log('Cross-chain operation built successfully');

      console.log('Signing user operations...');
      await this.crossChainSdk.account.signUserOps(exec.getUserOpsToSign());
      console.log('User operations signed successfully');

      console.log('Executing cross-chain operation...');
      await exec.execute(this.executionCallback(batchLength, bridgeNodes, voucherNodes, callback));

      console.log('Cross-chain operation executed successfully');

      this.executionDump = JSON.stringify({
        timestamp: new Date().toISOString(),
        status: 'completed',
        actions: actionResults,
        sourceChains: Array.from(assetsByChain.keys()),
        destinationChainId: destChainId.toString(),
        type: 'cross-chain',
      });

      return 'Cross-chain operation completed successfully';
    } catch (error) {
      // Send failed state for bridge operation
      if (callback) {
        const callbackData = {
          status: 'failed',
          id: 2,
          parentId: 1,
          type: 'bridge',
          error: error instanceof Error ? error.message : 'Unknown error',
          sourceChains: inputAssets.map((asset) => asset.chainId),
          destinationChain: outputAsset.chainId,
        };
        callback(callbackData, undefined, undefined, undefined);
      }
      throw error;
    }
  }

  private async executeSwapActions(
    inputAssets: InputAsset[],
    outputAsset: OutputAsset,
    swapActions: Map<string, any[]>,
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    callback?: Function,
  ): Promise<{ totalSwapAmount: bigint }> {
    const targetToken = outputAsset.multichainToken!;
    const inputNodes = executionGraph.filter((node) => node.type === 'input');

    let totalSwapAmount = 0n;

    try {
      const processSwapActions = async (key: string, actions: any[], chainId: bigint, tokenAddress: string): Promise<bigint> => {
        if (!this.crossChainSdk) {
          throw new Error('CrossChainSdk not available for cross-chain operation');
        }

        const swapBuilder = this.crossChainSdk.createBuilder();
        const swapBatch = swapBuilder.createBatch(chainId);
        const swapNodes = inputNodes.filter((node) => (node as ExecutionGraphNode).address?.toLowerCase() === tokenAddress.toLowerCase());
        const inputAsset = inputAssets.find((asset) => asset.originAddress?.toLowerCase() === tokenAddress.toLowerCase());

        if (!inputAsset) {
          throw new Error(`Input asset not found for token address: ${tokenAddress}`);
        }

        const { totalBalance: beforeBalance } = await targetToken.totalBalanceOf(this.crossChainSdk.account.addressOn(chainId));

        actions.forEach((action) => {
          swapBatch.addAction(action);
        });

        const swapExec = await swapBuilder.build();
        await this.crossChainSdk.account.signUserOps(swapExec.getUserOpsToSign());

        await swapExec.execute((type, action, index, revertReason) => {
          this.handleExecutionResult(type, action, index, revertReason, 'swap', swapNodes, callback);
        });

        const { totalBalance: afterBalance } = await targetToken.totalBalanceOf(this.crossChainSdk.account.addressOn(chainId));

        const amountDelta = afterBalance - beforeBalance;

        if (amountDelta === 0n) {
          throw new Error('Performing swap error');
        }

        inputAsset.amount = amountDelta;
        return amountDelta;
      };

      for (const [key, actions] of swapActions.entries()) {
        if (!actions.length) continue;

        const [chainIdStr, tokenAddress] = key.split(':');
        const chainId = BigInt(chainIdStr);

        try {
          const swapAmount = await processSwapActions(key, actions, chainId, tokenAddress);
          totalSwapAmount += swapAmount;
        } catch (error) {
          console.error(`Error processing swap actions for key ${key}:`, error);
          throw error;
        }
      }

      console.log('Amount after swap: ', { totalSwapAmount });

      return { totalSwapAmount };
    } catch (error) {
      throw error;
    }
  }

  // Group assets by their chainId
  private groupAssetsAndNodes(inputAssets: InputAsset[], outputAsset: OutputAsset): Map<number, InputAsset[]> {
    const assetsByChain = new Map<number, any[]>();

    inputAssets
      .filter((asset) => asset.chainId !== outputAsset.chainId)
      .forEach((asset) => {
        const chainId = asset.chainId;
        if (!assetsByChain.has(chainId)) {
          assetsByChain.set(chainId, []);
        }
        assetsByChain.get(chainId)!.push(asset);
      });

    console.log('Assets grouped by chain:', Object.fromEntries(assetsByChain));
    return assetsByChain;
  }

  private createApproveActions(chainId: bigint, inputAssets: InputAsset[], outputAsset: OutputAsset): ApproveAction[] {
    console.log('Creating ApproveAction with:', {
      chainId: chainId.toString(),
      inputAssets: inputAssets.map((asset) => ({ chainId: asset.chainId, address: asset.address })),
      outputAsset: { protocolAddress: outputAsset.protocolAddress, tokenAddress: outputAsset.tokenAddress },
    });

    // For cross-chain operations, we need to approve the token on the destination chain
    // The token address should come from outputAsset.tokenAddress (destination chain token)
    const tokenAddress = outputAsset.tokenAddress;
    if (!tokenAddress) {
      throw new Error('No token address found in output asset for cross-chain approval');
    }

    // Get spender address from output asset (protocol address)
    const spenderAddress = outputAsset.protocolAddress as Address;
    if (!spenderAddress) {
      throw new Error('No spender address found in output asset');
    }

    const totalApproveAmount = inputAssets.reduce((sum, current) => sum + current.amount, 0n);

    console.log('Token and spender addresses for cross-chain approval:', { tokenAddress, spenderAddress });

    // Create approve action with max approval
    return [
      /*new ApproveAction({
        token: outputAsset.multichainToken!,
        spender: spenderAddress,
        value: 0n,
      }),*/
      new ApproveAction({
        token: outputAsset.multichainToken!,
        spender: spenderAddress,
        value: totalApproveAmount,
      }),
    ];
  }

  //should be part of the action
  private needsApproval(action: SupplyAction): boolean {
    // Check if action needs token approval
    // For supply actions, we need approval if:
    // 1. It's a token-based action (not native ETH)
    // 2. The action involves transferring tokens to a contract

    // Check if action has properties that indicate token transfer
    const data = action.supplyData ?? action;

    if ('vault' in data) return true; // Morpho, Eigen
    if ('pool' in data) return true; // Aave
    if ('lido' in data) return false; // Lido uses native ETH

    return true; // Default to true for safety
  }

  private isCrossChainOperation(inputAssets: any[], outputAsset: any): boolean {
    // Check if any input asset is on a different chain than output
    const outputChainId = outputAsset.chainId;

    return inputAssets.some((asset) => asset.chainId !== outputChainId);
  }

  cancel(): string {
    if (!this.isExecuting) {
      return 'No execution in progress';
    }

    this.isExecuting = false;
    this.executionDump = JSON.stringify({
      timestamp: new Date().toISOString(),
      status: 'cancelled',
    });

    return 'OK';
  }

  getExecutionStatus(): { isExecuting: boolean; dump: string | null } {
    return {
      isExecuting: this.isExecuting,
      dump: this.executionDump,
    };
  }

  exportExecution(): string {
    if (!this.executionDump) {
      throw new Error('Execution not triggered yet');
    }
    return this.executionDump;
  }

  clearExecution(): void {
    this.executionDump = null;
    this.isExecuting = false;
  }

  private getAccountAddress(chainId: number): Address {
    console.log('Getting account address for chainId:', chainId);

    if (!this.crossChainSdk) {
      throw new Error('CrossChainSdk not initialized');
    }

    const address = this.crossChainSdk.account.addressOn(BigInt(chainId));
    console.log('Account address:', address);
    return address as Address;
  }

  private executionCallback(batchLength: number, bridgeNodes: any, voucherNodes: Map<number, ExecutionGraphNode[]>, callback?: Function) {
    return (type: string, action: any, index: number, revertReason?: string) => {
      const isSupply = index === batchLength - 1;

      const step = isSupply ? 'supply' : 'bridge';
      const executionNodes = isSupply ? bridgeNodes : voucherNodes.get(index);

      this.handleExecutionResult(type, action, index, revertReason, step, executionNodes, callback);
    };
  }

  private handleExecutionResult(
    state: string,
    action: any,
    index: number,
    revertReason: string | undefined,
    step: string,
    executionNodes: ExecutionGraphNode[] | undefined,
    callback?: Function,
  ) {
    if (state === 'failed') {
      throw new Error(`Action ${index} failed: ${revertReason || 'unknown reason'}`);
    }

    const result = {
      type: step,
      status: state,
      nodes: executionNodes?.map((node) => ({
        id: node.id,
        parentId: node.parentId,
      })),
    };

    if (callback) {
      callback(result, action, index, revertReason);
    }
  }
}
