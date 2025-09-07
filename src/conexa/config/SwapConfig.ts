import { Address } from 'viem';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

export const SWAP_CONFIG = {
  ODOS_API_URL: 'https://api.odos.xyz',
  SLIPPAGE_LIMIT_PERCENT: 0.5,
  RPC_URLS: {
    [mainnet.id]: 'https://eth-mainnet.g.alchemy.com/v2/tJteOW_C4zn5oiltr7xsrYB0AkpTg0NO', // trial
    [base.id]: 'https://base-mainnet.g.alchemy.com/v2/tJteOW_C4zn5oiltr7xsrYB0AkpTg0NO', // trial
    [arbitrum.id]: 'https://arb-mainnet.g.alchemy.com/v2/tJteOW_C4zn5oiltr7xsrYB0AkpTg0NO', // trial
    [optimism.id]: 'https://opt-mainnet.g.alchemy.com/v2/tJteOW_C4zn5oiltr7xsrYB0AkpTg0NO', // trial
  },
  ROUTER_CONTRACTS: {
    [mainnet.id]: '0xCf5540fFFCdC3d510B18bFcA6d2b9987b0772559' as Address,
    [base.id]: '0x19cEeAd7105607Cd444F5ad10dd51356436095a1' as Address,
    [arbitrum.id]: '0xa669e7A0d4b3e4Fa48af2dE86BD4CD7126Be4e13' as Address,
    [optimism.id]: '0xCa423977156BB05b13A2BA3b76Bc5419E2fE9680' as Address,
  },
  CHAINS: [arbitrum, base, mainnet, optimism],
} as const;
