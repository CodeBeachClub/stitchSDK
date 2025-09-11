import { Address, createPublicClient, createWalletClient, http, zeroAddress } from 'viem';
import { MultichainToken, ApproveAction, CrossChainSdk } from 'chain-abstraction';
import { SWAP_CONFIG } from './SwapConfig';
import { SwapRequest, SwapResult } from '../../types';

import {
  QuoteRequest,
  QuoteResponse,
  AssembleRequest,
  AssembleResponse,
} from './SwapTypes';

export class SwapManager {
  constructor(private sdk: CrossChainSdk) {}

  // Check if swap is needed between two tokens
  needsSwap(inputToken: MultichainToken, outputToken: MultichainToken, chainId: number): boolean {
    const inputAddress = inputToken.addressOn(BigInt(chainId));
    const outputAddress = outputToken.addressOn(BigInt(chainId));
    
    return inputAddress !== outputAddress;
  }

  // Perform swap using Odos (placeholder implementation)
  async performSwap(swapRequest: SwapRequest): Promise<SwapResult> {
    console.log('Performing swap:', swapRequest);

    const fromTokenAddress = swapRequest.fromToken.addressOn(BigInt(swapRequest.fromChainId)) || zeroAddress;
    const toTokenAddress = swapRequest.toToken.addressOn(BigInt(swapRequest.toChainId)) || zeroAddress;

    try {
      // 1. Get quote from Odos
      const quoteRequest: QuoteRequest = {
        chainId: swapRequest.fromChainId,
        inputTokens: [{
          tokenAddress: fromTokenAddress,
          amount: swapRequest.amount.toString()
        }],
        outputTokens: [{
          tokenAddress: toTokenAddress,
          proportion: 1
        }],
        slippageLimitPercent: SWAP_CONFIG.SLIPPAGE_LIMIT_PERCENT,
        userAddr: this.sdk.account.addressOn(BigInt(swapRequest.fromChainId)),
        disableRFQs: true,
        compact: true
      };

      const quote = await this.getOdosQuote(quoteRequest);

      const assembleRequest: AssembleRequest = {
        userAddr: this.sdk.account.addressOn(BigInt(swapRequest.fromChainId)),
        pathId: quote.pathId,
        simulate: false,
      };

      const assembleResponse = await this.assembleOdosTransaction(assembleRequest);

      return {
        success: true,
        transactionData: assembleResponse.transaction.data,
        outputAmount: BigInt(assembleResponse.outputTokens[0].amount),
        fromChainId: swapRequest.fromChainId,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown swap error'
      };
    }
  }

  private async getOdosQuote(request: QuoteRequest): Promise<QuoteResponse> {
    try {
      const response = await fetch(
        `${SWAP_CONFIG.ODOS_API_URL}/sor/quote/v2`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request),
        },
      );

      if (!response.ok) {
        const errorData = (await response.json().catch(() => ({}))) as { message?: string };
        throw new Error(errorData.message || `HTTP error ${response.status}`);
      }

      return (await response.json()) as QuoteResponse;
    } catch (error: any) {
      throw new Error(`Error getting quote: ${error.response?.data?.message || error.message}`);
    }
  }

  private async assembleOdosTransaction(request: AssembleRequest): Promise<AssembleResponse> {
    try {
      const response = await fetch(
        `${SWAP_CONFIG.ODOS_API_URL}/sor/assemble`,        
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request),
        },
      );

      if (!response.ok) {
        const errorData = (await response.json().catch(() => ({}))) as { message?: string };
        throw new Error(errorData.message || `HTTP error ${response.status}`);
      }

      return (await response.json()) as AssembleResponse;
    } catch (error: any) {
      throw new Error(`Error assembling transaction: ${error.response?.data?.message || error.message}`);
    }
  }
}
