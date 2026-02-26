/**
 * Bridge UW assets from your Fuel wallet to an EVM chain (Base / Ethereum)
 * via the AssetRegistry.withdraw_via_fast_bridge() function.
 *
 * Before running this, withdraw funds from your trading account to your
 * Fuel wallet first using client.withdraw() (see withdraw-to-fuel.ts).
 *
 * The relayers collect multi-sig approvals and release the tokens on
 * the destination EVM chain (typically within minutes).
 * A gas fee is deducted automatically by the contract.
 */

import {
  Contract,
  Provider,
  Wallet,
  bn,
  sha256,
  toUtf8Bytes,
  getMintedAssetId,
  TransactionStatus,
} from 'fuels';
import { zeroPadValue } from 'ethers';
import assetRegistryAbi from './asset-registry-abi.json';

const PRIVATE_KEY = process.env.PRIVATE_KEY!;
const EVM_RECIPIENT = process.env.EVM_RECIPIENT!; // your EVM address (0x...)

const ASSET_REGISTRY_ID = '0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19';

async function main() {
  const provider = await Provider.create('https://mainnet.fuel.network/v1/graphql');
  const wallet = Wallet.fromPrivateKey(PRIVATE_KEY, provider);

  console.log('Wallet:', wallet.address.toB256());

  const assetRegistry = new Contract(ASSET_REGISTRY_ID, assetRegistryAbi, wallet);

  // Resolve the UW asset ID from its symbol
  const subId = sha256(toUtf8Bytes('uwUSDC'));
  const { value: minter } = await assetRegistry.functions.get_minter().get();

  if (!minter) {
    console.error('Minter not configured in registry');
    return;
  }

  const uwAssetId = getMintedAssetId(minter.bits, subId);
  console.log('UW USDC asset ID:', uwAssetId);

  // Check balance
  const balance = await wallet.getBalance(uwAssetId);
  console.log('UW USDC balance:', balance.toString());

  const amount = bn(100_000_000_000); // 100 USDC in UW decimals (9)

  if (balance.lt(amount)) {
    console.error(`Insufficient balance. Need ${amount.toString()}, have ${balance.toString()}`);
    return;
  }

  const DESTINATION_CHAIN = 8453; // Base chain ID (use 1 for Ethereum mainnet)
  const recipient = zeroPadValue(EVM_RECIPIENT, 32);

  const result = await assetRegistry.functions
    .withdraw_via_fast_bridge(subId, DESTINATION_CHAIN, recipient)
    .callParams({ forward: { assetId: uwAssetId, amount } })
    .call();

  const { transactionId } = await result.waitForResult();

  const { status } = await provider
    .getTransactionResponse(transactionId)
    .then((response) => response.waitForResult());

  if (status !== TransactionStatus.success) {
    console.error(`Withdrawal failed. tx=${transactionId} status=${status}`);
    return;
  }

  console.log('Fast Bridge withdrawal initiated. Tx:', transactionId);
  console.log(`Tokens will arrive on chain ${DESTINATION_CHAIN} at ${EVM_RECIPIENT}`);
}

main().catch(console.error);
