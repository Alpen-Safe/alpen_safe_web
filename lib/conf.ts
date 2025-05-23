import { HardwareWallet, NetworkType } from './types';

export const NEXT_PUBLIC_NETWORK: NetworkType =
  (process.env.NEXT_PUBLIC_NETWORK as NetworkType) || 'mainnet';
export const NEXT_PUBLIC_BACKEND_URL: string = process.env.NEXT_PUBLIC_BACKEND_URL as string;

export const SUPPORTED_HARDWARE_WALLETS: HardwareWallet[] = [
  { id: 'ledger', name: 'Ledger' },
  // { id: 'trezor', name: 'Trezor' },
];
