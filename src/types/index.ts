import { 
  AaveSupplyAction, 
  AaveSupplyWithPermitAction, 
  LidoSupplyAction, 
  MorphoSupplyAction,
  EigenSupplyAction,
  type AaveSupply,
  type AaveSupplyWithPermit,
  type LidoSupply,
  type MorphoSupply,
  type EigenSupply
} from '../protocols';

import { SupportedProtocol } from './Protocols';

export * from './Protocols';

export interface InputAsset {
  chainId: number;
  address: string | null; // null for native asset
  amount: string;
  decimals: number; // default 18
}

export interface OutputAsset {
  protocol: SupportedProtocol,
  protocolAddress:  string | null;
  tokenAddress: string | null; // null for native asset
  chainId: number;
  amount: bigint;
  decimals: number; // default 18
}

export interface ProtocolAction {
  // Base interface for protocol actions
  encodeCall(batch: any): Promise<any[]>;
}

// Union types for supply actions
export type SupplyAction = 
  | AaveSupplyAction 
  | AaveSupplyWithPermitAction 
  | LidoSupplyAction 
  | MorphoSupplyAction
  | EigenSupplyAction;

// Union types for supply action data
export type SupplyActionData = 
  | AaveSupply 
  | AaveSupplyWithPermit 
  | LidoSupply 
  | MorphoSupply
  | EigenSupply;

// Execution Graph types
export interface ExecutionGraphNode {
  type: 'input' | 'bridge' | 'output';
  chainId?: number;
  address?: string;
  amount?: string | bigint;
  protocol?: string;
  protocolAddress?: string;
  tokenAddress?: string;
  fromChainId?: number;
  toChainId?: number;
  children?: ExecutionGraphNode[];
}

export interface ExecutionGraph {
  type: 'output';
  protocol: string;
  protocolAddress: string;
  tokenAddress: string;
  chainId: number;
  amount: bigint;
  children: ExecutionGraphNode[];
}
