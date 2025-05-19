import * as bitcoin from 'bitcoinjs-lib';
import Transport from '@ledgerhq/hw-transport';
import TransportWebUSB from '@ledgerhq/hw-transport-webusb';
import TransportWebHID from '@ledgerhq/hw-transport-webhid';
import { AppClient, WalletPolicy } from 'ledger-bitcoin';
import * as ecc from 'tiny-secp256k1';
import { BIP32Factory } from 'bip32';
import { WalletType, NetworkType, AddressFormat } from '../types';
import { HardwareWalletOptions, HardwareWalletPolicy, HardwareWalletInterface } from './interface';
import { PartialSignature } from './interface';

// Initialize Bitcoin libraries
bitcoin.initEccLib(ecc);
const bip32 = BIP32Factory(ecc);

class LedgerWallet implements HardwareWalletInterface {
  private transport: Transport | null = null;
  private app: AppClient | null = null;
  private network: bitcoin.networks.Network;

  constructor(options: HardwareWalletOptions = {}) {
    this.network =
      options.network === 'testnet' ? bitcoin.networks.testnet : bitcoin.networks.bitcoin;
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

  async getWalletFingerprint(): Promise<string> {
    if (!this.app) {
      throw new Error('Ledger not connected');
    }

    return await this.app.getMasterFingerprint();
  }

  /**
   * For some reason the normal descriptor is not working with the Ledger app.
   * I need to convert it to the Ledger descriptor.
   * Which is in the form of:
   * wsh(sortedmulti(2,@0/**,@1/**,@2/**))
   * @param policy The policy to convert.
   * @returns The policy with the Ledger descriptor.
   */
  async toLedgerDescriptor(policy: HardwareWalletPolicy) {
    const m = parseInt(policy.descriptor.split('wsh(sortedmulti(')[1].split(',')[0]);

    const descriptor = `wsh(sortedmulti(${m},${policy.publicKeys.map((pk, i) => `@${i}/**`).join(',')}))`;

    const res = {
      ...policy,
      descriptor,
    };

    return res;
  };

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

  async getXPub(path: string): Promise<{ xpub: string; masterFingerprint: string }> {
    if (!this.app) {
      throw new Error('Ledger not connected');
    }

    try {
      const result = await this.app.getExtendedPubkey(path, true);
      const masterFingerprint = await this.app.getMasterFingerprint();

      return {
        xpub: result,
        masterFingerprint: masterFingerprint,
      };
    } catch (e) {
      const error = e as Error;
      throw new Error(`Failed to get public key from Ledger: ${error.message || String(error)}`);
    }
  }

  async registerWallet(
    policy: HardwareWalletPolicy
  ): Promise<{ policyId: Buffer; policyHmac: Buffer }> {
    if (!this.app) {
      throw new Error('Ledger not connected');
    }

    const convertedPolicy = await this.toLedgerDescriptor(policy);

    const multiSigPolicy = new WalletPolicy(
      convertedPolicy.walletName,
      convertedPolicy.descriptor,
      convertedPolicy.publicKeys
    );

    console.log('registering multiSigPolicy', multiSigPolicy);

    const [policyId, policyHmac] = await this.app.registerWallet(multiSigPolicy);

    console.assert(policyId.compare(multiSigPolicy.getId()) == 0); //  should never fail

    return { policyId, policyHmac };
  }

  async signPsbt(policy: HardwareWalletPolicy, psbt: string, policyHmac?: Buffer) {
    if (!this.app) {
      throw new Error('Ledger not connected');
    }

    if (!policyHmac) {
      throw new Error('Policy hmac is required');
    }

    const convertedPolicy = await this.toLedgerDescriptor(policy);

    const multiSigPolicy = new WalletPolicy(
      convertedPolicy.walletName,
      convertedPolicy.descriptor,
      convertedPolicy.publicKeys
    );

    console.log('using multiSigPolicy', multiSigPolicy);

    const result = await this.app.signPsbt(psbt, multiSigPolicy, policyHmac);

    console.log('result', result);

    const partialSignatures: PartialSignature[] = result.map((signature, index) => {
      const [number, sig] = signature;
      return {
        inputIndex: number,
        signature: sig.signature.toString('hex'),
        pubkey: sig.pubkey.toString('hex'),
        tapleafHash: sig.tapleafHash?.toString('hex'),
      };
    });

    const fpr = await this.app.getMasterFingerprint();

    return {
      masterFingerprint: fpr,
      signatures: partialSignatures,
    };
  }
}

export default LedgerWallet;
