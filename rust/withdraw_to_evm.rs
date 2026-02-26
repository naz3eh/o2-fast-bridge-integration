//! Bridge UW assets from your Fuel wallet to an EVM chain (Base / Ethereum)
//! via the AssetRegistry.withdraw_via_fast_bridge() function.
//!
//! Full flow using the O2 SDK:
//!   1. O2 SDK: setup_account → withdraw to Fuel wallet (owner-signed, gas-free)
//!   2. fuels-rs: call AssetRegistry.withdraw_via_fast_bridge()
//!
//! The relayers collect multi-sig approvals and release the tokens on
//! the destination EVM chain (typically within minutes).
//! A gas fee is deducted automatically by the contract.
//!
//! NOTE: The o2-sdk Rust crate is not yet published. Step 1 shows the
//! expected API in comments. For now, use the TypeScript SDK for the
//! withdraw step, then run this script for the Fast Bridge part.

use fuels::prelude::*;
use fuels::crypto::sha256;
use fuels::types::Bits256;

const ASSET_REGISTRY_ID: &str =
    "0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19";

// Step 1: Set up trading account and withdraw to Fuel wallet via O2 SDK.
// When the o2-sdk crate is published:
//
//   use o2_sdk::{crypto, Network, O2Client};
//
//   let mut client = O2Client::new(Network::Mainnet);
//   let wallet = client.load_wallet(&private_key)?;
//   let account = client.setup_account(&wallet).await?;
//   println!("Trade account: {}", account.trade_account_id.unwrap());
//
//   // Withdraw to Fuel wallet (no session needed)
//   let result = client
//       .withdraw(&wallet, uw_usdc_id, "100000000000", None)
//       .await?;
//   println!("Withdraw to Fuel wallet tx: {}", result.tx_id.unwrap_or_default());

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let private_key = std::env::var("PRIVATE_KEY").expect("PRIVATE_KEY required");
    let evm_recipient = std::env::var("EVM_RECIPIENT").expect("EVM_RECIPIENT required (0x...)");

    println!("Step 1: Withdraw from trading account to Fuel wallet via O2 SDK");
    println!("(See comments above for the expected API)");

    // Step 2: Connect to Fuel and bridge to EVM
    let provider = Provider::connect("https://mainnet.fuel.network/v1/graphql").await?;
    let wallet = WalletUnlocked::new_from_private_key(
        private_key.parse()?,
        Some(provider.clone()),
    );

    println!("Wallet: {}", wallet.address().to_string());

    // Resolve the UW asset ID from its symbol
    let sub_id = Bits256(sha256("uwUSDC".as_bytes()));

    // Step 3: Call withdraw_via_fast_bridge
    // Uncomment when you have the ABI loaded via abigen!:
    //
    // let registry = AssetRegistry::new(ASSET_REGISTRY_ID.parse()?, wallet.clone());
    //
    // let minter = registry.methods().get_minter().simulate().await?.value;
    // let uw_asset_id = Contract::asset_id_from_sub_id(&minter.unwrap(), &sub_id);
    //
    // let balance = wallet.get_asset_balance(&uw_asset_id).await?;
    // println!("UW USDC balance: {balance}");
    //
    // let amount = 100_000_000_000u64; // 100 USDC in UW decimals (9)
    //
    // let destination_chain: u32 = 8453; // Base (use 1 for Ethereum mainnet)
    //
    // let mut recipient_bytes = [0u8; 32];
    // let addr = hex::decode(evm_recipient.trim_start_matches("0x"))?;
    // recipient_bytes[32 - addr.len()..].copy_from_slice(&addr);
    // let recipient = Bits256(recipient_bytes);
    //
    // let call = registry
    //     .methods()
    //     .withdraw_via_fast_bridge(sub_id, destination_chain, recipient)
    //     .call_params(CallParameters::new(amount, uw_asset_id, 1_000_000))?
    //     .call()
    //     .await?;
    //
    // println!("Fast Bridge withdrawal initiated. Tx: {:?}", call.tx_id);
    // println!("Tokens will arrive on chain {destination_chain} at {evm_recipient}");

    println!("Contract call pattern shown above -- load the ABI via abigen! to compile.");
    println!("sub_id: {sub_id:?}");
    println!("EVM recipient: {evm_recipient}");

    Ok(())
}
