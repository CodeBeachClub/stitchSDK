import { SupportedProtocols } from '../stitch/enums/SupportedProtocols';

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
  SupportedProtocols.BEEFY,
  SupportedProtocols.EIGEN,
  SupportedProtocols.LIDO,
  SupportedProtocols.LIMITLESS,
  SupportedProtocols.MORPHO,
  SupportedProtocols.OETH,
  SupportedProtocols.PENDLE,
  SupportedProtocols.TENDERIZE,
  SupportedProtocols.YEARN,
];
