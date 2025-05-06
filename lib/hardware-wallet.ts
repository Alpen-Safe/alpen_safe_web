// hardware-wallet.ts - Core functionality for hardware wallet interactions

import * as bitcoin from 'bitcoinjs-lib';
import Transport from '@ledgerhq/hw-transport';
import TransportWebUSB from '@ledgerhq/hw-transport-webusb';
import TransportWebHID from '@ledgerhq/hw-transport-webhid';
import { AppClient, DefaultWalletPolicy, WalletPolicy } from 'ledger-bitcoin';
import TrezorConnect from '@trezor/connect-web';
import * as ecc from 'tiny-secp256k1';
import { BIP32Factory } from 'bip32';
import { WalletType, NetworkType, AddressFormat } from './types';

// Initialize Bitcoin libraries
bitcoin.initEccLib(ecc);
const bip32 = BIP32Factory(ecc);

// Types

export interface HardwareWalletOptions {
  network?: NetworkType;
  addressFormat?: AddressFormat;
}

// Abstract hardware wallet interface
export interface HardwareWalletInterface {
  connect(): Promise<boolean>;
  disconnect(): Promise<void>;
  getXPub(path: string): Promise<{ xpub: string, masterFingerprint: string | null }>;
  getWalletType(): WalletType;
  signPsbt(walletName: string, publicKeys: string[], descriptor: string, psbt: string): Promise<string>;
}

// Ledger wallet implementation
export class LedgerWallet implements HardwareWalletInterface {
  private transport: Transport | null = null;
  private app: AppClient | null = null;
  private network: bitcoin.networks.Network;

  constructor(options: HardwareWalletOptions = {}) {
    this.network = options.network === 'testnet' ? bitcoin.networks.testnet : bitcoin.networks.bitcoin;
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
      const version = await this.app.getAppAndVersion();
      console.log('Ledger app version:', version);

      const fpr = await this.app.getMasterFingerprint();
      console.log('master fingerprint:', fpr);
      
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

  async getXPub(path: string): Promise<{ xpub: string, masterFingerprint: string }> {
    if (!this.app) {
      throw new Error('Ledger not connected');
    }

    try {      
      const result = await this.app.getExtendedPubkey(path, true);
      const masterFingerprint = await this.app.getMasterFingerprint();
      
      return {
        xpub: result,
        masterFingerprint: masterFingerprint
      };
    } catch (e) {
      const error = e as Error;
      throw new Error(`Failed to get public key from Ledger: ${error.message || String(error)}`);
    }
  }

  async signPsbt(walletName: string, publicKeys: string[], descriptor: string, psbt: string): Promise<string> {
    if (!this.app) {
      throw new Error('Ledger not connected');
    }


    const multiSigPolicy = new WalletPolicy(
      walletName,
      descriptor,
      publicKeys
    );

    console.log('multiSigPolicy', multiSigPolicy);

    const [policyId, policyHmac] = await this.app.registerWallet(multiSigPolicy);

    console.log(`Policy hmac: ${policyHmac.toString("hex")}. Store it safely (together with the policy).`);

    console.assert(policyId.compare(multiSigPolicy.getId()) == 0)  //  should never fail

    const result = await this.app.signPsbt(psbt, multiSigPolicy, policyHmac);

    console.log('result', result);

    return '';
  }
}

// Trezor wallet implementation
export class TrezorWallet implements HardwareWalletInterface {
  private network: bitcoin.networks.Network;
  private initialized: boolean = false;

  constructor(options: HardwareWalletOptions = {}) {
    this.network = options.network === 'testnet' ? bitcoin.networks.testnet : bitcoin.networks.bitcoin;
  }

  async connect(): Promise<boolean> {
    try {
      // Make sure to use the correct initialization for the web version
      await TrezorConnect.init({
        manifest: {
          email: 'developer@example.com',
          appUrl: 'https://example.com'
        },
        // debug: true, enable for debugging
        lazyLoad: true,
        coreMode: 'auto',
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

  async getXPub(path: string): Promise<{ xpub: string, masterFingerprint: string | null }> {
    try {
      console.log('getting xpub from trezor', path, this.network);
      const result = await TrezorConnect.getPublicKey({
        path,
        coin: this.network === bitcoin.networks.bitcoin ? 'btc' : 'testnet',
        showOnTrezor: true
      });

      if (!result.success) {
        throw new Error(result.payload.error);
      }

      return {
        xpub: result.payload.xpub,
        masterFingerprint: null,
      };
    } catch (e) {
      const error = e as Error;
      throw new Error(`Failed to get public key from Trezor: ${error.message || String(error)}`);
    }
  }

  async signPsbt(walletName: string, publicKeys: string[], descriptor: string, psbt: string): Promise<string> {
    throw new Error('Trezor does not support signing PSBTs');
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
): Promise<{ xpub: string, masterFingerprint: string | null }> {
  const wallet = createHardwareWallet(walletType, options);
  
  try {
    await wallet.connect();
    const result = await wallet.getXPub(path);
    return result;
  } finally {
    await wallet.disconnect();
  }
}

export function getXPubDerivationPath(network: NetworkType, account: number) {
  if (network === 'mainnet') {
    return `m/48'/0'/${account}'/2'`;
  } else if (network === 'testnet') {
    return `m/48'/1'/${account}'/2'`;
  }

  throw new Error('Unsupported network');
}


export async function signPsbt(walletType: WalletType, options: HardwareWalletOptions, walletName : string, publicKeys: string[], descriptor: string, psbt: string): Promise<string> {
  const wallet = createHardwareWallet(walletType, options);

  try {
    await wallet.connect();
    const result = await wallet.signPsbt(walletName, publicKeys, descriptor, psbt);
    return result;
  } finally {
    await wallet.disconnect();
  }
}