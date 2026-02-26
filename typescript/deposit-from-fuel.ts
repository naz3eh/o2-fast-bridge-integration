/**
 * Wrap canonical Fuel assets into Universal Wrapped (UW) assets
 * and deposit them into your o2 trading account via the AssetRegistry contract.
 *
 * Use this when you already hold canonical assets on Fuel (e.g. from the canonical bridge).
 *
 * USDC/USDT: 6 canonical decimals -> 9 UW decimals (the contract converts automatically).
 * Forward the amount in canonical decimals.
 */

import 'dotenv/config';
import { O2Client, Network } from '@o2exchange/sdk';
import { Contract, Provider, Wallet, bn, TransactionStatus, JsonAbi } from 'fuels';
import assetRegistryAbi from '../asset-registry-abi.json';

const PRIVATE_KEY = process.env.PRIVATE_KEY!;
if (!PRIVATE_KEY) throw new Error('PRIVATE_KEY is not set');

const FUEL_RPC = 'https://mainnet.fuel.network/v1/graphql';
const ASSET_REGISTRY_ID = '0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19';
const CANONICAL_USDC = '0x286c479da40dc953bddc3bb4c453b608bba2e0ac483b077bd475174115395e6b';

async function main() {
  // 1. Initialize O2 client and set up trading account
  const client = new O2Client({ network: Network.MAINNET });
  const o2Wallet = O2Client.loadWallet(PRIVATE_KEY);
  console.log('Fuel wallet:', o2Wallet.b256Address);

  const { tradeAccountId } = await client.setupAccount(o2Wallet);
  console.log('Trade account:', tradeAccountId);
  client.close();

  // 2. Connect to Fuel and load AssetRegistry
  const provider = new Provider(FUEL_RPC);
  const wallet = Wallet.fromPrivateKey(PRIVATE_KEY, provider);
  const assetRegistry = new Contract(
    ASSET_REGISTRY_ID,
    assetRegistryAbi as unknown as JsonAbi,
    wallet,
  );

  // Trading account is a contract (AAA) — use ContractId identity
  const recipient = { ContractId: { bits: tradeAccountId } };

  const amount = bn(100_000_000); // 100 USDC in canonical decimals (6)

  // 3. Check balance
  const balance = await wallet.getBalance(CANONICAL_USDC);
  console.log('Canonical USDC balance:', balance.toString());

  if (balance.lt(amount)) {
    console.error(`Insufficient balance. Need ${amount.toString()}, have ${balance.toString()}`);
    return;
  }

  // 4. Wrap canonical asset into UW and deposit to trading account
  const result = await assetRegistry.functions
    .wrap_canonical_asset(recipient)
    .callParams({ forward: { assetId: CANONICAL_USDC, amount } })
    .call();

  const { transactionId } = await result.waitForResult();

  const txResponse = await provider.getTransactionResponse(transactionId);
  const { status } = await txResponse.waitForResult();

  if (status !== TransactionStatus.success) {
    console.error(`Wrap failed. tx=${transactionId} status=${status}`);
    return;
  }

  console.log('Wrapped & deposited. Tx:', transactionId);
}

main().catch(console.error);
