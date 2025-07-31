import {type Address, encodeFunctionData, type Hex} from 'viem'
import {DynamicCallAction} from './DynamicCallAction.js'

const AAVE_V3_CONTRACT = "0x87870bca3f3fd6335c3f4ce8392d69350b4fa4e2"

let AAVE_V3_SUPPLY_ABI = [ {
    "anonymous": false,
    "inputs": [{"indexed": true, "internalType": "address", "name": "reserve", "type": "address"}, {
        "indexed": false,
        "internalType": "address",
        "name": "user",
        "type": "address"
    }, {"indexed": true, "internalType": "address", "name": "onBehalfOf", "type": "address"}, {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
    }, {"indexed": true, "internalType": "uint16", "name": "referralCode", "type": "uint16"}],
    "name": "Supply",
    "type": "event"
}]

export class AaveSupplyAction extends DynamicCallAction {

    constructor(asset: Address, amount: bigint, sender: Address) {
        super({
            target: AAVE_V3_CONTRACT,
            abi: AAVE_V3_SUPPLY_ABI,
            functionName: "supply",
            args: [asset, amount, sender, 0]
        })
    }
}