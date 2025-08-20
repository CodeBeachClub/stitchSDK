import { 
  AaveSupplyAction, 
  AaveSupplyWithPermitAction, 
  LidoSupplyAction, 
  MorphoSupplyAction,
  type AaveSupply,
  type AaveSupplyWithPermit,
  type LidoSupply,
  type MorphoSupply
} from '../protocols';

export interface Asset {
  chain: string;
  address: string | null; // null for native asset
  amount: string;
  decimals: number; // default 18
}

export interface ProtocolAction {
  // Base interface for protocol actions
  encodeCall(batch: any): Promise<any[]>;
}

export interface ProtocolAsset {
  asset: Asset;
  protocolAction: ProtocolAction;
}

// Union types for supply actions
export type SupplyAction = AaveSupplyAction | AaveSupplyWithPermitAction | LidoSupplyAction | MorphoSupplyAction;

// Union types for supply action data
export type SupplyActionData = AaveSupply | AaveSupplyWithPermit | LidoSupply | MorphoSupply;
