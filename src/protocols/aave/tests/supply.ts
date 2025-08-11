import { createPublicClient, http, parseUnits, type Address } from 'viem';
import { aave } from '..';

import { mainnet } from 'viem/chains';
import { writeContract } from 'viem/actions';
import { privateKeyToAccount } from 'viem/accounts';

import * as dotenv from 'dotenv';

dotenv.config();

const sender = process.env.ACCOUNT_PK as Address;
const asset = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' as Address;

async function main() {
  const account = privateKeyToAccount(sender);
  const action = new aave.actions.supply({
    amount: parseUnits('0.001', 18),
    onBehalfOf: account.address,
    asset,
    chainId: 1,
  });

  const client = createPublicClient({ transport: http(), chain: mainnet });

  const response = await writeContract(client!, {
    account,
    abi: action.data.abi,
    address: action.data.target,
    functionName: action.data.functionName,
    args: action.data.args,
    value: action.data.value,
  });

  console.log({ response });
}

main();
