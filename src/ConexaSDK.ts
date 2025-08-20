import { Chain } from 'viem';
import { SmartAccount } from 'viem/_types/account-abstraction';

import { Asset, ProtocolAsset, SupplyAction, SupplyActionData } from './types';
import { 
  AaveSupplyAction, 
  AaveSupplyWithPermitAction, 
  LidoSupplyAction, 
  MorphoSupplyAction,
  type AaveSupply,
  type AaveSupplyWithPermit,
  type LidoSupply,
  type MorphoSupply
} from './protocols';

export class ConexaSDK {
  private accounts: SmartAccount[];
  private chains: Chain[];
  private inputs: Map<string, Asset | ProtocolAsset> = new Map();
  private outputs: Map<string, Asset | ProtocolAsset> = new Map();
  private actions: Map<string, SupplyAction> = new Map();
  private executionDump: string | null = null;

  constructor(accounts: SmartAccount[], chains: Chain[]) {
    this.accounts = accounts;
    this.chains = chains;
  }

  // Input methods with unique handling
  public addInput(asset: Asset | ProtocolAsset): string {
    const key = this.generateAssetKey(asset);
    this.inputs.set(key, asset);
    return "OK";
  }

  public setInputs(assets: (Asset | ProtocolAsset)[]): string {
    this.inputs.clear();
    assets.forEach(asset => {
      const key = this.generateAssetKey(asset);
      this.inputs.set(key, asset);
    });
    return "OK";
  }

  public getInputs(): (Asset | ProtocolAsset)[] {
    return Array.from(this.inputs.values());
  }

  // Output methods with unique handling
  public addOutput(asset: Asset | ProtocolAsset): string {
    const key = this.generateAssetKey(asset);
    this.outputs.set(key, asset);
    return "OK";
  }

  public setOutputs(assets: (Asset | ProtocolAsset)[]): string {
    this.outputs.clear();
    assets.forEach(asset => {
      const key = this.generateAssetKey(asset);
      this.outputs.set(key, asset);
    });
    return "OK";
  }

  public getOutputs(): (Asset | ProtocolAsset)[] {
    return Array.from(this.outputs.values());
  }

  // Execution methods
  public getExecutionGraph(): string {
    const inputCount = this.inputs.size;
    const outputCount = this.outputs.size;
    const actionCount = this.actions.size;

    return `Execution Graph: ${inputCount} inputs, ${outputCount} outputs, ${actionCount} actions`;
  }

  public async execute(callback?: Function): Promise<string> {
    this.executionDump = "execution_state_dump";

    // Execute all actions
    const actionResults = [];
    for (const [key, action] of this.actions) {
      try {
        // Here you would typically create a BatchBuilder and execute the action
        // For now, we'll just collect action information
        actionResults.push({
          key,
          actionType: action.constructor.name,
          status: 'pending'
        });
      } catch (error) {
        actionResults.push({
          key,
          actionType: action.constructor.name,
          status: 'error',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    this.executionDump = JSON.stringify({
      timestamp: new Date().toISOString(),
      inputs: this.getInputs(),
      outputs: this.getOutputs(),
      actions: actionResults
    });

    if (callback) callback();
    return "OK";
  }

  public cancel(): string {
    this.clearActions();
    return "OK";
  }

  public cancelAndRevert(): string {
    this.clearActions();
    this.inputs.clear();
    this.outputs.clear();
    return "OK";
  }

  public exportExecution(): string {
    if (!this.executionDump) {
      throw new Error("Execution not triggered yet");
    }
    return this.executionDump;
  }

  public static restore(executionDump: string): ConexaSDK {
    const sdk = new ConexaSDK([], []);
    sdk.executionDump = executionDump;
    return sdk;
  }

  // Universal action management method
  public addAction(actionData: SupplyActionData): string {
    let action: SupplyAction;
    let actionType: string;

    if (this.isAaveSupplyData(actionData)) {
      action = new AaveSupplyAction(actionData);
      actionType = 'aave_supply';
    } else if (this.isAaveSupplyWithPermitData(actionData)) {
      action = new AaveSupplyWithPermitAction(actionData);
      actionType = 'aave_supply_permit';
    } else if (this.isLidoSupplyData(actionData)) {
      action = new LidoSupplyAction(actionData);
      actionType = 'lido_supply';
    } else if (this.isMorphoSupplyData(actionData)) {
      action = new MorphoSupplyAction(actionData);
      actionType = 'morpho_supply';
    } else {
      throw new Error('Unknown action data type');
    }

    const key = `${actionType}_${Date.now()}_${Math.random()}`;
    this.actions.set(key, action);
    return key;
  }

  // Action management methods
  public getAction(actionKey: string): SupplyAction | undefined {
    return this.actions.get(actionKey);
  }

  public getAllActions(): SupplyAction[] {
    return Array.from(this.actions.values());
  }

  public clearActions(): void {
    this.actions.clear();
  }

  // Utility methods
  private generateAssetKey(asset: Asset | ProtocolAsset): string {
    if ('protocolAction' in asset) {
      // ProtocolAsset
      return `${asset.asset.chain}_${asset.asset.address || 'native'}_${asset.asset.amount}_${asset.asset.decimals}_protocol`;
    } else {
      // Asset
      return `${asset.chain}_${asset.address || 'native'}_${asset.amount}_${asset.decimals}`;
    }
  }

  // Type guards for action data type detection
  private isAaveSupplyData(data: SupplyActionData): data is AaveSupply {
    return 'pool' in data && 'asset' in data && 'amount' in data && 'onBehalfOf' in data;
  }

  private isAaveSupplyWithPermitData(data: SupplyActionData): data is AaveSupplyWithPermit {
    return this.isAaveSupplyData(data) && 'permit' in data;
  }

  private isLidoSupplyData(data: SupplyActionData): data is LidoSupply {
    return 'lido' in data && 'amountWei' in data;
  }

  private isMorphoSupplyData(data: SupplyActionData): data is MorphoSupply {
    return 'vault' in data && 'assets' in data && 'receiver' in data;
  }
}
