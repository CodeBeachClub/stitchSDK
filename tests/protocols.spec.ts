import { describe, beforeAll, it, expect } from 'vitest';
import { maxUint256, parseAbiItem, PublicClient, zeroAddress } from 'viem';
import { ApproveAction, CrossChainSdk, debugSetTokenAmount, MultichainToken, fund, MultichainClient } from '@eil-protocol/sdk';
import { MultiChainSmartAccount } from '@eil-protocol/accounts';

import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

import { crossChainConfig } from './config/deployment';
import { ARB, BASE, ETH, OPT } from './config/chains';
import { MATIC_ADDRESSES, USDC_ADDRESSES, USDT_ADDRESSES, WST_ETH_ADDRESSES, WETH_ADDRESSES } from './config/token';

import {
  MultichainAavePool,
  MultichainBeefy,
  MultichainEigen,
  MultichainLido,
  MultichainMorpho,
  MultichainOriginEther,
  MultichainPendle,
  MultichainTenderize,
  MultichainYearn,
  AaveSupplyAction,
  BeefySupplyAction,
  EigenSupplyAction,
  LidoSupplyAction,
  MorphoSupplyAction,
  OriginEtherSupplyAction,
  PendleSupplyAction,
  TenderizeSupplyAction,
  YearnSupplyAction,
  executeWithLogs,
} from '../src';

