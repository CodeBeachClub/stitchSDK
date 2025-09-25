import { encodeAbiParameters, parseAbiParameters, zeroAddress, type Address } from 'viem';
import { BaseAction, BatchBuilder, MultichainContract, MultichainToken } from 'chain-abstraction';

export class PendleSupplyAction implements BaseAction {
  constructor(
    private readonly contract: MultichainContract,
    private readonly market: Address,
    private readonly token: MultichainToken,
    private readonly tokenSyAddress: Address,
    private readonly amount: bigint,
    private readonly receiver: Address,
    private readonly minLpOut: bigint,
  ) {
    if (amount === undefined) throw new Error('amount must be defined');
    if (minLpOut === undefined) throw new Error('minLpOut must be defined');
    if (amount <= 0n) throw new Error('amount must be > 0');
    if (!tokenSyAddress) throw new Error('tokenSyAddress is required');
    if (!market) throw new Error('market address is required');
    if (!receiver) throw new Error('receiver address is required');
    if (!contract) throw new Error('contract must be defined');
    if (!token) throw new Error('token must be defined');
  }

  async encodeCall(batch: BatchBuilder) {
    const chainId = batch.chainId;

    const contractAddress = this.contract.addressOn(chainId);
    if (!contractAddress) {
      throw new Error(`Pendle Router contract address not found on chain ${chainId}`);
    }

    const tokenAddress = this.token.addressOn(chainId);
    if (!tokenAddress) {
      throw new Error(`Asset address not found on chain ${chainId} for AaveSupply`);
    }

    const approxParamsEncoded = encodeAbiParameters(
      parseAbiParameters('uint256 guessMin, uint256 guessMax, uint256 guessOffchain, uint256 maxIteration, uint256 eps'),
      [0n, BigInt(10 ** 18), 0n, 256n, BigInt(10 ** 14)],
    );

    const tokenInputEncoded = encodeAbiParameters(
      parseAbiParameters(
        'address tokenIn, uint256 netTokenIn, address tokenMintSy, address pendleSwap, (uint8 swapType, address extRouter, bytes extCalldata, bool needScale) swapData',
      ),
      [
        tokenAddress,
        this.amount,
        this.tokenSyAddress,
        zeroAddress,
        {
          swapType: 0,
          extRouter: zeroAddress,
          extCalldata: '0x',
          needScale: false,
        },
      ],
    );

    const limitOrderDataEncoded = encodeAbiParameters(
      parseAbiParameters(
        'address limitRouter, uint256 epsSkipMarket, ' +
          '(uint256 salt, uint256 expiry, uint256 nonce, uint8 orderType, address token, address YT, address maker, address receiver, uint256 makingAmount, uint256 lnImpliedRate, uint256 failSafeRate, bytes permit, bytes signature, uint256 makingAmount)[] normalFills, ' +
          '(uint256 salt, uint256 expiry, uint256 nonce, uint8 orderType, address token, address YT, address maker, address receiver, uint256 makingAmount, uint256 lnImpliedRate, uint256 failSafeRate, bytes permit, bytes signature, uint256 makingAmount)[] flashFills, ' +
          'bytes optData',
      ),
      [zeroAddress, 0n, [], [], '0x'],
    );

    return [
      {
        to: contractAddress,
        data: this.contract.encodeFunctionData('addLiquiditySingleToken', [
          this.receiver,
          this.market,
          this.minLpOut,
          approxParamsEncoded,
          tokenInputEncoded,
          limitOrderDataEncoded,
        ]),
        value: 0n,
      },
    ];
  }
}
