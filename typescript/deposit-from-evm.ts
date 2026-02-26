/**
 * Deposit ERC-20 tokens or ETH from an EVM chain (Base / Ethereum)
 * into your o2 trading account via the Fast Bridge Messenger contract.
 *
 * Trading accounts are contracts (not EOAs), so recipientIsContract = true.
 *
 * Messenger contract (same address on Base and Ethereum):
 *   https://basescan.org/address/0x2B1c1E133F832EFB1e168dE6102304B03C4ba653#code
 *   https://etherscan.io/address/0x2B1c1E133F832EFB1e168dE6102304B03C4ba653#code
 */

import { ethers } from 'ethers';

const EVM_PRIVATE_KEY = process.env.EVM_PRIVATE_KEY!;
const TRADE_ACCOUNT_ID = process.env.TRADE_ACCOUNT_ID!; // bytes32 Fuel trading account ID

const MESSENGER_ADDRESS = '0x2B1c1E133F832EFB1e168dE6102304B03C4ba653';
const MESSENGER_ABI = [
  'function deposit(bytes32 to, address token, uint256 value, bool recipientIsContract) external',
  'function depositETH(bytes32 to, bool recipientIsContract) external payable returns (bool)',
];

const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

async function depositERC20() {
  const provider = new ethers.JsonRpcProvider('https://mainnet.base.org');
  const signer = new ethers.Wallet(EVM_PRIVATE_KEY, provider);
  const messenger = new ethers.Contract(MESSENGER_ADDRESS, MESSENGER_ABI, signer);

  const depositAmount = ethers.parseUnits('100', 6); // 100 USDC (6 decimals)

  // Approve only the exact deposit amount
  const token = new ethers.Contract(
    USDC_BASE,
    ['function approve(address,uint256) external returns (bool)'],
    signer,
  );
  await (await token.approve(MESSENGER_ADDRESS, depositAmount)).wait();

  const tx = await messenger.deposit(
    TRADE_ACCOUNT_ID,
    USDC_BASE,
    depositAmount,
    true, // recipientIsContract — trading accounts are contracts
  );
  await tx.wait();
  console.log('ERC-20 deposit tx:', tx.hash);
}

async function depositETH() {
  const provider = new ethers.JsonRpcProvider('https://mainnet.base.org');
  const signer = new ethers.Wallet(EVM_PRIVATE_KEY, provider);
  const messenger = new ethers.Contract(MESSENGER_ADDRESS, MESSENGER_ABI, signer);

  const tx = await messenger.depositETH(
    TRADE_ACCOUNT_ID,
    true, // recipientIsContract
    { value: ethers.parseEther('0.1') },
  );
  await tx.wait();
  console.log('ETH deposit tx:', tx.hash);
}

// Run one of:
depositERC20().catch(console.error);
// depositETH().catch(console.error);
