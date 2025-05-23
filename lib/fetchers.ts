// Reusable fetchers that use supabase in the background to return ready types

import { createClient } from '@/utils/supabase/client';
import SupabaseData from '@/lib/supabase-data';
import { satsToCurrency } from '@/lib/utils';
import { TransactionData, SignerStatus, TransactionStatus } from '@/lib/types';

const supabase = createClient();
const supabaseData = new SupabaseData(supabase);

/**
 * Fetches the unsigned transaction data from the database
 * @param transactionId - The id of the transaction
 * @param walletId - The id of the wallet
 * @returns The unsigned transaction data
 */
export const fetchUnsignedTransactionData = async (transactionId: string, walletId: string) => {
    const transactionData = await supabaseData.getUnsignedTransactionDetails(transactionId);

    const recipients = await Promise.all(transactionData.unsigned_transaction_outputs.map(async output => ({
      address: output.recipient_addresses?.address || '',
      amount: await satsToCurrency(output.amount, 'BTC'),
      label: output.recipient_addresses?.label || '',
    })));

    const signers = transactionData.multi_sig_wallets.user_signers.map(signer => ({
      signer: signer.public_keys.label || signer.public_keys.device,
      status: 'pending' as SignerStatus,
    }));

    let status: TransactionStatus = transactionData.is_complete ? 'signed' : 'pending';
    if (transactionData.is_broadcasted) {
      status = 'broadcast';
    }

    if (transactionData.is_cancelled) {
      status = 'cancelled';
    }

    if (transactionData.transactions && transactionData.transactions.confirmed) {
      status = 'confirmed';
    }

    const amount = recipients.reduce((acc, recipient) => acc + recipient.amount, 0);
    const fee = await satsToCurrency(transactionData.fee_base_currency_amount, 'BTC');

    const d = {
      id: transactionId,
      walletId: walletId,
      status: status,
      amount: amount,
      fee: fee,
      recipients: recipients,
      signatures: signers,
      psbt: transactionData.psbt_base64,
      createdAt: transactionData.created_at,
      txid: transactionData.transactions?.transaction_id ?? null,
      signaturesCount: transactionData.signatures_count,
    } as TransactionData;

    return d;
};