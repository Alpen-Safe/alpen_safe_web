import { WalletType, NetworkType, AddressFormat } from '../types';

export interface HardwareWalletOptions {
  network?: NetworkType;
  addressFormat?: AddressFormat;
}

export interface HardwareWalletPolicy {
  walletName: string;
  descriptor: string;
  publicKeys: string[];
}

export interface PartialSignature {
  inputIndex: number;
  signature: string;
  pubkey: string;
  tapleafHash?: string;
}

export interface SignatureResult {
  masterFingerprint: string;
  signatures: PartialSignature[];
}

// Abstract hardware wallet interface
export interface HardwareWalletInterface {
  connect(): Promise<boolean>;
  disconnect(): Promise<void>;
  getXPub(path: string): Promise<{ xpub: string; masterFingerprint: string | null }>;
  getWalletType(): WalletType;

  /**
   * Sign a PSBT with the hardware wallet.
   * @param policy The policy of the wallet to sign the PSBT.
   * @param psbt The PSBT to sign.
   * @param policyHmac The policy hmac of the wallet to sign the PSBT.
   * @returns An array of signatures.
   */
  signPsbt(policy: HardwareWalletPolicy, psbt: string, policyHmac?: Buffer | null): Promise<SignatureResult>;

  /**
   * Register a wallet on the hardware wallet.
   * Ledger wallet need to register a wallet before signing a PSBT.
   * @param policy The policy of the wallet to register.
   * @returns A tuple containing the policy id and the policy hmac.
   */
  registerWallet(policy: HardwareWalletPolicy): Promise<{ policyId: Buffer; policyHmac: Buffer }>;

  /**
   * Get the fingerprint of the wallet.
   * @returns The fingerprint of the wallet.
   */
  getWalletFingerprint(): Promise<string>;
}
