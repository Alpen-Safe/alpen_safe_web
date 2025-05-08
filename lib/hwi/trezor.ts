import * as bitcoin from 'bitcoinjs-lib';
import TrezorConnect from '@trezor/connect-web';
import { WalletType } from '../types';
import { HardwareWalletOptions, HardwareWalletPolicy, HardwareWalletInterface } from './interface';

// Trezor wallet implementation
class TrezorWallet implements HardwareWalletInterface {
  private network: bitcoin.networks.Network;
  private initialized: boolean = false;

  constructor(options: HardwareWalletOptions = {}) {
    this.network =
      options.network === 'testnet' ? bitcoin.networks.testnet : bitcoin.networks.bitcoin;
  }

  async connect(): Promise<boolean> {
    try {
      // Make sure to use the correct initialization for the web version
      await TrezorConnect.init({
        manifest: {
          email: 'developer@example.com',
          appUrl: 'https://example.com',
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

  async getXPub(path: string): Promise<{ xpub: string; masterFingerprint: string | null }> {
    try {
      // not working...
      // console.log('getting master fingerprint from trezor');
      // const masterFingerprint = await TrezorConnect.getPublicKey({
      //   path: 'm/0\'',
      //   coin: 'btc',
      //   showOnTrezor: false,
      // });

      // if (!masterFingerprint.success) {
      //   throw new Error(masterFingerprint.payload.error);
      // }

      // const fingerprint = masterFingerprint.payload.fingerprint.toString(16);

      // console.log('master fingerprint:', fingerprint);

      console.log('getting xpub from trezor', path, this.network);
      const xpubResult = await TrezorConnect.getPublicKey({
        path,
        coin: this.network === bitcoin.networks.bitcoin ? 'btc' : 'testnet',
        showOnTrezor: true,
      });

      if (!xpubResult.success) {
        throw new Error(xpubResult.payload.error);
      }

      return {
        xpub: xpubResult.payload.xpub,
        masterFingerprint: null,
      };
    } catch (e) {
      const error = e as Error;
      throw new Error(`Failed to get public key from Trezor: ${error.message || String(error)}`);
    }
  }

  async registerWallet(
    policy: HardwareWalletPolicy
  ): Promise<{ policyId: Buffer; policyHmac: Buffer }> {
    throw new Error('Trezor does not support registering wallets');
  }

  async signPsbt(policy: HardwareWalletPolicy, psbt: string, policyHmac?: Buffer): Promise<string> {
    
    throw new Error('Trezor does not support signing PSBTs');
  }
}

export default TrezorWallet;
