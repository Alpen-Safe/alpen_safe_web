import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../database.types';
import { HardwareWalletPolicy } from '@/lib/hwi/interface';

class SupabaseData {
  private supabase: SupabaseClient<Database>;
  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async getSensitiveWalletInfo(walletId: string) {
    const { data, error } = await this.supabase
      .from('multi_sig_wallets')
      .select(
        'name, wallet_descriptor, m, n, user_signers( public_keys ( xpub, device, label, account_node_derivation_path, master_fingerprint )), server_signers_limited ( xpub ), addresses ( address, change, address_index )'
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

  async getLedgerPolicy(walletId: string, masterFingerprint: string) {
    const { data, error } = await this.supabase
      .from('ledger_policies')
      .select('*')
      .eq('wallet_id', walletId)
      .eq('master_fingerprint', masterFingerprint);

    if (error) {
      console.error('Error fetching ledger policy:', error);
      throw error;
    }

    return data;
  }

  async getHarwareWalletPolicy(walletId: string) : Promise<HardwareWalletPolicy> {
    const sensitiveWalletInfo = await this.getSensitiveWalletInfo(walletId);

    const { user_signers, server_signers_limited, wallet_descriptor, name } = sensitiveWalletInfo;

    const publicKeys : string[] = [];
    for (const signer of server_signers_limited) {
      const { xpub } = signer;
      // the path is irrelevant for the server signers
      const publicKey = `[00000000/48'/1'/0'/2']${xpub}`;
      publicKeys.push(publicKey);
    }

    for (const signer of user_signers) {
      const { account_node_derivation_path, master_fingerprint, xpub } = signer.public_keys;
      const relPath = account_node_derivation_path.replace('m/', '');
      const path = `${master_fingerprint}/${relPath}`;
      const publicKey = `[${path}]${xpub}`;
      publicKeys.push(publicKey);
    }

    return {
      walletName: name,
      descriptor: wallet_descriptor,
      publicKeys,
    };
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
      .select('id, psbt_base64')
      .eq('id', transactionId)
      .single();

    if (error) {
      console.error('Error fetching unsigned transaction:', error);
      throw error;
    }

    return data;
  }

  async getUnsignedTransactionDetails(transactionId: string) {
    const { data, error } = await this.supabase
      .from('unsigned_transactions')
      .select(
        'id, wallet_id, created_at, is_complete, is_signing, is_broadcasted, is_cancelled, signatures_count, fee_base_currency_amount, fee_per_byte, total_spent, psbt_base64, transactions( id, transaction_id, confirmed), unsigned_transaction_outputs ( amount, recipient_addresses ( address, label ) ), multi_sig_wallets ( user_signers ( public_keys ( id, device, label ) ) )'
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
        'signatures_count, multi_sig_wallets ( user_signers ( public_keys ( id, device, label ) ) )'
      )
      .eq('id', transactionId)
      .single();

    if (error) {
      console.error('Error fetching transaction signers:', error);
      throw error;
    }

    return data;
  }

  async getCurrentPrice(currencySymbol: string, fiatCurrency: string) {
    const { data, error } = await this.supabase
      .from('prices')
      .select('price')
      .eq('currency_symbol', currencySymbol)
      .eq('fiat_currency', fiatCurrency)
      .single();

    if (error) {
      console.error('Error fetching current price:', error);
      throw error;
    }

    return data.price;
  }

  // TODO: This will only work with the new view if we restrict the multi sig wallet to unique master fingerprints
  // async getTxSignaturesCount(transactionId: string) {
  //   const { data, error } = await this.supabase
  //     .from('partial_signatures')
  //     .select('public_keys ( id, device, label )')
  //     .eq('unsigned_transaction_id', transactionId);

  //   if (error) {
  //     console.error('Error fetching transaction signatures count:', error);
  //     throw error;
  //   }

  //   return data.length;
  // }
}

export default SupabaseData;
