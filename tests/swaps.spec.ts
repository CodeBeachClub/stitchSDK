import { describe, beforeAll, it, expect } from 'vitest';
import { maxUint256, parseAbiItem, PublicClient } from 'viem';
import { ApproveAction, CrossChainSdk, debugSetTokenAmount, MultichainToken, fund, MultichainClient } from '@eil-protocol/sdk';
import { MultiChainSmartAccount } from '@eil-protocol/accounts';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

import { MultichainEigen, MultichainMorpho, MultichainOdos, EigenSupplyAction, MorphoSupplyAction, OdosSwapAction, executeWithLogs } from '../src';

import { crossChainConfig } from './config/deployment';
import { ARB, BASE, ETH, OPT } from './config/chains';
import { USDC_ADDRESSES, USDT_ADDRESSES } from './config/token';

describe('Swap Actions', () => {
  let sdk: CrossChainSdk;
  let multichainClient: MultichainClient;
  let account: MultiChainSmartAccount;

  let clientEth: PublicClient;

  let USDC: MultichainToken;
  let USDT: MultichainToken;
  let eigen: MultichainEigen;
  let odosSwap: MultichainOdos;

  beforeAll(async () => {
    const owner = privateKeyToAccount(generatePrivateKey());

    sdk = new CrossChainSdk(crossChainConfig);

    account = await MultiChainSmartAccount.create(owner, sdk);
    multichainClient = sdk.networkEnv.chains;

    USDC = sdk.createToken('USDC', USDC_ADDRESSES);
    USDT = sdk.createToken('USDT', USDT_ADDRESSES);

    eigen = new MultichainEigen(multichainClient);
    odosSwap = new MultichainOdos(multichainClient);

    // TEMP: fund the source chain account with a bit of ETH for the first op
    const ethClientWrapper = sdk.networkEnv.chains.clientOn(ETH);
    const arbClientWrapper = sdk.networkEnv.chains.clientOn(ARB);
    const baseClientWrapper = sdk.networkEnv.chains.clientOn(BASE);
    const optClientWrapper = sdk.networkEnv.chains.clientOn(OPT);

    clientEth = sdk.networkEnv.chains.clientOn(ETH);

    await Promise.all([
      fund(ethClientWrapper, account.addressOn(ETH), 1000000000000000000n),
      fund(arbClientWrapper, account.addressOn(ARB), 1000000000000000000n),
      fund(baseClientWrapper, account.addressOn(BASE), 1000000000000000000n),
      fund(optClientWrapper, account.addressOn(OPT), 1000000000000000000n),
    ]);

    for (const token of [USDC, USDT]) {
      // Give the account some USDC notionally
      await Promise.all([
        debugSetTokenAmount(ethClientWrapper, token, account, 1000000000000n),
        debugSetTokenAmount(arbClientWrapper, token, account, 1000000000000n),
        debugSetTokenAmount(baseClientWrapper, token, account, 1000000000000n),
        debugSetTokenAmount(optClientWrapper, token, account, 1000000000000n),
      ]);
    }
  });

  describe('OdosSwapAction', () => {
    const usdcVaultEth = '0xdd0f28e19C1780eb6396170735D45153D261490d';
    const strategyAddress = '0x752c665ae29bf52f3a162a944ae26882d03321e3';

    // Provide actual swap data
    const data =
      '0x83bd37f90001dac17f958d2ee523a2206206994597c13d831ec70001a0b86991c6218b36c1d19d4a2e9eb0ce3606eb48030186a00301866d0ccccc0001365084B05Fa7d5028346bD21D842eD0601bAB5b800000001e778321F1117c92b9002dA690Ac72C45fdD80F14000000000301020300690101010200ff000000000000000000000000000000000000000000ea734b615888c669667038d11950f44b177f15c0dac17f958d2ee523a2206206994597c13d831ec7000000000000000000000000000000000000000000000000';
    const arbData =
      '0x83bd37f90008000a030186a00301863e0ccccc000103222a2b261a12091bBE271e763A7E26b64E25e200014396723133fF5E977DEb7e8014399dcD3A5730400001e778321F1117c92b9002dA690Ac72C45fdD80F140000000003010203004e0101000102007ffffff0ff000000000000000000000000000000004396723133ff5e977deb7e8014399dcd3a573040fd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9000000000000000000000000000000000000000000000000';

    const usdcVaultEthContract = MultichainMorpho.createMultichainContract(multichainClient, [{ chainId: ETH, address: usdcVaultEth }]);

    const swapEventAbi = parseAbiItem(
      'event Swap(address sender, uint256 inputAmount, address inputToken, uint256 amountOut, address outputToken, int256 slippage, uint32 referralCode)',
    );
    const morphoDepositEventAbi = parseAbiItem('event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)');
    const eigenDepositEventAbi = parseAbiItem('event Deposit(address staker, address strategy, uint256 shares)');

    it('swap', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);

      const fromTokenAddress = USDT.addressOn(ETH);
      const toTokenAddress = USDC.addressOn(ETH);

      builder
        .startBatch(ETH)
        .addAction(
          // The current approvals are being reset
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ETH),
            value: 0n,
          }),
        )
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new OdosSwapAction(odosSwap, data, 0n));

      const exec = await builder.useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: odosSwap.addressOn(ETH),
        event: swapEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      if (logs.length === 0) {
        throw new Error('No Swap events found.');
      }

      const { sender, inputAmount, inputToken, amountOut, outputToken } = logs[0].args;

      expect(sender?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(inputToken?.toLowerCase()).to.be.equal(fromTokenAddress.toLowerCase());
      expect(outputToken?.toLowerCase()).to.be.equal(toTokenAddress.toLowerCase());
      expect(amountOut).to.be.gt(0);
      expect(inputAmount).to.be.gt(0);
    });

    it('swap + deposit eigen', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);

      const supplyAmount = 200001n;

      builder
        .startBatch(ETH)
        .addAction(
          // The current approvals are being reset
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ETH),
            value: 0n,
          }),
        )
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new OdosSwapAction(odosSwap, data, 0n))
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: eigen.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new EigenSupplyAction(eigen, strategyAddress, USDC, supplyAmount));

      const exec = await builder.useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: eigen.addressOn(ETH),
        event: eigenDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      if (logs.length === 0) {
        throw new Error('No Deposit events found. Transaction may have failed or event was not emitted.');
      }

      const { staker, strategy, shares } = logs[0].args;
      expect(staker?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(strategy?.toLowerCase()).to.be.equal(strategyAddress.toLowerCase());
      expect(shares).to.be.gt(0);
    });

    it('swap + cross-chain + deposit morpho', async () => {
      const onBehalf = account.addressOn(ETH);
      const supplyAmount = 100000n;

      const builder = sdk.createBuilder();

      builder
        .startBatch(ARB)
        .addAction(
          // The current approvals are being reset
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ETH),
            value: 0n,
          }),
        )
        .addAction(
          new ApproveAction({
            token: USDT,
            spender: odosSwap.addressOn(ARB),
            value: maxUint256,
          }),
        )
        .addAction(new OdosSwapAction(odosSwap, arbData, 0n))
        .addVoucherRequest({
          ref: 'usdc-arb-req-id',
          tokens: [{ token: USDC, amount: supplyAmount }],
          destinationChainId: ETH,
        });

      builder
        .startBatch(ETH)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new MorphoSupplyAction(usdcVaultEthContract, supplyAmount, onBehalf));

      const exec = await builder.useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(ETH),
        event: morphoDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { sender, owner, assets, shares } = logs[0].args;
      expect(sender).to.be.equal(onBehalf);
      expect(owner).to.be.equal(onBehalf);
      expect(shares).to.be.gt(0);
      expect(assets).to.be.equal(supplyAmount);
    });
  });
});
