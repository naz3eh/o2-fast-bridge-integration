//! Bridge UW assets from your Fuel wallet to an EVM chain (Base / Ethereum)
//! via the AssetRegistry.withdraw_via_fast_bridge() function.
//!
//! Before running this, withdraw funds from your trading account to your
//! Fuel wallet first using client.withdraw() (see withdraw_to_fuel.rs).
//!
//! The relayers collect multi-sig approvals and release the tokens on
//! the destination EVM chain (typically within minutes).
//! A gas fee is deducted automatically by the contract.

use fuels::prelude::*;
use fuels::crypto::sha256;
use fuels::types::Bits256;

const ASSET_REGISTRY_ID: &str =
    "0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19";

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let private_key = std::env::var("PRIVATE_KEY").expect("PRIVATE_KEY required");
    let evm_recipient = std::env::var("EVM_RECIPIENT").expect("EVM_RECIPIENT required (0x...)");

    let provider = Provider::connect("https://mainnet.fuel.network/v1/graphql").await?;
    let wallet = WalletUnlocked::new_from_private_key(
        private_key.parse()?,
        Some(provider.clone()),
    );

    println!("Wallet: {}", wallet.address().to_string());

    // Resolve the UW asset ID from its symbol
    let sub_id = Bits256(sha256("uwUSDC".as_bytes()));

    // Load the AssetRegistry contract instance via abigen! with the downloaded ABI.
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
    // // Zero-pad EVM address to 32 bytes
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

    println!("Contract call pattern shown above — load the ABI via abigen! to compile.");
    println!("sub_id: {sub_id:?}");
    println!("EVM recipient: {evm_recipient}");

    Ok(())
}
