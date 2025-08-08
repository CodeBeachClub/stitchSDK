import {
  Account,
  type Address,
  Chain,
  Client,
  getAddress,
  RpcSchema,
  Transport,
  zeroAddress,
} from "viem";

import { DynamicCallAction } from "contract-abstractions";

import { AAVE_POOL_ADDRESSES } from "../address";
import { AAVE_POOL_ABI } from "../abi";
import { writeContract } from "viem/actions";

type ActionProps = {
  address?: string;
  chainId: number;

  asset: Address;
  amount: bigint;
  sender: Address;
  refCode?: number;
};

export class AaveSupplyAction extends DynamicCallAction {
  constructor(params: ActionProps) {
    let target = AAVE_POOL_ADDRESSES[params.chainId];

    if (!target && params.address) {
      target = params.address;
    } else {
      throw new Error("Unknown contract address");
    }

    super({
      target: getAddress(target),
      abi: AAVE_POOL_ABI,
      functionName: "supply",
      args: [params.asset, params.amount, params.sender, params.refCode ?? 0],
    });
  }

  write(client: Client<Transport, Chain, Account, RpcSchema, undefined>) {
    return writeContract(client, {
      abi: this.data.abi,
      address: this.data.target,
      functionName: this.data.functionName,
      args: this.data.args,
      value: this.data.value,
    });
  }
}
