import { Address } from 'viem';
import { MultichainToken, MultichainClient } from 'chain-abstraction';
import { InputAsset, OutputAsset } from '../../types';
import { findTokenByAddress } from 'multichain-tokens';

export class TokenManager {
  constructor(private multichainClient: MultichainClient) {}

  // Create MultichainToken from InputAsset
  createMultichainTokenFromAsset(asset: InputAsset): MultichainToken {
    if (!asset.address) {
      throw new Error(`Cannot create MultichainToken for native asset on chain ${asset.chainId}`);
    }

    // Find token info using mutichain-tokens
    const tokenInfo = findTokenByAddress(asset.chainId, asset.address);
    if (!tokenInfo) {
      throw new Error(`Token not found in mutichain-tokens for address ${asset.address} on chain ${asset.chainId}`);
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

    // Find token info using mutichain-tokens
    const tokenInfo = findTokenByAddress(outputAsset.chainId, outputAsset.tokenAddress);
    if (!tokenInfo) {
      throw new Error(`Token not found in mutichain-tokens for address ${outputAsset.tokenAddress} on chain ${outputAsset.chainId}`);
    }

    // Create addresses array from all available chains in tokenInfo
    const addresses: Array<[bigint, Address]> = Object.entries(tokenInfo.addresses).map(
      ([chainId, address]) => [BigInt(chainId), address as Address]
    );

    return new MultichainToken(this.multichainClient, addresses);
  }
} 