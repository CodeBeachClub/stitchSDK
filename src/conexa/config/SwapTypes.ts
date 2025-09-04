export interface TokenInput {
  tokenAddress: string;
  amount: string;
}

export interface TokenOutput {
  tokenAddress: string;
  proportion: number;
}

export interface QuoteRequest {
  chainId: number;
  inputTokens: TokenInput[];
  outputTokens: TokenOutput[];
  slippageLimitPercent: number;
  userAddr: string;
  referralCode?: number;
  disableRFQs?: boolean;
  compact?: boolean;
}

export interface QuoteResponse {
  pathId: string;
  outputTokens: { tokenAddress: string; amount: string }[];
  inputTokens: { tokenAddress: string; amount: string }[];
}

export interface AssembleRequest {
  userAddr: string;
  pathId: string;
  simulate: boolean;
}

export interface AssembleResponse {
  transaction: AssembleTransaction;
  simulation: SimulationResponse;
}

export interface AssembleTransaction {
  to: string;
  data: string;
  value: string;
  gasPrice?: string;
  gasLimit?: string;
}

interface SimulationResponse {
  isSuccess: boolean;
  simulationError: SimulationError;
}

interface SimulationError {
  type: string;
  errorMessage: string;
}
