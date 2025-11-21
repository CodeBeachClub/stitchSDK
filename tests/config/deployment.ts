import { Address, createPublicClient, defineChain, http } from 'viem';
import { entryPoint08Abi, EntryPointVersion } from 'viem/account-abstraction';
import { arbitrum, base, mainnet, optimism } from 'viem/chains';

import { ETH, ARB, BASE, OPT } from './chains';

import { getDeployment } from 'chain-abstraction/dist/src/deployments/DeploymentFile';
import { CrossChainConfig, MultichainClient } from 'chain-abstraction';

// Deployment (produced by docker compose)
const deploymentFile = './deployment/deployment.json';

const entryPointAddress = getDeployment(deploymentFile, optimism.id).entryPoint;

export const paymasterEth: Address = getDeployment(deploymentFile, mainnet.id).paymaster;
export const paymasterArb: Address = getDeployment(deploymentFile, arbitrum.id).paymaster;
export const paymasterBase: Address = getDeployment(deploymentFile, base.id).paymaster;
export const paymasterOpt: Address = getDeployment(deploymentFile, optimism.id).paymaster;
export const accountFactoryAddress: Address = getDeployment(deploymentFile, arbitrum.id).accountFactory;

// Local RPCs & Bundlers
export const urlEth = getDeployment(deploymentFile, mainnet.id).nodeUrl;
export const urlArb = getDeployment(deploymentFile, arbitrum.id).nodeUrl;
export const urlBase = getDeployment(deploymentFile, base.id).nodeUrl;
export const urlOpt = getDeployment(deploymentFile, optimism.id).nodeUrl;

export const bundlerUrlEth = getDeployment(deploymentFile, mainnet.id).bundlerUrl;
export const bundlerUrlArb = getDeployment(deploymentFile, arbitrum.id).bundlerUrl;
export const bundlerUrlBase = getDeployment(deploymentFile, base.id).bundlerUrl;
export const bundlerUrlOpt = getDeployment(deploymentFile, optimism.id).bundlerUrl;

export const entryPoint = {
  version: '0.8' as EntryPointVersion,
  address: entryPointAddress as Address,
  abi: entryPoint08Abi,
};

const ethLocal = defineChain({
  ...mainnet,
  rpcUrls: { public: { http: [urlEth] }, default: { http: [urlEth] } },
});
const arbLocal = defineChain({
  ...arbitrum,
  rpcUrls: { public: { http: [urlArb] }, default: { http: [urlArb] } },
});
const baseLocal = defineChain({
  ...base,
  rpcUrls: { public: { http: [urlBase] }, default: { http: [urlBase] } },
});
const optLocal = defineChain({
  ...optimism,
  rpcUrls: { public: { http: [urlOpt] }, default: { http: [urlOpt] } },
});

export const clientEth = createPublicClient({ chain: ethLocal, transport: http(urlEth) }) as any;
export const clientArb = createPublicClient({ chain: arbLocal, transport: http(urlArb) }) as any;
export const clientBase = createPublicClient({ chain: baseLocal, transport: http(urlBase) }) as any;
export const clientOpt = createPublicClient({ chain: optLocal, transport: http(urlOpt) }) as any;

export const multichain = new MultichainClient([clientEth, clientArb, clientBase, clientOpt]);

export const crossChainConfig: CrossChainConfig = {
  chainsInfoOverride: [
    { chainId: ETH, publicClient: clientEth, paymasterAddress: paymasterEth, bundlerUrl: bundlerUrlEth },
    { chainId: ARB, publicClient: clientArb, paymasterAddress: paymasterArb, bundlerUrl: bundlerUrlArb },
    { chainId: BASE, publicClient: clientBase, paymasterAddress: paymasterBase, bundlerUrl: bundlerUrlBase },
    { chainId: OPT, publicClient: clientOpt, paymasterAddress: paymasterOpt, bundlerUrl: bundlerUrlOpt },
  ],
  expireTimeSeconds: 3600,
  execTimeoutSeconds: 100,
};
