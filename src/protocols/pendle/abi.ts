import { Abi } from 'viem';

export const PENDLE_ROUTER_ABI = [
  {
    inputs: [
      {
        internalType: 'int256',
        name: 'exchangeRate',
        type: 'int256',
      },
    ],
    name: 'MarketExchangeRateBelowOne',
    type: 'error',
  },
  {
    inputs: [],
    name: 'MarketExpired',
    type: 'error',
  },
  {
    inputs: [],
    name: 'MarketProportionMustNotEqualOne',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'int256',
        name: 'proportion',
        type: 'int256',
      },
      {
        internalType: 'int256',
        name: 'maxProportion',
        type: 'int256',
      },
    ],
    name: 'MarketProportionTooHigh',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'int256',
        name: 'rateScalar',
        type: 'int256',
      },
    ],
    name: 'MarketRateScalarBelowZero',
    type: 'error',
  },
  {
    inputs: [],
    name: 'MarketZeroAmountsInput',
    type: 'error',
  },
  {
    inputs: [],
    name: 'MarketZeroAmountsOutput',
    type: 'error',
  },
  {
    inputs: [
      {
        internalType: 'int256',
        name: 'totalPt',
        type: 'int256',
      },
      {
        internalType: 'int256',
        name: 'totalAsset',
        type: 'int256',
      },
    ],
    name: 'MarketZeroTotalPtOrTotalAsset',
    type: 'error',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyUsed',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netPtUsed',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
    ],
    name: 'AddLiquidityDualSyAndPt',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'tokenIn',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netTokenUsed',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netPtUsed',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    name: 'AddLiquidityDualTokenAndPt',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netPtIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
    ],
    name: 'AddLiquiditySinglePt',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
    ],
    name: 'AddLiquiditySingleSy',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyMintPy',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netYtOut',
        type: 'uint256',
      },
    ],
    name: 'AddLiquiditySingleSyKeepYt',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'token',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netTokenIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    name: 'AddLiquiditySingleToken',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'token',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netTokenIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netYtOut',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyMintPy',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    name: 'AddLiquiditySingleTokenKeepYt',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpIn',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'uint256',
            name: 'netPtFromRemove',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFromRemove',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netPtRedeem',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFromRedeem',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'totalSyOut',
            type: 'uint256',
          },
        ],
        indexed: false,
        internalType: 'struct ExitPostExpReturnParams',
        name: 'params',
        type: 'tuple',
      },
    ],
    name: 'ExitPostExpToSy',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'token',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'totalTokenOut',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'uint256',
            name: 'netPtFromRemove',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFromRemove',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netPtRedeem',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFromRedeem',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'totalSyOut',
            type: 'uint256',
          },
        ],
        indexed: false,
        internalType: 'struct ExitPostExpReturnParams',
        name: 'params',
        type: 'tuple',
      },
    ],
    name: 'ExitPostExpToToken',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpIn',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'uint256',
            name: 'netPtFromRemove',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFromRemove',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netPyRedeem',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFromRedeem',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netPtSwap',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netYtSwap',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFromSwap',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFee',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'totalSyOut',
            type: 'uint256',
          },
        ],
        indexed: false,
        internalType: 'struct ExitPreExpReturnParams',
        name: 'params',
        type: 'tuple',
      },
    ],
    name: 'ExitPreExpToSy',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'token',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'totalTokenOut',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'uint256',
            name: 'netPtFromRemove',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFromRemove',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netPyRedeem',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFromRedeem',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netPtSwap',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netYtSwap',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFromSwap',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'netSyFee',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'totalSyOut',
            type: 'uint256',
          },
        ],
        indexed: false,
        internalType: 'struct ExitPreExpReturnParams',
        name: 'params',
        type: 'tuple',
      },
    ],
    name: 'ExitPreExpToToken',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'YT',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netPyOut',
        type: 'uint256',
      },
    ],
    name: 'MintPyFromSy',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'tokenIn',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'YT',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netTokenIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netPyOut',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    name: 'MintPyFromToken',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'tokenIn',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'SY',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netTokenIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyOut',
        type: 'uint256',
      },
    ],
    name: 'MintSyFromToken',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'previousOwner',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'newOwner',
        type: 'address',
      },
    ],
    name: 'OwnershipTransferred',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'YT',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netPyIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyOut',
        type: 'uint256',
      },
    ],
    name: 'RedeemPyToSy',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'tokenOut',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'YT',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netPyIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netTokenOut',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    name: 'RedeemPyToToken',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'tokenOut',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'SY',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyIn',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netTokenOut',
        type: 'uint256',
      },
    ],
    name: 'RedeemSyToToken',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpToRemove',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netPtOut',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyOut',
        type: 'uint256',
      },
    ],
    name: 'RemoveLiquidityDualSyAndPt',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'tokenOut',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpToRemove',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netPtOut',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netTokenOut',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    name: 'RemoveLiquidityDualTokenAndPt',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpToRemove',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netPtOut',
        type: 'uint256',
      },
    ],
    name: 'RemoveLiquiditySinglePt',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpToRemove',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyOut',
        type: 'uint256',
      },
    ],
    name: 'RemoveLiquiditySingleSy',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'token',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netLpToRemove',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netTokenOut',
        type: 'uint256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    name: 'RemoveLiquiditySingleToken',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'bytes4',
        name: 'selector',
        type: 'bytes4',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'facet',
        type: 'address',
      },
    ],
    name: 'SelectorToFacetSet',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'int256',
        name: 'netPtToAccount',
        type: 'int256',
      },
      {
        indexed: false,
        internalType: 'int256',
        name: 'netSyToAccount',
        type: 'int256',
      },
    ],
    name: 'SwapPtAndSy',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'token',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'int256',
        name: 'netPtToAccount',
        type: 'int256',
      },
      {
        indexed: false,
        internalType: 'int256',
        name: 'netTokenToAccount',
        type: 'int256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    name: 'SwapPtAndToken',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'int256',
        name: 'netYtToAccount',
        type: 'int256',
      },
      {
        indexed: false,
        internalType: 'int256',
        name: 'netSyToAccount',
        type: 'int256',
      },
    ],
    name: 'SwapYtAndSy',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'caller',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'token',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'int256',
        name: 'netYtToAccount',
        type: 'int256',
      },
      {
        indexed: false,
        internalType: 'int256',
        name: 'netTokenToAccount',
        type: 'int256',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    name: 'SwapYtAndToken',
    type: 'event',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'netSyDesired',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netPtDesired',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'minLpOut',
        type: 'uint256',
      },
    ],
    name: 'addLiquidityDualSyAndPt',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyUsed',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netPtUsed',
        type: 'uint256',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        components: [
          {
            internalType: 'address',
            name: 'tokenIn',
            type: 'address',
          },
          {
            internalType: 'uint256',
            name: 'netTokenIn',
            type: 'uint256',
          },
          {
            internalType: 'address',
            name: 'tokenMintSy',
            type: 'address',
          },
          {
            internalType: 'address',
            name: 'pendleSwap',
            type: 'address',
          },
          {
            components: [
              {
                internalType: 'enum SwapType',
                name: 'swapType',
                type: 'uint8',
              },
              {
                internalType: 'address',
                name: 'extRouter',
                type: 'address',
              },
              {
                internalType: 'bytes',
                name: 'extCalldata',
                type: 'bytes',
              },
              {
                internalType: 'bool',
                name: 'needScale',
                type: 'bool',
              },
            ],
            internalType: 'struct SwapData',
            name: 'swapData',
            type: 'tuple',
          },
        ],
        internalType: 'struct TokenInput',
        name: 'input',
        type: 'tuple',
      },
      {
        internalType: 'uint256',
        name: 'netPtDesired',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'minLpOut',
        type: 'uint256',
      },
    ],
    name: 'addLiquidityDualTokenAndPt',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netPtUsed',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    stateMutability: 'payable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'netPtIn',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'minLpOut',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'uint256',
            name: 'guessMin',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'guessMax',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'guessOffchain',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'maxIteration',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'eps',
            type: 'uint256',
          },
        ],
        internalType: 'struct ApproxParams',
        name: 'guessPtSwapToSy',
        type: 'tuple',
      },
      {
        components: [
          {
            internalType: 'address',
            name: 'limitRouter',
            type: 'address',
          },
          {
            internalType: 'uint256',
            name: 'epsSkipMarket',
            type: 'uint256',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'normalFills',
            type: 'tuple[]',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'flashFills',
            type: 'tuple[]',
          },
          {
            internalType: 'bytes',
            name: 'optData',
            type: 'bytes',
          },
        ],
        internalType: 'struct LimitOrderData',
        name: 'limit',
        type: 'tuple',
      },
    ],
    name: 'addLiquiditySinglePt',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyFee',
        type: 'uint256',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'netSyIn',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'minLpOut',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'uint256',
            name: 'guessMin',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'guessMax',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'guessOffchain',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'maxIteration',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'eps',
            type: 'uint256',
          },
        ],
        internalType: 'struct ApproxParams',
        name: 'guessPtReceivedFromSy',
        type: 'tuple',
      },
      {
        components: [
          {
            internalType: 'address',
            name: 'limitRouter',
            type: 'address',
          },
          {
            internalType: 'uint256',
            name: 'epsSkipMarket',
            type: 'uint256',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'normalFills',
            type: 'tuple[]',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'flashFills',
            type: 'tuple[]',
          },
          {
            internalType: 'bytes',
            name: 'optData',
            type: 'bytes',
          },
        ],
        internalType: 'struct LimitOrderData',
        name: 'limit',
        type: 'tuple',
      },
    ],
    name: 'addLiquiditySingleSy',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyFee',
        type: 'uint256',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'netSyIn',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'minLpOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'minYtOut',
        type: 'uint256',
      },
    ],
    name: 'addLiquiditySingleSyKeepYt',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netYtOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyMintPy',
        type: 'uint256',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'minLpOut',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'uint256',
            name: 'guessMin',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'guessMax',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'guessOffchain',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'maxIteration',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'eps',
            type: 'uint256',
          },
        ],
        internalType: 'struct ApproxParams',
        name: 'guessPtReceivedFromSy',
        type: 'tuple',
      },
      {
        components: [
          {
            internalType: 'address',
            name: 'tokenIn',
            type: 'address',
          },
          {
            internalType: 'uint256',
            name: 'netTokenIn',
            type: 'uint256',
          },
          {
            internalType: 'address',
            name: 'tokenMintSy',
            type: 'address',
          },
          {
            internalType: 'address',
            name: 'pendleSwap',
            type: 'address',
          },
          {
            components: [
              {
                internalType: 'enum SwapType',
                name: 'swapType',
                type: 'uint8',
              },
              {
                internalType: 'address',
                name: 'extRouter',
                type: 'address',
              },
              {
                internalType: 'bytes',
                name: 'extCalldata',
                type: 'bytes',
              },
              {
                internalType: 'bool',
                name: 'needScale',
                type: 'bool',
              },
            ],
            internalType: 'struct SwapData',
            name: 'swapData',
            type: 'tuple',
          },
        ],
        internalType: 'struct TokenInput',
        name: 'input',
        type: 'tuple',
      },
      {
        components: [
          {
            internalType: 'address',
            name: 'limitRouter',
            type: 'address',
          },
          {
            internalType: 'uint256',
            name: 'epsSkipMarket',
            type: 'uint256',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'normalFills',
            type: 'tuple[]',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'flashFills',
            type: 'tuple[]',
          },
          {
            internalType: 'bytes',
            name: 'optData',
            type: 'bytes',
          },
        ],
        internalType: 'struct LimitOrderData',
        name: 'limit',
        type: 'tuple',
      },
    ],
    name: 'addLiquiditySingleToken',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyFee',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    stateMutability: 'payable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'minLpOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'minYtOut',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'address',
            name: 'tokenIn',
            type: 'address',
          },
          {
            internalType: 'uint256',
            name: 'netTokenIn',
            type: 'uint256',
          },
          {
            internalType: 'address',
            name: 'tokenMintSy',
            type: 'address',
          },
          {
            internalType: 'address',
            name: 'pendleSwap',
            type: 'address',
          },
          {
            components: [
              {
                internalType: 'enum SwapType',
                name: 'swapType',
                type: 'uint8',
              },
              {
                internalType: 'address',
                name: 'extRouter',
                type: 'address',
              },
              {
                internalType: 'bytes',
                name: 'extCalldata',
                type: 'bytes',
              },
              {
                internalType: 'bool',
                name: 'needScale',
                type: 'bool',
              },
            ],
            internalType: 'struct SwapData',
            name: 'swapData',
            type: 'tuple',
          },
        ],
        internalType: 'struct TokenInput',
        name: 'input',
        type: 'tuple',
      },
    ],
    name: 'addLiquiditySingleTokenKeepYt',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netLpOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netYtOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyMintPy',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    stateMutability: 'payable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'netLpToRemove',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'minSyOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'minPtOut',
        type: 'uint256',
      },
    ],
    name: 'removeLiquidityDualSyAndPt',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netSyOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netPtOut',
        type: 'uint256',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'netLpToRemove',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'address',
            name: 'tokenOut',
            type: 'address',
          },
          {
            internalType: 'uint256',
            name: 'minTokenOut',
            type: 'uint256',
          },
          {
            internalType: 'address',
            name: 'tokenRedeemSy',
            type: 'address',
          },
          {
            internalType: 'address',
            name: 'pendleSwap',
            type: 'address',
          },
          {
            components: [
              {
                internalType: 'enum SwapType',
                name: 'swapType',
                type: 'uint8',
              },
              {
                internalType: 'address',
                name: 'extRouter',
                type: 'address',
              },
              {
                internalType: 'bytes',
                name: 'extCalldata',
                type: 'bytes',
              },
              {
                internalType: 'bool',
                name: 'needScale',
                type: 'bool',
              },
            ],
            internalType: 'struct SwapData',
            name: 'swapData',
            type: 'tuple',
          },
        ],
        internalType: 'struct TokenOutput',
        name: 'output',
        type: 'tuple',
      },
      {
        internalType: 'uint256',
        name: 'minPtOut',
        type: 'uint256',
      },
    ],
    name: 'removeLiquidityDualTokenAndPt',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netTokenOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netPtOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'netLpToRemove',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'minPtOut',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'uint256',
            name: 'guessMin',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'guessMax',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'guessOffchain',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'maxIteration',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'eps',
            type: 'uint256',
          },
        ],
        internalType: 'struct ApproxParams',
        name: 'guessPtReceivedFromSy',
        type: 'tuple',
      },
      {
        components: [
          {
            internalType: 'address',
            name: 'limitRouter',
            type: 'address',
          },
          {
            internalType: 'uint256',
            name: 'epsSkipMarket',
            type: 'uint256',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'normalFills',
            type: 'tuple[]',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'flashFills',
            type: 'tuple[]',
          },
          {
            internalType: 'bytes',
            name: 'optData',
            type: 'bytes',
          },
        ],
        internalType: 'struct LimitOrderData',
        name: 'limit',
        type: 'tuple',
      },
    ],
    name: 'removeLiquiditySinglePt',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netPtOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyFee',
        type: 'uint256',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'netLpToRemove',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'minSyOut',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'address',
            name: 'limitRouter',
            type: 'address',
          },
          {
            internalType: 'uint256',
            name: 'epsSkipMarket',
            type: 'uint256',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'normalFills',
            type: 'tuple[]',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'flashFills',
            type: 'tuple[]',
          },
          {
            internalType: 'bytes',
            name: 'optData',
            type: 'bytes',
          },
        ],
        internalType: 'struct LimitOrderData',
        name: 'limit',
        type: 'tuple',
      },
    ],
    name: 'removeLiquiditySingleSy',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netSyOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyFee',
        type: 'uint256',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'receiver',
        type: 'address',
      },
      {
        internalType: 'address',
        name: 'market',
        type: 'address',
      },
      {
        internalType: 'uint256',
        name: 'netLpToRemove',
        type: 'uint256',
      },
      {
        components: [
          {
            internalType: 'address',
            name: 'tokenOut',
            type: 'address',
          },
          {
            internalType: 'uint256',
            name: 'minTokenOut',
            type: 'uint256',
          },
          {
            internalType: 'address',
            name: 'tokenRedeemSy',
            type: 'address',
          },
          {
            internalType: 'address',
            name: 'pendleSwap',
            type: 'address',
          },
          {
            components: [
              {
                internalType: 'enum SwapType',
                name: 'swapType',
                type: 'uint8',
              },
              {
                internalType: 'address',
                name: 'extRouter',
                type: 'address',
              },
              {
                internalType: 'bytes',
                name: 'extCalldata',
                type: 'bytes',
              },
              {
                internalType: 'bool',
                name: 'needScale',
                type: 'bool',
              },
            ],
            internalType: 'struct SwapData',
            name: 'swapData',
            type: 'tuple',
          },
        ],
        internalType: 'struct TokenOutput',
        name: 'output',
        type: 'tuple',
      },
      {
        components: [
          {
            internalType: 'address',
            name: 'limitRouter',
            type: 'address',
          },
          {
            internalType: 'uint256',
            name: 'epsSkipMarket',
            type: 'uint256',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'normalFills',
            type: 'tuple[]',
          },
          {
            components: [
              {
                components: [
                  {
                    internalType: 'uint256',
                    name: 'salt',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'expiry',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'nonce',
                    type: 'uint256',
                  },
                  {
                    internalType: 'enum IPLimitOrderType.OrderType',
                    name: 'orderType',
                    type: 'uint8',
                  },
                  {
                    internalType: 'address',
                    name: 'token',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'YT',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'maker',
                    type: 'address',
                  },
                  {
                    internalType: 'address',
                    name: 'receiver',
                    type: 'address',
                  },
                  {
                    internalType: 'uint256',
                    name: 'makingAmount',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'lnImpliedRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'uint256',
                    name: 'failSafeRate',
                    type: 'uint256',
                  },
                  {
                    internalType: 'bytes',
                    name: 'permit',
                    type: 'bytes',
                  },
                ],
                internalType: 'struct Order',
                name: 'order',
                type: 'tuple',
              },
              {
                internalType: 'bytes',
                name: 'signature',
                type: 'bytes',
              },
              {
                internalType: 'uint256',
                name: 'makingAmount',
                type: 'uint256',
              },
            ],
            internalType: 'struct FillOrderParams[]',
            name: 'flashFills',
            type: 'tuple[]',
          },
          {
            internalType: 'bytes',
            name: 'optData',
            type: 'bytes',
          },
        ],
        internalType: 'struct LimitOrderData',
        name: 'limit',
        type: 'tuple',
      },
    ],
    name: 'removeLiquiditySingleToken',
    outputs: [
      {
        internalType: 'uint256',
        name: 'netTokenOut',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyFee',
        type: 'uint256',
      },
      {
        internalType: 'uint256',
        name: 'netSyInterm',
        type: 'uint256',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as Abi;

export const PENDLE_MARKET_ABI = [
  {
    inputs: [
      { internalType: 'address', name: '_PT', type: 'address' },
      { internalType: 'int256', name: '_scalarRoot', type: 'int256' },
      { internalType: 'int256', name: '_initialAnchor', type: 'int256' },
      { internalType: 'uint80', name: '_lnFeeRateRoot', type: 'uint80' },
      { internalType: 'address', name: '_vePendle', type: 'address' },
      { internalType: 'address', name: '_gaugeController', type: 'address' },
    ],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  { inputs: [{ internalType: 'int256', name: 'exchangeRate', type: 'int256' }], name: 'MarketExchangeRateBelowOne', type: 'error' },
  { inputs: [], name: 'MarketExpired', type: 'error' },
  {
    inputs: [
      { internalType: 'int256', name: 'currentAmount', type: 'int256' },
      { internalType: 'int256', name: 'requiredAmount', type: 'int256' },
    ],
    name: 'MarketInsufficientPtForTrade',
    type: 'error',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'actualBalance', type: 'uint256' },
      { internalType: 'uint256', name: 'requiredBalance', type: 'uint256' },
    ],
    name: 'MarketInsufficientPtReceived',
    type: 'error',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'actualBalance', type: 'uint256' },
      { internalType: 'uint256', name: 'requiredBalance', type: 'uint256' },
    ],
    name: 'MarketInsufficientSyReceived',
    type: 'error',
  },
  { inputs: [], name: 'MarketProportionMustNotEqualOne', type: 'error' },
  {
    inputs: [
      { internalType: 'int256', name: 'proportion', type: 'int256' },
      { internalType: 'int256', name: 'maxProportion', type: 'int256' },
    ],
    name: 'MarketProportionTooHigh',
    type: 'error',
  },
  { inputs: [{ internalType: 'int256', name: 'rateScalar', type: 'int256' }], name: 'MarketRateScalarBelowZero', type: 'error' },
  { inputs: [{ internalType: 'int256', name: 'scalarRoot', type: 'int256' }], name: 'MarketScalarRootBelowZero', type: 'error' },
  { inputs: [], name: 'MarketZeroAmountsInput', type: 'error' },
  { inputs: [], name: 'MarketZeroAmountsOutput', type: 'error' },
  { inputs: [], name: 'MarketZeroLnImpliedRate', type: 'error' },
  {
    inputs: [
      { internalType: 'int256', name: 'totalPt', type: 'int256' },
      { internalType: 'int256', name: 'totalAsset', type: 'int256' },
    ],
    name: 'MarketZeroTotalPtOrTotalAsset',
    type: 'error',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'owner', type: 'address' },
      { indexed: true, internalType: 'address', name: 'spender', type: 'address' },
      { indexed: false, internalType: 'uint256', name: 'value', type: 'uint256' },
    ],
    name: 'Approval',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'receiverSy', type: 'address' },
      { indexed: true, internalType: 'address', name: 'receiverPt', type: 'address' },
      { indexed: false, internalType: 'uint256', name: 'netLpBurned', type: 'uint256' },
      { indexed: false, internalType: 'uint256', name: 'netSyOut', type: 'uint256' },
      { indexed: false, internalType: 'uint256', name: 'netPtOut', type: 'uint256' },
    ],
    name: 'Burn',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: false, internalType: 'uint16', name: 'observationCardinalityNextOld', type: 'uint16' },
      { indexed: false, internalType: 'uint16', name: 'observationCardinalityNextNew', type: 'uint16' },
    ],
    name: 'IncreaseObservationCardinalityNext',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'receiver', type: 'address' },
      { indexed: false, internalType: 'uint256', name: 'netLpMinted', type: 'uint256' },
      { indexed: false, internalType: 'uint256', name: 'netSyUsed', type: 'uint256' },
      { indexed: false, internalType: 'uint256', name: 'netPtUsed', type: 'uint256' },
    ],
    name: 'Mint',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'user', type: 'address' },
      { indexed: false, internalType: 'uint256[]', name: 'rewardsOut', type: 'uint256[]' },
    ],
    name: 'RedeemRewards',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'caller', type: 'address' },
      { indexed: true, internalType: 'address', name: 'receiver', type: 'address' },
      { indexed: false, internalType: 'int256', name: 'netPtOut', type: 'int256' },
      { indexed: false, internalType: 'int256', name: 'netSyOut', type: 'int256' },
      { indexed: false, internalType: 'uint256', name: 'netSyFee', type: 'uint256' },
      { indexed: false, internalType: 'uint256', name: 'netSyToReserve', type: 'uint256' },
    ],
    name: 'Swap',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'from', type: 'address' },
      { indexed: true, internalType: 'address', name: 'to', type: 'address' },
      { indexed: false, internalType: 'uint256', name: 'value', type: 'uint256' },
    ],
    name: 'Transfer',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'uint256', name: 'timestamp', type: 'uint256' },
      { indexed: false, internalType: 'uint256', name: 'lnLastImpliedRate', type: 'uint256' },
    ],
    name: 'UpdateImpliedRate',
    type: 'event',
  },
  {
    inputs: [],
    name: '_storage',
    outputs: [
      { internalType: 'int128', name: 'totalPt', type: 'int128' },
      { internalType: 'int128', name: 'totalSy', type: 'int128' },
      { internalType: 'uint96', name: 'lastLnImpliedRate', type: 'uint96' },
      { internalType: 'uint16', name: 'observationIndex', type: 'uint16' },
      { internalType: 'uint16', name: 'observationCardinality', type: 'uint16' },
      { internalType: 'uint16', name: 'observationCardinalityNext', type: 'uint16' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: '', type: 'address' }],
    name: 'activeBalance',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'owner', type: 'address' },
      { internalType: 'address', name: 'spender', type: 'address' },
    ],
    name: 'allowance',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'spender', type: 'address' },
      { internalType: 'uint256', name: 'amount', type: 'uint256' },
    ],
    name: 'approve',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'receiverSy', type: 'address' },
      { internalType: 'address', name: 'receiverPt', type: 'address' },
      { internalType: 'uint256', name: 'netLpToBurn', type: 'uint256' },
    ],
    name: 'burn',
    outputs: [
      { internalType: 'uint256', name: 'netSyOut', type: 'uint256' },
      { internalType: 'uint256', name: 'netPtOut', type: 'uint256' },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  { inputs: [], name: 'decimals', outputs: [{ internalType: 'uint8', name: '', type: 'uint8' }], stateMutability: 'view', type: 'function' },
  { inputs: [], name: 'expiry', outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }], stateMutability: 'view', type: 'function' },
  { inputs: [], name: 'factory', outputs: [{ internalType: 'address', name: '', type: 'address' }], stateMutability: 'view', type: 'function' },
  {
    inputs: [],
    name: 'getNonOverrideLnFeeRateRoot',
    outputs: [{ internalType: 'uint80', name: '', type: 'uint80' }],
    stateMutability: 'view',
    type: 'function',
  },
  { inputs: [], name: 'getRewardTokens', outputs: [{ internalType: 'address[]', name: '', type: 'address[]' }], stateMutability: 'view', type: 'function' },
  {
    inputs: [{ internalType: 'uint16', name: 'cardinalityNext', type: 'uint16' }],
    name: 'increaseObservationsCardinalityNext',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  { inputs: [], name: 'isExpired', outputs: [{ internalType: 'bool', name: '', type: 'bool' }], stateMutability: 'view', type: 'function' },
  { inputs: [], name: 'lastRewardBlock', outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }], stateMutability: 'view', type: 'function' },
  {
    inputs: [
      { internalType: 'address', name: 'receiver', type: 'address' },
      { internalType: 'uint256', name: 'netSyDesired', type: 'uint256' },
      { internalType: 'uint256', name: 'netPtDesired', type: 'uint256' },
    ],
    name: 'mint',
    outputs: [
      { internalType: 'uint256', name: 'netLpOut', type: 'uint256' },
      { internalType: 'uint256', name: 'netSyUsed', type: 'uint256' },
      { internalType: 'uint256', name: 'netPtUsed', type: 'uint256' },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  { inputs: [], name: 'name', outputs: [{ internalType: 'string', name: '', type: 'string' }], stateMutability: 'view', type: 'function' },
  {
    inputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    name: 'observations',
    outputs: [
      { internalType: 'uint32', name: 'blockTimestamp', type: 'uint32' },
      { internalType: 'uint216', name: 'lnImpliedRateCumulative', type: 'uint216' },
      { internalType: 'bool', name: 'initialized', type: 'bool' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint32[]', name: 'secondsAgos', type: 'uint32[]' }],
    name: 'observe',
    outputs: [{ internalType: 'uint216[]', name: 'lnImpliedRateCumulative', type: 'uint216[]' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'router', type: 'address' }],
    name: 'readState',
    outputs: [
      {
        components: [
          { internalType: 'int256', name: 'totalPt', type: 'int256' },
          { internalType: 'int256', name: 'totalSy', type: 'int256' },
          { internalType: 'int256', name: 'totalLp', type: 'int256' },
          { internalType: 'address', name: 'treasury', type: 'address' },
          { internalType: 'int256', name: 'scalarRoot', type: 'int256' },
          { internalType: 'uint256', name: 'expiry', type: 'uint256' },
          { internalType: 'uint256', name: 'lnFeeRateRoot', type: 'uint256' },
          { internalType: 'uint256', name: 'reserveFeePercent', type: 'uint256' },
          { internalType: 'uint256', name: 'lastLnImpliedRate', type: 'uint256' },
        ],
        internalType: 'struct MarketState',
        name: 'market',
        type: 'tuple',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'readTokens',
    outputs: [
      { internalType: 'contract IStandardizedYield', name: '_SY', type: 'address' },
      { internalType: 'contract IPPrincipalToken', name: '_PT', type: 'address' },
      { internalType: 'contract IPYieldToken', name: '_YT', type: 'address' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'user', type: 'address' }],
    name: 'redeemRewards',
    outputs: [{ internalType: 'uint256[]', name: '', type: 'uint256[]' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: '', type: 'address' }],
    name: 'rewardState',
    outputs: [
      { internalType: 'uint128', name: 'index', type: 'uint128' },
      { internalType: 'uint128', name: 'lastBalance', type: 'uint128' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  { inputs: [], name: 'skim', outputs: [], stateMutability: 'nonpayable', type: 'function' },
  {
    inputs: [
      { internalType: 'address', name: 'receiver', type: 'address' },
      { internalType: 'uint256', name: 'exactPtIn', type: 'uint256' },
      { internalType: 'bytes', name: 'data', type: 'bytes' },
    ],
    name: 'swapExactPtForSy',
    outputs: [
      { internalType: 'uint256', name: 'netSyOut', type: 'uint256' },
      { internalType: 'uint256', name: 'netSyFee', type: 'uint256' },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'receiver', type: 'address' },
      { internalType: 'uint256', name: 'exactPtOut', type: 'uint256' },
      { internalType: 'bytes', name: 'data', type: 'bytes' },
    ],
    name: 'swapSyForExactPt',
    outputs: [
      { internalType: 'uint256', name: 'netSyIn', type: 'uint256' },
      { internalType: 'uint256', name: 'netSyFee', type: 'uint256' },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  { inputs: [], name: 'symbol', outputs: [{ internalType: 'string', name: '', type: 'string' }], stateMutability: 'view', type: 'function' },
  { inputs: [], name: 'totalActiveSupply', outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }], stateMutability: 'view', type: 'function' },
  { inputs: [], name: 'totalSupply', outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }], stateMutability: 'view', type: 'function' },
  {
    inputs: [
      { internalType: 'address', name: 'to', type: 'address' },
      { internalType: 'uint256', name: 'amount', type: 'uint256' },
    ],
    name: 'transfer',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'from', type: 'address' },
      { internalType: 'address', name: 'to', type: 'address' },
      { internalType: 'uint256', name: 'amount', type: 'uint256' },
    ],
    name: 'transferFrom',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: '', type: 'address' },
      { internalType: 'address', name: '', type: 'address' },
    ],
    name: 'userReward',
    outputs: [
      { internalType: 'uint128', name: 'index', type: 'uint128' },
      { internalType: 'uint128', name: 'accrued', type: 'uint128' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as Abi;
