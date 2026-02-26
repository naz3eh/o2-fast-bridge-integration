# o2 Deposit & Withdraw Examples

Standalone examples showing how to programmatically deposit and withdraw funds on [o2](https://o2.exchange) using the [Fast Bridge](https://docs.o2.exchange/fast-bridge) contracts.

> **Note:** Fully integrated SDK support for deposits and withdrawals is coming soon.
> These examples interact with the underlying contracts directly.

## Overview

o2 trading accounts live on [Fuel](https://fuel.network) and hold **Universal Wrapped (UW)** assets. To move funds in or out, you interact with two sets of contracts:

| Contract | Chain | Purpose |
|----------|-------|---------|
| **Messenger** | Base / Ethereum (EVM) | Deposit ERC-20 tokens or ETH into a Fuel trading account |
| **AssetRegistry** | Fuel | Wrap canonical assets to UW, unwrap UW back to canonical, or withdraw to EVM via the Fast Bridge |

## Examples

### TypeScript (`typescript/`)

| File | Description |
|------|-------------|
| `deposit-from-evm.ts` | Deposit ERC-20 tokens or ETH from Base/Ethereum via the Messenger contract |
| `deposit-from-fuel.ts` | Wrap canonical Fuel assets into UW assets via the AssetRegistry contract |
| `withdraw-to-fuel.ts` | Withdraw UW assets to your Fuel wallet (via O2 SDK), with optional unwrap to canonical |
| `withdraw-to-evm.ts` | Bridge UW assets from Fuel to an EVM chain via the Fast Bridge |

### Rust (`rust/`)

| File | Description |
|------|-------------|
| `deposit_from_evm.rs` | Deposit ERC-20 tokens or ETH from Base/Ethereum via the Messenger contract (`ethers-rs`) |
| `deposit_from_fuel.rs` | Wrap canonical Fuel assets into UW assets via the AssetRegistry contract (`fuels-rs`) |
| `withdraw_to_fuel.rs` | Withdraw via the O2 SDK, with optional unwrap to canonical (`fuels-rs`) |
| `withdraw_to_evm.rs` | Bridge UW assets from Fuel to an EVM chain via the Fast Bridge (`fuels-rs`) |

> The Rust Fuel-side examples (`deposit_from_fuel`, `withdraw_to_fuel`, `withdraw_to_evm`) show the contract call pattern in comments. To compile them, download the [AssetRegistry ABI](https://github.com/o2-exchange/contracts/blob/main/mainnet/asset-registry-abi.json) and use `abigen!` to generate typed bindings.

## Quick Start

### TypeScript

```bash
cd typescript
cp ../.env.example .env   # fill in your keys
npm install
npx tsx deposit-from-evm.ts
```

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
| `PRIVATE_KEY` | Fuel examples | Fuel wallet private key (hex) |
| `EVM_PRIVATE_KEY` | EVM examples | EVM wallet private key (hex) |
| `TRADE_ACCOUNT_ID` | Deposit examples | Your o2 trading account ID (bytes32) |
| `EVM_RECIPIENT` | `withdraw-to-evm` | Destination EVM address for cross-chain withdrawals |

## Contract Addresses

| Contract | Address | Explorer |
|----------|---------|----------|
| Messenger (Base) | `0x2B1c1E133F832EFB1e168dE6102304B03C4ba653` | [Basescan](https://basescan.org/address/0x2B1c1E133F832EFB1e168dE6102304B03C4ba653#code) |
| Messenger (Ethereum) | `0x2B1c1E133F832EFB1e168dE6102304B03C4ba653` | [Etherscan](https://etherscan.io/address/0x2B1c1E133F832EFB1e168dE6102304B03C4ba653#code) |
| AssetRegistry (Fuel) | `0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19` | — |

See the [Network Identifiers](https://docs.o2.exchange/network-identifiers) page for all contract addresses and asset IDs.

## Key Concepts

- **Trading accounts are contracts** (not EOAs). When depositing from EVM, set `recipientIsContract = true`. When wrapping on Fuel, use a `ContractId` identity for the recipient.
- **UW assets** use 9 decimal places. Canonical USDC/USDT use 6. The AssetRegistry converts automatically during wrap/unwrap.
- **Withdrawals to EVM** are relayed by the Fast Bridge multi-sig. Tokens typically arrive within minutes. A gas fee is deducted automatically by the contract.

## Resources

- [o2 Documentation](https://docs.o2.exchange)
- [Fast Bridge](https://docs.o2.exchange/fast-bridge)
- [Network Identifiers](https://docs.o2.exchange/network-identifiers)
- [O2 SDKs](https://github.com/o2-exchange/sdks)

## License

MIT
