import { Address, zeroAddress } from 'viem';
import { CrossChainSdk, ApproveAction, MultichainToken, CrossChainBuilder, BatchBuilder } from 'chain-abstraction';
import { ProtocolActionBuilder } from './actionBuilders/ProtocolActionBuilder';
import { OdosSwapAction } from '../protocols';
import { Logger } from './common/logger';
import { isNativeToken } from './utils/isNativeToken';

import {
  SupplyAction,
  ExecutionGraph,
  ExecutionGraphNode,
  ExecutionInput,
  ExecutionOutput,
  ExecutionStatus,
  ExecutionType,
  ExecutionCallback,
  NodeType,
  VoucherToken,
  VoucherRequest,
} from '../types';
import { SupportedProtocols } from './enums/SupportedProtocols';
import { TokenManager } from './tokens/TokenManager';

export class ExecutionEngine {
  private isExecuting: boolean = false;
  private logger: Logger = new Logger();

  constructor(
    private readonly crossChainSdk: CrossChainSdk,
    private readonly protocolActionBuilder: ProtocolActionBuilder,
    private readonly tokenManager: TokenManager,
  ) {}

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
    inputAssets: ExecutionInput[],
    outputAsset: ExecutionOutput,
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    callback?: ExecutionCallback,
    swapActions?: Map<string, Array<ApproveAction | OdosSwapAction>>,
  ): Promise<void> {
    if (!inputAssets.length) {
      throw new Error('Input assets cannot be empty');
    }
    if (!outputAsset.multichainToken || !outputAsset.protocolAddress) {
      throw new Error('Invalid output asset configuration');
    }

    return this.withExecutionLock(async () => {
      // Check if this is a cross-chain operation
      const isCrossChain = this.isCrossChainOperation(inputAssets, outputAsset);

      try {
        if (isCrossChain) {
          return this.executeCrossChain(inputAssets, outputAsset, executionGraph, callback, swapActions);
        }
        return this.executeSingleChain(chainId, inputAssets, outputAsset, executionGraph, callback, swapActions);
      } catch (error) {
        if (callback) {
          callback(
            {
              status: ExecutionStatus.failed,
              chainId: chainId.toString(),
              error: error instanceof Error ? error.message : 'Unknown error',
            },
            undefined,
            undefined,
            undefined,
          );
        }
        throw error;
      }
    });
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
    inputAssets: ExecutionInput[],
    outputAsset: ExecutionOutput,
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    callback?: ExecutionCallback,
    swapActions?: Map<string, Array<ApproveAction | OdosSwapAction>>,
  ): Promise<void> {
    this.logger.debug('Executing single-chain operation...', { inputAssets: inputAssets, outputAsset: outputAsset });

    try {
      const builder = this.crossChainSdk.createBuilder();
      const batch = builder.createBatch(chainId);

      if (swapActions && swapActions.size > 0) {
        const { updatedInputAssets, updatedOutputAsset } = await this.executeSwapActions(inputAssets, outputAsset, swapActions, executionGraph, callback);

        Object.assign(inputAssets, updatedInputAssets);
        Object.assign(outputAsset, updatedOutputAsset);

        this.logger.debug('Updated single-chain operation...', { inputAssets: inputAssets, outputAsset: outputAsset });
      }

      // Create protocol action
      const action = this.protocolActionBuilder.protocolBuilders[outputAsset.protocol](outputAsset, outputAsset.multichainToken, (chainId: number) =>
        this.getAccountAddress(chainId),
      );

      if (!action) {
        throw new Error('Failed to create protocol action');
      }

      // Add protocol actions AFTER swap actions
      // Add approve action if needed (for token transfers)
      //need approval should be insode the action
      if (this.needsApproval(action)) {
        const approveAction = this.createApproveAction(chainId, inputAssets, outputAsset);
        batch.addAction(approveAction);
      }

      // Add the main action
      batch.addAction(action);

      // Build and execute
      const exec = await builder.build();
      await this.crossChainSdk.account.signUserOps(exec.getUserOpsToSign());

      const batchLength = exec.builder.batchBuilders.length;
      const inputNodes = executionGraph.filter((node) => node.type === NodeType.input);

      return exec.execute(this.executionCallback(batchLength, inputNodes, new Map<number, ExecutionGraphNode[]>(), callback));
    } catch (error) {
      if (callback) {
        callback(
          {
            status: ExecutionStatus.failed,
            error: error instanceof Error ? error.message : 'Unknown error',
          },
          undefined,
          undefined,
          undefined,
        );
      }
      throw error;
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
    inputAssets: ExecutionInput[],
    outputAsset: ExecutionOutput,
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    callback?: ExecutionCallback,
    swapActions?: Map<string, Array<ApproveAction | OdosSwapAction>>,
  ): Promise<void> {
    this.logger.debug('Executing cross-chain operation...', { inputAssets: inputAssets, outputAsset: outputAsset });

    try {
      if (swapActions?.size) {
        const { updatedInputAssets, updatedOutputAsset } = await this.executeSwapActions(inputAssets, outputAsset, swapActions, executionGraph, callback);

        Object.assign(inputAssets, updatedInputAssets);
        Object.assign(outputAsset, updatedOutputAsset);

        this.logger.debug('Updated cross-chain operation...', { inputAssets: inputAssets, outputAsset: outputAsset });
      }

      const builder = this.crossChainSdk.createBuilder();

      // Step 1: Group input assets by chainId and create voucher requests for each source chain
      const assetsByChain = this.groupAssetsAndNodes(inputAssets, outputAsset);
      const voucherNodes = new Map<number, ExecutionGraphNode[]>();

      // Step 2: Process voucher requests for each source chain
      const [nativeRequests, nonNativeRequests] = this.prepareVoucherRequests(assetsByChain, executionGraph, voucherNodes, inputAssets);
      const unwrapActions = this.prepareUnwrapActions(outputAsset, nativeRequests);

      await this.executeWrapActions(outputAsset, nativeRequests, executionGraph, callback);

      // Step 3: Create actions on destination chain
      const destBatch = this.executeVouchers(builder, outputAsset, nonNativeRequests);

      // Add unwrap actions
      unwrapActions.forEach((action) => {
        destBatch.addAction(action);
      });

      // Create protocol action
      const action = this.protocolActionBuilder.protocolBuilders[outputAsset.protocol](outputAsset, outputAsset.multichainToken, (chainId: number) =>
        this.getAccountAddress(chainId),
      );

      if (!action) {
        throw new Error('Failed to create protocol action');
      }

      // Add actions on destination chain
      // Add approve action if needed
      if (this.needsApproval(action)) {
        const approveAction = this.createApproveAction(BigInt(outputAsset.chainId), inputAssets, outputAsset);

        destBatch.addAction(approveAction);
      }

      destBatch.addAction(action);

      // Build and execute cross-chain operation
      const exec = await builder.build();

      const batchLength = exec.builder.batchBuilders.length;
      const bridgeNodes = executionGraph.filter((node) => node.type === NodeType.bridge);

      await this.crossChainSdk.account.signUserOps(exec.getUserOpsToSign());

      return exec.execute(this.executionCallback(batchLength, bridgeNodes, voucherNodes, callback));
    } catch (error) {
      // Send failed state for bridge operation
      if (callback) {
        callback(
          {
            status: ExecutionStatus.failed,
            error: error instanceof Error ? error.message : 'Unknown error',
          },
          undefined,
          undefined,
          undefined,
        );
      }
      throw error;
    }
  }

  // Execute swap actions
  private async executeSwapActions(
    inputAssets: ExecutionInput[],
    outputAsset: ExecutionOutput,
    swapActions: Map<string, Array<ApproveAction | OdosSwapAction>>,
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    callback?: ExecutionCallback,
  ): Promise<{ totalSwapAmount: bigint; updatedInputAssets: ExecutionInput[]; updatedOutputAsset: ExecutionOutput }> {
    this.logger.debug('Executing swap operation...', { swapActionsCount: swapActions.size });

    const updatedInputAssets = inputAssets.map((asset) => ({ ...asset }));
    const updatedOutputAsset = { ...outputAsset };
    const targetToken = outputAsset.multichainToken;
    const inputNodes = executionGraph.filter((node) => node.type === NodeType.input);

    let totalSwapAmount = 0n;

    try {
      const processSwapActions = async (
        key: string,
        actions: Array<ApproveAction | OdosSwapAction>,
        chainId: bigint,
        tokenAddress: string,
      ): Promise<bigint> => {
        actions.forEach((action) => {
          if (!(action instanceof ApproveAction) && !(action instanceof OdosSwapAction)) {
            throw new Error(`Invalid action type for key ${key}`);
          }
        });

        const swapBuilder = this.crossChainSdk.createBuilder();
        const swapBatch = swapBuilder.createBatch(chainId);
        const swapNodes = inputNodes.filter((node) => (node as ExecutionGraphNode).address?.toLowerCase() === tokenAddress.toLowerCase());
        const inputAssetIndex = updatedInputAssets.findIndex((asset) => asset.originAddress?.toLowerCase() === tokenAddress.toLowerCase());

        if (inputAssetIndex === -1) {
          throw new Error(`Input asset not found for token address: ${tokenAddress}`);
        }

        const inputAsset = updatedInputAssets[inputAssetIndex];

        const beforeBalance = await this.getAccountBalance(chainId, targetToken);

        actions.forEach((action) => {
          if (action instanceof ApproveAction) {
            this.logger.debug(`ApproveAction value: ${action.data.value}, address: ${action.data.token.addressOn(BigInt(inputAsset.chainId))}`);
          }
          swapBatch.addAction(action);
        });

        const swapExec = await swapBuilder.build();
        await this.crossChainSdk.account.signUserOps(swapExec.getUserOpsToSign());

        await swapExec.execute((type, action, index, revertReason) => {
          this.handleExecutionResult(type, action, index, revertReason, 'swap', swapNodes, callback);
        });

        const afterBalance = await this.getAccountBalance(chainId, targetToken);
        const amountDelta = afterBalance - beforeBalance;

        if (amountDelta === 0n) {
          throw new Error('Performing swap error');
        }

        updatedInputAssets[inputAssetIndex] = { ...inputAsset, amount: amountDelta };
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
          this.logger.error(`Error processing swap actions for key ${key}:`, error);
          throw error;
        }
      }

      updatedOutputAsset.amount = updatedInputAssets.reduce((sum, current) => sum + current.amount, 0n);

      return { totalSwapAmount, updatedInputAssets, updatedOutputAsset };
    } catch (error) {
      throw error;
    }
  }

  // Execute wrap actions
  private async executeWrapActions(
    outputAsset: ExecutionOutput,
    nativeRequests: VoucherRequest[],
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    callback?: ExecutionCallback,
  ): Promise<void> {
    if (!nativeRequests.length) {
      return;
    }

    this.logger.debug('Executing wrap operation...', { swapActionsCount: nativeRequests.length });

    const inputNodes = executionGraph.filter((node) => node.type === NodeType.input);

    for (const { chainId, tokens } of nativeRequests) {
      if (!tokens.length) continue;

      const wrapBuilder = this.crossChainSdk.createBuilder();
      const wrapBatch = wrapBuilder.createBatch(chainId);
      const wrapNodes = inputNodes.filter((node) => (node as ExecutionGraphNode).address?.toLowerCase() === zeroAddress);
      const totalAmount = tokens.reduce((sum, curr) => sum + curr.amount, 0n);

      if (totalAmount <= 0n) {
        throw new Error('Total amount for native tokens must be positive');
      }

      const wrapAction = this.protocolActionBuilder.protocolBuilders[SupportedProtocols.WRAP]({
        ...outputAsset,
        amount: totalAmount,
      });

      wrapBatch.addAction(wrapAction);

      this.logger.debug(`Added wrap action and wrapped voucher for ${tokens.length} tokens (total amount: ${totalAmount})`);

      const wrapExec = await wrapBuilder.build();
      await this.crossChainSdk.account.signUserOps(wrapExec.getUserOpsToSign());

      await wrapExec.execute((type, action, index, revertReason) => {
        this.handleExecutionResult(type, action, index, revertReason, 'swap', wrapNodes, callback);
      });
    }
  }

  private executeVouchers(builder: CrossChainBuilder, outputAsset: ExecutionOutput, nonNativeRequests: VoucherRequest[]): BatchBuilder {
    const hasTokens = nonNativeRequests.some((req) => req.tokens && req.tokens.length > 0);

    if (!hasTokens) {
      return builder.createBatch(BigInt(outputAsset.chainId));
    }

    this.addVoucherRequests(builder, outputAsset, nonNativeRequests);

    return builder.createBatch(BigInt(outputAsset.chainId)).useAllVouchers();
  }

  // Prepare requests for voucher
  private prepareVoucherRequests(
    assetsByChain: Map<number, ExecutionInput[]>,
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    voucherNodes: Map<number, ExecutionGraphNode[]>,
    inputAssets: ExecutionInput[],
  ): readonly [nativeRequests: VoucherRequest[], nonNativeRequests: VoucherRequest[]] {
    let nativeRequests: VoucherRequest[] = [];
    let nonNativeRequests: VoucherRequest[] = [];

    let batchIndex = 0;

    for (const [sourceChain, assets] of assetsByChain) {
      if (!assets.length) {
        this.logger.debug(`No assets for chain ${sourceChain}, skipping`);
        continue;
      }

      this.logger.debug(`Processing chain ${sourceChain} with ${assets.length} assets`);

      const sourceChainId = BigInt(sourceChain);
      const [nativeTokens, nonNativeTokens] = this.prepareTokensForVouchers(assets, sourceChainId);

      // Attach voucher nodes for tracking
      this.attachVoucherNodes(voucherNodes, batchIndex, executionGraph, inputAssets, [...nativeTokens, ...nonNativeTokens], sourceChainId);

      // Wrapped tokens for voucher
      const wrappedTokens = nativeTokens.map((item) => {
        const wrappedToken = this.tokenManager.getWrappedMultichainToken(Number(sourceChainId), item.token.addressOn(sourceChainId));
        if (!wrappedToken) {
          throw new Error(`Failed to get wrapped token for ${item.token.addressOn(sourceChainId)} on chain ${sourceChainId}`);
        }
        return { amount: item.amount, token: wrappedToken };
      });

      if (nativeTokens.length) {
        nativeRequests.push({
          chainId: sourceChainId,
          tokens: nativeTokens,
        });
      }

      const combinedNonNative = [...nonNativeTokens, ...wrappedTokens];
      if (combinedNonNative.length) {
        nonNativeRequests.push({
          chainId: sourceChainId,
          tokens: combinedNonNative,
        });
      }

      batchIndex++;
    }

    return [nativeRequests, nonNativeRequests] as const;
  }

  // Prepare unwrap actions
  private prepareUnwrapActions(outputAsset: ExecutionOutput, nativeRequests: VoucherRequest[]): SupplyAction[] {
    return nativeRequests.map((request) => this.createUnwrapAction(outputAsset, request.tokens));
  }

  // Create voucher requests
  private addVoucherRequests(builder: CrossChainBuilder, outputAsset: ExecutionOutput, nonNativeRequests: VoucherRequest[]): void {
    if (!nonNativeRequests.length) {
      return;
    }

    for (const { chainId, tokens } of nonNativeRequests) {
      if (!tokens.length) continue;

      const sourceBatch = builder.createBatch(chainId);

      sourceBatch.addVoucherRequest({
        tokens,
        destinationChainId: BigInt(outputAsset.chainId),
      });

      this.logger.debug('Added vouchers:', {
        tokens: tokens,
        chainId: outputAsset.chainId,
      });
    }
  }

  // Aggregate tokens for vouchers
  private aggregateTokens(assets: ExecutionInput[], chainId: bigint): Array<{ amount: bigint; token: MultichainToken }> {
    return Object.values(
      assets.reduce<Record<string, { amount: bigint; token: MultichainToken }>>((acc, asset) => {
        const token = asset.voucherToken!;
        const tokenAddress = token.addressOn(chainId).toLowerCase();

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
  }

  // Group assets by their chainId
  private groupAssetsAndNodes(inputAssets: ExecutionInput[], outputAsset: ExecutionOutput): Map<number, ExecutionInput[]> {
    const assetsByChain = new Map<number, ExecutionInput[]>();

    inputAssets
      .filter((asset) => asset.chainId !== outputAsset.chainId)
      .forEach((asset) => {
        const chainId = asset.chainId;
        if (!assetsByChain.has(chainId)) {
          assetsByChain.set(chainId, []);
        }
        assetsByChain.get(chainId)!.push(asset);
      });

    return assetsByChain;
  }

  private createApproveAction(chainId: bigint, inputAssets: ExecutionInput[], outputAsset: ExecutionOutput): ApproveAction {
    this.logger.debug('Creating ApproveAction with:', {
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
    const spenderAddress = this.protocolActionBuilder.approveReceivers[outputAsset.protocol](outputAsset, chainId);
    if (!spenderAddress) {
      throw new Error('No spender address found in output asset');
    }

    return new ApproveAction({
      token: outputAsset.multichainToken!,
      spender: spenderAddress,
      value: inputAssets.reduce((sum, current) => sum + current.amount, 0n),
    });
  }

  private needsApproval(action: SupplyAction): boolean {
    // Check if action needs token approval
    // For supply actions, we need approval if:
    // 1. It's a token-based action (not native ETH)
    // 2. The action involves transferring tokens to a contract

    // Check if action has properties that indicate token transfer
    if ('vault' in action) return true; // Morpho
    if ('pool' in action) return true; // Aave
    if ('strategyManager' in action) return true; // Eigen
    if ('router' in action) return true;
    if ('market' in action) return true;
    if ('contract' in action) return false; // Lido uses native ETH

    return true; // Default to true for safety
  }

  private isCrossChainOperation(inputAssets: ExecutionInput[], outputAsset: ExecutionOutput): boolean {
    // Check if any input asset is on a different chain than output
    const outputChainId = outputAsset.chainId;

    return inputAssets.some((asset) => asset.chainId !== outputChainId);
  }

  private getAccountAddress(chainId: number): Address {
    return this.crossChainSdk.account.addressOn(BigInt(chainId));
  }

  private async withExecutionLock<T>(fn: () => Promise<T>): Promise<T> {
    if (this.isExecuting) {
      throw new Error('Execution already in progress');
    }

    this.isExecuting = true;
    try {
      return fn();
    } finally {
      this.isExecuting = false;
    }
  }

  private async getAccountBalance(chainId: bigint, token: MultichainToken): Promise<bigint> {
    const accountAddress = this.crossChainSdk.account.addressOn(chainId);
    const tokenAddress = token.addressOn(chainId).toLowerCase();

    if (isNativeToken(tokenAddress)) {
      const client = this.crossChainSdk.config.chains.clients.get(chainId);
      if (!client) {
        throw new Error(`No client found for chainId ${chainId}`);
      }

      return client.getBalance({ address: accountAddress });
    }

    return token.balanceOf(chainId, accountAddress);
  }

  private attachVoucherNodes(
    voucherNodes: Map<number, ExecutionGraphNode[]>,
    index: number,
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    inputAssets: ExecutionInput[],
    tokens: VoucherToken[],
    chainId: bigint,
  ) {
    const tokenAddresses = tokens.map((t) => t.token.addressOn(chainId).toLowerCase());
    const inputs = inputAssets
      .filter((asset) => !!asset.voucherToken && tokenAddresses.includes(asset.voucherToken.addressOn(chainId).toLowerCase()))
      .map((asset) => asset.multichainToken?.addressOn(chainId)?.toLowerCase());

    if (!voucherNodes.has(index)) {
      voucherNodes.set(index, []);
    }

    const executionNodes = executionGraph.filter((n) => n.type === NodeType.input && !!n.address && inputs.includes(n.address.toLowerCase()));

    voucherNodes.get(index)!.push(...executionNodes);
  }

  private splitNativeAndNonNative(
    tokens: Array<{ amount: bigint; token: MultichainToken }>,
    chainId: bigint,
  ): readonly [nativeTokens: VoucherToken[], nonNativeTokens: VoucherToken[]] {
    const nativeTokens = tokens.filter(({ token }) => isNativeToken(token.addressOn(chainId)));
    const nonNativeTokens = tokens.filter(({ token }) => !isNativeToken(token.addressOn(chainId)));
    return [nativeTokens, nonNativeTokens] as const;
  }

  // Adds wrap action and voucher request to the source batch for native tokens
  // This method mutates the sourceBatch but returns nothing
  private addWrapAndVoucherToBatch(
    sourceBatch: BatchBuilder,
    nativeTokens: Array<{ amount: bigint; token: MultichainToken }>,
    outputAsset: ExecutionOutput,
    chainId: bigint,
  ): void {
    if (!nativeTokens.length) {
      throw new Error('No native tokens provided for wrapping');
    }

    const totalAmount = nativeTokens.reduce((sum, curr) => sum + curr.amount, 0n);
    if (totalAmount <= 0n) {
      throw new Error('Total amount for native tokens must be positive');
    }

    const wrappedTokens = nativeTokens.map((item) => {
      const wrappedToken = this.tokenManager.getWrappedMultichainToken(Number(chainId), item.token.addressOn(chainId));
      if (!wrappedToken) {
        throw new Error(`Failed to get wrapped token for ${item.token.addressOn(chainId)} on chain ${chainId}`);
      }
      return { amount: item.amount, token: wrappedToken };
    });

    const wrapAction = this.protocolActionBuilder.protocolBuilders[SupportedProtocols.WRAP]({
      ...outputAsset,
      amount: totalAmount,
    });

    sourceBatch.addAction(wrapAction);
    sourceBatch.addVoucherRequest({
      tokens: wrappedTokens,
      destinationChainId: BigInt(outputAsset.chainId),
    });

    this.logger.debug(`Added wrap action and wrapped voucher for ${nativeTokens.length} tokens (total amount: ${totalAmount})`);
  }

  // Creates and returns an unwrap action for native tokens on the destination chain
  // Pure function: no side effects, just computes and returns the action
  private createUnwrapAction(outputAsset: ExecutionOutput, nativeTokens: Array<{ amount: bigint; token: MultichainToken }>): SupplyAction {
    const totalAmount = nativeTokens.reduce((sum, curr) => sum + curr.amount, 0n);
    if (totalAmount <= 0n) {
      throw new Error('Total amount for unwrap must be positive');
    }

    return this.protocolActionBuilder.protocolBuilders[SupportedProtocols.UNWRAP]({
      ...outputAsset,
      amount: totalAmount,
    });
  }

  // Prepares tokens for voucher creation
  private prepareTokensForVouchers(assets: ExecutionInput[], chainId: bigint): readonly [nativeTokens: VoucherToken[], nonNativeTokens: VoucherToken[]] {
    const tokens = this.aggregateTokens(assets, chainId);
    return this.splitNativeAndNonNative(tokens, chainId);
  }

  private executionCallback(
    batchLength: number,
    inputNodes: Array<ExecutionGraph | ExecutionGraphNode>,
    voucherNodes: Map<number, ExecutionGraphNode[]>,
    callback?: ExecutionCallback,
  ) {
    return (type: string, action: any, index: number, revertReason?: string) => {
      const isSupply = index === batchLength - 1;

      const step = isSupply ? ExecutionType.supply : ExecutionType.bridge;
      const executionNodes = isSupply ? inputNodes : (voucherNodes.get(index) ?? []);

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
    callback?: ExecutionCallback,
  ) {
    const result = {
      type: step as ExecutionType,
      status: state as ExecutionStatus,
      nodes: executionNodes?.map((node) => ({
        id: node.id,
        parentId: node.parentId,
      })),
      error: state === ExecutionStatus.failed ? revertReason || 'unknown reason' : undefined,
    };

    if (callback) {
      callback(result, action, index, revertReason);
    }

    if (state === ExecutionStatus.failed) {
      throw new Error(`Action ${index} failed: ${revertReason || 'unknown reason'}`);
    }
  }
}
