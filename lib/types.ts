export type WalletType = 'ledger' | 'trezor';
export type NetworkType = 'mainnet' | 'testnet';
export type AddressFormat = 'bech32';

export interface HardwareWallet {
  id: WalletType;
  name: string;
}
