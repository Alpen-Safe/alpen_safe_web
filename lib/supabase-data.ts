import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../database.types";

class SupabaseData {
  private supabase: SupabaseClient<Database>;
  constructor(supabase: SupabaseClient<Database>) {
    this.supabase = supabase;
  }

  async getSensitiveWalletInfo(walletId: string) {
    const { data, error } = await this
    .supabase
    .from('multi_sig_wallets')
    .select('name, wallet_descriptor, m, n, user_signers( public_keys ( xpub, device, label )), server_signers_limited ( xpub ), addresses ( address, change, address_index )')
    .eq('id', walletId)
    .eq('addresses.change', false)
    .eq('addresses.address_index', 0)
    .single();

    if (error) {
      throw error;
    }

    return data;
  }

  async getWalletInfo(walletId: string) {
    const { data, error } = await this
      .supabase
      .from('multi_sig_wallets')
      .select('name, m, n, user_signers( public_keys ( device, label ))')
      .eq('id', walletId)
      .single();

    if (error) {
      throw error;
    }

    return data;
  }


  async getUserWallets() {
    const { data, error } = await this
    .supabase
    .from('multi_sig_wallets')
    .select('id, name, wallet_descriptor, m, n, server_signers, created_at, user_signers ( public_keys ( device, label ) )');

    if (error) {
      throw error;
    }

    return data;
  }

  async getWalletBalance(walletId: string) {
    const { data, error } = await this
      .supabase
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
}

export default SupabaseData;