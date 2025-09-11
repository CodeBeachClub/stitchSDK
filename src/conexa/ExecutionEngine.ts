import { Address, Chain, LocalAccount, maxUint256 } from 'viem';
import { InputAsset, OutputAsset, SupplyAction, ExecutionState, ExecutionCallbackData } from '../types';
import { 
  CrossChainSdk, 
  ApproveAction, 
  MultichainToken,
  MultichainClient,
  ExecCallback
} from 'chain-abstraction';
import { OdosSwapAction } from '../swap/odos/OdosSwapAction';
import { OdosSwap } from '../swap/odos/OdosSwap';

export class ExecutionEngine {
  private executionDump: string | null = null;
  private isExecuting: boolean = false;
  private crossChainSdk: CrossChainSdk | null = null;
  private multichainClient: MultichainClient | null = null;

  // Set the CrossChainSdk instance
  setCrossChainSdk(sdk: CrossChainSdk): void {
    this.crossChainSdk = sdk;
  }

  // Set the MultichainClient instance
  setMultichainClient(client: MultichainClient): void {
    this.multichainClient = client;
  }

  async execute(
    actions: SupplyAction[],
    chainId: bigint,
    inputAssets: any[],
    outputAsset: any,
    callback?: Function,
    swapActions?: Map<bigint, any[]>,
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
      const actionResults = [];

      // Check if this is a cross-chain operation
      const isCrossChain = this.isCrossChainOperation(inputAssets, outputAsset);

      if (isCrossChain) {
        console.log(`Cross-chain operation detected: ${inputAssets[0]?.chainId} → ${outputAsset.chainId}`);
        return await this.executeCrossChain(inputAssets, outputAsset, actions, callback, swapActions);
      }

      // Single chain execution
      console.log(`Executing actions on chain: ${chainId}`);

      // Create builder and add actions
      const builder = this.crossChainSdk.createBuilder();
      const batch = builder.createBatch(chainId);

      if (swapActions && swapActions.size > 0) {
        console.log(`Adding ${swapActions.size} swap actions first`);
        for (const [chainId, actions] of swapActions.entries()) {
          for (const action of actions) {
            batch.addAction(action);
          }
        }
      }

      // Add protocol actions AFTER swap actions
      for (const action of actions) {
        try {
          // Add approve action if needed (for token transfers)
          //need approval should be insode the action
          if (this.needsApproval(action)) {
            const approveAction = this.createApproveAction(chainId, inputAssets, outputAsset);
            batch.addAction(approveAction);
          }

          // Add the main action
          batch.addAction(action);

          actionResults.push({
            actionType: action.constructor.name,
            status: 'pending',
            timestamp: new Date().toISOString(),
          });
        } catch (error) {
          actionResults.push({
            actionType: action.constructor.name,
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString(),
          });
        }
      }

      // Build and execute
      const exec = await builder.build();
      await this.crossChainSdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute((type, action, index, revertReason) => {
        if (callback) {
          let bridgeDoneSeen = false;

          console.log(type, { ...action, index, revertReason });
          const logData = this.processLogs(type, bridgeDoneSeen, action, 2, 1, index, revertReason);
          callback(logData, action, index, revertReason);
        }
      });

      this.executionDump = JSON.stringify({
        timestamp: new Date().toISOString(),
        status: 'completed',
        actions: actionResults,
        chainId: chainId.toString(),
        type: 'single-chain',
      });

      if (callback) callback();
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
          chainId: chainId.toString()
        };
        callback(callbackData, undefined, undefined, undefined);
      }
      throw error;
    } finally {
      this.isExecuting = false;
    }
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

  private async executeCrossChain(
    inputAssets: InputAsset[], 
    outputAsset: OutputAsset, 
    actions: SupplyAction[], 
    callback?: Function,
    swapActions?: Map<bigint, any[]>,
  ): Promise<string> {
    console.log('Executing cross-chain operation...');
    console.log('Input assets:', inputAssets);
    console.log('Output asset:', outputAsset);
    console.log(
      'Actions:',
      actions.map((action) => action.constructor.name),
    );

    // Check if crossChainSdk is available
    if (!this.crossChainSdk) {
      throw new Error('CrossChainSdk not available for cross-chain operation');
    }

    try {
      const actionResults = [];

      if (swapActions && swapActions.size > 0) {
        for (const [chainId, actions] of swapActions.entries()) {
          const swapBuilder = this.crossChainSdk.createBuilder();
          const swapBatch = swapBuilder.createBatch(chainId);

          for (const action of actions) {
            swapBatch.addAction(action);
          }

          const swapExec = await swapBuilder.build();

          console.log('[SWAP] Signing user operations');
          await this.crossChainSdk.account.signUserOps(swapExec.getUserOpsToSign());
          console.log('[SWAP] User operations signed successfully');

          console.log('[SWAP] Executing operation...');

          await swapExec.execute((type, action, index, revertReason) => {
            if (callback) {
              let bridgeDoneSeen = false;

              console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
              const logData = this.processLogs(type, bridgeDoneSeen, action, 2, 1, index, revertReason);
              callback(logData, action, index, revertReason);
            }
          });
        }
      }

      const builder = this.crossChainSdk.createBuilder();

      // Step 1: Group input assets by chainId and create voucher requests for each source chain
      const assetsByChain = new Map<number, any[]>();

      // Group assets by their chainId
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

      // Create voucher requests for each source chain
      for (const [sourceChainId, assets] of assetsByChain) {
        console.log(`Creating voucher request for chain ${sourceChainId} with ${assets.length} assets`);

        const tokens = assets.map((asset) => {
          console.log('Processing asset for voucher request:', {
            chainId: asset.chainId,
            address: asset.address,
            amount: asset.amount,
            decimals: asset.decimals,
          });

          return {
            token: asset.multichainToken,
            amount: BigInt(asset.amount),
          };
        });

        // Create batch for this source chain and add voucher request
        const sourceBatch = builder.createBatch(BigInt(sourceChainId));
        sourceBatch.addVoucherRequest({
          tokens,
          destinationChainId: BigInt(outputAsset.chainId),
        });

        console.log(`Voucher request created on chain ${sourceChainId}`);
      }

      // Step 2: Create actions on destination chain
      const destChainId = BigInt(outputAsset.chainId);
      const destBatch = builder.createBatch(destChainId);

      // Use vouchers from all source chains
      destBatch.useAllVouchers();

      // Add actions on destination chain
      for (const action of actions) {
        try {
          console.log('Processing action:', action.constructor.name);

          // Add approve action if needed
          if (this.needsApproval(action)) {
            console.log('Adding ApproveAction...');
            const approveAction = this.createApproveAction(destChainId, inputAssets, outputAsset);
            destBatch.addAction(approveAction);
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
        } catch (error) {
          console.log('Error processing action:', error);
          actionResults.push({
            actionType: action.constructor.name,
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString(),
          });
        }
      }

      // Build and execute cross-chain operation
      console.log('Building cross-chain operation...');
      const exec = await builder.build();
      console.log('Cross-chain operation built successfully');

      console.log('Signing user operations...');
      await this.crossChainSdk.account.signUserOps(exec.getUserOpsToSign());
      console.log('User operations signed successfully');

      console.log('Executing cross-chain operation...');

      await exec.execute((type, action, index, revertReason) => {
        if (callback) {
          let bridgeDoneSeen = false;

          console.log(type, { ...action, userOp: undefined }, action.userOp.sender, index, revertReason);
          const logData = this.processLogs(type, bridgeDoneSeen, action, 2, 1, index, revertReason);
          callback(logData, action, index, revertReason);
        }
      });

      console.log('Cross-chain operation executed successfully');

      this.executionDump = JSON.stringify({
        timestamp: new Date().toISOString(),
        status: 'completed',
        actions: actionResults,
        sourceChains: Array.from(assetsByChain.keys()),
        destinationChainId: destChainId.toString(),
        type: 'cross-chain',
      });

      if (callback) callback();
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
          sourceChains: inputAssets.map(asset => asset.chainId),
          destinationChain: outputAsset.chainId
        };
        callback(callbackData, undefined, undefined, undefined);
      }
      throw error;
    }
  }

  private createApproveAction(
    chainId: bigint, 
    inputAssets: InputAsset[], 
    outputAsset: OutputAsset,
  ): ApproveAction {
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

    console.log('Token and spender addresses for cross-chain approval:', { tokenAddress, spenderAddress });

    // Create approve action with max approval
    return new ApproveAction({
      token: outputAsset.multichainToken!,
      spender: spenderAddress,
      value: outputAsset.amount,
    });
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

  private processLogs(
    state: string,
    bridgeDoneSeen: boolean,
    action: any,
    id: number,
    parentId: number,
    index?: number,
    revertReason?: any,
  ): any {
    let type: 'supply' | 'bridge' = 'supply';
    let status: 'executing' | 'done' | 'failed' = 'done';

    const isVoucherRelated = 
      (action.inputVoucherRequests && action.inputVoucherRequests.length > 0) ||
      (action.outVoucherRequests && action.outVoucherRequests.length > 0);

    if (isVoucherRelated) {
      if (state === 'executing') {
        type = 'bridge';
        status = 'executing';
      } else if (state === 'done') {
        if (!bridgeDoneSeen) {
          bridgeDoneSeen = true;

          type = 'bridge';
          status = 'done';
        } else {
          type = 'supply';
          status = 'done';
        }
      }
    }

    return { type, status, id, parentId };
  };
}
