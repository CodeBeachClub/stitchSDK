import { Address, Hex, maxUint256 } from 'viem';
import {
  CrossChainSdk,
  ApproveAction,
  MultichainToken,
  ICrossChainBuilder,
  BatchBuilder,
  SetVarAction,
  BaseMultichainSmartAccount,
  runtimeVar,
  ExecCallbackData,
} from '@eil-protocol/sdk';
import { MultiChainSmartAccount } from '@eil-protocol/accounts';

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
  ExecutionLog,
} from '../types';
import { SupportedProtocols } from './enums/SupportedProtocols';
import { TokenManager } from './tokens/TokenManager';
import { CHAIN_NAMES } from './utils/constants/chain-names';

export class ExecutionEngine {
  private isExecuting: boolean = false;
  private logger: Logger = new Logger();

  constructor(
    private readonly crossChainSdk: CrossChainSdk,
    private readonly account: MultiChainSmartAccount,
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
    if (!inputAssets.length) throw new Error('Input assets cannot be empty');
    if (!outputAsset.multichainToken || !outputAsset.protocolAddress) {
      throw new Error('Invalid output asset configuration');
    }

    const executionlogs = new Map<number, ExecutionLog>();
    const destChain = CHAIN_NAMES[Number(destChainId)] ?? `chain ${destChainId}`;

    return this.withExecutionLock(async () => {
      try {
        // Check if this is a cross-chain operation
        const isCrossChain = this.isCrossChainOperation(inputAssets, outputAsset);

        const builder = this.crossChainSdk.createBuilder();
        const isNative = isNativeToken(outputAsset.multichainToken.addressOn(destChainId).toLowerCase());

        // --- Prepare swap batches ---
        const swapBatches = this.getSwapBatches(builder, this.account, destChainId, outputAsset, isNative, isCrossChain, swapActions!);
        const hasSwapActions = swapBatches.length > 0;

        const batches: BatchBuilder[] = [...swapBatches];
        const unwrapActions: SupplyAction[] = [];

        if (hasSwapActions) {
          this.prepareSwapLogs(executionlogs, swapBatches, executionGraph);
        }

        // --- Cross-chain handling ---
        if (isCrossChain) {
          const assetsByChain = this.groupAssetsAndNodes(inputAssets, outputAsset, destChainId);
          const swapedChainIds = swapBatches.map((b) => b.chainId);

          const [nativeRequests, nonNativeRequests] = this.prepareVoucherRequests(assetsByChain);

          batches.push(...this.prepareWrapBatches(builder, batches, swapedChainIds, outputAsset, nativeRequests));
          unwrapActions.push(...this.prepareUnwrapActions(swapedChainIds, outputAsset, nativeRequests));
          batches.push(...this.initVoucherBatches(builder, batches, swapedChainIds, this.account, outputAsset, isNative, nonNativeRequests));

          this.prepareCrossChainLogs(executionlogs, batches, nativeRequests, executionGraph, ExecutionType.wrap);
          this.prepareCrossChainLogs(executionlogs, batches, nonNativeRequests, executionGraph, ExecutionType.voucher);
        }

        // --- Destination batch setup ---
        const { batch: destBatch, isNew } = this.findOrCreateBatch(builder, batches, destChainId);

        unwrapActions.forEach((a) => destBatch.addAction(a));

        if (isNew) batches.push(destBatch);

        this.prepareUnwrapLogs(executionlogs, batches, unwrapActions, destChainId, executionGraph);
        const destAsset = {
          ...outputAsset,
          amount: hasSwapActions ? runtimeVar(`bal${destChainId}`) : outputAsset.amount,
        };

        // --- Build protocol action ---
        const protocolBuilder = this.protocolActionBuilder.protocolBuilders[outputAsset.protocol];

        const action = protocolBuilder?.(destAsset, outputAsset.multichainToken, (chainId: number) => this.getAccountAddress(chainId));

        if (!action) throw new Error('Failed to create protocol action');

        // --- Add approval actions if required ---
        if (this.needsApproval(action)) {
          const approvals = this.createApproveActions(BigInt(outputAsset.chainId), inputAssets, outputAsset);
          approvals.forEach((a) => destBatch.addAction(a));
        }

        destBatch.addAction(action);

        this.prepareSupplyLogs(executionlogs, batches.length - 1, destChainId, executionGraph);

        // --- Execute operation ---
        const exec = await builder.useAccount(this.account).buildAndSign();

        let resultTxHash, lastRequestIds;
        const executionErrors: Error[] = [];

        await new Promise<void>((resolve, reject) => {
          exec
            .execute(({ type, index, txHash, requestIds, revertReason }: ExecCallbackData) => {
              const log = executionlogs.get(index);
              const steps = log?.actions ?? [];
              const nodes = log?.nodes ?? [];
              const chainId = batches[index]?.chainId;

              if (index === batches.length - 1) {
                resultTxHash = txHash;
                lastRequestIds = requestIds;
              }

              try {
                this.handleExecutionResult(type, chainId, index, requestIds, txHash, revertReason, steps, nodes, callback);
              } catch (error) {
                executionErrors.push(error instanceof Error ? error : new Error(String(error)));
                const errorMessage = `Execution failed with index ${index} requestIds: ${requestIds?.map((requestId) => requestId).join(', ')} errors: ${executionErrors.map((e) => e.message).join('; ')}`;
                this.logger.error(errorMessage);
                throw new Error(errorMessage);
              }
            })
            .then(resolve)
            .catch(reject);
        });

        if (executionErrors.length > 0) {
          const errorMessage = `Execution failed with ${executionErrors.length} errors: ${executionErrors.map((e) => e.message).join('; ')}`;
          this.logger.error(errorMessage);
          throw new Error(errorMessage);
        }

        this.logger.debug('Execution was successfully done');
        if (callback)
          callback(
            {
              status: ExecutionStatus.done,
              types: [ExecutionType.process],
              chain: destChain,
              chainId: destChainId,
            },
            batches.length,
            lastRequestIds,
            resultTxHash,
          );
      } catch (error) {
        const revertReason = error instanceof Error ? error.message : 'Unknown error';
        if (callback) {
          callback(
            {
              status: ExecutionStatus.failed,
              chain: destChain,
              chainId: destChainId,
              error: revertReason,
              types: [ExecutionType.process],
            },
            0,
            undefined,
            undefined,
            revertReason,
          );
        }
        throw error;
      }
    });
  }

