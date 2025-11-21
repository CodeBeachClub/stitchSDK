# Stitch SDK

This project is a lightweight SDK built on top of the **chain-abstraction SDK**, providing a simplified and developer-friendly interface for executing cross-chain actions.  
It supports both real networks (via **[Tenderly](https://tenderly.co/)** RPC and bundlers) and fully local execution using local RPC nodes and bundlers.

## Project requirements

- Node ≥ v22.0.0
- dotenv

## Installation

```bash
git clone https://github.com/CodeBeachClub/stitchSDK.git
cd stitchSDK
yarn install
```

## Before start...

- Install all modules using `yarn`
- Create `.env` file and complete it with your variables according to `.env.example` or the app will use the default values

## Scripts

### Install dependencies

`yarn` or `yarn install`

## Run tests

```bash
# unit tests
$ yarn run test

# test coverage
$ yarn run test:coverage
```

## ✨ Available Actions

The SDK currently provides:

- **Deposit**;
- **Buy**;
- **AddLiquidity**;
- **Swap**;
- **Crosschain actions**;
- **Wrap / Unwrap**;

## 🔧 Tenderly Integration

The SDK uses **[Tenderly](https://tenderly.co/)** for:

- **RPC endpoints**
- **Bundlers** (for handling _UserOperations_ and \*account-abstraction flows, **ERC-4337\***)

Tenderly configuration — including RPC URLs, bundler URLs, chain IDs, and contract addresses — is stored in:

```bash
./deployment/deployment.json
```

This file is used directly inside the test suite.

## 🚀 Local Development

The project can also run completely locally using local RPC nodes and bundlers.

To run locally:

1. **Create a `.env` file**  
   Copy `.env.sample` and fill in the required values.

2. **Start local infrastructure**  
    This project uses **yarn** (not npm):

   ```bash
   yarn run ca-dockers up
   ```

   This will start all required Docker services for local development and testing.

## 🧪 Testing

All tests are organized by **Actions**, making it easy to test specific parts of the SDK:

- **Deposit / Supply actions** — tests for supplying tokens into various protocols
- **Swap actions** — tests for token swaps and routing
- **Cross-chain actions** — tests combining multiple steps, like swap + cross-chain transfer
- **Liquidity actions** — tests for adding liquidity into pools
- **Wrap / Unwrap actions** — tests for wrapping and unwrapping native assets

This structure allows you to quickly run and verify functionality for any particular action or combination of actions.
