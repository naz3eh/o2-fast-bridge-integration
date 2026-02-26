/**
 * Withdraw UW assets from your o2 trading account to your Fuel wallet,
 * then optionally unwrap them back to canonical assets.
 *
 * Step 1: Use the O2 SDK's client.withdraw() — gas-free, sponsored by o2.
 * Step 2 (optional): Call AssetRegistry.unwrap_to_canonical_asset() to convert
 *         UW assets back to canonical (e.g. for use with other Fuel DeFi protocols).
 */

import { O2Client, Network } from '@o2exchange/sdk';
import { Contract, Provider, Wallet, bn, TransactionStatus } from 'fuels';
import assetRegistryAbi from './asset-registry-abi.json';

const PRIVATE_KEY = process.env.PRIVATE_KEY!;

const ASSET_REGISTRY_ID = '0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19';
const UW_USDC = '0x6c91bc65f585da1a238f8ec5e410e62616d2b2c8f2cb4701e225deb51240add6';
const CANONICAL_USDC = '0x286c479da40dc953bddc3bb4c453b608bba2e0ac483b077bd475174115395e6b';

async function main() {
  // Step 1: Withdraw from trading account to Fuel wallet via SDK
  const client = new O2Client({ network: Network.MAINNET });
  const wallet = O2Client.loadWallet(PRIVATE_KEY);

  const { tradeAccountId } = await client.setupAccount(wallet);
  console.log('Trade account:', tradeAccountId);

  await client.createSession(wallet, ['USDC/FUEL'], 30);

  const result = await client.withdraw(wallet, 'USDC', '100.0');
  console.log('Withdraw tx:', result.tx_id);

  client.close();

  // Step 2 (optional): Unwrap UW assets to canonical
  const provider = await Provider.create('https://mainnet.fuel.network/v1/graphql');
  const fuelWallet = Wallet.fromPrivateKey(PRIVATE_KEY, provider);
  const assetRegistry = new Contract(ASSET_REGISTRY_ID, assetRegistryAbi, fuelWallet);

  const recipient = { Address: { bits: fuelWallet.address.toB256() } };

  const unwrapResult = await assetRegistry.functions
    .unwrap_to_canonical_asset(CANONICAL_USDC, recipient)
    .txParams({ variableOutputs: 1 })
    .callParams({ forward: { assetId: UW_USDC, amount: bn(100_000_000_000) } }) // 100 USDC in UW decimals (9)
    .call();

  const { transactionId } = await unwrapResult.waitForResult();

  const { status } = await provider
    .getTransactionResponse(transactionId)
    .then((response) => response.waitForResult());

  if (status !== TransactionStatus.success) {
    console.error(`Unwrap failed. tx=${transactionId} status=${status}`);
    return;
  }

  console.log('Unwrapped. Tx:', transactionId);
}

main().catch(console.error);
