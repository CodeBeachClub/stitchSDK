import { type Address, getAddress } from "viem";

import { DynamicCallAction } from "contract-abstractions";

import { MORPHO_VAULT_ABI } from "../abi";

type ActionProps = {
  chainId: number;

  vault: Address;
  amount: bigint;
  sender: Address;
};

export class MorphoSupplyAction extends DynamicCallAction {
  constructor(params: ActionProps) {
    super({
      target: getAddress(params.vault),
      abi: MORPHO_VAULT_ABI,
      functionName: "deposit",
      args: [params.amount, params.sender],
    });
  }
}
