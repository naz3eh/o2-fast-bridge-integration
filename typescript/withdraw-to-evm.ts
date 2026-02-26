/**
 * Withdraw UW assets from your o2 trading account, then bridge them
 * to an EVM chain (Base / Ethereum) via the Fast Bridge.
 *
 * Flow:
 *   1. Withdraw from trading account to Fuel wallet (o2 API)
 *   2. Call AssetRegistry.withdraw_via_fast_bridge() to burn UW tokens
 *      and initiate the cross-chain transfer
 *
 * The relayers collect multi-sig approvals and release tokens on the
 * destination EVM chain (typically within minutes).
 * A gas fee is deducted automatically by the AssetRegistry contract.
 */

import 'dotenv/config';
import { O2Client, Network } from '@o2exchange/sdk';
import {
  Provider,
  Wallet,
  bn,
  BigNumberCoder,
  concat,
  arrayify,
  Contract,
  JsonAbi,
  sha256,
  toUtf8Bytes as fuelToUtf8Bytes,
  getMintedAssetId,
  TransactionStatus,
} from 'fuels';
import { toUtf8Bytes, zeroPadValue } from 'ethers';
import assetRegistryAbi from '../asset-registry-abi.json';

const PRIVATE_KEY = process.env.PRIVATE_KEY!;
if (!PRIVATE_KEY) throw new Error('PRIVATE_KEY is not set');

const EVM_RECIPIENT = process.env.EVM_RECIPIENT!;
if (!EVM_RECIPIENT) throw new Error('EVM_RECIPIENT is not set (your EVM address, 0x...)');

const O2_API_URL = 'https://api.o2.app';
const FUEL_RPC = 'https://mainnet.fuel.network/v1/graphql';

const ASSET_REGISTRY_ID = '0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19';
const UW_USDC = '0x6c91bc65f585da1a238f8ec5e410e62616d2b2c8f2cb4701e225deb51240add6';

async function main() {
  // ── Step 1: Withdraw from trading account to Fuel wallet ─────────

  const client = new O2Client({ network: Network.MAINNET });
  const o2Wallet = O2Client.loadWallet(PRIVATE_KEY);
  console.log('Fuel wallet:', o2Wallet.b256Address);

  const { tradeAccountId } = await client.setupAccount(o2Wallet);
  console.log('Trade account:', tradeAccountId);

  const nonce = await client.getNonce(tradeAccountId);
  client.close();

  const provider = new Provider(FUEL_RPC);
  const wallet = Wallet.fromPrivateKey(PRIVATE_KEY, provider);
  const ownerAddress = wallet.address.toB256();
  const chainId = await provider.getChainId();

  const funcNameBytes = toUtf8Bytes('withdraw');
  const withdrawAmount = bn('100000000000'); // 100 USDC in UW decimals (9)

  const signingBytes = concat([
    new BigNumberCoder('u64').encode(bn(nonce.toString())),
    new BigNumberCoder('u64').encode(bn(chainId)),
    new BigNumberCoder('u64').encode(bn(funcNameBytes.length)),
    funcNameBytes,
    new BigNumberCoder('u64').encode(bn(0)), // 0 = Address
    arrayify(ownerAddress),
    new BigNumberCoder('u64').encode(withdrawAmount),
    arrayify(UW_USDC),
  ]);

  const signature = await wallet.signMessage({
    personalSign: arrayify(signingBytes),
  });

  const response = await fetch(`${O2_API_URL}/v1/accounts/withdraw`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'O2-Owner-Id': ownerAddress,
    },
    body: JSON.stringify({
      trade_account_id: tradeAccountId,
      nonce: nonce.toString(),
      signature: { Secp256k1: signature },
      to: { Address: ownerAddress },
      amount: withdrawAmount.toString(),
      asset_id: UW_USDC,
    }),
  });

  const data = (await response.json()) as { tx_id?: string };

  if (!response.ok) {
    console.error('Withdrawal from trading account failed:', data);
    return;
  }

  console.log('Withdraw to wallet tx:', data.tx_id);

  // Wait for withdrawal to settle on-chain
  await new Promise<void>((r) => setTimeout(r, 5000));

  // ── Step 2: Bridge UW tokens to EVM via Fast Bridge ──────────────

  const assetRegistry = new Contract(
    ASSET_REGISTRY_ID,
    assetRegistryAbi as unknown as JsonAbi,
    wallet,
  );

  // Resolve UW USDC sub_id from the AssetRegistry
  const subId = sha256(fuelToUtf8Bytes('uwUSDC'));

  const uwBalance = await wallet.getBalance(UW_USDC);
  console.log('UW USDC balance:', uwBalance.toString());

  if (uwBalance.lte(bn(0))) {
    console.error('No UW USDC in wallet after withdrawal. Wait and retry.');
    return;
  }

  const DESTINATION_CHAIN = 8453; // Base (use 1 for Ethereum mainnet)
  const recipient = zeroPadValue(EVM_RECIPIENT, 32);

  const bridgeResult = await assetRegistry.functions
    .withdraw_via_fast_bridge(subId, DESTINATION_CHAIN, recipient)
    .callParams({ forward: { assetId: UW_USDC, amount: uwBalance } })
    .call();

  const { transactionId } = await bridgeResult.waitForResult();

  const txResponse = await provider.getTransactionResponse(transactionId);
  const { status } = await txResponse.waitForResult();

  if (status !== TransactionStatus.success) {
    console.error(`Fast Bridge withdrawal failed. tx=${transactionId} status=${status}`);
    return;
  }

  console.log('Fast Bridge withdrawal initiated. Tx:', transactionId);
  console.log(`Tokens will arrive on chain ${DESTINATION_CHAIN} at ${EVM_RECIPIENT}`);
}

main().catch(console.error);