  // Get batches for swap
  private getSwapBatches(
    builder: ICrossChainBuilder,
    account: BaseMultichainSmartAccount,
    destChainId: bigint,
    outputAsset: ExecutionOutput,
    isNative: boolean,
    isCrossChain: boolean,
    swapActions: Map<bigint, ChainActions>,
  ): BatchBuilder[] {
    this.logger.debug('Adding swap operations...', { swapActionsCount: swapActions.size });

    // Return empty array if no swap actions
    if (swapActions.size === 0) return [];

    swapActions = this.sortSwapActionsByDestChainId(swapActions, destChainId);

    return Array.from(swapActions.entries())
      .filter(([_, items]) => items.actions.length > 0)
      .map(([fromChainId, items]) => {
        this.logger.debug(`Creating batch for chainId ${fromChainId}`, {
          actionsCount: items.actions.flatMap((group) => group.actions).length,
        });

        return this.prepareSwapBatch(builder, fromChainId, destChainId, items, isNative, isCrossChain, account, outputAsset.multichainToken);
      });
  }

  /** Groups input assets into native and non-native voucher requests */
  private prepareVoucherRequests(assetsByChain: Map<number, ExecutionInput[]>): readonly [VoucherRequest[], VoucherRequest[]] {
    const nativeRequests: VoucherRequest[] = [];
    const nonNativeRequests: VoucherRequest[] = [];

    for (const [sourceChain, assets] of assetsByChain) {
      if (!assets.length) {
        this.logger.debug(`No assets for chain ${sourceChain}, skipping`);
        continue;
      }

      this.logger.debug(`Processing chain ${sourceChain} with ${assets.length} assets`);

      const sourceChainId = BigInt(sourceChain);
      const [nativeTokens, nonNativeTokens] = this.prepareTokensForVouchers(assets, sourceChainId);

      // Wrap native tokens
      const wrappedTokens = nativeTokens.map((item) => {
        const wrapped = this.tokenManager.getWrappedMultichainToken(Number(sourceChainId), item.token.addressOn(sourceChainId));
        if (!wrapped) {
          throw new Error(`Failed to get wrapped token for ${item.token.addressOn(sourceChainId)} on chain ${sourceChainId}`);
        }

        return { amount: item.amount, token: wrapped };
      });

      if (nativeTokens.length) nativeRequests.push({ chainId: sourceChainId, tokens: nativeTokens });

      const combined = [...nonNativeTokens, ...wrappedTokens];
      if (combined.length) nonNativeRequests.push({ chainId: sourceChainId, tokens: combined });
    }

    return [nativeRequests, nonNativeRequests] as const;
  }

