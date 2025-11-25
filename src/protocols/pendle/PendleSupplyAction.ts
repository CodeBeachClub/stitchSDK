import { zeroAddress, type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract, MultichainToken, RuntimeVar, prepareCallWithRuntimeVars } from '@eil-protocol/sdk';

import { DEFAULT_APPROX, EMPTY_LIMIT_ORDER, EMPTY_SWAP } from './constants';

export class PendleSupplyAction implements BaseAction {
  constructor(
    private readonly router: MultichainContract,
    private readonly market: Address,
    private readonly token: MultichainToken,
    private readonly amount: bigint | RuntimeVar,
    private readonly receiver: Address,
    private readonly minLpOut: bigint,
  ) {
    if (amount === undefined) throw new Error('amount must be defined');
    if (minLpOut === undefined) throw new Error('minLpOut must be defined');
    if (typeof amount === 'bigint' && amount <= 0n) throw new Error('amount must be > 0');
    if (!market) throw new Error('market address is required');
    if (!receiver) throw new Error('receiver address is required');
    if (!router) throw new Error('router must be defined');
    if (!token) throw new Error('token must be defined');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const routerAddress = this.router.addressOn(chainId);
    if (!routerAddress) {
      throw new Error(`Pendle Router contract address not found on chain ${chainId}`);
    }

    const tokenAddress = this.token.addressOn(chainId);
    if (!tokenAddress) {
      throw new Error(`Asset address not found on chain ${chainId} for AaveSupply`);
    }

    const tokenInput = {
      tokenIn: tokenAddress,
      netTokenIn: this.amount,
      tokenMintSy: tokenAddress,
      pendleSwap: zeroAddress,
      swapData: EMPTY_SWAP,
    };

    if (typeof this.amount === 'bigint') {
      return [
        {
          to: routerAddress,
          data: this.router.encodeFunctionData('addLiquiditySingleToken', [
            this.receiver,
            this.market,
            this.minLpOut,
            DEFAULT_APPROX,
            tokenInput,
            EMPTY_LIMIT_ORDER,
          ]),
          value: 0n,
        },
      ];
    }

    const call = {
      target: routerAddress,
      abi: this.router.abi,
      functionName: 'addLiquiditySingleToken',
      args: [this.receiver, this.market, this.minLpOut, DEFAULT_APPROX, tokenInput, EMPTY_LIMIT_ORDER],
    };

    return [prepareCallWithRuntimeVars(call, batch)];
  }
}