describe('DeFi Supply Actions', () => {
  let sdk: CrossChainSdk;
  let multichainClient: MultichainClient;
  let account: MultiChainSmartAccount;

  let clientEth: PublicClient;
  let clientArb: PublicClient;
  let clientBase: PublicClient;

  let USDC: MultichainToken;
  let USDT: MultichainToken;
  let WST_ETH: MultichainToken;
  let MATIC: MultichainToken;
  let WETH: MultichainToken;

  let aavePool: MultichainAavePool;
  let beefy: MultichainBeefy;
  let eigen: MultichainEigen;
  let lido: MultichainLido;
  let pendle: MultichainPendle;

  beforeAll(async () => {
    const owner = privateKeyToAccount(generatePrivateKey());

    sdk = new CrossChainSdk(crossChainConfig);

    account = await MultiChainSmartAccount.create(owner, sdk);
    multichainClient = sdk.networkEnv.chains;

    USDC = sdk.createToken('USDC', USDC_ADDRESSES);
    USDT = sdk.createToken('USDT', USDT_ADDRESSES);
    WST_ETH = sdk.createToken('WST_ETH', WST_ETH_ADDRESSES);
    WETH = sdk.createToken('WETH', WETH_ADDRESSES);
    MATIC = sdk.createToken('MATIC', MATIC_ADDRESSES);

    aavePool = new MultichainAavePool(multichainClient);
    beefy = new MultichainBeefy(multichainClient);
    eigen = new MultichainEigen(multichainClient);
    lido = new MultichainLido(multichainClient);
    pendle = new MultichainPendle(multichainClient);

    // TEMP: fund the source chain account with a bit of ETH for the first op
    const ethClientWrapper = sdk.networkEnv.chains.clientOn(ETH);
    const arbClientWrapper = sdk.networkEnv.chains.clientOn(ARB);
    const baseClientWrapper = sdk.networkEnv.chains.clientOn(BASE);
    const optClientWrapper = sdk.networkEnv.chains.clientOn(OPT);

    clientEth = sdk.networkEnv.chains.clientOn(ETH);
    clientArb = sdk.networkEnv.chains.clientOn(ARB);
    clientBase = sdk.networkEnv.chains.clientOn(BASE);

    await Promise.all([
      fund(ethClientWrapper, account.addressOn(ETH), 1000000000000000000n),
      fund(arbClientWrapper, account.addressOn(ARB), 1000000000000000000n),
      fund(baseClientWrapper, account.addressOn(BASE), 1000000000000000000n),
      fund(optClientWrapper, account.addressOn(OPT), 1000000000000000000n),
    ]);

    for (const token of [USDC, USDT]) {
      // Give the account some USDC, USDT notionally
      await Promise.all([
        debugSetTokenAmount(ethClientWrapper, token, account, 1000000000000n),
        debugSetTokenAmount(arbClientWrapper, token, account, 1000000000000n),
        debugSetTokenAmount(baseClientWrapper, token, account, 1000000000000n),
        debugSetTokenAmount(optClientWrapper, token, account, 1000000000000n),
      ]);
    }

    // Give the account some WST_ETH notionally
    await Promise.all([
      debugSetTokenAmount(ethClientWrapper, WST_ETH, account, 10000000000000000000n),
      debugSetTokenAmount(arbClientWrapper, WST_ETH, account, 10000000000000000000n),
      debugSetTokenAmount(baseClientWrapper, WST_ETH, account, 10000000000000000000n),
      debugSetTokenAmount(optClientWrapper, WST_ETH, account, 10000000000000000000n),
    ]);
  });

  describe('AaveSupplyAction', () => {
    const aaveSupplyEventAbi = parseAbiItem(
      'event Supply(address indexed reserve, address user, address indexed onBehalfOf, uint256 amount, uint16 indexed referralCode)',
    );

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ARB);
      const supplyAmount = 100n;

      builder
        .startBatch(ARB)
        .addAction(new ApproveAction({ token: USDC, spender: aavePool.addressOn(ARB), value: maxUint256 }))
        .addAction(new AaveSupplyAction(aavePool, USDC, supplyAmount, onBehalf, 0));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();

      //TEMP: currently, the SDK adds a paymaster for all operations on the chain - except for the first one.
      // so we fund the account with some ETH
      //(our CrossChainPaymaster needs resources locked on the source chain to pay on the destination chain,
      // but first transaction is before any such lock can happen)
      // await fund(clientArb, account.addressOn(ARB));
      await executeWithLogs(exec);

      const logs = await clientArb.getLogs({
        address: aavePool.addressOn(ARB),
        event: aaveSupplyEventAbi,
        fromBlock: BigInt(await clientArb.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { reserve, onBehalfOf, referralCode, user, amount } = logs[0].args;
      expect(reserve).to.be.equal(USDC.addressOn(ARB));
      expect(onBehalfOf).to.be.equal(onBehalf);
      expect(referralCode).to.be.equal(0);
      expect(user).to.be.equal(onBehalf);
      expect(amount).to.be.equal(supplyAmount);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();

      const supplyAmount = 123n;

      builder.startBatch(ARB).addVoucherRequest({
        ref: 'usdc-arb-req-id',
        tokens: [{ token: USDC, amount: supplyAmount }],
        destinationChainId: BASE,
      });

      const onBehalf = account.addressOn(BASE);

      builder
        .startBatch(BASE)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: aavePool.addressOn(BASE),
            value: maxUint256,
          }),
        )
        .addAction(new AaveSupplyAction(aavePool, USDC, supplyAmount, onBehalf, 0));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientBase.getLogs({
        address: aavePool.addressOn(BASE),
        event: aaveSupplyEventAbi,
        fromBlock: BigInt(await clientBase.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { reserve, onBehalfOf, referralCode, user, amount } = logs[0].args;
      expect(reserve).to.be.equal(USDC.addressOn(BASE));
      expect(onBehalfOf).to.be.equal(onBehalf);
      expect(referralCode).to.be.equal(0);
      expect(user).to.be.equal(onBehalf);
      expect(amount).to.be.equal(supplyAmount);
    });
  });

  describe('MorphoSupplyAction', () => {
    const usdcVaultBase = '0xeE8F4eC5672F09119b96Ab6fB59C27E1b7e44b61';
    const usdcVaultEth = '0xdd0f28e19C1780eb6396170735D45153D261490d';

    const usdcVaultBaseContract = MultichainMorpho.createMultichainContract(multichainClient, [{ chainId: BASE, address: usdcVaultBase }]);
    const usdcVaultEthContract = MultichainMorpho.createMultichainContract(multichainClient, [{ chainId: ETH, address: usdcVaultEth }]);

    const morphoDepositEventAbi = parseAbiItem('event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(BASE);
      const supplyAmount = 200000n;

      builder
        .startBatch(BASE)
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultBaseContract.addressOn(BASE),
            value: maxUint256,
          }),
        )
        .addAction(new MorphoSupplyAction(usdcVaultBaseContract, supplyAmount, onBehalf));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientBase.getLogs({
        address: usdcVaultBaseContract.addressOn(BASE),
        event: morphoDepositEventAbi,
        fromBlock: BigInt(await clientBase.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { sender, owner, assets, shares } = logs[0].args;
      expect(sender).to.be.equal(onBehalf);
      expect(owner).to.be.equal(onBehalf);
      expect(shares).to.be.gt(0);
      expect(assets).to.be.equal(supplyAmount);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();

      const supplyAmount = 400001n;

      builder.startBatch(ARB).addVoucherRequest({
        ref: 'usdc-arb-req-id',
        tokens: [{ token: USDC, amount: supplyAmount }],
        destinationChainId: ETH,
      });

      const onBehalf = account.addressOn(ETH);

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

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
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

  describe('LidoSupplyAction', () => {
    const lidoSubmitEventAbi = parseAbiItem('event Submitted(address indexed sender, uint256 amount, address referral)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);
      const supplyAmount = 344444332n;

      builder.startBatch(ETH).addAction(new LidoSupplyAction(lido, supplyAmount));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: lido.addressOn(ETH),
        event: lidoSubmitEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { sender, amount, referral } = logs[0].args;
      expect(sender).to.be.equal(onBehalf);
      expect(amount).to.be.equal(supplyAmount);
      expect(referral).to.be.equal(zeroAddress);
    });
  });

  describe('EigenSupplyAction', () => {
    const strategyAddress = '0x752c665ae29bf52f3a162a944ae26882d03321e3';
    const eigenDepositEventAbi = parseAbiItem('event Deposit(address staker, address strategy, uint256 shares)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);
      const supplyAmount = 200000n;

      builder
        .startBatch(ETH)
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: eigen.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new EigenSupplyAction(eigen, strategyAddress, USDC, supplyAmount));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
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
  });

  describe('BeefySupplyAction', () => {
    const usdcVaultEth = '0xbBA4D1CEcc111BDC74bD2f95050Fb11aCB3b8A5E';

    const usdcVaultEthContract = MultichainBeefy.createMultichainContract(multichainClient, [{ chainId: ETH, address: usdcVaultEth }]);
    const transferEventAbi = parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const supplyAmount = 200000n;

      builder
        .startBatch(ETH)
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new BeefySupplyAction(usdcVaultEthContract, supplyAmount));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(ETH),
        event: transferEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { from, to, value } = logs[0].args;
      expect(from).to.be.equal(zeroAddress);
      expect(to?.toLowerCase()).to.be.equal(account.addressOn(ETH).toLowerCase());
      expect(value).to.be.gt(0);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();

      const supplyAmount = 100001n;

      builder.startBatch(ARB).addVoucherRequest({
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
        .addAction(new BeefySupplyAction(usdcVaultEthContract, supplyAmount));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(ETH),
        event: transferEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { from, to, value } = logs[0].args;
      expect(from).to.be.equal(zeroAddress);
      expect(to?.toLowerCase()).to.be.equal(account.addressOn(ETH).toLowerCase());
      expect(value).to.be.gt(0);
    });
  });

  describe('YearnSupplyAction', () => {
    const usdcVaultEth = '0x22028E652a2e937c876F2577f8E78f692d6DAA93';

    const usdcVaultEthContract = MultichainYearn.createMultichainContract(multichainClient, [{ chainId: ETH, address: usdcVaultEth }]);
    const yearnDepositEventAbi = parseAbiItem('event Deposit(address indexed caller, address indexed owner, uint256 assets, uint256 shares)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);

      const supplyAmount = 100001n;

      builder
        .startBatch(ETH)
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: usdcVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new YearnSupplyAction(usdcVaultEthContract, supplyAmount, onBehalf));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(ETH),
        event: yearnDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { caller, owner, assets, shares } = logs[0].args;
      expect(caller?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(owner?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(shares).to.be.gt(0);
      expect(assets).to.be.equal(supplyAmount);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);

      const supplyAmount = 100001n;

      builder.startBatch(ARB).addVoucherRequest({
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
        .addAction(new YearnSupplyAction(usdcVaultEthContract, supplyAmount, onBehalf));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: usdcVaultEthContract.addressOn(ETH),
        event: yearnDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { caller, owner, assets, shares } = logs[0].args;
      expect(caller?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(owner?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(shares).to.be.gt(0);
      expect(assets).to.be.equal(supplyAmount);
    });
  });

  describe('PendleSupplyAction', () => {
    const ethMarketAddress = '0x34280882267ffa6383b363e278b027be083bbe3b';
    const pendleDepositEventAbi = parseAbiItem(
      'event AddLiquiditySingleToken(address indexed caller, address indexed market, address indexed token, address receiver, uint256 netTokenIn, uint256 netLpOut, uint256 netSyInterm)',
    );

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);

      const supplyAmount = 100001n;

      builder
        .startBatch(ETH)
        .addAction(
          new ApproveAction({
            token: WST_ETH,
            spender: pendle.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new PendleSupplyAction(pendle, ethMarketAddress, WST_ETH, supplyAmount, onBehalf, 0n));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: pendle.addressOn(ETH),
        event: pendleDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { caller, market, netLpOut, netSyInterm, netTokenIn, receiver, token } = logs[0].args;

      expect(caller?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(receiver?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(market?.toLowerCase()).to.be.equal(ethMarketAddress.toLowerCase());
      expect(token?.toLowerCase()).to.be.equal(WST_ETH.addressOn(ETH).toLowerCase());
      expect(netTokenIn).to.be.equal(supplyAmount);
      expect(netSyInterm).to.be.equal(supplyAmount);
      expect(netLpOut).to.be.gt(0);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();

      const supplyAmount = 100001n;

      builder.startBatch(ARB).addVoucherRequest({
        ref: 'usdc-arb-req-id',
        tokens: [{ token: WST_ETH, amount: supplyAmount }],
        destinationChainId: ETH,
      });

      const onBehalf = account.addressOn(ETH);

      builder
        .startBatch(ETH)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: WST_ETH,
            spender: pendle.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new PendleSupplyAction(pendle, ethMarketAddress, WST_ETH, supplyAmount, onBehalf, 0n));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: pendle.addressOn(ETH),
        event: pendleDepositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { caller, market, netLpOut, netSyInterm, netTokenIn, receiver, token } = logs[0].args;

      expect(caller?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(receiver?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(market?.toLowerCase()).to.be.equal(ethMarketAddress.toLowerCase());
      expect(token?.toLowerCase()).to.be.equal(WST_ETH.addressOn(ETH).toLowerCase());
      expect(netTokenIn).to.be.equal(supplyAmount);
      expect(netSyInterm).to.be.equal(supplyAmount);
      expect(netLpOut).to.be.gt(0);
    });
  });

  describe('TenderizeSupplyAction', () => {
    const marketEth = '0x05ea9b454677a383fc41c911298389cf188aabad';

    const marketEthContract = MultichainTenderize.createMultichainContract(multichainClient, [{ chainId: ETH, address: marketEth }]);
    const depositEventAbi = parseAbiItem('event Deposit(address indexed sender, address indexed receiver, uint256 assetsIn, uint256 tTokenOut)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);
      const supplyAmount = 200000n;

      const clientWrapper = sdk.networkEnv.chains.clientOn(ETH);

      await debugSetTokenAmount(clientWrapper, MATIC, account, 10000000000000000000n);

      builder
        .startBatch(ETH)
        .addAction(
          new ApproveAction({
            token: MATIC,
            spender: marketEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new TenderizeSupplyAction(marketEthContract, supplyAmount, onBehalf));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: marketEthContract.addressOn(ETH),
        event: depositEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { sender, receiver, assetsIn, tTokenOut } = logs[0].args;
      expect(sender?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(receiver?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(assetsIn).to.be.gt(0);
      expect(tTokenOut).to.be.gt(0);
    });
  });

  describe('OriginEtherSupplyAction', () => {
    const oethVaultEth = '0x39254033945AA2E4809Cc2977E7087BEE48bd7Ab';
    const ousdVaultEth = '0xe75d77b1865ae93c7eaa3040b038d7aa7bc02f70';

    const oethVaultEthContract = MultichainOriginEther.createMultichainContract(multichainClient, [{ chainId: ETH, address: oethVaultEth }]);
    const ousdVaultEthContract = MultichainOriginEther.createMultichainContract(multichainClient, [{ chainId: ETH, address: ousdVaultEth }]);

    const mintEventAbi = parseAbiItem('event Mint(address _addr, uint256 _value)');

    it('deposit', async () => {
      const builder = sdk.createBuilder();
      const onBehalf = account.addressOn(ETH);

      const supplyAmount = 100001n;
      const minSuplyAmount = supplyAmount - supplyAmount / 100n;

      builder
        .startBatch(ETH)
        .addAction(
          new ApproveAction({
            token: WETH,
            spender: oethVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new OriginEtherSupplyAction(oethVaultEthContract, WETH, supplyAmount, minSuplyAmount));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: oethVaultEthContract.addressOn(ETH),
        event: mintEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { _addr, _value } = logs[0].args;
      expect(_addr?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(_value).to.be.gt(0);
    });

    it('cross-chain + deposit', async () => {
      const builder = sdk.createBuilder();

      const supplyAmount = 100002n;
      const minSuplyAmount = supplyAmount - supplyAmount / 100n;

      builder.startBatch(ARB).addVoucherRequest({
        ref: 'usdc-arb-req-id',
        tokens: [{ token: USDC, amount: supplyAmount }],
        destinationChainId: ETH,
      });

      const onBehalf = account.addressOn(ETH);

      builder
        .startBatch(ETH)
        .useAllVouchers()
        .addAction(
          new ApproveAction({
            token: USDC,
            spender: ousdVaultEthContract.addressOn(ETH),
            value: maxUint256,
          }),
        )
        .addAction(new OriginEtherSupplyAction(ousdVaultEthContract, USDC, supplyAmount, minSuplyAmount));

      const exec = await builder.useAccount(account).useAccount(account).useAccount(account).buildAndSign();
      await executeWithLogs(exec);

      const logs = await clientEth.getLogs({
        address: ousdVaultEthContract.addressOn(ETH),
        event: mintEventAbi,
        fromBlock: BigInt(await clientEth.getBlockNumber()) - 1n,
        toBlock: 'latest',
      });

      const { _addr, _value } = logs[0].args;
      expect(_addr?.toLowerCase()).to.be.equal(onBehalf.toLowerCase());
      expect(_value).to.be.gt(0);
    });
  });
});
