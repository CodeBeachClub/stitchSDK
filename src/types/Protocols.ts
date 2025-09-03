// Union type for supported protocols
export type SupportedProtocol = 
  | 'aave' 
  | 'aave_permit' 
  | 'lido' 
  | 'morpho' 
  | 'eigen';

// Constants for protocols
export const PROTOCOLS = {
  AAVE: 'aave' as const,
  AAVE_PERMIT: 'aave_permit' as const,
  LIDO: 'lido' as const,
  MORPHO: 'morpho' as const,
  EIGEN: 'eigen' as const
} as const;

// Type for protocol information
export interface ProtocolInfo {
  type: SupportedProtocol;
  name: string;
  description: string;
  supported: boolean;
  version?: string;
  chains?: string[];
}

// List of all supported protocols
export const SUPPORTED_PROTOCOLS: SupportedProtocol[] = [
  'aave',
  'aave_permit', 
  'lido',
  'morpho',
  'eigen'
];
