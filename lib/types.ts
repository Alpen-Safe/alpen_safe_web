export type WalletType = 'ledger' | 'trezor';
export type NetworkType = 'mainnet' | 'testnet';
export type AddressFormat = 'bech32';

export interface HardwareWallet {
  id: WalletType;
  name: string;
}

export type TransactionStatus = 'pending' | 'signed' | 'broadcast' | 'cancelled' | 'confirmed' | 'failed';

export type SignerStatus = 'pending' | 'signed' | 'signing';

export interface TransactionData {
  id: string;
  walletId: string;
  status: TransactionStatus;
  amount: number;
  fee: number;
  txid: string | null;
  recipients: Array<{
    address: string;
    amount: number;
    label?: string;
    change?: boolean;
  }>;
  signatures: Array<{
    signer: string;
    status: SignerStatus;
    timestamp?: string;
  }>;
  createdAt: string;
  psbt: string;
  signaturesCount: number;
}