import { zeroAddress } from 'viem';
import { CrossChainSdk } from 'chain-abstraction';
import { ExecutionInput, ExecutionOutput, SwapRequest, SwapResult } from '../../types';

import { QuoteRequest, QuoteResponse, AssembleRequest, AssembleResponse } from './SwapTypes';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

const ODOS_API_URL = 'https://api.odos.xyz';
const SLIPPAGE_LIMIT_PERCENT = 0.5;
const GAS_PRICE = 20;

export class SwapManager {
  constructor(private sdk: CrossChainSdk) {}

  async performSwap(swapRequest: SwapRequest, isExecuting?: boolean): Promise<SwapResult> {
    const fromTokenAddress = swapRequest.fromToken.addressOn(BigInt(swapRequest.fromChainId)) || zeroAddress;
    const toTokenAddress = swapRequest.toToken.addressOn(BigInt(swapRequest.toChainId)) || zeroAddress;
    const userAddr = isExecuting ? this.sdk.account.addressOn(BigInt(swapRequest.fromChainId)) : privateKeyToAccount(generatePrivateKey()).address;

    try {
      // 1. Get quote from Odos
      const quoteRequest: QuoteRequest = {
        chainId: swapRequest.fromChainId,
        gasPrice: GAS_PRICE,
        inputTokens: [
          {
            tokenAddress: fromTokenAddress,
            amount: swapRequest.amount.toString(),
          },
        ],
        outputTokens: [
          {
            proportion: 1,
            tokenAddress: toTokenAddress,
          },
        ],
        referralCode: 0,
        slippageLimitPercent: SLIPPAGE_LIMIT_PERCENT,
        compact: true,
        userAddr,
      };

      const quote = await this.getOdosQuote(quoteRequest);

      const assembleRequest: AssembleRequest = {
        pathId: quote.pathId,
        simulate: false,
        userAddr,
      };

      const assembleResponse = await this.assembleOdosTransaction(assembleRequest);

      return {
        success: true,
        transactionData: assembleResponse.transaction.data,
        outputAmount: BigInt(assembleResponse.outputTokens[0].amount),
        inputAmount: swapRequest.amount,
        fromChainId: swapRequest.fromChainId,

        fromTokenAddress,
        toTokenAddress,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown swap error',
      };
    }
  }

  async performBatchSwap(chainId: number, inputs: ExecutionInput[], output: ExecutionOutput, isExecuting?: boolean): Promise<SwapResult> {
    const fromTokens = inputs.map((input) => ({
      tokenAddress: input.multichainToken!.addressOn(BigInt(chainId))!,
      amount: input.amount.toString(),
    }));

    const toTokenAddress = output.multichainToken!.addressOn(BigInt(chainId))!;
    const userAddr = isExecuting ? this.sdk.account.addressOn(BigInt(chainId)) : privateKeyToAccount(generatePrivateKey()).address;

    const quoteRequest: QuoteRequest = {
      chainId,
      gasPrice: GAS_PRICE,
      inputTokens: fromTokens,
      outputTokens: [
        {
          proportion: 1,
          tokenAddress: toTokenAddress,
        },
      ],
      referralCode: 0,
      slippageLimitPercent: SLIPPAGE_LIMIT_PERCENT,
      compact: true,
      userAddr,
    };

    const quote = await this.getOdosQuote(quoteRequest);
    const assembleRequest: AssembleRequest = {
      pathId: quote.pathId,
      simulate: false,
      userAddr,
    };

    const assembleResponse = await this.assembleOdosTransaction(assembleRequest);

    return {
      success: true,
      transactionData: assembleResponse.transaction.data,
      outputAmount: BigInt(assembleResponse.outputTokens[0].amount),
      inputAmount: inputs.reduce((sum, x) => sum + x.amount, 0n),
      fromChainId: chainId,
      fromTokenAddresses: fromTokens.map((t) => t.tokenAddress.toLowerCase()),
      toTokenAddress,
    };
  }

  private async getOdosQuote(request: QuoteRequest): Promise<QuoteResponse> {
    try {
      const response = await fetch(`${ODOS_API_URL}/sor/quote/v2`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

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
      const response = await fetch(`${ODOS_API_URL}/sor/assemble`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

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
