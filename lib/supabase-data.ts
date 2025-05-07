import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../database.types';

class SupabaseData {
  private supabase: SupabaseClient<Database>;
  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async getSensitiveWalletInfo(walletId: string) {
    const { data, error } = await this.supabase
      .from('multi_sig_wallets')
      .select(
        'name, wallet_descriptor, m, n, user_signers( public_keys ( xpub, device, label )), server_signers_limited ( xpub ), addresses ( address, change, address_index )'
      )
      .eq('id', walletId)
      .eq('addresses.change', false)
      .eq('addresses.address_index', 0)
      .single();

    if (error) {
      console.error('Error fetching sensitive wallet info:', error);
      throw error;
    }

    return data;
  }

  async getWalletInfo(walletId: string) {
    const { data, error } = await this.supabase
      .from('multi_sig_wallets')
      .select('name, m, n, user_signers( public_keys ( device, label ))')
      .eq('id', walletId)
      .single();

    if (error) {
      console.error('Error fetching wallet info:', error);
      throw error;
    }

    return data;
  }

  async getUserWallets() {
    const { data, error } = await this.supabase
      .from('multi_sig_wallets')
      .select(
        'id, name, wallet_descriptor, m, n, server_signers, created_at, updated_at, user_signers ( public_keys ( device, label ) )'
      );

    if (error) {
      console.error('Error fetching user wallets:', error);
      throw error;
    }

    return data;
  }

  async getWalletBalance(walletId: string) {
    const { data, error } = await this.supabase
      .from('btc_wallet_balance')
      .select('*')
      .eq('wallet_id', walletId)
      .single();

    if (error) {
      console.error('Error fetching wallet balance:', error);
      throw error;
    }

    return data;
  }

  async getLastWalletActivity(walletId: string) {
    const { data, error } = await this.supabase
      .rpc('get_tx_history', {
        _wallet_id: walletId,
      })
      .select('created_at')
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error('Error fetching last wallet activity:', error);
      throw error;
    }

    if (data.length > 0) {
      return data[0].created_at;
    }

    return null;
  }

  async getWalletTransactions(walletId: string) {
    const { data, error } = await this.supabase.rpc('get_tx_history', {
      _wallet_id: walletId,
    });

    if (error) {
      console.error('Error fetching wallet transactions:', error);
      throw error;
    }

    return data;
  }

  async getFirstReceiveWalletAddress(walletId: string) {
    const { data, error } = await this.supabase
      .from('addresses')
      .select('address, address_index, change')
      .eq('wallet_id', walletId)
      .eq('handed_out', true)
      .eq('change', false)
      .eq('is_used', false)
      .order('address_index', { ascending: false })
      .limit(1);

    if (error) {
      console.error('Error fetching first receive wallet address:', error);
      throw error;
    }

    return data;
  }

  async getUnsignedTransaction(transactionId: string) {
    const { data, error } = await this.supabase
      .from('unsigned_transactions')
      .select(
        'id, created_at, is_complete, is_signing, is_broadcasted, signatures_count, multi_sig_wallets ( m, n )'
      )
      .eq('id', transactionId)
      .single();

    if (error) {
      console.error('Error fetching unsigned transaction:', error);
      throw error;
    }

    return data;
  }

  async getUnsignedPsbt(transactionId: string) {
    const { data, error } = await this.supabase
      .from('unsigned_transactions')
      .select('id, psbts ( created_at, psbt_base64, public_key_id )')
      .eq('id', transactionId)
      .is('psbts.public_key_id', null)
      // .order('created_at', { ascending: false })
      // .limit(1)
      .single();

    if (error) {
      console.error('Error fetching unsigned transaction:', error);
      throw error;
    }

    let lastPsbt = data.psbts.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];

    return lastPsbt;
  }

  async getUnsignedTransactionDetails(transactionId: string) {
    const { data, error } = await this.supabase
      .from('unsigned_transactions')
      .select(
        'id, wallet_id, created_at, is_complete, is_signing, is_broadcasted, is_cancelled, signatures_count, fee_base_currency_amount, fee_per_byte, total_spent, unsigned_transaction_outputs ( amount, recipient_addresses ( address, label ) ), multi_sig_wallets ( user_signers ( public_keys ( id, device, label ) ) )'
      )
      .eq('id', transactionId)
      .single();

    if (error) {
      console.error('Error fetching unsigned transaction details:', error);
      throw error;
    }

    return data;
  }

  async getTransactionSigners(transactionId: string) {
    const { data, error } = await this.supabase
      .from('unsigned_transactions')
      .select(
        'signatures_count, psbts( public_keys ( id, device, label ), created_at ), multi_sig_wallets ( user_signers ( public_keys ( id, device, label ) ) )'
      )
      .eq('id', transactionId)
      .single();

    if (error) {
      console.error('Error fetching transaction signers:', error);
      throw error;
    }

    return data;
  }
}

export default SupabaseData;
