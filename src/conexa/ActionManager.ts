import { ProtocolInfo, SupplyAction } from '../types';
import { SupportedProtocols } from './enums/SupportedProtocols';

export class ActionManager {
  private actions: Map<string, SupplyAction> = new Map();

  private readonly protocolInfo: Record<SupportedProtocols, ProtocolInfo> = {
    aave: {
      type: SupportedProtocols.AAVE,
      name: 'Aave',
      description: 'Lending protocol for supply actions',
      supported: true,
      version: '3.0',
      chains: ['ethereum', 'arbitrum', 'base', 'optimism'],
    },
    aave_permit: {
      type: SupportedProtocols.AAVE_PERMIT,
      name: 'Aave with Permit',
      description: 'Aave supply with permit signature',
      supported: true,
      version: '3.0',
      chains: ['ethereum', 'arbitrum', 'base', 'optimism'],
    },
    beefy: {
      type: SupportedProtocols.BEEFY,
      name: 'Beefy',
      description: 'Beefy protocol for supply actions',
      supported: true,
      version: '3.0',
      chains: ['ethereum', 'arbitrum', 'base', 'optimism'],
    },
    eigen: {
      type: SupportedProtocols.EIGEN,
      name: 'EigenLayer',
      description: 'Restaking protocol',
      supported: true,
      version: '1.0',
      chains: ['ethereum'],
    },
    lido: {
      type: SupportedProtocols.LIDO,
      name: 'Lido',
      description: 'Liquid staking protocol',
      supported: true,
      version: '2.0',
      chains: ['ethereum'],
    },
    limitless: {
      type: SupportedProtocols.LIMITLESS,
      name: 'Limitless',
      description: 'Limitless trading protocol',
      supported: true,
      version: '1.0',
      chains: ['base'],
    },
    morpho: {
      type: SupportedProtocols.MORPHO,
      name: 'Morpho',
      description: 'Optimized lending protocol',
      supported: true,
      version: '1.0',
      chains: ['ethereum', 'arbitrum', 'base'],
    },
    oeth: {
      type: SupportedProtocols.OETH,
      name: 'Origin Ether',
      description: 'Origin ether protocol',
      supported: true,
      version: '1.0',
      chains: ['ethereum'],
    },
    pendle: {
      type: SupportedProtocols.PENDLE,
      name: 'Pendle',
      description: 'Pendle protocol',
      supported: true,
      version: '4.0',
      chains: ['ethereum', 'arbitrum', 'base', 'optimism'],
    },
    tenderize: {
      type: SupportedProtocols.TENDERIZE,
      name: 'Tenderize',
      description: 'Tenderize protocol',
      supported: true,
      version: '3.0',
      chains: ['ethereum'],
    },
    yearn: {
      type: SupportedProtocols.YEARN,
      name: 'EigenLayer',
      description: 'V3 yVaults protocol',
      supported: true,
      version: '3.0',
      chains: ['ethereum', 'arbitrum', 'base', 'optimism'],
    },
    wrap: {
      type: SupportedProtocols.WRAP,
      name: 'Wrap',
      description: 'Wrap native tokens',
      supported: true,
    },
    unwrap: {
      type: SupportedProtocols.UNWRAP,
      name: 'Unwrap',
      description: 'Unwrap wraped tokens',
      supported: true,
    },
  };

  constructor() {}

  // ONLY method for adding actions
  addAction(protocolType: SupportedProtocols, action: SupplyAction): string {
    console.log('ActionManager.addAction called with:', { protocolType });

    // Generate unique key
    const key = `${protocolType}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.actions.set(key, action);

    return key;
  }

  getAction(actionKey: string): SupplyAction | undefined {
    return this.actions.get(actionKey);
  }

  getAllActions(): SupplyAction[] {
    return Array.from(this.actions.values());
  }

  getActionsByType(type: string): SupplyAction[] {
    return Array.from(this.actions.values()).filter((action) => action.constructor.name.toLowerCase().includes(type.toLowerCase()));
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

  getProtocolInfo(protocolType: SupportedProtocols): ProtocolInfo {
    return this.protocolInfo[protocolType];
  }
}
