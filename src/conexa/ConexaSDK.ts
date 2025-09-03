import { Chain, LocalAccount, Address } from 'viem';
import { CrossChainSdk, MultichainClient, debugSetTokenAmount, MultichainToken, MultichainContract } from 'chain-abstraction';

import { fund, debugMintAndDeposit } from 'chain-abstraction/dist/src/sdk/testnet';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

import { 
  InputAsset,
  OutputAsset,
  SupportedProtocol,
  ProtocolInfo,
  SUPPORTED_PROTOCOLS,
  ExecutionGraph,
  ExecutionGraphNode
} from '../types';

import { MultiChainSmartAccount } from 'chain-abstraction';

import { AssetManager } from './AssetManager';
import { ActionManager } from './ActionManager';
import { ExecutionEngine } from './ExecutionEngine';
import { AccountFactory, CrossChainSdkFactory, ClientFactory } from './factories';

// Import protocol contracts
import { 
  MultichainAavePool,
  MultichainEigen,
  MultichainLido,
  MultichainMorpho
} from '../protocols';

/* Only for local testing */
import { PAYMASTER_ADDRESSES } from './config';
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
    // Create account (with adding individual chain accounts yet)
    try {
      console.log('Adding individual chain accounts to MultiChainSmartAccount...');

      const chainAccounts = await AccountFactory.createChainAccounts(owner);
      
      this.account = AccountFactory.createMultiChainAccount(owner, chainAccounts);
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

    // Create CrossChainSdk
    const clients = ClientFactory.createAllClients();
    const config = CrossChainSdkFactory.createConfig(clients);
    this.crossChainSdk = new CrossChainSdk(this.account, config);

    // Set CrossChainSdk in ExecutionEngine
    this.executionEngine.setCrossChainSdk(this.crossChainSdk);
    this.executionEngine.setMultichainClient(this.multichainClient);
  }

  // Helper methods to create protocol contracts
  private createMorphoVaultContract(vaultAddress: Address, chainId: number): MultichainContract {
    // Create specific vault contract using MultichainMorpho.createMultichainContract
    const deployments: Array<[bigint, Address]> = [
      [BigInt(chainId), vaultAddress]
    ];
    return MultichainMorpho.createMultichainContract(this.multichainClient, deployments);
  }

  private createEigenStrategyContract(strategyAddress: Address, chainId: number): MultichainContract {
    // Create specific strategy contract using MultichainEigen.createMultichainContract
    const deployments: Array<[bigint, Address]> = [
      [BigInt(chainId), strategyAddress]
    ];
    return MultichainEigen.createMultichainContract(this.multichainClient, deployments);
  }

  // Methods for working with protocols
  
  // Get list of all available protocols
  public getAvailableProtocols(): SupportedProtocol[] {
    return SUPPORTED_PROTOCOLS;
  }

  // Get information about a specific protocol
  public getProtocolInfo(protocolType: SupportedProtocol): ProtocolInfo {
    return this.actionManager.getProtocolInfo(protocolType);
  }

  // Check if the protocol is supported
  public isProtocolSupported(protocolType: SupportedProtocol): boolean {
    return this.actionManager.isProtocolSupported(protocolType);
  }

  // Get list of protocols with detailed information
  public getProtocolsList(): ProtocolInfo[] {
    return this.getAvailableProtocols().map(protocol => 
      this.getProtocolInfo(protocol)
    );
  }

  // Asset management methods
  public addInput(asset: InputAsset): void {
    this.inputManager.addAsset(asset);
  }

  public setInputs(assets: (InputAsset)[]): void {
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
  public getExecutionGraph(): (ExecutionGraph | ExecutionGraphNode)[] | string {
    const inputs = this.getInputs();
    const outputs = this.getOutput();

    if (inputs.length === 0 || outputs.length === 0) {
      const inputCount = this.inputManager.getAssetCount();
      const outputCount = this.outputManager.getAssetCount();
      const actionCount = this.actionManager.getActionCount();
      return `Execution Graph: ${inputCount} inputs, ${outputCount} outputs, ${actionCount} actions`;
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

    // Group inputs by chainId for bridge detection
    const inputsByChain = new Map<number, InputAsset[]>();
    inputs.forEach(input => {
      if (!inputsByChain.has(input.chainId)) {
        inputsByChain.set(input.chainId, []);
      }
      inputsByChain.get(input.chainId)!.push(input);
    });

    let nextId = 2; // Start from 2 since output has id = 1

    // Process each input and create appropriate nodes
    inputs.forEach(input => {
      // Check if this input is on the same chain as output (direct input)
      if (input.chainId === outputAsset.chainId && 
          input.address && 
          outputAsset.tokenAddress && 
          input.address.toLowerCase() === outputAsset.tokenAddress.toLowerCase()) {
        // Direct input - same chain and token
        executionGraph.push({
          type: 'input',
          id: nextId,
          parentId: 1, // Direct connection to output
          chainId: input.chainId,
          address: input.address,
          amount: input.amount,
          decimals: input.decimals,
          symbol: input.symbol,
          price: input.price
        });
        nextId++;
      } else {
        // Cross-chain input - needs bridge
        const bridgeId = nextId;
        executionGraph.push({
          type: 'bridge',
          id: bridgeId,
          parentId: 1, // Bridge connects to output
          fromChainId: input.chainId,
          toChainId: outputAsset.chainId,
          address: outputAsset.tokenAddress || '',
          amount: outputAsset.amount,
          decimals: outputAsset.decimals, // decimals from destination chain
          symbol: outputAsset.symbol,
          price: outputAsset.price // price from destination chain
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
    });

    return executionGraph;
  }

  // Get execution graph as JSON string for display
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

    // For now, we only support single output asset as mentioned in requirements
    const outputAsset = outputs[0];

    // Create supply action based on protocol with proper MultichainContract instances
    let actionKey: string;

    switch (outputAsset.protocol) {
      case 'morpho':
        console.log('Creating MorphoSupplyAction with outputAsset:', outputAsset);
        
        const vaultAddress = outputAsset.protocolAddress;
        if (!vaultAddress) {
          throw new Error('Morpho vault address not provided in protocolAddress');
        }
        
        const morphoVaultContract = this.createMorphoVaultContract(vaultAddress as Address, outputAsset.chainId);
        const receiverAddress = this.getAccountAddress(outputAsset.chainId);

        const morphoData = {
          vault: morphoVaultContract,
          assets: outputAsset.amount,
          receiver: receiverAddress,
        };

        actionKey = this.actionManager.addAction('morpho', morphoData);
        break;

      case 'aave':
        console.log('Creating AaveSupplyAction with outputAsset:', outputAsset);
        
        const aaveReceiverAddress = this.getAccountAddress(outputAsset.chainId);

        // Get the correct Aave pool address for the chain
        const aavePoolAddress = this.aavePool.addressOn(BigInt(outputAsset.chainId));
        if (!aavePoolAddress) {
          throw new Error(`Aave pool not available on chain ${outputAsset.chainId}`);
        }

        // Create token addresses array for the specific chain
        const aaveTokenAddresses: Array<[bigint, Address]> = [
          [BigInt(outputAsset.chainId), outputAsset.tokenAddress as Address]
        ];

        const aaveToken = new MultichainToken(this.multichainClient, aaveTokenAddresses);

        const aaveData = {
          pool: this.aavePool,
          asset: aaveToken,
          amount: outputAsset.amount,
          onBehalfOf: aaveReceiverAddress,
          refCode: 0,
        };

        outputAsset.protocolAddress = aavePoolAddress;

        actionKey = this.actionManager.addAction('aave', aaveData);
        break;

      case 'lido':
        console.log('Creating LidoSupplyAction with outputAsset:', outputAsset);

        const lidoData = {
          lido: this.lido,
          amountWei: outputAsset.amount,
        };

        actionKey = this.actionManager.addAction('lido', lidoData);
        break;

      case 'eigen':
        console.log('Creating EigenSupplyAction with outputAsset:', outputAsset);
        
        // Get the correct Eigen strategy manager address for the chain
        const eigenStrategyManagerAddress = this.eigen.addressOn(BigInt(outputAsset.chainId));
        if (!eigenStrategyManagerAddress) {
          throw new Error(`Eigen strategy manager not available on chain ${outputAsset.chainId}`);
        }

        const strategyAddress = outputAsset.protocolAddress;
        if (!strategyAddress) {
          throw new Error('Eigen strategy address not provided in protocolAddress');
        }

        // Create token addresses array for the specific chain
        const eigenTokenAddresses: Array<[bigint, Address]> = [
          [BigInt(outputAsset.chainId), outputAsset.tokenAddress as Address]
        ];

        const eigenToken = new MultichainToken(this.multichainClient, eigenTokenAddresses);
        
        const eigenData = {
          strategyManager: this.eigen,
          strategyAddress: strategyAddress as Address,
          token: eigenToken,
          assets: outputAsset.amount,
        };

        outputAsset.protocolAddress = eigenStrategyManagerAddress;

        actionKey = this.actionManager.addAction('eigen', eigenData);
        break;

      default:
        throw new Error(`Unsupported protocol: ${outputAsset.protocol}`);
    }

    // Get the created action
    const action = this.actionManager.getAction(actionKey);
    if (!action) {
      throw new Error('Failed to create action');
    }

    // Execute the action through execution engine
    const result = await this.executionEngine.execute(
      [action],
      BigInt(outputAsset.chainId),
      inputs,
      outputAsset,
      callback,
    );

    return result;
  }

  // Helper methods to get protocol addresses
  private getTokenAddress(chainId: number, inputAsset: InputAsset): string {
    // Return token address or native asset indicator
    return inputAsset.address || '0x0000000000000000000000000000000000000000';
  }

  private getAccountAddress(chainId: number): Address {
    console.log('Getting account address for chainId:', chainId);
    console.log('crossChainSdk exists:', !!this.crossChainSdk);
    console.log('account exists:', !!this.crossChainSdk?.account);
    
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

  // Utility methods
  public getStats() {
    return {
      inputs: this.inputManager.getAssetCount(),
      outputs: this.outputManager.getAssetCount(),
      actions: this.actionManager.getActionCount(),
      supportedProtocols: this.getAvailableProtocols().length,
      executionStatus: this.executionEngine.getExecutionStatus()
    };
  }

  public static restore(executionDump: string, owner: LocalAccount, chains: Chain[]): ConexaSDK {
    const sdk = new ConexaSDK(owner, chains);
    // Here you can restore the state from the dump
    return sdk;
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

    const ethClientWrapper = this.crossChainSdk.config.chains.on(ETH);
    const arbClientWrapper = this.crossChainSdk.config.chains.on(ARB);
    const baseClientWrapper = this.crossChainSdk.config.chains.on(BASE);

    await Promise.all([
      fund(ethClientWrapper, this.account.addressOn(ETH)),
      fund(arbClientWrapper, this.account.addressOn(ARB)),
      fund(baseClientWrapper, this.account.addressOn(BASE)),
    ]);

    const USDC = new MultichainToken(this.multichainClient, USDC_ADDRESSES);

    const clients = ClientFactory.createAllClients();

    const providerEOA: Address = asAddr('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');
    await debugMintAndDeposit(clients[mainnet.id], PAYMASTER_ADDRESSES[mainnet.id], providerEOA, USDC, 1_000_000n);
    await debugMintAndDeposit(clients[arbitrum.id], PAYMASTER_ADDRESSES[arbitrum.id], providerEOA, USDC, 1_000_000n);
    await debugMintAndDeposit(clients[base.id], PAYMASTER_ADDRESSES[base.id], providerEOA, USDC, 1_000_000n);

    // Give the account some USDC notionally
    await Promise.all([
      debugSetTokenAmount(ethClientWrapper, USDC, this.account, 1000000n),
      debugSetTokenAmount(arbClientWrapper, USDC, this.account, 1000000n),
      debugSetTokenAmount(baseClientWrapper, USDC, this.account, 1000000n),
    ]);
  }
}
