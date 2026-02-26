/**
 * Withdraw UW assets from your o2 trading account to your Fuel wallet,
 * then optionally unwrap them back to canonical assets.
 *
 * Uses the same signing approach as the o2-arbitrage-bot: builds the
 * withdraw signing bytes with fuels SDK coders and signs via the Fuel
 * wallet's personalSign, then POSTs directly to the o2 API.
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
} from 'fuels';
import { toUtf8Bytes } from 'ethers';
import assetRegistryAbi from '../asset-registry-abi.json';

const PRIVATE_KEY = process.env.PRIVATE_KEY!;
if (!PRIVATE_KEY) throw new Error('PRIVATE_KEY is not set');

const O2_API_URL = 'https://api.o2.app';
const FUEL_RPC = 'https://mainnet.fuel.network/v1/graphql';

const ASSET_REGISTRY_ID = '0x91cfcbef2caad02996cdcb5b897222170e85a91cd2db8f23f07ea7d9ca030c19';
const UW_USDC = '0x6c91bc65f585da1a238f8ec5e410e62616d2b2c8f2cb4701e225deb51240add6';
const CANONICAL_USDC = '0x286c479da40dc953bddc3bb4c453b608bba2e0ac483b077bd475174115395e6b';

async function main() {
  // 1. Set up trading account via O2 SDK
  const client = new O2Client({ network: Network.MAINNET });
  const o2Wallet = O2Client.loadWallet(PRIVATE_KEY);
  console.log('Fuel wallet:', o2Wallet.b256Address);

  const { tradeAccountId } = await client.setupAccount(o2Wallet);
  console.log('Trade account:', tradeAccountId);

  const nonce = await client.getNonce(tradeAccountId);
  console.log('Nonce:', nonce);
  client.close();

  // 2. Connect Fuel wallet for signing
  const provider = new Provider(FUEL_RPC);
  const wallet = Wallet.fromPrivateKey(PRIVATE_KEY, provider);
  const ownerAddress = wallet.address.toB256();
  const chainId = await provider.getChainId();

  // 3. Build withdraw signing bytes (must match the o2 backend's expected layout)
  const funcNameBytes = toUtf8Bytes('withdraw');
  const withdrawAmount = bn('100000000000'); // 100 USDC in UW decimals (9)

  const signingBytes = concat([
    new BigNumberCoder('u64').encode(bn(nonce.toString())),
    new BigNumberCoder('u64').encode(bn(chainId)),
    new BigNumberCoder('u64').encode(bn(funcNameBytes.length)),
    funcNameBytes,
    new BigNumberCoder('u64').encode(bn(0)), // 0 = Address discriminant
    arrayify(ownerAddress),
    new BigNumberCoder('u64').encode(withdrawAmount),
    arrayify(UW_USDC),
  ]);

  // 4. Sign with Fuel wallet's personalSign
  const signature = await wallet.signMessage({
    personalSign: arrayify(signingBytes),
  });

  // 5. Submit withdrawal to o2 API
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
    console.error('Withdrawal failed:', data);
    return;
  }

  console.log('Withdraw tx:', data.tx_id);

  // 6. (Optional) Unwrap UW assets back to canonical
  // After the withdrawal lands, the UW tokens are in your Fuel wallet.
  // Call unwrap_to_canonical_asset to get back canonical USDC (6 decimals).
  const assetRegistry = new Contract(
    ASSET_REGISTRY_ID,
    assetRegistryAbi as unknown as JsonAbi,
    wallet,
  );

  const uwBalance = await wallet.getBalance(UW_USDC);
  console.log('UW USDC balance:', uwBalance.toString());

  if (uwBalance.gt(bn(0))) {
    const recipient = { Address: { bits: ownerAddress } };

    const unwrapResult = await assetRegistry.functions
      .unwrap_to_canonical_asset(CANONICAL_USDC, recipient)
      .callParams({ forward: [uwBalance, UW_USDC] })
      .call();

    const { transactionId } = await unwrapResult.waitForResult();
    console.log('Unwrapped to canonical USDC. Tx:', transactionId);
  }
}

main().catch(console.error);
