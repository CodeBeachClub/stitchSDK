import { Address, maxUint256 } from 'viem';
import {
  CrossChainSdk,
  ApproveAction,
  MultichainToken,
  CrossChainBuilder,
  BatchBuilder,
  CallbackType,
  SetVarAction,
  BaseMultichainSmartAccount,
  runtimeVar,
} from 'chain-abstraction';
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
  ChainActions,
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
   * @param destChainId - Id of destination chain
   * @param inputAssets - Assets to transfer from source chains.
   * @param outputAsset - Target asset on the destination chain.
   * @param executionGraph - Graph of execution nodes.
   * @param callback - Optional callback for execution updates.
   * @param swapActions - Optional map of swap actions by chain and token.
   * @returns A promise resolving to the operation result.
   */
  public async execute(
    destChainId: bigint,
    inputAssets: ExecutionInput[],
    outputAsset: ExecutionOutput,
    executionGraph: Array<ExecutionGraph | ExecutionGraphNode>,
    callback?: ExecutionCallback,
    swapActions?: Map<bigint, ChainActions>,
  ): Promise<void> {
    if (!inputAssets.length) {
      throw new Error('Input assets cannot be empty');
    }
    if (!outputAsset.multichainToken || !outputAsset.protocolAddress) {
      throw new Error('Invalid output asset configuration');
    }

    const voucherNodes = new Map<number, ExecutionGraphNode[]>();

    return this.withExecutionLock(async () => {
      try {
        // Check if this is a cross-chain operation
        const isCrossChain = this.isCrossChainOperation(inputAssets, outputAsset);

        // Main CrossChainBuilder
        const builder = this.crossChainSdk.createBuilder();
        const account = this.crossChainSdk.account;

        const isNative = isNativeToken(outputAsset.multichainToken.addressOn(destChainId).toLowerCase());

        // Swap
        const swapBatches: BatchBuilder[] = this.getSwapBatches(builder, account, outputAsset, isNative, swapActions!);
        const hasSwapActions = !!swapBatches.length;

        let batches = [...swapBatches];
        let unwrapActions: SupplyAction[] = [];

        if (isCrossChain) {
          const assetsByChain = this.groupAssetsAndNodes(inputAssets, outputAsset);

          const [nativeRequests, nonNativeRequests] = this.prepareVoucherRequests(assetsByChain);

          batches.push(...this.prepareWrapBatches(builder, batches, outputAsset, nativeRequests, hasSwapActions));
          unwrapActions.push(...this.prepareUnwrapActions(outputAsset, nativeRequests, hasSwapActions));

          batches.push(...this.initVoucherBatches(builder, batches, account, outputAsset, isNative, nonNativeRequests, hasSwapActions));
        }

        const destBatch = batches.find((x) => x.chainId === destChainId) ?? builder.createBatch(destChainId);

        unwrapActions.forEach((action) => {
          destBatch.addAction(action);
        });

        const destAsset = {
          ...outputAsset,
          amount: hasSwapActions ? runtimeVar(`bal${destChainId}`) : outputAsset.amount,
        };

        // Create protocol action
        const action = this.protocolActionBuilder.protocolBuilders[outputAsset.protocol](destAsset, outputAsset.multichainToken, (chainId: number) =>
          this.getAccountAddress(chainId),
        );

        if (!action) {
          throw new Error('Failed to create protocol action');
        }

        // Add actions on destination chain
        // Add approve action if needed
        if (this.needsApproval(action)) {
          const approveActions = this.createApproveActions(BigInt(outputAsset.chainId), inputAssets, outputAsset);

          approveActions.forEach((action) => {
            destBatch.addAction(action);
          });
        }

        if (isCrossChain) {
          destBatch.useAllVouchers();
        }

        destBatch.addAction(action);

        // Build and execute cross-chain operation
        const exec = await builder.build();

        const batchLength = exec.builder.batchBuilders.length;
        const bridgeNodes = executionGraph.filter((node) => node.type === NodeType.bridge);

        await this.crossChainSdk.account.signUserOps(exec.getUserOpsToSign());

        return exec.execute(this.executionCallback(batchLength, bridgeNodes, voucherNodes, callback));
      } catch (error) {
        if (callback) {
          callback(
            {
              status: ExecutionStatus.failed,
              chainId: destChainId.toString(),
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

  // Prepare requests for voucher
  private prepareVoucherRequests(
    assetsByChain: Map<number, ExecutionInput[]>,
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

  // Prepare wrap batches
  private prepareWrapBatches(
    builder: CrossChainBuilder,
    batches: BatchBuilder[],
    outputAsset: ExecutionOutput,
    nativeRequests: VoucherRequest[],
    hasSwapActions: boolean,
  ): BatchBuilder[] {
    let result: BatchBuilder[] = [];

    for (const { chainId, tokens } of nativeRequests) {
      if (!tokens.length) continue;

      const existBatch = batches.find((x) => x.chainId === chainId);
      const batch = existBatch ?? builder.createBatch(chainId);

      const wrapAction = this.protocolActionBuilder.protocolBuilders[SupportedProtocols.WRAP]({
        ...outputAsset,
        amount: hasSwapActions ? runtimeVar(`bal${chainId}`) : tokens.reduce((sum, curr) => sum + curr.amount, 0n),
      });

      batch.addAction(wrapAction);

      if (!existBatch) {
        result.push(batch);
      }

      this.logger.debug(`Added wrap action and wrapped voucher for ${tokens.length} tokens`);
    }

    return result;
  }

  // Prepare unwrap actions
  private prepareUnwrapActions(outputAsset: ExecutionOutput, nativeRequests: VoucherRequest[], hasSwapActions: boolean): SupplyAction[] {
    return nativeRequests.map((x) => {
      return this.protocolActionBuilder.protocolBuilders[SupportedProtocols.UNWRAP]({
        ...outputAsset,
        amount: hasSwapActions ? runtimeVar(`bal${x.chainId}`) : x.tokens.reduce((sum, curr) => sum + curr.amount, 0n),
      });
    });
  }

  // Create voucher requests
  private initVoucherBatches(
    builder: CrossChainBuilder,
    batches: BatchBuilder[],
    account: BaseMultichainSmartAccount,
    outputAsset: ExecutionOutput,
    isNative: boolean,
    nonNativeRequests: VoucherRequest[],
    hasSwapActions: boolean,
  ): BatchBuilder[] {
    let result: BatchBuilder[] = [];

    if (!nonNativeRequests.length) {
      result;
    }

    const destChainId = BigInt(outputAsset.chainId);

    for (const { chainId, tokens } of nonNativeRequests) {
      if (!tokens.length) continue;

      const existBatch = batches.find((x) => x.chainId === chainId);
      const batch = existBatch ?? builder.createBatch(chainId);

      const voucherTokens = tokens.map((x) => ({
        token: x.token,
        amount: hasSwapActions ? runtimeVar(`bal${chainId}`) : x.amount,
      }));

      batch.addVoucherRequest({
        tokens: voucherTokens,
        destinationChainId: destChainId,
      });

      if (!existBatch) {
        result.push(batch);
      }

      this.logger.debug('Added vouchers:', {
        tokens: tokens,
        chainId: destChainId,
      });
    }

    if (nonNativeRequests.length && hasSwapActions && !isNative) {
      const existBatch = batches.find((x) => x.chainId === destChainId);
      const batch = existBatch ?? builder.createBatch(destChainId);
      batch.addAction(
        new SetVarAction({
          setVar: `bal${destChainId}`,
          target: outputAsset.multichainToken,
          functionName: 'balanceOf',
          args: [account],
        }),
      );

      if (!existBatch) {
        result.push(batch);
      }
    }

    return result;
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

  private createApproveActions(chainId: bigint, inputAssets: ExecutionInput[], outputAsset: ExecutionOutput): ApproveAction[] {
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

    return [
      new ApproveAction({
        token: outputAsset.multichainToken!,
        spender: spenderAddress,
        value: 0n,
      }),
      new ApproveAction({
        token: outputAsset.multichainToken!,
        spender: spenderAddress,
        value: maxUint256,
      }),
    ];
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

  // Get batches for swap
  private getSwapBatches(
    builder: CrossChainBuilder,
    account: BaseMultichainSmartAccount,
    outputAsset: ExecutionOutput,
    isNative: boolean,
    swapActions: Map<bigint, ChainActions>,
  ): BatchBuilder[] {
    this.logger.debug('Adding swap operations...', { swapActionsCount: swapActions.size });

    // Return empty array if no swap actions
    if (swapActions.size === 0) return [];

    return Array.from(swapActions.entries())
      .filter(([_, items]) => items.actions.length > 0)
      .map(([chainId, items]) => {
        this.logger.debug(`Creating batch for chainId ${chainId}`, {
          actionsCount: items.actions.flatMap((group) => group.actions).length,
        });

        return this.prepareSwapBatch(builder, chainId, items, isNative, account, outputAsset.multichainToken);
      });
  }

  // Prepare a single batch for a given chainId
  private prepareSwapBatch(
    builder: CrossChainBuilder,
    chainId: bigint,
    items: ChainActions,
    isNative: boolean,
    account: BaseMultichainSmartAccount,
    targetToken: MultichainToken,
  ): BatchBuilder {
    // Create a single batch for the chainId
    const batch = builder.createBatch(chainId);

    // Process each action group
    for (const { actions } of items.actions) {
      this.validateSwapActions(actions, chainId);

      for (const action of actions) {
        if (action instanceof ApproveAction) {
          this.logger.debug(`Adding ApproveAction to batch`, {
            chainId,
            value: action.data.value,
            address: action.data.token.addressOn(chainId),
          });
        }
        batch.addAction(action);
      }
    }

    if (!isNative) {
      batch.addAction(
        new SetVarAction({
          setVar: `bal${chainId}`,
          target: targetToken,
          functionName: 'balanceOf',
          args: [account],
        }),
      );
    }

    return batch;
  }

  private validateSwapActions(actions: Array<ApproveAction | OdosSwapAction>, chainId: bigint): void {
    const invalid = actions.find((action) => !(action instanceof ApproveAction || action instanceof OdosSwapAction));
    if (invalid) throw new Error(`Invalid action type for chainId ${chainId}`);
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
    step: ExecutionType,
    executionNodes: ExecutionGraphNode[] | undefined,
    callback?: ExecutionCallback,
  ) {
    const result = {
      type: step,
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
