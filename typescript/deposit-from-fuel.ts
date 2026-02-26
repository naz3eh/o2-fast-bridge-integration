/**
 * Wrap canonical Fuel assets into Universal Wrapped (UW) assets
 * and deposit them into your o2 trading account via the AssetRegistry contract.
 *
 * Use this when you already hold canonical assets on Fuel (e.g. from the canonical bridge).
 *
 * USDC/USDT: 6 canonical decimals -> 9 UW decimals (the contract converts automatically).
 * Forward the amount in canonical decimals.
 *
 * AssetRegistry ABI:
 *   https://github.com/o2-exchange/contracts/blob/main/mainnet/asset-registry-abi.json
 */

import { Contract, Provider, Wallet, bn, TransactionStatus } from 'fuels';
import assetRegistryAbi from './asset-registry-abi.json';

const PRIVATE_KEY = process.env.PRIVATE_KEY!;
const TRADE_ACCOUNT_ID = process.env.TRADE_ACCOUNT_ID!; // your trading account contract ID

const ASSET_REGISTRY_ID = '0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19';
const CANONICAL_USDC = '0x286c479da40dc953bddc3bb4c453b608bba2e0ac483b077bd475174115395e6b';

async function main() {
  const provider = await Provider.create('https://mainnet.fuel.network/v1/graphql');
  const wallet = Wallet.fromPrivateKey(PRIVATE_KEY, provider);

  console.log('Wallet:', wallet.address.toB256());

  const assetRegistry = new Contract(ASSET_REGISTRY_ID, assetRegistryAbi, wallet);

  // Trading account is a contract (AAA) — use ContractId identity
  const recipient = { ContractId: { bits: TRADE_ACCOUNT_ID } };

  const amount = bn(100_000_000); // 100 USDC in canonical decimals (6)

  // Check balance first
  const balance = await wallet.getBalance(CANONICAL_USDC);
  console.log('Canonical USDC balance:', balance.toString());

  if (balance.lt(amount)) {
    console.error(`Insufficient balance. Need ${amount.toString()}, have ${balance.toString()}`);
    return;
  }

  const result = await assetRegistry.functions
    .wrap_canonical_asset(recipient)
    .callParams({ forward: { assetId: CANONICAL_USDC, amount } })
    .call();

  const { transactionId } = await result.waitForResult();

  const { status } = await provider
    .getTransactionResponse(transactionId)
    .then((response) => response.waitForResult());

  if (status !== TransactionStatus.success) {
    console.error(`Wrap failed. tx=${transactionId} status=${status}`);
    return;
  }

  console.log('Wrapped & deposited. Tx:', transactionId);
}

main().catch(console.error);
