import { type Address, getAddress, zeroAddress } from "viem";

import { DynamicCallAction } from "contract-abstractions";

import { LIDO_PROTOCOL_ADDRESSES } from "../address";
import { LIDO_STACKING_ABI } from "../abi";

type ActionProps = {
  address?: string;
  chainId: number;

  asset: Address;
  amount: bigint;
  refCode?: Address;
};

export class LidoSupplyAction extends DynamicCallAction {
  constructor(params: ActionProps) {
    let target = LIDO_PROTOCOL_ADDRESSES[params.chainId];

    if (!target && params.address) {
      target = params.address;
    } else {
      throw new Error("Unknown contract address");
    }

    super({
      target: getAddress(target),
      abi: LIDO_STACKING_ABI,
      functionName: "submit",
      value: params.amount,
      args: [params.refCode ?? zeroAddress],
    });
  }
}
