import { Chain, LocalAccount, Address, maxUint256 } from 'viem';
import { CrossChainSdk, MultichainClient, debugSetTokenAmount, MultichainToken, ApproveAction } from 'chain-abstraction';

import { fund, debugMintAndDeposit } from 'chain-abstraction/dist/src/sdk/testnet';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

import { 
  InputAsset,
  OutputAsset,
  SupplyAction,
  SupplyActionData,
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

  constructor(owner: LocalAccount, chains: Chain[]) {
    this.chains = chains;
    this.inputManager = new AssetManager();
    this.outputManager = new AssetManager();
    this.actionManager = new ActionManager();
    this.executionEngine = new ExecutionEngine();

    this.initialize(owner);
  }

  private async initialize(owner: LocalAccount): Promise<void> {
    // Create account (without adding individual chain accounts yet)
    this.account = AccountFactory.createMultiChainAccount(owner);

    // Create multichain client
    this.multichainClient = CrossChainSdkFactory.createMultichainClient();

    // Create CrossChainSdk
    const clients = ClientFactory.createAllClients();
    const config = CrossChainSdkFactory.createConfig(clients);
    this.crossChainSdk = new CrossChainSdk(this.account, config);

    // Set CrossChainSdk in ExecutionEngine
    this.executionEngine.setCrossChainSdk(this.crossChainSdk);
    this.executionEngine.setMultichainClient(this.multichainClient);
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
    // Check if individual chain accounts need to be added
    if (!this.account.accounts || this.account.accounts.size === 0) {
      console.log('Adding individual chain accounts to MultiChainSmartAccount...');
      try {
        const chainAccounts = await AccountFactory.createChainAccounts(this.account.owner);
        this.account.addAccounts(chainAccounts);
        console.log(`Successfully added ${chainAccounts.length} chain accounts`);
      } catch (error) {
        console.log('Error adding chain accounts:', error);
        throw new Error(`Failed to add chain accounts: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    } else {
      console.log('Chain accounts already exist, skipping addition...');
    }

    // Only for local testing    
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

    // Create supply action based on protocol
    let actionKey: string;

    switch (outputAsset.protocol) {
      case 'morpho':
        // Create MorphoSupplyAction with proper types
        console.log('Creating MorphoSupplyAction with outputAsset:', outputAsset);

        const vaultAddress = outputAsset.protocolAddress || this.getZeroVaultAddress(outputAsset.chainId);
        const receiverAddress = this.getAccountAddress(outputAsset.chainId);

        console.log('Morpho addresses:', {
          vault: vaultAddress,
          receiver: receiverAddress,
          assets: outputAsset.amount
        });

        const morphoData = {
          vault: vaultAddress as `0x${string}`,
          assets: outputAsset.amount,
          receiver: receiverAddress as `0x${string}`,
        };

        console.log('Morpho data created:', morphoData);
        actionKey = this.actionManager.addAction('morpho', morphoData);
        break;

      case 'aave':
        // For now, skip Aave as it requires MultichainContract objects
        // that are not available in this simplified implementation
        throw new Error('Aave protocol not yet implemented in this simplified version');

      case 'lido':
        // For now, skip Lido as it requires MultichainContract objects
        // that are not available in this simplified implementation
        throw new Error('Lido protocol not yet implemented in this simplified version');

      case 'eigen':
        // Create EigenSupplyAction with proper types
        const eigenData = {
          strategy: this.getZeroVaultAddress(outputAsset.chainId) as `0x${string}`, // Using morpho address as placeholder
          token: this.getTokenAddress(outputAsset.chainId, inputs[0]) as `0x${string}`,
          assets: outputAsset.amount,
        };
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
    // Pass the chainId, input assets, and output asset to ensure proper approve action creation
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
  private getZeroVaultAddress(chainId: number): string {
    // This should return the appropriate vault address based on chainId
    // For now, returning a placeholder - in real implementation this would come from addresses.ts
    return '0x0000000000000000000000000000000000000000';
  }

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

  // Static methods
  public static restore(executionDump: string, owner: LocalAccount, chains: Chain[]): ConexaSDK {
    const sdk = new ConexaSDK(owner, chains);
    // Here you can restore the state from the dump
    return sdk;
  }
}
