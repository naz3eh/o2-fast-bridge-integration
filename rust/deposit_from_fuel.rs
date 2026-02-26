//! Wrap canonical Fuel assets into Universal Wrapped (UW) assets
//! and deposit them into your o2 trading account via the AssetRegistry contract.
//!
//! Use this when you already hold canonical assets on Fuel (e.g. from the canonical bridge).
//!
//! USDC/USDT: 6 canonical decimals -> 9 UW decimals (the contract converts automatically).
//! Forward the amount in canonical decimals.
//!
//! AssetRegistry ABI:
//!   https://github.com/o2-exchange/contracts/blob/main/mainnet/asset-registry-abi.json

use fuels::prelude::*;
use fuels::types::{AssetId, ContractId, Identity};

const ASSET_REGISTRY_ID: &str =
    "0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19";
const CANONICAL_USDC: &str =
    "0x286c479da40dc953bddc3bb4c453b608bba2e0ac483b077bd475174115395e6b";

// Load your AssetRegistry ABI via abigen! or from JSON at runtime.
// For this example we use the abigen! approach with the ABI JSON file:
// abigen!(Contract(name = "AssetRegistry", abi = "path/to/asset-registry-abi.json"));

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let private_key = std::env::var("PRIVATE_KEY").expect("PRIVATE_KEY required");
    let trade_account_id = std::env::var("TRADE_ACCOUNT_ID").expect("TRADE_ACCOUNT_ID required");

    let provider = Provider::connect("https://mainnet.fuel.network/v1/graphql").await?;
    let wallet = WalletUnlocked::new_from_private_key(
        private_key.parse()?,
        Some(provider.clone()),
    );

    println!("Wallet: {}", wallet.address().to_string());

    let registry_id: ContractId = ASSET_REGISTRY_ID.parse()?;
    let canonical_usdc: AssetId = CANONICAL_USDC.parse()?;

    // Trading account is a contract (AAA) — use ContractId identity
    let trade_account: ContractId = trade_account_id.parse()?;
    let recipient = Identity::ContractId(trade_account);

    let amount = 100_000_000u64; // 100 USDC in canonical decimals (6)

    // Check balance
    let balance = wallet.get_asset_balance(&canonical_usdc).await?;
    println!("Canonical USDC balance: {balance}");

    if balance < amount {
        eprintln!("Insufficient balance. Need {amount}, have {balance}");
        return Ok(());
    }

    // Load the AssetRegistry contract instance.
    // In production, use abigen! with the downloaded ABI JSON.
    // Here we show the contract call pattern:
    //
    // let registry = AssetRegistry::new(registry_id, wallet.clone());
    // let call = registry
    //     .methods()
    //     .wrap_canonical_asset(recipient)
    //     .call_params(CallParameters::new(amount, canonical_usdc, 1_000_000))?
    //     .call()
    //     .await?;
    //
    // println!("Wrapped & deposited. Tx: {:?}", call.tx_id);

    println!("Contract call pattern shown above — load the ABI via abigen! to compile.");
    println!("Registry: {registry_id}");
    println!("Recipient: {recipient:?}");
    println!("Amount: {amount} (canonical decimals)");

    Ok(())
}
