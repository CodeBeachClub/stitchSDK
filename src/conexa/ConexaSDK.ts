import { Address, Chain, LocalAccount } from 'viem';
import { CrossChainSdk, MultichainClient, MultichainToken } from 'chain-abstraction';

import {
  InputAsset,
  OutputAsset,
  SupportedProtocols,
  ProtocolInfo,
  SUPPORTED_PROTOCOLS,
  ExecutionGraph,
  ExecutionGraphNode,
  ExecutionGraphData,
  SwapRequest,
  SwapResult,
} from '../types';

import { MultiChainSmartAccount } from 'chain-abstraction';

import { AssetManager } from './AssetManager';
import { ActionManager } from './ActionManager';
import { ExecutionEngine } from './ExecutionEngine';
import { CrossChainSdkFactory } from './factories';

// Import new managers
import { SwapManager } from './swap/SwapManager';
import { TokenManager } from './tokens/TokenManager';
import { ExecutionGraphBuilder } from './graph/ExecutionGraphBuilder';
import { ProtocolActionBuilder } from './actions/ProtocolActionBuilder';

import { MultichainAavePool, MultichainEigen, MultichainLido, MultichainMorpho } from '../protocols';

/* Only for local testing */
import { deployments } from './config/ChainDeployment';

import { ApproveAction } from 'chain-abstraction';
import { OdosSwapAction } from '../swap';
import { MultichainOdos } from '../swap';

export class ConexaSDK {
  private account!: MultiChainSmartAccount;
  private chains: Chain[];
  private inputManager: AssetManager;
  private outputManager: AssetManager;
  private actionManager: ActionManager;
  private executionEngine: ExecutionEngine;
  private crossChainSdk!: CrossChainSdk;
  private multichainClient!: MultichainClient;

  private swapManager!: SwapManager;
  private tokenManager!: TokenManager;
  private executionGraphBuilder!: ExecutionGraphBuilder;
  private protocolActionBuilder!: ProtocolActionBuilder;

  private graphData!: ExecutionGraphData;
  private executionGraph!: Array<ExecutionGraph | ExecutionGraphNode>;

  // Private constructor - use createConexaSDK instead
  private constructor(owner: LocalAccount, chains: Chain[]) {
    this.chains = chains;
    this.inputManager = new AssetManager();
    this.outputManager = new AssetManager();
    this.actionManager = new ActionManager();
    this.executionEngine = new ExecutionEngine(this.crossChainSdk, this.multichainClient, this.protocolActionBuilder, this.actionManager);

    this.multichainClient = CrossChainSdkFactory.createMultichainClient();

    const aavePool = new MultichainAavePool(this.multichainClient);
    const eigen = new MultichainEigen(this.multichainClient);
    const lido = new MultichainLido(this.multichainClient);
    const morpho = new MultichainMorpho(this.multichainClient);

    const config = CrossChainSdkFactory.createConfig();
    this.crossChainSdk = new CrossChainSdk(this.account, config);

    this.tokenManager = new TokenManager(this.multichainClient, this.crossChainSdk);
    this.protocolActionBuilder = new ProtocolActionBuilder(this.actionManager, aavePool, eigen, lido, morpho);

    // this.executionEngine.setCrossChainSdk(this.crossChainSdk);
    // this.executionEngine.setMultichainClient(this.multichainClient);
    // this.executionEngine.setProtocolActionBuilder(this.protocolActionBuilder);
    // this.executionEngine.setActionManager(this.actionManager);

    this.swapManager = new SwapManager(this.crossChainSdk);

    this.executionGraphBuilder = new ExecutionGraphBuilder();
  }

  // Static factory method to create and initialize ConexaSDK
  public static async createConexaSDK(owner: LocalAccount, chains: Chain[]): Promise<ConexaSDK> {
    const sdk = new ConexaSDK(owner, chains);
    await sdk.initialize(owner);

    return sdk;
  }

