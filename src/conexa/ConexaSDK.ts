import { Chain, LocalAccount } from 'viem';
import { CrossChainConfig, CrossChainSdk, MultichainClient, MultichainToken } from 'chain-abstraction';

import {
  InputAsset,
  OutputAsset,
  ProtocolInfo,
  SUPPORTED_PROTOCOLS,
  ExecutionGraph,
  ExecutionGraphNode,
  ExecutionGraphData,
  ExecutionInput,
  ExecutionOutput,
  SwapRequest,
  SwapResult,
  ExecutionCallback,
  ChainActions,
  ChainDeploymentConfig,
} from '../types';

import { MultiChainSmartAccount } from 'chain-abstraction';

import { AssetManager } from './AssetManager';
import { ActionManager } from './ActionManager';
import { ExecutionEngine } from './ExecutionEngine';

// Import new managers
import { SwapManager } from './swap/SwapManager';
import { TokenManager } from './tokens/TokenManager';
import { ExecutionGraphBuilder } from './graph/ExecutionGraphBuilder';
import { ProtocolActionBuilder } from './actionBuilders/ProtocolActionBuilder';

import {
  MultichainAavePool,
  MultichainBeefy,
  MultichainEigen,
  MultichainLido,
  MultichainMorpho,
  MultichainOdos,
  MultichainPendle,
  MultichainWeth,
  OdosSwapAction,
} from '../protocols';

/* Only for local testing */
import { ChainDeployment } from './config/ChainDeployment';

import { ApproveAction } from 'chain-abstraction';
import { SupportedProtocols } from './enums/SupportedProtocols';
import { createCrossChainConfig } from './utils/MultiChainUtils';
import { isNativeToken } from './utils/isNativeToken';
import { ChainIds } from './enums/ChainIds';

export class ConexaSDK {
  private account!: MultiChainSmartAccount;
  private chains: Chain[];
  private inputManager: AssetManager;
  private outputManager: AssetManager;
  private actionManager: ActionManager;
  private executionEngine!: ExecutionEngine;
  private crossChainSdk!: CrossChainSdk;
  private crossChainConfig: CrossChainConfig;
  private multichainClient: MultichainClient;

  private swapManager!: SwapManager;
  private tokenManager!: TokenManager;
  private executionGraphBuilder!: ExecutionGraphBuilder;
  private protocolActionBuilder!: ProtocolActionBuilder;

  private graphData!: ExecutionGraphData;
  private executionGraph!: Array<ExecutionGraph | ExecutionGraphNode>;

  deployments: Record<ChainIds, ChainDeployment>;

  // Private constructor - use createConexaSDK instead
  private constructor(owner: LocalAccount, configs: Record<ChainIds, ChainDeploymentConfig>, chains: Chain[]) {
    this.chains = chains;

    this.inputManager = new AssetManager();
    this.outputManager = new AssetManager();
    this.actionManager = new ActionManager();
    this.executionGraphBuilder = new ExecutionGraphBuilder();

    this.deployments = this.getDeploymentsConfig(configs);

    const { crossChainConfig, multichainClient } = createCrossChainConfig(this.deployments);

    const aavePool = new MultichainAavePool(multichainClient);
    const eigen = new MultichainEigen(multichainClient);
    const lido = new MultichainLido(multichainClient);
    const pendle = new MultichainPendle(multichainClient);
    const weth = new MultichainWeth(multichainClient);

    this.crossChainConfig = crossChainConfig;
    this.multichainClient = multichainClient;

    this.protocolActionBuilder = new ProtocolActionBuilder(aavePool, eigen, lido, pendle, weth);
  }

  // Static factory method to create and initialize ConexaSDK
  public static async createConexaSDK(owner: LocalAccount, deployments: Record<ChainIds, ChainDeployment>, chains: Chain[]): Promise<ConexaSDK> {
    const sdk = new ConexaSDK(owner, deployments, chains);
    await sdk.initialize(owner);

    return sdk;
  }