  /** Builds wrap batches for native assets */
  private prepareWrapBatches(
    builder: ICrossChainBuilder,
    batches: BatchBuilder[],
    swapedChainIds: bigint[],
    outputAsset: ExecutionOutput,
    nativeRequests: VoucherRequest[],
  ): BatchBuilder[] {
    const result: BatchBuilder[] = [];

    for (const { chainId, tokens } of nativeRequests) {
      if (!tokens.length) continue;

      const { batch, isNew } = this.findOrCreateBatch(builder, batches, chainId);
      const totalAmount = tokens.reduce((sum, t) => sum + t.amount, 0n);

      const wrapAction = this.protocolActionBuilder.protocolBuilders[SupportedProtocols.WRAP]({
        ...outputAsset,
        amount: swapedChainIds.includes(chainId) ? runtimeVar(`bal${chainId}`) : totalAmount,
      });

      batch.addAction(wrapAction);
      this.logger.debug(`Added wrap action for ${tokens.length} tokens`);
      if (isNew) result.push(batch);
    }

    return result;
  }

  /** Builds unwrap actions for native requests */
  private prepareUnwrapActions(swapedChainIds: bigint[], outputAsset: ExecutionOutput, nativeRequests: VoucherRequest[]): SupplyAction[] {
    return nativeRequests.map(({ chainId, tokens }) => {
      const total = tokens.reduce((sum, t) => sum + t.amount, 0n);
      return this.protocolActionBuilder.protocolBuilders[SupportedProtocols.UNWRAP]({
        ...outputAsset,
        amount: swapedChainIds.includes(chainId) ? runtimeVar(`bal${chainId}`) : total,
      });
    });
  }

  /** Builds voucher batches for non-native requests */
  private initVoucherBatches(
    builder: ICrossChainBuilder,
    batches: BatchBuilder[],
    swapedChainIds: bigint[],
    account: BaseMultichainSmartAccount,
    outputAsset: ExecutionOutput,
    isNative: boolean,
    nonNativeRequests: VoucherRequest[],
  ): BatchBuilder[] {
    const result: BatchBuilder[] = [];
    if (!nonNativeRequests.length) return result;

    const destChainId = BigInt(outputAsset.chainId);
    const wrapedTargetToken = this.tokenManager.getWrappedMultichainToken(Number(destChainId), outputAsset.multichainToken.addressOn(destChainId));

    for (const { chainId, tokens } of nonNativeRequests) {
      if (!tokens.length) continue;

      const { batch, isNew } = this.findOrCreateBatch(builder, batches, chainId);

      batch.addVoucherRequest({
        ref: `${CHAIN_NAMES[Number(chainId)]}-req-id`,
        tokens: tokens.map((x) => ({
          token: x.token,
          amount: swapedChainIds.includes(chainId) ? runtimeVar(`bal${chainId}`) : x.amount,
        })),
        destinationChainId: destChainId,
      });

      const summary = tokens
        .map((t) => t.token.addressOn(destChainId))
        .filter(Boolean)
        .join(', ');

      this.logger.debug(`Added vouchers on chain ${destChainId}: [${summary}]`);
      if (isNew) result.push(batch);
    }

    const { batch: destBatch, isNew } = this.findOrCreateBatch(builder, batches, destChainId);
    destBatch.useAllVouchers();

    // Add balance variable for dest chain if swap affects non-native assets
    if (nonNativeRequests.length && swapedChainIds.length) {
      destBatch.addAction(
        new SetVarAction({
          setVar: `bal${destChainId}`,
          target: isNative ? wrapedTargetToken! : outputAsset.multichainToken,
          functionName: 'balanceOf',
          args: [account],
        }),
      );
    }

    if (isNew) result.push(destBatch);

    return result;
  }

