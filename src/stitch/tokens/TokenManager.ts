import { Address } from 'viem';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

import { CrossChainSdk, MultichainClient, debugSetTokenAmount, MultichainToken, fund, debugMintAndDeposit } from '@eil-protocol/sdk';
import { MultiChainSmartAccount } from '@eil-protocol/accounts';

import { InputAsset, OutputAsset, TokenInfo } from '../../types';

import tokensData from './tokens.json';
import { ChainDeployment } from 'stitch/config/ChainDeployment';

export class TokenManager {
  private nativeToWrapped: Record<string, string> = { ETH: 'WETH' };

  constructor(
    private multichainClient: MultichainClient,
    private crossChainSdk: CrossChainSdk,
  ) {}

  // Create MultichainToken from InputAsset
  createMultichainTokenFromAsset(asset: InputAsset): MultichainToken {
    if (!asset.address) {
      throw new Error(`Cannot create MultichainToken for native asset on chain ${asset.chainId}`);
    }

    // Find token info using local tokens.json
    const tokenInfo = this.findTokenByAddress(asset.chainId, asset.address);
    if (!tokenInfo) {
      throw new Error(`Token not found in tokens.json for address ${asset.address} on chain ${asset.chainId}`);
    }

    // Create addresses array from all available chains in tokenInfo
    const addresses: Array<{ chainId: bigint; address: string }> = Object.entries(tokenInfo.addresses).map(([chainId, address]) => ({
      chainId: BigInt(chainId),
      address,
    }));

    return this.crossChainSdk.createToken(tokenInfo.symbol, addresses);
  }

  // Create MultichainToken for output asset
  createMultichainTokenForOutput(outputAsset: OutputAsset): MultichainToken {
    if (!outputAsset.tokenAddress) {
      throw new Error(`Cannot create MultichainToken for native asset in output`);
    }

    // Find token info using local tokens.json
    const tokenInfo = this.findTokenByAddress(outputAsset.chainId, outputAsset.tokenAddress);
    if (!tokenInfo) {
      throw new Error(`Token not found in tokens.json for address ${outputAsset.tokenAddress} on chain ${outputAsset.chainId}`);
    }

    // Create addresses array from all available chains in tokenInfo
    const addresses: Array<{ chainId: bigint; address: string }> = Object.entries(tokenInfo.addresses).map(([chainId, address]) => ({
      chainId: BigInt(chainId),
      address,
    }));

    return this.crossChainSdk.createToken(tokenInfo.symbol, addresses);
  }

  getWrappedMultichainToken(chainId: number, tokenAddress: string): MultichainToken | null {
    const tokenInfo = this.findTokenByAddress(chainId, tokenAddress);
    if (!tokenInfo) return null;

    const wrappedTokenInfo = this.getWrappedToken(tokenInfo.symbol);
    if (!wrappedTokenInfo) return null;

    const addresses = Object.entries(wrappedTokenInfo.addresses).map(([chainId, address]) => ({
      chainId: BigInt(chainId),
      address,
    }));

    return this.crossChainSdk.createToken(tokenInfo.symbol, addresses);
  }

  public findTokenByAddress(chainId: number, address: string): TokenInfo | null {
    const normalizedAddress = address.toLowerCase();

    for (const token of tokensData as TokenInfo[]) {
      const chainIdStr = chainId.toString();
      if (token.addresses[chainIdStr]?.toLowerCase() === normalizedAddress) {
        return token;
      }
    }

    return null;
  }

  getWrappedToken(nativeSymbol: string): TokenInfo | null {
    const wrappedSymbol = this.nativeToWrapped[nativeSymbol.toUpperCase()];
    if (!wrappedSymbol) return null;
    return this.findTokenBySymbol(wrappedSymbol);
  }

  findTokenBySymbol(symbol: string): TokenInfo | null {
    const token = (tokensData as TokenInfo[]).find((t) => t.symbol.toLowerCase() === symbol.toLowerCase());
    return token ?? null;
  }

