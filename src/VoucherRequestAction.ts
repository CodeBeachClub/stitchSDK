import { BaseAction } from './actions/BaseAction.js'
import { SdkVoucherRequest } from './SdkVoucherRequest.js'
import { BatchBuilder } from './BatchBuilder.js'
import { Call, erc20Abi } from 'viem'
import { encodeAbiCall } from './SdkUtils.js'

/**
 * The internal class defining an action to lock the user deposit for the specified {@link SdkVoucherRequest}.
 */
export class VoucherRequestAction implements BaseAction {
  constructor (
    readonly voucherRequest: SdkVoucherRequest
  ) {
  }

  async encodeCall (batch: BatchBuilder): Promise<Call[]> {
    const paymaster = batch.builder.config.paymasters.addressOn(batch.chainId)
    const abi = batch.builder.config.paymasters.abi
    //fill in source chainid.
    const voucherRequest = batch.builder.getVoucherInternalInfo(this.voucherRequest).voucherRequest
    if (voucherRequest == null) {
      throw new Error(`Voucher request ${this.voucherRequest} not found in action builder`)
    }
    const calls: Call[] = []

    //add "approve" for each token we lock
    // (TODO: do we want to allow the user to use "indefinite approval" ? it makes it slight cheaper, but requires
    // us to check each token, if it already has approval or not)
    voucherRequest.origination.assets.forEach((asset) => {
      calls.push(encodeAbiCall(
        asset.erc20Token,
        erc20Abi,
        'approve',
        [paymaster, asset.amount],
        0n
      ))
    })

    calls.push(encodeAbiCall(
      paymaster, abi,
      'lockUserDeposit',
      [voucherRequest],
      0n
    ))

    return calls
  }
}
