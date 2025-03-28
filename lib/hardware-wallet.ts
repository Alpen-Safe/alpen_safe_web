// hardware-wallet.ts - Core functionality for hardware wallet interactions

import * as bitcoin from 'bitcoinjs-lib';
import Transport from '@ledgerhq/hw-transport';
import TransportWebUSB from '@ledgerhq/hw-transport-webusb';
import TransportWebHID from '@ledgerhq/hw-transport-webhid';
import AppBtc from '@ledgerhq/hw-app-btc';
import TrezorConnect from '@trezor/connect-web';
import * as ecc from 'tiny-secp256k1';
import { BIP32Factory } from 'bip32';
import { AppClient } from '@ledgerhq/hw-app-btc/newops/appClient';

// Initialize Bitcoin libraries
bitcoin.initEccLib(ecc);
const bip32 = BIP32Factory(ecc);

// Types
export type WalletType = 'ledger' | 'trezor';
export type NetworkType = 'mainnet' | 'testnet';
export type AddressFormat = 'legacy' | 'p2sh' | 'bech32';

export interface HardwareWalletOptions {
  network?: NetworkType;
  addressFormat?: AddressFormat;
}

// Abstract hardware wallet interface
export interface HardwareWalletInterface {
  connect(): Promise<boolean>;
  disconnect(): Promise<void>;
  getPublicKey(path: string): Promise<{ xpub: string }>;
  getWalletType(): WalletType;
}

// Ledger wallet implementation
export class LedgerWallet implements HardwareWalletInterface {
  private transport: Transport | null = null;
  private app: AppClient | null = null;
  private network: bitcoin.networks.Network;
  private addressFormat: AddressFormat;

  constructor(options: HardwareWalletOptions = {}) {
    this.network = options.network === 'testnet' ? bitcoin.networks.testnet : bitcoin.networks.bitcoin;
    this.addressFormat = options.addressFormat || 'bech32';
  }

  async connect(): Promise<boolean> {
    try {
      try {
        this.transport = await TransportWebUSB.create();
      } catch (e) {
        console.log('WebUSB not available, trying WebHID...');
        this.transport = await TransportWebHID.create();
      }

      const currency = this.network === bitcoin.networks.bitcoin ? 'bitcoin' : 'bitcoin_testnet';
      console.log('using currency:', currency);
      
      this.app = new AppClient(this.transport);
      
      return true;
    } catch (e) {
      const error = e as Error;
      console.error('Failed to connect to Ledger:', error.message || String(error));
      return false;
    }
  }

  async disconnect(): Promise<void> {
    if (this.transport) {
      await this.transport.close();
      this.transport = null;
      this.app = null;
    }
  }

  getWalletType(): WalletType {
    return 'ledger';
  }

  getXPubVersion(): number {
    if (this.network === bitcoin.networks.bitcoin) {
      console.log('using mainnet xpub version');
      return 0x0488b21e;
    } else if (this.network === bitcoin.networks.testnet) {
      console.log('using testnet xpub version');
      return 0x043587cf;
    } else {
      throw new Error('Unsupported network');
    }
  }

  async getPublicKey(path: string): Promise<{ xpub: string }> {
    if (!this.app) {
      throw new Error('Ledger not connected');
    }


    try {
      // Always use the standard xpub version that Ledger supports
      // const xpubVersion = this.getXPubVersion();

      const pathElements = path
        .split('/')
        .map(x => x.replace('m', '').replace("'", ''))
        .filter(x => x !== '')
        .map(x => Number(x));

      console.log('pathElements', pathElements);

      const result = await this.app.getExtendedPubkey(true, pathElements);

      // If needed, the xpub can be converted to the appropriate format
      // after receiving it from the device using a conversion function
      
      return {
        xpub: result
      };
    } catch (e) {
      const error = e as Error;
      throw new Error(`Failed to get public key from Ledger: ${error.message || String(error)}`);
    }
  }
}

// Trezor wallet implementation
export class TrezorWallet implements HardwareWalletInterface {
  private network: bitcoin.networks.Network;
  private addressFormat: AddressFormat;
  private initialized: boolean = false;

  constructor(options: HardwareWalletOptions = {}) {
    this.network = options.network === 'testnet' ? bitcoin.networks.testnet : bitcoin.networks.bitcoin;
    this.addressFormat = options.addressFormat || 'bech32';
  }

  async connect(): Promise<boolean> {
    try {
      // Make sure to use the correct initialization for the web version
      await TrezorConnect.init({
        lazyLoad: false,
        manifest: {
          email: 'developer@example.com',
          appUrl: 'https://example.com'
        },
        // Add this line for browser environments
        connectSrc: 'https://connect.trezor.io/9/',
        // If you're building a popup-less integration
        popup: false,
        // webusb: true
      });
      this.initialized = true;
      return true;
    } catch (e) {
      const error = e as Error;
      console.error('Failed to initialize Trezor Connect:', error.message || String(error));
      return false;
    }
  }

  async disconnect(): Promise<void> {
    if (this.initialized) {
      TrezorConnect.dispose();
      this.initialized = false;
    }
  }

  getWalletType(): WalletType {
    return 'trezor';
  }

  async getPublicKey(path: string): Promise<{ xpub: string }> {
    try {
      const result = await TrezorConnect.getPublicKey({
        path,
        coin: this.network === bitcoin.networks.bitcoin ? 'btc' : 'testnet',
        showOnTrezor: true
      });

      if (!result.success) {
        throw new Error(result.payload.error);
      }

      return {
        xpub: result.payload.xpub
      };
    } catch (e) {
      const error = e as Error;
      throw new Error(`Failed to get public key from Trezor: ${error.message || String(error)}`);
    }
  }
}

// Factory function to create wallet adapters
export function createHardwareWallet(
  type: WalletType, 
  options?: HardwareWalletOptions
): HardwareWalletInterface {
  switch (type) {
    case 'ledger':
      return new LedgerWallet(options);
    case 'trezor':
      return new TrezorWallet(options);
    default:
      throw new Error(`Unsupported wallet type: ${type}`);
  }
}

// Export public key from hardware wallet
export async function exportPublicKey(
  walletType: WalletType,
  path: string,
  options?: HardwareWalletOptions
): Promise<{ xpub: string }> {
  const wallet = createHardwareWallet(walletType, options);
  
  try {
    await wallet.connect();
    const result = await wallet.getPublicKey(path);
    return result;
  } finally {
    await wallet.disconnect();
  }
}