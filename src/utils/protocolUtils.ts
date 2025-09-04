import { SupportedProtocol } from '../types';

/**
 * Checks if a protocol requires a MultichainToken
 * @param protocol - The protocol type
 * @returns true if the protocol requires a MultichainToken, false otherwise
 */
export function requiresMultichainToken(protocol: SupportedProtocol): boolean {
  switch (protocol) {
    case 'lido':
      // Lido only supports Ethereum and uses native ETH, no MultichainToken needed
      return false;
    case 'aave':
    case 'eigen':
    case 'morpho':
      // These protocols require MultichainToken for cross-chain operations
      return true;
    default:
      // Default to requiring MultichainToken for unknown protocols
      return true;
  }
}

/**
 * Checks if a protocol supports native tokens
 * @param protocol - The protocol type
 * @returns true if the protocol supports native tokens, false otherwise
 */
export function supportsNativeTokens(protocol: SupportedProtocol): boolean {
  switch (protocol) {
    case 'lido':
      // Lido only works with native ETH
      return true;
    case 'aave':
    case 'eigen':
    case 'morpho':
      // These protocols work with ERC-20 tokens
      return false;
    default:
      return false;
  }
}
