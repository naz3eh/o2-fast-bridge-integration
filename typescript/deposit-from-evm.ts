/**
 * Deposit ERC-20 tokens or ETH from an EVM chain (Base / Ethereum)
 * into your o2 trading account via the Fast Bridge Messenger contract.
 *
 * The script uses the O2 SDK to set up the trading account from scratch,
 * then deposits from EVM into that account.
 *
 * Trading accounts are contracts (not EOAs), so recipientIsContract = true.
 *
 * Messenger contract (same address on Base and Ethereum):
 *   https://basescan.org/address/0x2B1c1E133F832EFB1e168dE6102304B03C4ba653#code
 *   https://etherscan.io/address/0x2B1c1E133F832EFB1e168dE6102304B03C4ba653#code
 */

import 'dotenv/config';
import { O2Client, Network } from '@o2exchange/sdk';
import { ethers } from 'ethers';

const PRIVATE_KEY = process.env.PRIVATE_KEY!;
if (!PRIVATE_KEY) throw new Error('PRIVATE_KEY is not set');

const EVM_PRIVATE_KEY = process.env.EVM_PRIVATE_KEY!;
if (!EVM_PRIVATE_KEY) throw new Error('EVM_PRIVATE_KEY is not set');

const MESSENGER_ADDRESS = '0x2B1c1E133F832EFB1e168dE6102304B03C4ba653';
const MESSENGER_ABI = [
  'function deposit(bytes32 to, address token, uint256 value, bool recipientIsContract) external',
  'function depositETH(bytes32 to, bool recipientIsContract) external payable returns (bool)',
];

const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

async function main() {
  // 1. Initialize O2 client and set up trading account
  const client = new O2Client({ network: Network.MAINNET });
  const wallet = O2Client.loadWallet(PRIVATE_KEY);
  console.log('Fuel wallet:', wallet.b256Address);

  const { tradeAccountId } = await client.setupAccount(wallet);
  console.log('Trade account:', tradeAccountId);
  client.close();

  // 2. Connect to EVM (Base)
  const provider = new ethers.JsonRpcProvider('https://mainnet.base.org');
  const signer = new ethers.Wallet(EVM_PRIVATE_KEY, provider);
  const messenger = new ethers.Contract(MESSENGER_ADDRESS, MESSENGER_ABI, signer);

  // 3. Deposit ERC-20 (USDC)
  const depositAmount = ethers.parseUnits('100', 6); // 100 USDC (6 decimals)

  const token = new ethers.Contract(
    USDC_BASE,
    ['function approve(address,uint256) external returns (bool)'],
    signer,
  );
  await (await token.approve(MESSENGER_ADDRESS, depositAmount)).wait();
  console.log('Approved', depositAmount.toString(), 'for Messenger');

  const tx = await messenger.deposit(
    tradeAccountId,
    USDC_BASE,
    depositAmount,
    true, // recipientIsContract — trading accounts are contracts
  );
  await tx.wait();
  console.log('ERC-20 deposit tx:', tx.hash);
}

async function depositETH() {
  const client = new O2Client({ network: Network.MAINNET });
  const wallet = O2Client.loadWallet(PRIVATE_KEY);
  const { tradeAccountId } = await client.setupAccount(wallet);
  client.close();

  const provider = new ethers.JsonRpcProvider('https://mainnet.base.org');
  const signer = new ethers.Wallet(EVM_PRIVATE_KEY, provider);
  const messenger = new ethers.Contract(MESSENGER_ADDRESS, MESSENGER_ABI, signer);

  const tx = await messenger.depositETH(
    tradeAccountId,
    true, // recipientIsContract
    { value: ethers.parseEther('0.1') },
  );
  await tx.wait();
  console.log('ETH deposit tx:', tx.hash);
}

// Run one of:
main().catch(console.error);
// depositETH().catch(console.error);
