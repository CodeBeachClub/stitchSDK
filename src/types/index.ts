import {
  AaveSupplyAction,
  BeefySupplyAction,
  EigenSupplyAction,
  LidoSupplyAction,
  LimitlessSupplyAction,
  MorphoSupplyAction,
  OdosSwapAction,
  OriginEtherSupplyAction,
  PendleSupplyAction,
  TenderizeSupplyAction,
  UnwrapAction,
  WrapAction,
  YearnSupplyAction,
} from '../protocols';

import { Address, Chain } from 'viem';
import { MultichainToken, MultichainContract, BatchBuilder, ApproveAction, RuntimeVar } from 'chain-abstraction';
import { SupportedProtocols } from '../conexa/enums/SupportedProtocols';

export * from './Protocols';

export interface ChainDeploymentConfig {
  chain: Chain;
  nodeUrl: string;
  bundlerUrl: string;
  paymaster: Address;
  accountFactory: Address;
  entryPoint: Address;
}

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
  amount: bigint | RuntimeVar;
  decimals: number; // default 18
  symbol: string;
  price: number;
  apy: number;
  tvl: number;
  outcomeIndex?: OutcomeIndex;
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
  fromTokenAddresses?: string[];
  toTokenAddress?: string;
  inputAmount?: bigint;
  outputAmount?: bigint;
  error?: string;
}

export interface SwapExecution {
  chainId: bigint;
  nodes: Array<ExecutionGraph | ExecutionGraphNode>;
  batch: BatchBuilder;
}

export type ExecutionInput = InputAsset & {
  multichainToken: MultichainToken | null;
  voucherToken?: MultichainToken | null;
};

export type ExecutionOutput = OutputAsset & {
  multichainToken: MultichainToken | null;
};

export enum NodeType {
  input = 'input',
  bridge = 'bridge',
  output = 'output',
  swap = 'swap',
}

export enum ExecutionStatus {
  executing = 'executing',
  done = 'done',
  failed = 'failed',
}

export enum ExecutionType {
  swap = 'swap',
  wrap = 'wrap',
  unwrap = 'unwrap',
  voucher = 'voucher',
  bridge = 'bridge',
  supply = 'supply',
  process = 'process',
}

export enum OutcomeIndex {
  yes = 0,
  no = 1,
}

export interface ProtocolAction {
  // Base interface for protocol actions
  encodeCall(batch: any): Promise<any[]>;
}

// Union types for supply actions
export type SupplyAction =
  | AaveSupplyAction
  | BeefySupplyAction
  | EigenSupplyAction
  | LidoSupplyAction
  | LimitlessSupplyAction
  | MorphoSupplyAction
  | OriginEtherSupplyAction
  | PendleSupplyAction
  | TenderizeSupplyAction
  | YearnSupplyAction
  | UnwrapAction
  | WrapAction;

export type ExecutionCallback = (
  result: { status: ExecutionStatus; id?: number; parentId?: number; types?: ExecutionType[]; error?: string; chainId?: bigint; chain?: string },
  index?: number,
  requestIds?: string[],
  txHash?: string,
  revertReason?: string,
) => void;

// Execution Graph types with swap support
export interface ExecutionGraphNode {
  type: NodeType;
  id?: number;
  parentId?: number;
  chainId?: number;
  chain?: string;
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
  type: NodeType.output;
  protocol: string;
  protocolAddress: string;
  tokenAddress: string;
  chainId: number;
  chain: string;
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

export interface ExecutionState {
  status: ExecutionStatus;
  id: number;
  parentId: number;
  type: ExecutionType;
}

export interface ExecutionLog {
  chainId: bigint;
  nodes: ExecutionGraphNode[];
  actions: ExecutionType[];
}

export interface ChainActions {
  actions: Array<{ actions: Array<ApproveAction | OdosSwapAction> }>;
}

export interface VoucherRequest {
  chainId: bigint;
  tokens: VoucherToken[];
}

export interface VoucherToken {
  amount: bigint;
  token: MultichainToken;
}

export interface MultichainContractFactory {
  createMultichainContract(config: any, mappings: { chainId: number; address: string }[]): MultichainContract;
}

export interface TokenInfo {
  symbol: string;
  name: string;
  decimals: number;
  addresses: Record<string, string>;
}
