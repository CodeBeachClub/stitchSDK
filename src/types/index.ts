import {
  AaveSupplyAction,
  LidoSupplyAction,
  MorphoSupplyAction,
  EigenSupplyAction,
  type AaveSupply,
  type LidoSupply,
  type MorphoSupply,
  type EigenSupply,
} from '../protocols';

import { MultichainToken } from 'chain-abstraction';
import { SupportedProtocols } from '../conexa/enums/SupportedProtocols';

export * from './Protocols';

export interface InputAsset {
  chainId: number;
  address: string | null; // null for native asset
  originAddress: string | null;
  amount: bigint;
  decimals: number;
  symbol: string;
  price: number;
  isSwapRequired: boolean;
  multichainToken?: MultichainToken | null; // Added for swap support
  voucherToken?: MultichainToken | null; // Added for crosschain support
}

export interface OutputAsset {
  protocol: SupportedProtocols;
  protocolAddress: string | null;
  tokenAddress: string | null; // null for native asset
  chainId: number;
  amount: bigint;
  decimals: number; // default 18
  symbol: string;
  price: number;
  apy: number;
  tvl: number;
  multichainToken?: MultichainToken; // Added for swap support
}

// Swap related types
export interface SwapRequest {
  fromToken: MultichainToken;
  toToken: MultichainToken;
  toTokenDecimals: number;
  fromChainId: number;
  toChainId: number;
  amount: bigint;
}

export interface SwapResult {
  success: boolean;
  transactionData?: string;
  fromChainId?: number;
  fromTokenAddress?: string;
  toTokenAddress?: string;
  inputAmount?: bigint;
  outputAmount?: bigint;
  error?: string;
}

export interface ProtocolAction {
  // Base interface for protocol actions
  encodeCall(batch: any): Promise<any[]>;
}

// Union types for supply actions
export type SupplyAction = AaveSupplyAction | LidoSupplyAction | MorphoSupplyAction | EigenSupplyAction;

// Union types for supply action data
export type SupplyActionData = AaveSupply | LidoSupply | MorphoSupply | EigenSupply;

// Execution Graph types with swap support
export interface ExecutionGraphNode {
  type: 'input' | 'bridge' | 'output' | 'swap'; // Added swap type
  id?: number;
  parentId?: number;
  chainId?: number;
  address?: string;
  amount?: string | bigint;
  decimals?: number;
  symbol?: string;
  price?: number;
  protocol?: string;
  protocolAddress?: string;
  tokenAddress?: string;
  fromChainId?: number;
  toChainId?: number;
  // Swap specific fields
  fromTokenAddress?: string;
  toTokenAddress?: string;
  swapProvider?: string;
}

export interface ExecutionGraph {
  type: 'output';
  protocol: string;
  protocolAddress: string;
  tokenAddress: string;
  chainId: number;
  amount: bigint;
  id: number;
  symbol: string;
  decimals: number;
  apy?: number;
  tvl?: number;
  price?: number;
}

export interface ExecutionGraphData {
  inputs: InputAsset[];
  output: OutputAsset;
}

// New state type for execution callbacks
export interface ExecutionState {
  status: 'executing' | 'done' | 'failed';
  id: number;
  parentId: number;
  type: 'swap' | 'bridge' | 'supply';
}

// Callback data should be flat structure
export interface ExecutionCallbackData {
  status: 'executing' | 'done' | 'failed';
  id: number;
  parentId: number;
  type: 'swap' | 'bridge' | 'supply';
  // Additional data
  message?: string;
  error?: string;
  [key: string]: any;
}
