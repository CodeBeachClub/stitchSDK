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
  outputTokens: Array<{ tokenAddress: string; amount: string }>;
  inputTokens: Array<{ tokenAddress: string; amount: string }>;
}

export interface AssembleRequest {
  userAddr: string;
  pathId: string;
  simulate: boolean;
}

export interface AssembleResponse {
  transaction: AssembleTransaction;
  outputTokens: Array<{ tokenAddress: string; amount: string }>;
}

export interface AssembleTransaction {
  to: string;
  data: string;
  value: string;
  gasPrice?: string;
  gasLimit?: string;
}
