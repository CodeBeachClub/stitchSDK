import { arbitrum, base, mainnet, optimism } from "viem/chains";

export const SWAP_CONFIG = {
  ODOS_API_URL: 'https://api.odos.xyz',
  SLIPPAGE_LIMIT_PERCENT: 0.5,
  RPC_URLS: {
    [mainnet.id]: 'https://eth-mainnet.g.alchemy.com/v2/tJteOW_C4zn5oiltr7xsrYB0AkpTg0NO',
    [base.id]: 'https://base-mainnet.g.alchemy.com/v2/tJteOW_C4zn5oiltr7xsrYB0AkpTg0NO',
    [arbitrum.id]: 'https://arb-mainnet.g.alchemy.com/v2/tJteOW_C4zn5oiltr7xsrYB0AkpTg0NO',
    [optimism.id]: 'https://opt-mainnet.g.alchemy.com/v2/tJteOW_C4zn5oiltr7xsrYB0AkpTg0NO',
  },
  CHAINS: [arbitrum, base, mainnet, optimism],
} as const;