  // Only for local testing
  async userMint(account: MultiChainSmartAccount) {
    const ETH = BigInt(mainnet.id);
    const ARB = BigInt(arbitrum.id);
    const BASE = BigInt(base.id);
    const OPT = BigInt(optimism.id);

    const usdcBase = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';

    // USDC & USDT tokens
    const stableTokens = tokensData
      .filter((token) => ['usdc', 'usdt'].includes(token.symbol.toLowerCase())) // Error with other tokens
      .map((token) =>
        Object.entries(token.addresses).map(([chainId, address]) => ({
          chainId: BigInt(chainId),
          address,
        })),
      )
      .map((token) => this.crossChainSdk.createToken('STABLE', token));

    //ETH tokens
    const ethTokens = tokensData
      .filter((token) => ['matic', 'wsteth', 'weth'].includes(token.symbol.toLowerCase()))
      .map((token) =>
        Object.entries(token.addresses).map(([chainId, address]) => ({
          chainId: BigInt(chainId),
          address,
        })),
      )
      .map((token) => this.crossChainSdk.createToken('CUSTOM', token));

    const wrappedTokens = tokensData
      .filter((token) => ['wbtc'].includes(token.symbol.toLowerCase()))
      .map((token) =>
        Object.entries(token.addresses).map(([chainId, address]) => ({
          chainId: BigInt(chainId),
          address,
        })),
      )
      .map((token) => this.crossChainSdk.createToken('WRAPPED', token));

    const ethClientWrapper = this.crossChainSdk.networkEnv.chains.clientOn(ETH);
    const arbClientWrapper = this.crossChainSdk.networkEnv.chains.clientOn(ARB);
    const baseClientWrapper = this.crossChainSdk.networkEnv.chains.clientOn(BASE);
    const optClientWrapper = this.crossChainSdk.networkEnv.chains.clientOn(OPT);

    await Promise.all([
      fund(ethClientWrapper, account.addressOn(ETH), 10000000000000000000n),
      fund(arbClientWrapper, account.addressOn(ARB), 10000000000000000000n),
      fund(baseClientWrapper, account.addressOn(BASE), 10000000000000000000n),
      fund(optClientWrapper, account.addressOn(OPT), 10000000000000000000n),
    ]);

    for (const token of stableTokens) {
      await Promise.all([
        debugSetTokenAmount(ethClientWrapper, token, account, 10000000n),
        debugSetTokenAmount(arbClientWrapper, token, account, 10000000n),
        debugSetTokenAmount(baseClientWrapper, token, account, token.addressOn(BASE).toLowerCase() === usdcBase.toLowerCase() ? 0n : 10000000n),
        debugSetTokenAmount(optClientWrapper, token, account, 10000000n),
      ]);
    }

    for (const token of ethTokens) {
      for (const chainId of [ETH, ARB, BASE, OPT]) {
        const tokenAddress = token.deployments.get(chainId);
        if (!tokenAddress) continue;

        const clientWrapper = this.crossChainSdk.networkEnv.chains.clientOn(chainId);

        await Promise.all([debugSetTokenAmount(clientWrapper, token, account, 100000000000000000000n)]);
      }
    }

    for (const token of wrappedTokens) {
      for (const chainId of [ETH, ARB, BASE, OPT]) {
        const tokenAddress = token.deployments.get(chainId);
        if (!tokenAddress) continue;

        const clientWrapper = this.crossChainSdk.networkEnv.chains.clientOn(chainId);
        const amount = chainId === ETH ? 0n : 1000000000n;

        await Promise.all([debugSetTokenAmount(clientWrapper, token, account, amount)]);
      }
    }
  }

  async paymasterMint(account: MultiChainSmartAccount) {
    const ETH = BigInt(mainnet.id);
    const ARB = BigInt(arbitrum.id);
    const BASE = BigInt(base.id);
    const OPT = BigInt(optimism.id);

    const tokens = tokensData
      .map((token) =>
        Object.entries(token.addresses).map(([chainId, address]) => ({
          chainId: BigInt(chainId),
          address,
        })),
      )
      .map((token, index) => this.crossChainSdk.createToken(`token${index}`, token));

    const ethClientWrapper = this.crossChainSdk.networkEnv.chains.clientOn(ETH);
    const arbClientWrapper = this.crossChainSdk.networkEnv.chains.clientOn(ARB);
    const baseClientWrapper = this.crossChainSdk.networkEnv.chains.clientOn(BASE);
    const optClientWrapper = this.crossChainSdk.networkEnv.chains.clientOn(OPT);

    const providerEOA: Address = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';

    await Promise.all([
      // Fund paymaster
      fund(ethClientWrapper, this.crossChainSdk.networkEnv.paymasters.addressOn(ETH), 10000000000000000000n),
      fund(arbClientWrapper, this.crossChainSdk.networkEnv.paymasters.addressOn(ARB), 10000000000000000000n),
      fund(baseClientWrapper, this.crossChainSdk.networkEnv.paymasters.addressOn(BASE), 10000000000000000000n),
      fund(optClientWrapper, this.crossChainSdk.networkEnv.paymasters.addressOn(OPT), 10000000000000000000n),
    ]);

    for (const token of tokens) {
      for (const chainId of [ETH, ARB, BASE, OPT]) {
        const tokenAddress = token.deployments.get(chainId);
        if (!tokenAddress) continue;

        const client = this.multichainClient.clientOn(chainId);
        const clientWrapper = this.crossChainSdk.networkEnv.chains.clientOn(chainId);
        const paymasterAddress = this.crossChainSdk.networkEnv.paymasters.addressOn(chainId);

        try {
          await Promise.all([
            debugMintAndDeposit(client, paymasterAddress, providerEOA, token, 100000000000000000000n),
            debugSetTokenAmount(clientWrapper, token, paymasterAddress, 10000000000000000000000000n),
            debugSetTokenAmount(clientWrapper, token, providerEOA, 10000000000000000000000n),
          ]);
        } catch (error) {
          console.log('Error mint token:', tokenAddress);
        }
      }
    }
  }
}
