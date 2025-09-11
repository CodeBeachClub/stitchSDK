import { Address, Chain, LocalAccount } from 'viem';
import { CrossChainSdk, debugSetTokenAmount, MultichainClient, MultichainToken } from 'chain-abstraction';

import { debugMintAndDeposit, fund } from 'chain-abstraction/dist/src/sdk/testnet';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

import { 
  InputAsset,
  OutputAsset,
  SupportedProtocol,
  ProtocolInfo,
  SUPPORTED_PROTOCOLS,
  ExecutionGraph,
  ExecutionGraphNode,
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

import { 
  MultichainAavePool,
  MultichainEigen,
  MultichainLido,
  MultichainMorpho
} from '../protocols';

import { requiresMultichainToken, supportsNativeTokens } from '../utils/protocolUtils';

/* Only for local testing */
import { deployments } from './config/ChainDeployment';
import { ChainIds } from './enums/ChainIds';

import { ApproveAction } from 'chain-abstraction';
import { OdosSwapAction } from '../swap/odos/OdosSwapAction';
import { OdosSwap } from '../swap/odos/OdosSwap';

const asAddr = (s: string) => s as Address;

export class ConexaSDK {
  private account!: MultiChainSmartAccount;
  private chains: Chain[];
  private inputManager: AssetManager;
  private outputManager: AssetManager;
  private actionManager: ActionManager;
  private executionEngine: ExecutionEngine;
  private crossChainSdk!: CrossChainSdk;
  private multichainClient!: MultichainClient;

  // Protocol contract instances
  private aavePool!: MultichainAavePool;
  private eigen!: MultichainEigen;
  private lido!: MultichainLido;
  private morpho!: MultichainMorpho;

  private swapManager!: SwapManager;
  private tokenManager!: TokenManager;
  private executionGraphBuilder!: ExecutionGraphBuilder;
  private protocolActionBuilder!: ProtocolActionBuilder;

  // Private constructor - use createConexaSDK instead
  private constructor(owner: LocalAccount, chains: Chain[]) {
    this.chains = chains;
    this.inputManager = new AssetManager();
    this.outputManager = new AssetManager();
    this.actionManager = new ActionManager();
    this.executionEngine = new ExecutionEngine();
  }

  // Static factory method to create and initialize ConexaSDK
  public static async createConexaSDK(owner: LocalAccount, chains: Chain[]): Promise<ConexaSDK> {
    const sdk = new ConexaSDK(owner, chains);
    await sdk.initialize(owner);
    // Only for local testing
    await sdk.localMint();
    return sdk;
  }

  private async initialize(owner: LocalAccount): Promise<void> {
    // Create account
    try {
      console.log('Adding individual chain accounts to MultiChainSmartAccount...');
      const chainAccounts = await Promise.all(
        Object.values(deployments).map((deployment) => deployment.getSimpleSmartAccount(owner))
      );
      this.account = new MultiChainSmartAccount(owner, chainAccounts);
      console.log(`Successfully added ${chainAccounts.length} chain accounts`);
    } catch (error) {
      console.log('Error adding chain accounts:', error);
      throw new Error(`Failed to add chain accounts: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Create multichain client
    this.multichainClient = CrossChainSdkFactory.createMultichainClient();

    // Initialize protocol contracts
    this.aavePool = new MultichainAavePool(this.multichainClient);
    this.eigen = new MultichainEigen(this.multichainClient);
    this.lido = new MultichainLido(this.multichainClient);
    this.morpho = new MultichainMorpho(this.multichainClient);

    // Initialize managers
    this.tokenManager = new TokenManager(this.multichainClient);
    this.protocolActionBuilder = new ProtocolActionBuilder(
      this.actionManager,
      this.aavePool,
      this.eigen,
      this.lido,
      this.morpho,
      this.multichainClient
    );

    // Create CrossChainSdk
    const config = CrossChainSdkFactory.createConfig();
    this.crossChainSdk = new CrossChainSdk(this.account, config);

    // Set CrossChainSdk in ExecutionEngine
    this.executionEngine.setCrossChainSdk(this.crossChainSdk);
    this.executionEngine.setMultichainClient(this.multichainClient);

    // Set CrossChainSdk in SwapManager
    this.swapManager = new SwapManager(this.crossChainSdk);

    // Initialize ExecutionGraphBuilder
    this.executionGraphBuilder = new ExecutionGraphBuilder(this.tokenManager);
  }

  // Methods for working with protocols
  public getAvailableProtocols(): SupportedProtocol[] {
    return SUPPORTED_PROTOCOLS;
  }

  public getProtocolInfo(protocolType: SupportedProtocol): ProtocolInfo {
    return this.actionManager.getProtocolInfo(protocolType);
  }

  public isProtocolSupported(protocolType: SupportedProtocol): boolean {
    return this.actionManager.isProtocolSupported(protocolType);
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

  public getOutput(): OutputAsset[] {
    return this.outputManager.getAssets() as OutputAsset[];
  }

  // Execution methods
  public getExecutionGraph(): Array<ExecutionGraph | ExecutionGraphNode> | string {
    const inputs = this.getInputs();
    const outputs = this.getOutput();
    return this.executionGraphBuilder.buildExecutionGraph(inputs, outputs);
  }

  public getExecutionGraphString(): string {
    const graph = this.getExecutionGraph();
    if (typeof graph === 'string') {
      return graph;
    }
    return JSON.stringify(graph, null, 2);
  }

  public async execute(callback?: Function): Promise<string> {
    const inputs = this.getInputs();
    const outputs = this.getOutput();

    if (inputs.length === 0) {
      throw new Error('No input assets provided');
    }

    if (outputs.length === 0) {
      throw new Error('No output assets provided');
    }

    // For now, we only support single output asset
    let outputAsset = outputs[0];

    // Check if protocol requires MultichainToken
    let outputMultichainToken: MultichainToken | null = null;
    if (requiresMultichainToken(outputAsset.protocol)) {
      // Create MultichainTokens for protocols that require them
      outputMultichainToken = this.tokenManager.createMultichainTokenForOutput(outputAsset);
      outputAsset.multichainToken = outputMultichainToken;
    }

    const inputsWithTokens: Array<InputAsset & { multichainToken: MultichainToken | null }> = [];

    // Create MultichainTokens for inputs based on protocol requirements
    for (const input of inputs) {
      try {
        // For protocols that support native tokens, skip MultichainToken creation for native assets
        if (supportsNativeTokens(outputAsset.protocol) && !input.address) {
          // For native assets with protocols that support them, we don't need multichain token
          inputsWithTokens.push({ ...input, multichainToken: null });
        } else {
          const multichainToken = this.tokenManager.createMultichainTokenFromAsset(input);
          inputsWithTokens.push({ ...input, multichainToken });
        }
      } catch (error) {
        throw new Error(`Failed to create MultichainToken for input: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    // Step 1: Perform swaps if needed (skip for protocols that don't require MultichainToken)
    const swapResults: SwapResult[] = [];
    
    if (requiresMultichainToken(outputAsset.protocol) && outputMultichainToken) {
      for (const input of inputsWithTokens) {
        // Check if swap is needed on the same chain as input
        if (this.swapManager.needsSwap(input.multichainToken!, outputMultichainToken, input.chainId)) {
          console.log(`Swap needed: ${input.symbol} -> ${outputAsset.symbol} on chain ${input.chainId}`);
          
          const swapRequest: SwapRequest = {
            fromToken: input.multichainToken!,
            toToken: outputMultichainToken,
            fromChainId: input.chainId,
            toChainId: input.chainId,
            amount: input.amount,
          };

          try {
            const swapResult = await this.swapManager.performSwap(swapRequest);
            swapResults.push(swapResult);

            if (!swapResult.success) {
              // Send failed state and throw error immediately
              if (callback) {
                const callbackData = {
                  status: 'failed',
                  type: 'swap', // Swaps are part of bridge operations
                  error: `Swap failed: ${swapResult.error}`,
                  swapDetails: {
                    fromSymbol: input.symbol,
                    toSymbol: outputAsset.symbol,
                    chainId: input.chainId
                  }
                };
                callback(callbackData, undefined, undefined, undefined);
              }
              throw new Error(`Swap failed: ${swapResult.error}`);
            }

            // Update input with swapped token info
            const outputTokenAddress = outputMultichainToken.addressOn(BigInt(input.chainId));
            if (outputTokenAddress) {
              input.address = outputTokenAddress;
              input.amount = swapResult.outputAmount || input.amount;
              // Update symbol and decimals to match output token
              input.symbol = outputAsset.symbol;
              input.decimals = outputAsset.decimals;
            }
          } catch (error) {
            // Send failed state and throw error immediately
            if (callback) {
              const callbackData = {
                status: 'failed',
                type: 'swap',
                error: `Swap failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
                swapDetails: {
                  fromSymbol: input.symbol,
                  toSymbol: outputAsset.symbol,
                  chainId: input.chainId
                }
              };
              callback(callbackData, undefined, undefined, undefined);
            }
            throw error; // Re-throw to stop execution
          }
        }
      }
    }

    // Step 2: Create swap actions separately
    const swapActions = this.createSwapActions(swapResults, inputsWithTokens, callback);

    // Step 3: Create protocol action
    const actionKey = this.protocolActionBuilder.createAction(
      outputAsset.protocol,
      outputAsset,
      outputMultichainToken,
      (chainId: number) => this.getAccountAddress(chainId),
    );

    const protocolAction = this.actionManager.getAction(actionKey);
    if (!protocolAction) {
      throw new Error('Failed to create protocol action');
    }

    // Step 4: Execute with separate swap actions and protocol action
    const result = await this.executionEngine.execute(
      [protocolAction], // Only protocol action
      BigInt(outputAsset.chainId),
      inputsWithTokens,
      outputAsset,
      callback,
      swapActions,
    );

    return result;
  }

  // Helper methods
  private getAccountAddress(chainId: number): Address {
    console.log('Getting account address for chainId:', chainId);
    
    if (!this.crossChainSdk) {
      throw new Error('CrossChainSdk not initialized');
    }

    const address = this.crossChainSdk.account.addressOn(BigInt(chainId));
    console.log('Account address:', address);
    return address as Address;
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
  ): Map<bigint, any[]> {
    const actions = new Map<bigint, any[]>();
    
    if (swapResults.length === 0) {
      return actions;
    }

    // Create OdosSwap instance for the chain
    const odosSwap = new OdosSwap(this.multichainClient);
    
    for (const swapResult of swapResults) {
      if (swapResult.success && swapResult.transactionData && swapResult.fromChainId) {
        // Add approve action for swap
        const inputToken = inputsWithTokens.find(input => 
          input.chainId === swapResult.fromChainId
        )?.multichainToken;

        if (!inputToken) {
          if (callback) {
            const callbackData = {
              status: 'failed',
              type: 'swap',
              error: `Swap failed: token not found, chainId: ${swapResult.fromChainId}`,
            };
            callback(callbackData, undefined, undefined, undefined);
          }
          throw new Error(`Swap failed: token not found, chainId: ${swapResult.fromChainId}`);;
        }

        const chainId = BigInt(swapResult.fromChainId);

        const swapActions = [
          new ApproveAction({
            token: inputToken,
            spender: odosSwap.addressOn(chainId),
            value: swapResult.outputAmount! + (swapResult.outputAmount! / 100n),
          }),
          new OdosSwapAction({
            router: odosSwap,
            value: 0n,
            data: swapResult.transactionData,
          }),
        ];
        
        if (!actions.has(chainId)) {
          actions.set(chainId, []);
        }
        actions.get(chainId)!.push(...swapActions);
      }
    }
    
    return actions;
  }

  // Only for local testing
  private async localMint() {
    const ETH = BigInt(mainnet.id);
    const ARB = BigInt(arbitrum.id);
    const BASE = BigInt(base.id);

    const USDC_ADDRESSES: Array<[bigint, Address]> = [
      [BigInt(mainnet.id), asAddr('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')],
      [BigInt(arbitrum.id), asAddr('0xaf88d065e77c8cC2239327C5EDb3A432268e5831')],
      [BigInt(base.id), asAddr('0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913')],
      [BigInt(optimism.id), asAddr('0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85')],
    ];

    const USDT_ADDRESSES: Array<[bigint, Address]> = [
      [BigInt(mainnet.id), asAddr('0xdac17f958d2ee523a2206206994597c13d831ec7')],
      [BigInt(arbitrum.id), asAddr('0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9')],
      [BigInt(base.id), asAddr('0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2')],
      [BigInt(optimism.id), asAddr('0x94b008aa00579c1307b0ef2c499ad98a8ce58e58')],
    ];

    const ethClientWrapper = this.crossChainSdk.config.chains.on(ETH);
    const arbClientWrapper = this.crossChainSdk.config.chains.on(ARB);
    const baseClientWrapper = this.crossChainSdk.config.chains.on(BASE);

    await Promise.all([
      fund(ethClientWrapper, this.account.addressOn(ETH)),
      fund(arbClientWrapper, this.account.addressOn(ARB)),
      fund(baseClientWrapper, this.account.addressOn(BASE)),
    ]);

    const USDC = new MultichainToken(this.multichainClient, USDC_ADDRESSES);
    const USDT = new MultichainToken(this.multichainClient, USDT_ADDRESSES);

    const providerEOA: Address = asAddr('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');

    for (const token of [USDC, USDT]) {
      await debugMintAndDeposit(deployments[ChainIds.ETH].getPublicClient(), deployments[ChainIds.ETH].paymaster, providerEOA, USDC, 1_000_000n);
      await debugMintAndDeposit(deployments[ChainIds.ARB].getPublicClient(), deployments[ChainIds.ARB].paymaster, providerEOA, USDC, 1_000_000n);
      await debugMintAndDeposit(deployments[ChainIds.BASE].getPublicClient(), deployments[ChainIds.BASE].paymaster, providerEOA, USDC, 1_000_000n);

      // Give the account some USDC notionally
      await Promise.all([
        debugSetTokenAmount(ethClientWrapper, token, this.account, 10000000n),
        debugSetTokenAmount(arbClientWrapper, token, this.account, 10000000n),
        debugSetTokenAmount(baseClientWrapper, token, this.account, 10000000n),
      ]);
    }
  }
}
