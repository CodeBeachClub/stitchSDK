import { SupplyAction, SupplyActionData, SupportedProtocol, ProtocolInfo } from '../types';
import { 
  AaveSupplyAction, 
  AaveSupplyWithPermitAction, 
  LidoSupplyAction, 
  MorphoSupplyAction,
  EigenSupplyAction,
} from '../protocols';

export class ActionManager {
  private actions: Map<string, SupplyAction> = new Map();
  private protocolFactories = new Map<SupportedProtocol, (data: any) => SupplyAction>();

  constructor() {
    this.registerProtocols();
  }

  private registerProtocols(): void {
    // Register factories for each protocol
    this.protocolFactories.set('aave', (data) => new AaveSupplyAction(data));
    this.protocolFactories.set('aave_permit', (data) => new AaveSupplyWithPermitAction(data));
    this.protocolFactories.set('lido', (data) => new LidoSupplyAction(data));
    this.protocolFactories.set('morpho', (data) => new MorphoSupplyAction(data));
    this.protocolFactories.set('eigen', (data) => new EigenSupplyAction(data));
  }

  // ONLY method for adding actions
  addAction(protocolType: SupportedProtocol, actionData: SupplyActionData): string {
    console.log('ActionManager.addAction called with:', { protocolType, actionData });
    
    // Check if the protocol is supported
    if (!this.isProtocolSupported(protocolType)) {
      const supported = this.getSupportedProtocolTypes().join(', ');
      throw new Error(`Unsupported protocol type: ${protocolType}. Supported: ${supported}`);
    }

    // Validate data for the specified protocol
    if (!this.validateActionForProtocol(protocolType, actionData)) {
      throw new Error(`Invalid data for protocol ${protocolType}`);
    }

    // Create action through factory
    const factory = this.protocolFactories.get(protocolType)!;
    console.log('Creating action with factory for protocol:', protocolType);
    const action = factory(actionData);
    console.log('Action created successfully:', action.constructor.name);
    
    // Generate unique key
    const key = `${protocolType}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.actions.set(key, action);
    
    return key;
  }

  // Validate data for the specified protocol
  private validateActionForProtocol(protocolType: SupportedProtocol, actionData: SupplyActionData): boolean {
    switch (protocolType) {
      case 'aave':
        return this.isAaveData(actionData);
      case 'aave_permit':
        return this.isAavePermitData(actionData);
      case 'lido':
        return this.isLidoData(actionData);
      case 'morpho':
        return this.isMorphoData(actionData);
      case 'eigen':
        return this.isEigenData(actionData);
      default:
        return false;
    }
  }

  // Type guards
  private isAaveData(data: SupplyActionData): boolean {
    return 'pool' in data && 'asset' in data && 'amount' in data && 'onBehalfOf' in data;
  }

  private isAavePermitData(data: SupplyActionData): boolean {
    return this.isAaveData(data) && 'permit' in data;
  }

  private isLidoData(data: SupplyActionData): boolean {
    return 'lido' in data && 'amountWei' in data;
  }

  private isMorphoData(data: SupplyActionData): boolean {
    return 'vault' in data && 'assets' in data && 'receiver' in data;
  }

  private isEigenData(data: SupplyActionData): boolean {
    return 'strategyManager' in data &&
      'strategyAddress' in data &&
      'token' in data &&
      'assets' in data;
  }

  getAction(actionKey: string): SupplyAction | undefined {
    return this.actions.get(actionKey);
  }

  getAllActions(): SupplyAction[] {
    return Array.from(this.actions.values());
  }

  getActionsByType(type: string): SupplyAction[] {
    return Array.from(this.actions.values()).filter(action => 
      action.constructor.name.toLowerCase().includes(type.toLowerCase())
    );
  }

  removeAction(actionKey: string): boolean {
    return this.actions.delete(actionKey);
  }

  clearActions(): void {
    this.actions.clear();
  }

  getActionCount(): number {
    return this.actions.size;
  }

  getSupportedProtocolTypes(): SupportedProtocol[] {
    return Array.from(this.protocolFactories.keys());
  }

  isProtocolSupported(protocolType: SupportedProtocol): boolean {
    return this.protocolFactories.has(protocolType);
  }

  getProtocolInfo(protocolType: SupportedProtocol): ProtocolInfo {
    const protocolInfo: Record<SupportedProtocol, Omit<ProtocolInfo, 'type'>> = {
      'aave': { 
        name: 'Aave', 
        description: 'Lending protocol for supply actions',
        supported: true,
        version: '3.0',
        chains: ['ethereum', 'polygon', 'avalanche']
      },
      'aave_permit': { 
        name: 'Aave with Permit', 
        description: 'Aave supply with permit signature',
        supported: true,
        version: '3.0',
        chains: ['ethereum', 'polygon']
      },
      'lido': { 
        name: 'Lido', 
        description: 'Liquid staking protocol',
        supported: true,
        version: '2.0',
        chains: ['ethereum']
      },
      'morpho': { 
        name: 'Morpho', 
        description: 'Optimized lending protocol',
        supported: true,
        version: '1.0',
        chains: ['ethereum']
      },
      'eigen': { 
        name: 'EigenLayer', 
        description: 'Restaking protocol',
        supported: true,
        version: '1.0',
        chains: ['ethereum']
      }
    };

    const info = protocolInfo[protocolType];
    return {
      type: protocolType,
      ...info
    };
  }
}