  private async initialize(owner: LocalAccount): Promise<void> {
    // Create account
    try {
      const chainAccounts = await Promise.all(Object.values(this.deployments).map((deployment) => deployment.getSimpleSmartAccount(owner)));
      this.account = new MultiChainSmartAccount(owner, chainAccounts);

      this.crossChainSdk = new CrossChainSdk(this.account, this.crossChainConfig);

      this.swapManager = new SwapManager(this.crossChainSdk);
      this.tokenManager = new TokenManager(this.multichainClient, this.crossChainSdk);
      this.executionEngine = new ExecutionEngine(this.crossChainSdk, this.protocolActionBuilder, this.tokenManager);
    } catch (error) {
      throw new Error(`Failed to initialize SDK: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Methods for working with protocols
  public getAvailableProtocols(): SupportedProtocols[] {
    return SUPPORTED_PROTOCOLS;
  }

  // conexa SDK is full of functions exposing other fucntions, this is bad practice
  public getProtocolInfo(protocolType: SupportedProtocols): ProtocolInfo {
    return this.actionManager.getProtocolInfo(protocolType);
  }

  public getProtocolsList(): ProtocolInfo[] {
    return this.getAvailableProtocols().map((protocol) => this.getProtocolInfo(protocol));
  }

  // Asset management methods
  public addInput(asset: InputAsset): void {
    this.inputManager.addAsset(asset);
  }

  public setInputs(assets: InputAsset[]): void {
    this.inputManager.setAssets(assets);
  }

  public getInputs(): InputAsset[] {
    return this.inputManager.getAssets() as InputAsset[];
  }

  public addOutput(asset: OutputAsset): void {
    this.outputManager.addAsset(asset);
  }

  public setOutputs(assets: OutputAsset[]): void {
    this.outputManager.setAssets(assets);
  }

  public getOutput(): OutputAsset[] {
    return this.outputManager.getAssets() as OutputAsset[];
  }

  // Execute supply
  public async execute(callback?: ExecutionCallback): Promise<void> {
    // Step 1: Prepare context
    const { swapResults, updatedInputs, updatedOutput } = await this.prepareExecutionContext(true);

    // Step 2: Create swap actions separately
    const swapActions = this.createSwapActions(swapResults, updatedInputs, callback);

    // Step 3: Create a graph if it has not been created yet
    if (!this.executionGraph) {
      this.executionGraph = this.getExecutionGraph();
    }

    // Step 4: Execute with separate swap actions and protocol action
    return this.executionEngine.execute(BigInt(updatedOutput.chainId), updatedInputs, updatedOutput, this.executionGraph, callback, swapActions);
  }

  // Preparation of calculations
  public async precalculateSupply(): Promise<OutputAsset | { amount: bigint }> {
    const inputs = this.getInputs();
    const outputs = this.getOutput();

    if (inputs.length === 0 || outputs.length === 0) return { amount: 0n };

    try {
      const { updatedOutput } = await this.prepareExecutionContext();
      return updatedOutput;
    } catch (error) {
      throw new Error(`Precalculate supply failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Execution methods
  public getExecutionGraph(): Array<ExecutionGraph | ExecutionGraphNode> {
    if (!this.graphData) {
      return [];
    }

    try {
      const { inputs, output } = this.graphData;

      this.executionGraph = this.executionGraphBuilder.buildExecutionGraph(inputs, output);
      return this.executionGraph;
    } catch (error) {
      throw new Error(`Failed to get execution graph: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Check supported token
  public isTokenSupported(chainId: number, tokenAddress: string): boolean {
    return !!this.tokenManager.findTokenByAddress(chainId, tokenAddress);
  }

  // Get current stats of sdk
  public getStats() {
    return {
      inputs: this.inputManager.getAssetCount(),
      outputs: this.outputManager.getAssetCount(),
      actions: this.actionManager.getActionCount(),
      supportedProtocols: this.getAvailableProtocols().length,
    };
  }

  // Preparation of executing context
  private async prepareExecutionContext(isExecuting?: boolean) {
    const inputs = this.getInputs();
    const outputs = this.getOutput();

    if (inputs.length === 0) {
      throw new Error('No input assets provided');
    }

    if (outputs.length === 0) {
      throw new Error('No output assets provided');
    }

    const outputAsset = outputs[0];

    // Create multichain token for the target output
    const outputMultichainToken = this.tokenManager.createMultichainTokenForOutput(outputAsset);
    const outputWithToken = { ...outputAsset, multichainToken: outputMultichainToken };

    // Prepare updated inputs with initial multichain tokens
    let updatedInputs: ExecutionInput[] = [];
    for (const input of inputs) {
      try {
        const multichainToken = this.tokenManager.createMultichainTokenFromAsset(input);
        updatedInputs.push({ ...input, multichainToken, voucherToken: multichainToken });
      } catch (error) {
        throw new Error(`Failed to create MultichainToken for input: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    // Perform swaps if required
    const swapResults: SwapResult[] = [];
    try {
      updatedInputs = await Promise.all(
        updatedInputs.map(async (input) => {
          return this.processSwapForInput(input, outputWithToken, swapResults, isExecuting);
        }),
      );

      // Recalculate output based on updated inputs
      const updatedOutput = this.recalculateOutputAsset(updatedInputs, outputWithToken);

      // Store graph data with original inputs and recalculated output
      this.graphData = {
        inputs,
        output: updatedOutput,
      };

      return {
        swapResults,
        updatedInputs,
        updatedOutput,
      };
    } catch (error) {
      throw error;
    }
  }

  // Preparation of swap context
  private async processSwapForInput(input: ExecutionInput, output: ExecutionOutput, swapResults: SwapResult[], isExecuting?: boolean): Promise<ExecutionInput> {
    // Skip swap if not required
    if (!this.needsSwap(input.multichainToken!, output.multichainToken!, input.chainId)) {
      return input;
    }

    const swapRequest: SwapRequest = {
      fromToken: input.multichainToken!,
      toToken: output.multichainToken!,
      toTokenDecimals: output.decimals,
      fromChainId: input.chainId,
      toChainId: input.chainId,
      amount: input.amount,
    };

    try {
      const swapResult = await this.swapManager.performSwap(swapRequest, isExecuting);
      swapResults.push(swapResult);

      if (!swapResult.success) {
        throw new Error(`Swap failed: ${swapResult.error}`);
      }

      const outputTokenAddress = output.multichainToken.addressOn(BigInt(input.chainId));
      if (outputTokenAddress) {
        // Return a new updated input (immutability preserved)
        return {
          ...input,
          originAddress: input.address,
          address: outputTokenAddress,
          isSwapRequired: true,
          amount: swapResult.outputAmount!,
          symbol: output.symbol,
          decimals: output.decimals,
          voucherToken: this.tokenManager.createMultichainTokenFromAsset({
            ...input,
            address: outputTokenAddress,
            amount: swapResult.outputAmount!,
          }),
        };
      }

      return input;
    } catch (error) {
      throw error;
    }
  }

  // Create swap actions
  private createSwapActions(
    swapResults: SwapResult[],
    inputsWithTokens: Array<InputAsset & { multichainToken: MultichainToken | null }>,
    callback?: Function,
  ): Map<bigint, ChainActions> {
    // Initialize the Map with bigint as key and ChainActions as value
    const actions = new Map<bigint, ChainActions>();

    if (swapResults.length === 0) {
      return actions;
    }

    // Create OdosSwap instance for the chain
    const odosSwap = new MultichainOdos(this.multichainClient);

    for (const swapResult of swapResults) {
      if (swapResult.success && swapResult.transactionData && swapResult.fromChainId) {
        // Find the input token for the swap
        const inputToken = inputsWithTokens.find((input) => input.originAddress?.toLowerCase() === swapResult.fromTokenAddress?.toLowerCase())?.multichainToken;

        if (!inputToken) {
          if (callback) {
            const callbackData = {
              status: 'failed',
              type: 'swap',
              error: `Swap failed: token not found, chainId: ${swapResult.fromChainId}`,
            };
            callback(callbackData, undefined, undefined, undefined);
          }
          throw new Error(`Swap failed: token not found, chainId: ${swapResult.fromChainId}`);
        }

        const isNative = isNativeToken(swapResult.fromTokenAddress!);
        const chainId = BigInt(swapResult.fromChainId);

        // Create swap actions array
        const swapActions: Array<ApproveAction | OdosSwapAction> = [
          new OdosSwapAction(odosSwap, swapResult.transactionData, isNative ? swapResult.inputAmount! : 0n),
        ];

        // Add approve actions for non-native tokens
        if (!isNative) {
          swapActions.unshift(
            new ApproveAction({
              token: inputToken,
              spender: odosSwap.addressOn(chainId),
              value: 0n,
            }),
            new ApproveAction({
              token: inputToken,
              spender: odosSwap.addressOn(chainId),
              value: swapResult.inputAmount! + swapResult.inputAmount! / 100n,
            }),
          );
        }

        // Check if chainId already exists in the Map
        if (!actions.has(chainId)) {
          // Initialize ChainActions for the new chainId
          actions.set(chainId, {
            actions: [],
          });
        }

        // Add the swap actions to the chainId's actions list
        actions.get(chainId)!.actions.push({ actions: swapActions });
      }
    }

    return actions;
  }

  // Check if swap is needed between two tokens
  private needsSwap(inputToken: MultichainToken, outputToken: MultichainToken, chainId: number): boolean {
    const inputAddress = inputToken.addressOn(BigInt(chainId));
    const outputAddress = outputToken.addressOn(BigInt(chainId));

    return inputAddress.toLowerCase() !== outputAddress.toLowerCase();
  }

  private recalculateOutputAsset(inputsAssets: ExecutionInput[], outputAsset: ExecutionOutput): ExecutionOutput {
    const totalAmount = inputsAssets.reduce((x, curr) => x + curr.amount, 0n);

    return {
      ...outputAsset,
      amount: totalAmount,
    };
  }

  private getDeploymentsConfig(configs: Record<ChainIds, ChainDeploymentConfig>): Record<ChainIds, ChainDeployment> {
    return Object.fromEntries(
      Object.entries(configs).map(([id, cfg]) => [
        id,
        new ChainDeployment(cfg.chain, cfg.nodeUrl, cfg.bundlerUrl, cfg.paymaster, cfg.accountFactory, cfg.entryPoint),
      ]),
    ) as Record<ChainIds, ChainDeployment>;
  }

  // Only for local testing
  public async localMint(): Promise<void> {
    await this.tokenManager.localMint(this.deployments);
  }
}