  private async initialize(owner: LocalAccount): Promise<void> {
    try {
      const chainAccounts = await Promise.all(Object.values(deployments).map((deployment) => deployment.getSimpleSmartAccount(owner)));
      this.account = new MultiChainSmartAccount(owner, chainAccounts);
    } catch (error) {
      throw new Error(`Failed to add chain accounts: ${error instanceof Error ? error.message : 'Unknown error'}`);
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

  public async execute(callback?: Function): Promise<string> {
    // Step 1: Prepare context
    const { updatedInputs, swapResults, updatedOutput } = await this.prepareExecutionContext();

    // Step 2: Create swap actions separately
    const swapActions = this.createSwapActions(swapResults, updatedInputs, callback);

    if (!this.executionGraph) {
      this.executionGraph = this.getExecutionGraph();
    }

    // Step 4: Execute with separate swap actions and protocol action
    return await this.executionEngine.execute(BigInt(updatedOutput.chainId), updatedInputs, updatedOutput, this.executionGraph, callback, swapActions);
  }

  public async precalculateSupply(): Promise<OutputAsset | { amount: bigint }> {
    const inputs = this.getInputs();
    const outputs = this.getOutput();

    if (inputs.length === 0 || outputs.length === 0) return { amount: 0n };

    const { updatedOutput } = await this.prepareExecutionContext();

    return updatedOutput;
  }

  private async prepareExecutionContext() {
    const inputs = this.getInputs();
    const outputs = this.getOutput();

    if (inputs.length === 0) {
      throw new Error('No input assets provided');
    }

    if (outputs.length === 0) {
      throw new Error('No output assets provided');
    }

    const outputAsset = outputs[0];

    // Check if protocol requires MultichainToken
    let outputMultichainToken: MultichainToken | null = null;
    outputMultichainToken = this.tokenManager.createMultichainTokenForOutput(outputAsset);
    outputAsset.multichainToken = outputMultichainToken;

    const updatedInputs: Array<InputAsset & { multichainToken: MultichainToken | null }> = [];

    // Create MultichainTokens for inputs
    for (const input of inputs) {
      try {
        // For protocols that support native tokens
        const multichainToken = this.tokenManager.createMultichainTokenFromAsset(input);
        updatedInputs.push({ ...input, multichainToken, voucherToken: multichainToken });
      } catch (error) {
        throw new Error(`Failed to create MultichainToken for input: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    // Step 1: Perform swaps if needed
    const swapResults: SwapResult[] = [];
    for (const input of updatedInputs) {
      if (this.needsSwap(input.multichainToken!, outputMultichainToken, input.chainId)) {
        console.log(`Swap needed: ${input.symbol} -> ${outputAsset.symbol} on chain ${input.chainId}`);

        const swapRequest: SwapRequest = {
          fromToken: input.multichainToken!,
          toToken: outputMultichainToken,
          toTokenDecimals: outputAsset.decimals,
          fromChainId: input.chainId,
          toChainId: input.chainId,
          amount: input.amount,
        };

        try {
          const swapResult = await this.swapManager.performSwap(swapRequest);
          swapResults.push(swapResult);

          if (!swapResult.success) {
            throw new Error(`Swap failed: ${swapResult.error}`);
          }

          const outputTokenAddress = outputMultichainToken.addressOn(BigInt(input.chainId));
          if (outputTokenAddress) {
            input.originAddress = input.address;

            input.address = outputTokenAddress;
            input.isSwapRequired = true;
            input.amount = swapResult.outputAmount!;
            input.symbol = outputAsset.symbol;
            input.decimals = outputAsset.decimals;
            input.voucherToken = this.tokenManager.createMultichainTokenFromAsset(input);
          }
        } catch (error) {
          throw error;
        }
      }
    }

    // Recalculate output
    const updatedOutput = this.recalculateOutput(updatedInputs, outputAsset);

    this.graphData = {
      inputs,
      output: updatedOutput,
    };

    return { updatedInputs, outputMultichainToken, swapResults, updatedOutput };
  }

  // Execution methods
  public getExecutionGraph(): Array<ExecutionGraph | ExecutionGraphNode> {
    if (!this.graphData) {
      return [];
    }

    const { inputs, output } = this.graphData;

    this.executionGraph = this.executionGraphBuilder.buildExecutionGraph(inputs, output);
    return this.executionGraph;
  }

  public getExecutionGraphString(): string {
    const graph = this.getExecutionGraph();
    if (typeof graph === 'string') {
      return graph;
    }
    return JSON.stringify(graph, null, 2);
  }

  public cancel(): string {
    return this.executionEngine.cancel();
  }

  public cancelAndRevert(): void {
    this.inputManager.clearAssets();
    this.outputManager.clearAssets();
    this.executionEngine.clearExecution();
  }

  public exportExecution(): string {
    return this.executionEngine.exportExecution();
  }

  public getExecutionStatus() {
    return this.executionEngine.getExecutionStatus();
  }

  public getStats() {
    return {
      inputs: this.inputManager.getAssetCount(),
      outputs: this.outputManager.getAssetCount(),
      actions: this.actionManager.getActionCount(),
      supportedProtocols: this.getAvailableProtocols().length,
      executionStatus: this.executionEngine.getExecutionStatus(),
    };
  }

  public static restore(executionDump: string, owner: LocalAccount, chains: Chain[]): ConexaSDK {
    // Here you can restore the state from the dump
    return new ConexaSDK(owner, chains);
  }

  // Create swap actions
  private createSwapActions(
    swapResults: SwapResult[],
    inputsWithTokens: Array<InputAsset & { multichainToken: MultichainToken | null }>,
    callback?: Function,
  ): Map<string, Array<ApproveAction | OdosSwapAction>> {
    const actions = new Map<string, any[]>();

    if (swapResults.length === 0) {
      return actions;
    }

    // Create OdosSwap instance for the chain
    const odosSwap = new MultichainOdos(this.multichainClient);

    for (const swapResult of swapResults) {
      if (swapResult.success && swapResult.transactionData && swapResult.fromChainId) {
        // Add approve action for swap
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

        const chainId = BigInt(swapResult.fromChainId);
        const key = `${chainId.toString()}:${inputToken.addressOn(chainId)}`;

        const swapActions = [
          new ApproveAction({
            token: inputToken,
            spender: odosSwap.addressOn(chainId),
            value: swapResult.inputAmount! + swapResult.inputAmount! / 100n,
          }),
          new OdosSwapAction({
            router: odosSwap,
            value: 0n,
            data: swapResult.transactionData,
          }),
        ];

        if (!actions.has(key)) {
          actions.set(key, []);
        }
        actions.get(key)!.push(...swapActions);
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

  private recalculateOutput(
    inputsAssets: Array<
      InputAsset & {
        multichainToken: MultichainToken | null;
      }
    >,
    outputAsset: OutputAsset,
  ): OutputAsset {
    const totalAmount = inputsAssets.reduce((x, curr) => x + curr.amount, 0n);

    return {
      ...outputAsset,
      amount: totalAmount,
    };
  }

  // Only for local testing
  public async localMint(): Promise<void> {
    await this.tokenManager.localMint();
  }
}
