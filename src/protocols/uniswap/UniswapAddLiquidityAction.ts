import { type Address } from 'viem';
import { BaseAction, BatchBuilder, RuntimeVar, prepareCallWithRuntimeVars } from 'chain-abstraction';
import { MultichainUniswapRouter } from './contracts/MultichainUniswapRouter';
import { MultichainUniswapFactory } from './contracts/MultichainUniswapFactory';

export class UniswapAddLiquidityAction implements BaseAction {
  constructor(
    private readonly router: MultichainUniswapRouter,
    private readonly factory: MultichainUniswapFactory,
    private readonly receiver: Address,
    private readonly tokenA: Address,
    private readonly tokenB: Address,
    private readonly amountADesired: bigint | RuntimeVar,
    private readonly amountBDesired: bigint | RuntimeVar,
    private readonly amountAMin: bigint,
    private readonly amountBMin: bigint,
    private readonly deadline: bigint,
  ) {
    if (typeof amountADesired === 'bigint' && amountADesired <= 0n) throw new Error('amountADesired must be > 0');
    if (typeof amountBDesired === 'bigint' && amountBDesired <= 0n) throw new Error('amountBDesired must be > 0');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const routerAddress = this.router.addressOn(chainId);
    if (!routerAddress) {
      throw new Error(`Uniswap Router contract address not found on chain ${chainId}`);
    }

    const factoryAddress = this.factory.addressOn(chainId);
    if (!factoryAddress) {
      throw new Error(`Uniswap Factory contract address not found on chain ${chainId}`);
    }

    const pair = await this.factory.call(chainId, 'getPair', [this.tokenA, this.tokenB]);
    if (!pair) {
      throw new Error(`Pair not found for the specified chain ${chainId}`);
    }

    const call = {
      target: routerAddress,
      abi: this.router.abi,
      functionName: 'addLiquidity',
      args: [this.tokenA, this.tokenB, this.amountADesired, this.amountBDesired, this.amountAMin, this.amountBMin, this.receiver, this.deadline],
    };

    return [prepareCallWithRuntimeVars(call, batch)];
  }
}
