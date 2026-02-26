//! Deposit ERC-20 tokens or ETH from an EVM chain (Base / Ethereum)
//! into your o2 trading account via the Fast Bridge Messenger contract.
//!
//! The script uses the O2 SDK to set up the trading account from scratch,
//! then deposits from EVM into that account.
//!
//! Trading accounts are contracts (not EOAs), so recipientIsContract = true.
//!
//! Messenger contract (same address on Base and Ethereum):
//!   https://basescan.org/address/0x2B1c1E133F832EFB1e168dE6102304B03C4ba653#code
//!   https://etherscan.io/address/0x2B1c1E133F832EFB1e168dE6102304B03C4ba653#code

use ethers::prelude::*;
use std::sync::Arc;

// When the o2-sdk crate is published, replace the TRADE_ACCOUNT_ID env var
// with dynamic account setup:
//
//   use o2_sdk::{crypto, Network, O2Client};
//
//   let mut client = O2Client::new(Network::Mainnet);
//   let wallet = client.load_wallet(&private_key)?;
//   let account = client.setup_account(&wallet).await?;
//   let trade_account_id = account.trade_account_id.unwrap();
//   println!("Trade account: {trade_account_id}");

abigen!(
    Messenger,
    r#"[
        function deposit(bytes32 to, address token, uint256 value, bool recipientIsContract) external
        function depositETH(bytes32 to, bool recipientIsContract) external payable returns (bool)
    ]"#
);

abigen!(
    ERC20,
    r#"[function approve(address spender, uint256 amount) external returns (bool)]"#
);

const MESSENGER_ADDRESS: &str = "0x2B1c1E133F832EFB1e168dE6102304B03C4ba653";
const USDC_BASE: &str = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

#[tokio::main]
async fn main() -> eyre::Result<()> {
    let private_key = std::env::var("PRIVATE_KEY").expect("PRIVATE_KEY required");
    let evm_private_key = std::env::var("EVM_PRIVATE_KEY").expect("EVM_PRIVATE_KEY required");

    // Step 1: Get trade account ID via O2 SDK (see comment block above)
    // For now, read from env until the crate is published
    let trade_account_id = std::env::var("TRADE_ACCOUNT_ID")
        .expect("TRADE_ACCOUNT_ID required (will be replaced by O2 SDK setup_account())");

    // Step 2: Connect to EVM (Base)
    let provider = Provider::<Http>::try_from("https://mainnet.base.org")?;
    let wallet: LocalWallet = evm_private_key.parse::<LocalWallet>()?.with_chain_id(8453u64);
    let client = Arc::new(SignerMiddleware::new(provider, wallet));

    let messenger_address = MESSENGER_ADDRESS.parse::<Address>()?;
    let messenger = Messenger::new(messenger_address, client.clone());

    let token_address = USDC_BASE.parse::<Address>()?;
    let token = ERC20::new(token_address, client.clone());

    let mut to = [0u8; 32];
    hex::decode_to_slice(trade_account_id.trim_start_matches("0x"), &mut to)?;

    // Step 3: Deposit ERC-20 (USDC)
    let deposit_amount = U256::from(100_000_000u64); // 100 USDC (6 decimals)

    println!("Approving {deposit_amount} for Messenger...");
    token
        .approve(messenger_address, deposit_amount)
        .send()
        .await?
        .await?;

    println!("Depositing ERC-20...");
    let tx = messenger
        .deposit(to, token_address, deposit_amount, true)
        .send()
        .await?
        .await?;
    println!("ERC-20 deposit tx: {tx:?}");

    // Uncomment below to deposit ETH instead:
    // let tx = messenger
    //     .deposit_eth(to, true)
    //     .value(ethers::utils::parse_ether("0.1")?)
    //     .send()
    //     .await?
    //     .await?;
    // println!("ETH deposit tx: {tx:?}");

    Ok(())
}
