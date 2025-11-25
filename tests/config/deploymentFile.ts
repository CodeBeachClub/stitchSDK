import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

import { Address } from 'viem';

export type Deployment = {
  chainId: number;
  nodeUrl: string;
  bundlerUrl: string;
  l2Bridge?: Address;
  l2Connector?: Address;
  paymaster: Address;
  sourcePaymaster: Address;
  xlpSelectionHelper: Address;
  stakeManager?: Address;
  entryPoint: Address;
  accountFactory: Address;
  l1Connectors?: Record<string, Address>;
};

/**
 * Read deployment JSON file and return array of deployments.
 */
function readDeploymentFile(fileName: string): Deployment[] {
  if (!existsSync(fileName)) {
    throw new Error(`Deployment file not found: ${fileName}`);
  }

  return JSON.parse(readFileSync(fileName, 'utf8'));
}

/**
 * Write deployments array back to a JSON file.
 */
function writeDeploymentFile(fileName: string, deployments: Deployment[]): void {
  const dir = fileName.substring(0, fileName.lastIndexOf('/'));

  if (dir && !existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  writeFileSync(fileName, JSON.stringify(deployments, null, 2));
  console.log(`Deployment file written: ${fileName}`);
}

/**
 * Get a deployment entry for a specific chainId.
 */
export function getDeployment(fileName: string, chainId: number): Deployment {
  const deployments = readDeploymentFile(fileName);

  const deployment = deployments.find((d) => d.chainId === chainId);

  if (!deployment) {
    throw new Error(`Deployment not found for chain ${chainId} in file ${fileName}`);
  }

  return deployment;
}
