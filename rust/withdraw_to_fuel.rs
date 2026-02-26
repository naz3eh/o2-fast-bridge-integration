//! Withdraw UW assets from your o2 trading account to your Fuel wallet
//! using the O2 SDK, then optionally unwrap them back to canonical assets
//! via the AssetRegistry contract.
//!
//! The O2 SDK handles the full flow: account setup, session creation, and withdrawal.
//!
//! Step 1: Use the O2 SDK's client.withdraw() -- gas-free, sponsored by o2.
//! Step 2 (optional): Call AssetRegistry.unwrap_to_canonical_asset() to convert
//!         UW assets back to canonical (e.g. for use with other Fuel DeFi protocols).
//!
//! NOTE: The o2-sdk Rust crate is not yet published. The full flow below
//! shows the expected API. For now, use the TypeScript SDK or call the
//! o2 REST API directly.

use fuels::prelude::*;
use fuels::types::{AssetId, Bits256, Identity};

const ASSET_REGISTRY_ID: &str =
    "0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19";
const UW_USDC: &str =
    "0x6c91bc65f585da1a238f8ec5e410e62616d2b2c8f2cb4701e225deb51240add6";
const CANONICAL_USDC: &str =
    "0x286c479da40dc953bddc3bb4c453b608bba2e0ac483b077bd475174115395e6b";

// When the o2-sdk crate is published, add it to Cargo.toml and use:
//
//   use o2_sdk::{crypto, Network, O2Client};
//
//   // 1. Initialize client and set up trading account
//   let mut client = O2Client::new(Network::Mainnet);
//   let wallet = client.load_wallet(&private_key)?;
//   let account = client.setup_account(&wallet).await?;
//   let trade_account_id = account.trade_account_id.unwrap();
//   println!("Trade account: {trade_account_id}");
//
//   // 2. Withdraw from trading account to Fuel wallet (no session needed)
//   let result = client
//       .withdraw(&wallet, UW_USDC, "100000000000", None)
//       .await?;
//   println!("Withdraw tx: {}", result.tx_id.unwrap_or_default());

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let private_key = std::env::var("PRIVATE_KEY").expect("PRIVATE_KEY required");

    println!("Step 1-3: Account setup, session, and withdraw via O2 SDK");
    println!("(See comments above for the full expected API)");

    // Step 4 (optional): Unwrap UW assets to canonical
    // Load the AssetRegistry contract instance via abigen! with the downloaded ABI.
    //
    // let provider = Provider::connect("https://mainnet.fuel.network/v1/graphql").await?;
    // let wallet = WalletUnlocked::new_from_private_key(private_key.parse()?, Some(provider));
    // let registry = AssetRegistry::new(ASSET_REGISTRY_ID.parse()?, wallet.clone());
    //
    // let recipient = Identity::Address(wallet.address().into());
    // let uw_usdc: AssetId = UW_USDC.parse()?;
    // let canonical_usdc = Bits256::from_hex_str(CANONICAL_USDC)?;
    //
    // let call = registry
    //     .methods()
    //     .unwrap_to_canonical_asset(canonical_usdc, recipient)
    //     .with_variable_output_policy(VariableOutputPolicy::Exactly(1))
    //     .call_params(CallParameters::new(100_000_000_000, uw_usdc, 1_000_000))?
    //     .call()
    //     .await?;
    //
    // println!("Unwrapped. Tx: {:?}", call.tx_id);

    println!("See comments for the full unwrap pattern -- load the ABI via abigen! to compile.");

    Ok(())
}
