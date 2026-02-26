# o2 Deposit & Withdraw Examples

Standalone examples showing how to programmatically deposit and withdraw funds on [o2](https://o2.exchange) using the [Fast Bridge](https://docs.o2.exchange/fast-bridge) contracts.

Each example uses the **O2 SDK** to initialize a client, load a wallet, and call `setupAccount()` to generate the trading account from scratch -- no manual account ID needed.

> **Note:** Fully integrated SDK support for deposits and withdrawals is coming soon.
> These examples interact with the underlying contracts directly for the bridging step.

## Overview

o2 trading accounts live on [Fuel](https://fuel.network) and hold **Universal Wrapped (UW)** assets. To move funds in or out, you interact with two sets of contracts:

| Contract | Chain | Purpose |
|----------|-------|---------|
| **Messenger** | Base / Ethereum (EVM) | Deposit ERC-20 tokens or ETH into a Fuel trading account |
| **AssetRegistry** | Fuel | Wrap canonical assets to UW, unwrap UW back to canonical, or withdraw to EVM via the Fast Bridge |

The O2 SDK handles account creation, session management, and on-chain withdrawals. The bridge contracts handle cross-chain transfers.

## Examples

### TypeScript (`typescript/`)

All TypeScript examples use the O2 SDK (`@o2exchange/sdk`) to set up the trading account automatically.

| File | Description |
|------|-------------|
| `deposit-from-evm.ts` | SDK account setup → deposit ERC-20/ETH from Base/Ethereum via the Messenger contract |
| `deposit-from-fuel.ts` | SDK account setup → wrap canonical Fuel assets into UW via the AssetRegistry contract |
| `withdraw-to-fuel.ts` | SDK account setup → withdraw to Fuel wallet via o2 API, with optional unwrap to canonical |
| `withdraw-to-evm.ts` | SDK account setup → withdraw to Fuel wallet via o2 API → bridge to EVM via the Fast Bridge |

### Rust (`rust/`)

The `o2-sdk` Rust crate is not yet published. Rust examples show the expected O2 SDK API in comments and temporarily require `TRADE_ACCOUNT_ID` as an env var for deposit examples.

| File | Description |
|------|-------------|
| `deposit_from_evm.rs` | Deposit ERC-20/ETH from Base/Ethereum via the Messenger contract (`ethers-rs`) |
| `deposit_from_fuel.rs` | Wrap canonical Fuel assets into UW via the AssetRegistry contract (`fuels-rs`) |
| `withdraw_to_fuel.rs` | Withdraw via O2 SDK (commented), with optional unwrap to canonical (`fuels-rs`) |
| `withdraw_to_evm.rs` | Withdraw to Fuel wallet (commented) → bridge to EVM via the Fast Bridge (`fuels-rs`) |

> The Rust Fuel-side examples show the contract call pattern in comments. To compile them, download the [AssetRegistry ABI](https://github.com/o2-exchange/contracts/blob/main/mainnet/asset-registry-abi.json) and use `abigen!` to generate typed bindings.

## Quick Start

### TypeScript

```bash
cd typescript
cp ../.env.example .env   # fill in PRIVATE_KEY (and EVM_PRIVATE_KEY for EVM deposits)
npm install
npx tsx deposit-from-evm.ts
```

The script will:
1. Initialize the O2 client
2. Load your wallet from `PRIVATE_KEY`
3. Call `setupAccount()` to create/retrieve your trading account
4. Deposit into that account from EVM

### Rust

```bash
cd rust
cp ../.env.example .env   # fill in your keys
source .env
cargo run --bin deposit-from-evm
```

## Environment Variables

Copy `.env.example` to `.env` and fill in the values relevant to your use case:

| Variable | Used by | Description |
|----------|---------|-------------|
| `PRIVATE_KEY` | All examples | Fuel wallet private key (hex). Used by the O2 SDK to set up the trading account |
| `EVM_PRIVATE_KEY` | EVM deposit examples | EVM wallet private key (hex, for Base/Ethereum) |
| `EVM_RECIPIENT` | `withdraw-to-evm` | Destination EVM address for cross-chain withdrawals |
| `TRADE_ACCOUNT_ID` | Rust deposit examples (temporary) | Trading account ID -- only needed until the `o2-sdk` Rust crate is published |

## How It Works

### Account Setup (via O2 SDK)

Every example starts by initializing the O2 client and calling `setupAccount()`:

```typescript
import { O2Client, Network } from '@o2exchange/sdk';

const client = new O2Client({ network: Network.MAINNET });
const wallet = O2Client.loadWallet(process.env.PRIVATE_KEY!);

const { tradeAccountId } = await client.setupAccount(wallet);
// tradeAccountId is used as the deposit destination
```

This is **idempotent** -- safe to call on every run. It creates the account if it doesn't exist, or returns the existing one.

### Deposit Flow

**From EVM (Base/Ethereum):**
1. O2 SDK → `setupAccount()` → get `tradeAccountId`
2. `ethers.js` → approve ERC-20 → call `Messenger.deposit(tradeAccountId, token, amount, true)`

**From Fuel (canonical assets):**
1. O2 SDK → `setupAccount()` → get `tradeAccountId`
2. `fuels` → call `AssetRegistry.wrap_canonical_asset(recipient)` with `recipient = { ContractId: tradeAccountId }`

### Withdraw Flow

**To Fuel wallet:**
1. O2 SDK → `setupAccount()` → get nonce
2. `fuels` → build signing bytes, sign with wallet → POST to o2 `/v1/accounts/withdraw`
3. (Optional) `fuels` → call `AssetRegistry.unwrap_to_canonical_asset()` to get canonical tokens

**To EVM (cross-chain):**
1. Steps 1–2 above (withdraw from trading account to Fuel wallet)
2. `fuels` → call `AssetRegistry.withdraw_via_fast_bridge(subId, chainId, evmRecipient)`

## Contract Addresses

| Contract | Address | Explorer |
|----------|---------|----------|
| Messenger (Base) | `0x2B1c1E133F832EFB1e168dE6102304B03C4ba653` | [Basescan](https://basescan.org/address/0x2B1c1E133F832EFB1e168dE6102304B03C4ba653#code) |
| Messenger (Ethereum) | `0x2B1c1E133F832EFB1e168dE6102304B03C4ba653` | [Etherscan](https://etherscan.io/address/0x2B1c1E133F832EFB1e168dE6102304B03C4ba653#code) |
| AssetRegistry (Fuel) | `0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19` | -- |

See the [Network Identifiers](https://docs.o2.exchange/network-identifiers) page for all contract addresses and asset IDs.

## Key Concepts

- **Trading accounts are contracts** (not EOAs). When depositing from EVM, set `recipientIsContract = true`. When wrapping on Fuel, use a `ContractId` identity for the recipient.
- **`setupAccount()` is idempotent** -- creates the account on first call, returns the existing one on subsequent calls. Safe to call on every startup.
- **Withdrawals** are owner-signed and gas-free. The owner wallet signs the withdraw message and the o2 API sponsors the on-chain transaction.
- **UW assets** use 9 decimal places. Canonical USDC/USDT use 6. The AssetRegistry converts automatically during wrap/unwrap.
- **Withdrawals to EVM** are relayed by the Fast Bridge multi-sig. Tokens typically arrive within minutes. A gas fee is deducted automatically by the contract.

## Resources

- [o2 Documentation](https://docs.o2.exchange)
- [Developer Quick Start (TypeScript)](https://docs.o2.exchange/developer-quick-start)
- [Developer Quick Start (Rust)](https://docs.o2.exchange/developer-quick-start-rust)
- [Fast Bridge](https://docs.o2.exchange/fast-bridge)
- [Network Identifiers](https://docs.o2.exchange/network-identifiers)
- [O2 SDKs](https://github.com/o2-exchange/sdks)

## License

MIT