  /** Finds an existing batch by chainId or creates a new one */
  private findOrCreateBatch(builder: ICrossChainBuilder, batches: BatchBuilder[], chainId: bigint): { batch: BatchBuilder; isNew: boolean } {
    const existing = batches.find((b) => b.chainId === chainId);
    const batch = existing ?? builder.startBatch(chainId);
    return { batch, isNew: !existing };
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
  private groupAssetsAndNodes(inputAssets: ExecutionInput[], outputAsset: ExecutionOutput, destChainId: bigint): Map<number, ExecutionInput[]> {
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

    return this.sortAssetsByDestChainId(assetsByChain, destChainId);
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
    return this.account.addressOn(BigInt(chainId));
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

  // Prepare a single batch for a given chainId
  private prepareSwapBatch(
    builder: ICrossChainBuilder,
    fromChainId: bigint,
    destChainId: bigint,
    items: ChainActions,
    isNative: boolean,
    isCrossChain: boolean,
    account: BaseMultichainSmartAccount,
    targetToken: MultichainToken,
  ): BatchBuilder {
    // Create a single batch for the chainId
    const batch = builder.startBatch(fromChainId);

    // Process each action group
    for (const { actions } of items.actions) {
      this.validateSwapActions(actions, fromChainId);

      for (const action of actions) {
        if (action instanceof ApproveAction) {
          this.logger.debug(`Adding ApproveAction to batch`, {
            chainId: fromChainId,
            value: action.data.value,
            address: action.data.token.addressOn(fromChainId),
          });
        }
        batch.addAction(action);
      }
    }

    if (!isNative && (fromChainId !== destChainId || (fromChainId === destChainId && !isCrossChain))) {
      batch.addAction(
        new SetVarAction({
          setVar: `bal${fromChainId}`,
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

  // Add swap logs
  private prepareSwapLogs(logs: Map<number, ExecutionLog>, batches: BatchBuilder[], nodes: ExecutionGraphNode[]): void {
    for (const { batch, i } of batches.map((batch: BatchBuilder, i: number) => ({ batch, i }))) {
      logs.set(i, {
        chainId: batch.chainId,
        nodes: nodes.filter((n) => n.chainId && BigInt(n.chainId) === batch.chainId && n.type === NodeType.input),
        actions: [ExecutionType.swap],
      });
    }
  }

  // Add wrap logs
  private prepareCrossChainLogs(
    logs: Map<number, ExecutionLog>,
    batches: BatchBuilder[],
    voucherRequests: VoucherRequest[],
    nodes: ExecutionGraphNode[],
    executionType: ExecutionType,
  ): void {
    if (!voucherRequests.length) return;

    const requestIds = new Set(voucherRequests.map((v) => v.chainId));
    const items = batches.map((batch: BatchBuilder, i: number) => ({ batch, i })).filter((i) => requestIds.has(i.batch.chainId));

    for (const { batch, i } of items) {
      let existing = logs.get(i);

      if (!existing) {
        existing = {
          chainId: batch.chainId,
          actions: [],
          nodes: [],
        } as ExecutionLog;
        logs.set(i, existing);
      }

      existing.actions.push(executionType);

      const newNodes = nodes.filter((n) => n.chainId && BigInt(n.chainId) === batch.chainId && n.type === NodeType.input);
      const uniqueNewNodes = newNodes.filter((n) => !existing.nodes.some((e) => e.id === n.id));

      existing.nodes.push(...uniqueNewNodes);
    }
  }

  // Add unwrap logs
  private prepareUnwrapLogs(
    logs: Map<number, ExecutionLog>,
    batches: BatchBuilder[],
    actions: SupplyAction[],
    destChainId: bigint,
    nodes: ExecutionGraphNode[],
  ): void {
    if (!actions.length) return;

    const batch = batches.map((batch: BatchBuilder, i: number) => ({ batch, i })).find((i) => i.batch.chainId === destChainId);

    if (!batch) return;

    let existing = logs.get(batch.i);

    if (!existing) {
      existing = {
        chainId: destChainId,
        actions: [],
        nodes: [],
      } as ExecutionLog;
      logs.set(batch.i, existing);
    }

    existing.actions.push(ExecutionType.unwrap);

    const newNodes = nodes.filter((n) => n.type === NodeType.bridge);
    const uniqueNewNodes = newNodes.filter((n) => !existing.nodes.some((e) => e.id === n.id));

    existing.nodes.push(...uniqueNewNodes);
  }

  // Add supply logs
  private prepareSupplyLogs(logs: Map<number, ExecutionLog>, index: number, chainId: bigint, nodes: ExecutionGraphNode[]): void {
    let existing = logs.get(index);

    if (!existing) {
      existing = {
        chainId,
        actions: [],
        nodes: [],
      } as ExecutionLog;
      logs.set(index, existing);
    }

    existing.actions.push(ExecutionType.supply);
    existing.nodes.push(...nodes.filter((n) => n.type === NodeType.output));
  }

  // Sort swap actions by chainId
  private sortSwapActionsByDestChainId(swapActions: Map<bigint, ChainActions>, destChainId: bigint): Map<bigint, ChainActions> {
    const sortedEntries = Array.from(swapActions.entries()).sort(([aId], [bId]) => {
      const aIsTarget = aId === destChainId;
      const bIsTarget = bId === destChainId;

      if (aIsTarget && !bIsTarget) return 1;
      if (!aIsTarget && bIsTarget) return -1;
      return 0;
    });

    return new Map(sortedEntries);
  }

  // Sort assets by chainId
  private sortAssetsByDestChainId(assetsByChain: Map<number, ExecutionInput[]>, destChainId: bigint): Map<number, ExecutionInput[]> {
    const sortedEntries = Array.from(assetsByChain.entries()).sort(([aId], [bId]) => {
      const aIsTarget = BigInt(aId) === destChainId;
      const bIsTarget = BigInt(bId) === destChainId;

      if (aIsTarget && !bIsTarget) return 1;
      if (!aIsTarget && bIsTarget) return -1;
      return 0;
    });

    return new Map(sortedEntries);
  }

  private handleExecutionResult(
    state: string,
    chainId: bigint,
    index: number,
    requestIds: Hex[] | undefined,
    txHash: Hex | undefined,
    revertReason: string | undefined,
    steps: ExecutionType[],
    executionNodes: ExecutionGraphNode[] | undefined,
    callback?: ExecutionCallback,
  ) {
    const result = {
      types: steps,
      status: state as ExecutionStatus,
      chain: chainId ? CHAIN_NAMES[Number(chainId)] : `chain ${chainId}`,
      nodes: executionNodes?.map((node) => ({
        id: node.id,
        parentId: node.parentId,
        chain: node.chain,
        token: node.type === NodeType.output ? node.tokenAddress : node.address,
      })),
      error: state === ExecutionStatus.failed ? revertReason || 'unknown reason' : undefined,
    };

    if (callback) {
      callback(result, index, requestIds, txHash, revertReason);
    }

    if (state === ExecutionStatus.failed) {
      throw new Error(`Action ${index} failed: ${revertReason || 'unknown reason'}`);
    }
  }
}
