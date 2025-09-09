import { Address, createPublicClient, createWalletClient, http, zeroAddress } from 'viem';
import { MultichainToken, ApproveAction, CrossChainSdk } from 'chain-abstraction';
import { SWAP_CONFIG } from '../config';
import { SwapRequest, SwapResult } from '../../types';

import {
  QuoteRequest,
  QuoteResponse,
  AssembleRequest,
  AssembleResponse,
  AssembleTransaction,
} from '../config/SwapTypes';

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

    console.log('From token: ', fromTokenAddress);
    console.log('Target token: ', toTokenAddress);

    return {
      success: true,
      transactionHash: '0x' + Math.random().toString(16).substr(2, 64),
      outputAmount: swapRequest.amount,
    };
    /* Disabled before PROD bundlers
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

      // 2. Approve token
      await this.approveToken(
        swapRequest.fromToken,
        swapRequest.fromChainId,
        swapRequest.amount,
        SWAP_CONFIG.ROUTER_CONTRACTS[swapRequest.fromChainId as keyof typeof SWAP_CONFIG.ROUTER_CONTRACTS],
      );

      // 3. Assemble and execute transaction
      const assembleRequest: AssembleRequest = {
        userAddr: this.sdk.account.addressOn(BigInt(swapRequest.fromChainId)),
        pathId: quote.pathId,
        simulate: true
      };

      const assembleResponse = await this.assembleOdosTransaction(assembleRequest);

      // Check simulation result
      if (!assembleResponse.simulation.isSuccess) {
        throw new Error(assembleResponse.simulation.simulationError.errorMessage);
      }

      // 4. Execute the actual transaction (without simulation)
      assembleRequest.simulate = false;
      const finalResponse = await this.assembleOdosTransaction(assembleRequest);

      const txHash = await this.executeTransaction(finalResponse.transaction, swapRequest.toChainId);

      return {
        success: true,
        transactionHash: txHash,
        outputAmount: BigInt(quote.outputTokens[0].amount),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown swap error'
      };
    }*/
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

  private async approveToken(
    fromToken: MultichainToken,
    chainId: number,
    amount: bigint,
    odosRouterAddress: Address,
  ): Promise<boolean> {
    try {
      const builder = this.sdk.createBuilder();
      
      // Add 10% to the amount for approval
      const approvalAmount = amount + (amount * 10n / 100n);
      
      builder
        .createBatch(BigInt(chainId))
        .addAction(new ApproveAction({ 
          token: fromToken, 
          spender: odosRouterAddress, 
          value: approvalAmount 
        }));

      const exec = await builder.build();
      await this.sdk.account.signUserOps(exec.getUserOpsToSign());
      await exec.execute(() => {});

      return true;
    } catch (error) {
      console.error('Error approving token:', error);
      throw new Error(`Failed to approve token: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async executeTransaction(transaction: AssembleTransaction, chainId: number): Promise<string> {
    const account = this.sdk.account.addressOn(BigInt(chainId));
    const chain = SWAP_CONFIG.CHAINS.find((chain) => chain.id === chainId);
    const transport = http(SWAP_CONFIG.RPC_URLS[chainId as keyof typeof SWAP_CONFIG.RPC_URLS]);

    const walletClient = createWalletClient({
      account,
      chain,
      transport,
    });

    const publicClient = createPublicClient({
      chain,
      transport,
    });

    try {
      const txHash = await walletClient.sendTransaction(transaction as any);
      const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });

      return receipt.transactionHash;
    } catch (error) {
      console.error('Error executing transaction:', error);
      throw new Error(`Failed to execute transaction: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
