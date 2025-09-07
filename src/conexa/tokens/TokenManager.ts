import { Address } from 'viem';
import { MultichainToken, MultichainClient } from 'chain-abstraction';
import { InputAsset, OutputAsset } from '../../types';
import tokensData from './tokens.json';

// Define the token structure from tokens.json
interface TokenInfo {
  symbol: string;
  name: string;
  decimals: number;
  addresses: Record<string, string>;
}

// Local function to find token by address and chain ID
function findTokenByAddress(chainId: number, address: string): TokenInfo | null {
  const normalizedAddress = address.toLowerCase();
  
  for (const token of tokensData as TokenInfo[]) {
    const chainIdStr = chainId.toString();
    if (token.addresses[chainIdStr]?.toLowerCase() === normalizedAddress) {
      return token;
    }
  }
  
  return null;
}

export class TokenManager {
  constructor(private multichainClient: MultichainClient) {}

  // Create MultichainToken from InputAsset
  createMultichainTokenFromAsset(asset: InputAsset): MultichainToken {
    if (!asset.address) {
      throw new Error(`Cannot create MultichainToken for native asset on chain ${asset.chainId}`);
    }

    // Find token info using local tokens.json
    const tokenInfo = findTokenByAddress(asset.chainId, asset.address);
    if (!tokenInfo) {
      throw new Error(`Token not found in tokens.json for address ${asset.address} on chain ${asset.chainId}`);
    }

    // Create addresses array from all available chains in tokenInfo
    const addresses: Array<[bigint, Address]> = Object.entries(tokenInfo.addresses).map(
      ([chainId, address]) => [BigInt(chainId), address as Address]
    );

    return new MultichainToken(this.multichainClient, addresses);
  }

  // Create MultichainToken for output asset
  createMultichainTokenForOutput(outputAsset: OutputAsset): MultichainToken {
    if (!outputAsset.tokenAddress) {
      throw new Error(`Cannot create MultichainToken for native asset in output`);
    }

    // Find token info using local tokens.json
    const tokenInfo = findTokenByAddress(outputAsset.chainId, outputAsset.tokenAddress);
    if (!tokenInfo) {
      throw new Error(`Token not found in tokens.json for address ${outputAsset.tokenAddress} on chain ${outputAsset.chainId}`);
    }

    // Create addresses array from all available chains in tokenInfo
    const addresses: Array<[bigint, Address]> = Object.entries(tokenInfo.addresses).map(
      ([chainId, address]) => [BigInt(chainId), address as Address]
    );

    return new MultichainToken(this.multichainClient, addresses);
  }
} 