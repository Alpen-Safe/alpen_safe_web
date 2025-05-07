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
  
  // Abstract hardware wallet interface
  export interface HardwareWalletInterface {
    connect(): Promise<boolean>;
    disconnect(): Promise<void>;
    getXPub(path: string): Promise<{ xpub: string, masterFingerprint: string | null }>;
    getWalletType(): WalletType;
  
    /**
     * Sign a PSBT with the hardware wallet.
     * @param walletName The name of the wallet to sign the PSBT.
     * @param publicKeys The public keys of the wallet to sign the PSBT.
     * @param descriptor The descriptor of the wallet to sign the PSBT.
     * @param psbt The PSBT to sign.
     * @param policyHmac The policy hmac of the wallet to sign the PSBT.
     */
    signPsbt(policy: HardwareWalletPolicy, psbt: string, policyHmac?: Buffer): Promise<string>;
  
    /**
     * Register a wallet on the hardware wallet.
     * Ledger wallet need to register a wallet before signing a PSBT.
     * @param policy The policy of the wallet to register.
     * @returns A tuple containing the policy id and the policy hmac.
     */
    registerWallet(policy: HardwareWalletPolicy): Promise<{ policyId: Buffer, policyHmac: Buffer }>;
}