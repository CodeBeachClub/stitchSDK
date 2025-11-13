import { Address } from 'viem';
import { MultichainToken, MultichainClient, CrossChainSdk, debugSetTokenAmount } from 'chain-abstraction';

import { debugMintAndDeposit, fund } from 'chain-abstraction/dist/src/sdk/testnet';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

import { ChainIds } from '../enums/ChainIds';
import { InputAsset, OutputAsset, TokenInfo } from '../../types';

import tokensData from './tokens.json';
import { ChainDeployment } from 'conexa/config/ChainDeployment';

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

    return new MultichainToken(this.multichainClient, addresses);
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

    return new MultichainToken(this.multichainClient, addresses);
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

    return new MultichainToken(this.multichainClient, addresses);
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
  async localMint(deployments: Record<ChainIds, ChainDeployment>) {
    const ETH = BigInt(mainnet.id);
    const ARB = BigInt(arbitrum.id);
    const BASE = BigInt(base.id);
    const OPT = BigInt(optimism.id);

    // USDC & USDT tokens
    const stableTokens = tokensData
      .filter((token) => ['usdc', 'usdt'].includes(token.symbol.toLowerCase())) // Error with other tokens
      .map((token) =>
        Object.entries(token.addresses).map(([chainId, address]) => ({
          chainId: BigInt(chainId),
          address,
        })),
      )
      .map((token) => new MultichainToken(this.multichainClient, token));

    //ETH tokens
    const ethTokens = tokensData
      .filter((token) => ['matic', 'wsteth', 'dai'].includes(token.symbol.toLowerCase()))
      .map((token) =>
        Object.entries(token.addresses).map(([chainId, address]) => ({
          chainId: BigInt(chainId),
          address,
        })),
      )
      .map((token) => new MultichainToken(this.multichainClient, token));

    const wrappedTokens = tokensData
      .filter((token) => ['wbtc'].includes(token.symbol.toLowerCase()))
      .map((token) =>
        Object.entries(token.addresses).map(([chainId, address]) => ({
          chainId: BigInt(chainId),
          address,
        })),
      )
      .map((token) => new MultichainToken(this.multichainClient, token));

    const ethClientWrapper = this.crossChainSdk.config.chains.on(ETH);
    const arbClientWrapper = this.crossChainSdk.config.chains.on(ARB);
    const baseClientWrapper = this.crossChainSdk.config.chains.on(BASE);
    const optClientWrapper = this.crossChainSdk.config.chains.on(OPT);

    const providerEOA: Address = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';

    await Promise.all([
      fund(ethClientWrapper, this.crossChainSdk.account.addressOn(ETH), 10000000000000000000n),
      fund(arbClientWrapper, this.crossChainSdk.account.addressOn(ARB), 10000000000000000000n),
      fund(baseClientWrapper, this.crossChainSdk.account.addressOn(BASE), 10000000000000000000n),
      fund(optClientWrapper, this.crossChainSdk.account.addressOn(OPT), 10000000000000000000n),

      // Fund provider
      fund(ethClientWrapper, providerEOA, 10000000000000000000n),
      fund(arbClientWrapper, providerEOA, 10000000000000000000n),
      fund(baseClientWrapper, providerEOA, 10000000000000000000n),
      fund(optClientWrapper, providerEOA, 10000000000000000000n),

      // Fund paymaster
      fund(ethClientWrapper, deployments[ChainIds.ETH].paymaster, 10000000000000000000n),
      fund(arbClientWrapper, deployments[ChainIds.ARB].paymaster, 10000000000000000000n),
      fund(baseClientWrapper, deployments[ChainIds.BASE].paymaster, 10000000000000000000n),
      fund(optClientWrapper, deployments[ChainIds.OPTIMISM].paymaster, 10000000000000000000n),
    ]);

    for (const token of stableTokens) {
      await Promise.all([
        await debugMintAndDeposit(deployments[ChainIds.ETH].getPublicClient(), deployments[ChainIds.ETH].paymaster, providerEOA, token, 1000000000000000n),
        await debugMintAndDeposit(deployments[ChainIds.ARB].getPublicClient(), deployments[ChainIds.ARB].paymaster, providerEOA, token, 1000000000000000n),
        await debugMintAndDeposit(deployments[ChainIds.BASE].getPublicClient(), deployments[ChainIds.BASE].paymaster, providerEOA, token, 1000000000000000n),
        await debugMintAndDeposit(
          deployments[ChainIds.OPTIMISM].getPublicClient(),
          deployments[ChainIds.OPTIMISM].paymaster,
          providerEOA,
          token,
          1000000000000000n,
        ),

        debugSetTokenAmount(ethClientWrapper, token, this.crossChainSdk.account, 10000000n),
        debugSetTokenAmount(arbClientWrapper, token, this.crossChainSdk.account, 10000000n),
        debugSetTokenAmount(baseClientWrapper, token, this.crossChainSdk.account, 10000000n),
        debugSetTokenAmount(optClientWrapper, token, this.crossChainSdk.account, 10000000n),

        debugSetTokenAmount(ethClientWrapper, token, providerEOA, 100000000000000n),
        debugSetTokenAmount(arbClientWrapper, token, providerEOA, 100000000000000n),
        debugSetTokenAmount(baseClientWrapper, token, providerEOA, 100000000000000n),
        debugSetTokenAmount(optClientWrapper, token, providerEOA, 100000000000000n),
      ]);
    }

    for (const token of ethTokens) {
      for (const chainId of [ETH, ARB, BASE, OPT]) {
        const tokenAddress = token.deployments.get(chainId);
        if (!tokenAddress) continue;

        const client = this.multichainClient.on(chainId);
        const clientWrapper = this.crossChainSdk.config.chains.on(chainId);
        const paymasterAddress = this.crossChainSdk.config.paymasters.addressOn(chainId);

        await Promise.all([
          debugMintAndDeposit(client, paymasterAddress, providerEOA, token, 100000000000000000000n),
          debugSetTokenAmount(clientWrapper, token, paymasterAddress, 10000000000000000000000000n),
          debugSetTokenAmount(clientWrapper, token, providerEOA, 10000000000000000000000n),
          debugSetTokenAmount(clientWrapper, token, this.crossChainSdk.account, 100000000000000000000n),
        ]);
      }
    }

    for (const token of wrappedTokens) {
      for (const chainId of [ETH, ARB, BASE, OPT]) {
        const tokenAddress = token.deployments.get(chainId);
        if (!tokenAddress) continue;

        const client = this.multichainClient.on(chainId);
        const clientWrapper = this.crossChainSdk.config.chains.on(chainId);
        const paymasterAddress = this.crossChainSdk.config.paymasters.addressOn(chainId);

        await Promise.all([
          debugMintAndDeposit(client, paymasterAddress, providerEOA, token, 1000000000n),
          debugSetTokenAmount(clientWrapper, token, paymasterAddress, 1000000000n),
          debugSetTokenAmount(clientWrapper, token, providerEOA, 1000000000n),
          debugSetTokenAmount(clientWrapper, token, this.crossChainSdk.account, 1000000000n),
        ]);
      }
    }
  }
}
