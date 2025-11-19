import { createPublicClient, defineChain, http, PublicClient } from 'viem';
import { MultichainClient, MultichainToken } from 'chain-abstraction';
import { MultichainUniswapFactory, MultichainUniswapRouter } from '../../src';
import {
  ethLocal,
  arbLocal,
  baseLocal,
  optLocal,
  urlEth,
  urlArb,
  urlBase,
  urlOpt,
  USDC_ADDRESSES,
  USDT_ADDRESSES,
  chainConfigs,
  crossChainConfig,
} from '../constants/pools-constants';

export const clientEth = createPublicClient({ chain: defineChain(ethLocal), transport: http(urlEth) }) as PublicClient;
export const clientArb = createPublicClient({ chain: defineChain(arbLocal), transport: http(urlArb) }) as PublicClient;
export const clientBase = createPublicClient({ chain: defineChain(baseLocal), transport: http(urlBase) }) as PublicClient;
export const clientOpt = createPublicClient({ chain: defineChain(optLocal), transport: http(urlOpt) }) as PublicClient;

export const multichain = new MultichainClient([clientEth, clientArb, clientBase, clientOpt]);

export const USDC = new MultichainToken(multichain, USDC_ADDRESSES);
export const USDT = new MultichainToken(multichain, USDT_ADDRESSES);

export const uniswapFactory = new MultichainUniswapFactory(multichain);
export const uniswapRouter = new MultichainUniswapRouter(multichain);

export const crossChainConfigWithClients = {
  chains: chainConfigs.map((config, index) => ({
    ...config,
    publicClient: [clientEth, clientArb, clientBase, clientOpt][index],
  })),
  ...crossChainConfig,
};
