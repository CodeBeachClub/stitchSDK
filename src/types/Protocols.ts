export enum SupportedProtocols {
  AAVE = 'aave',
  AAVE_PERMIT = 'aave_permit',
  LIDO = 'lido',
  MORPHO = 'morpho',
  EIGEN = 'eigen',
}

// Type for protocol information
export interface ProtocolInfo {
  type: SupportedProtocols;
  name: string;
  description: string;
  supported: boolean;
  version?: string;
  chains?: string[];
}

// List of all supported protocols
export const SUPPORTED_PROTOCOLS: SupportedProtocols[] = [
  SupportedProtocols.AAVE,
  SupportedProtocols.AAVE_PERMIT,
  SupportedProtocols.LIDO,
  SupportedProtocols.MORPHO,
  SupportedProtocols.EIGEN,
];
