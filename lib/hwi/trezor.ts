import * as bitcoin from 'bitcoinjs-lib';
import TrezorConnect from '@trezor/connect-web';
import { WalletType } from '../types';
import { HardwareWalletOptions, HardwareWalletPolicy, HardwareWalletInterface } from './interface';
import { Psbt } from 'bitcoinjs-lib';
import { BIP32Factory } from 'bip32';
import * as ecc from 'tiny-secp256k1';
import { MultisigPubkeysOrder } from '@trezor/protobuf/lib/messages';
import { RefTransaction } from '@trezor/connect/lib/types/api/bitcoin';
import { PartialSignature } from './interface';

// Initialize bip32 with the secp256k1
const bip32 = BIP32Factory(ecc);

interface TrezorMultisigPubkey {
  node: string,
  address_n: number[];
}

interface TrezorMultisig {
  m: number;
  pubkeys: TrezorMultisigPubkey[];
  signatures: string[];
  pubkeys_order: MultisigPubkeysOrder;
};

/**
 * Trezor input structure
 */
interface TrezorInput {
  address_n: number[];
  prev_index: number;
  prev_hash: string;
  amount: number;
  script_type: "SPENDADDRESS" | "SPENDMULTISIG" | "SPENDWITNESS" | "SPENDP2SHWITNESS" | "SPENDTAPROOT";
  multisig: TrezorMultisig;
}

/**
 * Trezor output structure
 */
interface TrezorOutput {
  address: string;
  amount: number;
  script_type: "PAYTOADDRESS" | "PAYTOMULTISIG" | "PAYTOWITNESS" | "PAYTOP2SHWITNESS" | "PAYTOTAPROOT";
}

/**
 * Trezor transaction data
 */
interface TrezorTxData {
  inputs: TrezorInput[];
  outputs: TrezorOutput[];
  coin: string;
  refTxs?: any[] | undefined;
}

/**
 * Options for the extract function
 */
interface ExtractOptions {
  network?: 'bitcoin' | 'testnet';
  fingerprint?: number; // Optional fingerprint to filter inputs by
}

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

 /**
 * Parse a BIP32 derivation path to the format Trezor expects
 * @param path - BIP32 path (array or string)
 * @returns Array of numbers with hardened flags
 */
parseDerivationPath(path: number[] | string): number[] {
  // If it's already an array of numbers, return it
  if (Array.isArray(path)) {
    return path;
  }
  
  // Parse the string path
  // Remove the leading "m/" if present
  const cleanPath = path.startsWith('m/') ? path.slice(2) : path;
  
  // Split by '/' and convert each segment
  return cleanPath.split('/').map(segment => {
    // Check for hardened notation (', h, or H suffix)
    const isHardened = segment.endsWith("'") || segment.endsWith("h") || segment.endsWith("H");
    
    // Remove the hardened suffix if present
    const indexStr = isHardened ? segment.slice(0, -1) : segment;
    
    // Parse to integer and apply hardened flag if needed
    const index = parseInt(indexStr, 10);
    
    // Apply BIP32 hardened flag if needed (set bit 31)
    return isHardened ? (index | 0x80000000) >>> 0 : index;
  });
}

/**
 * Extract transaction data from a PSBT into Trezor-compatible format
 * @param psbt - Decoded PSBT object
 * @param walletDescriptor - Wallet descriptor in wsh(sortedmulti(...)) format
 * @param options - Additional options
 * @returns Trezor-compatible transaction data
 */
extractTrezorTxDataFromPsbt(
  psbt: Psbt, 
  walletDescriptor: string,
): TrezorTxData {  
  const txInputs: TrezorInput[] = [];
  const txOutputs: TrezorOutput[] = [];
  
  // Parse the wallet descriptor
  const descriptorInfo = this.parseWalletDescriptor(walletDescriptor);
  if (!descriptorInfo) {
    throw new Error('Failed to parse wallet descriptor');
  }

  const refTxs: RefTransaction[] = [];

  for (let i = 0; i < psbt.data.inputs.length; i++) {
    const input = psbt.data.inputs[i];
    if (!input.nonWitnessUtxo) {
      continue;
    };
  
    const tx = bitcoin.Transaction.fromBuffer(input.nonWitnessUtxo);
    const hash = tx.getHash().reverse().toString('hex');
  
    refTxs.push({
      hash,
      version: tx.version,
      lock_time: tx.locktime,
      inputs: tx.ins.map((input) => ({
        prev_hash: Buffer.from(input.hash).reverse().toString('hex'),
        prev_index: input.index,
        script_sig: input.script.toString('hex'),
        sequence: input.sequence,
      })),
      bin_outputs: tx.outs.map((output, n) => ({
        amount: output.value,
        script_pubkey: output.script.toString('hex'),
      })),
    });
  }
  
  // Process all inputs - we know they're all native segwit multisig
  for (let i = 0; i < psbt.data.inputs.length; i++) {
    const input = psbt.data.inputs[i];
    const inputData = psbt.txInputs[i];

    if (!input.bip32Derivation) {
      throw new Error('Input has no bip32 derivation');
    }

    const address_n = this.parseDerivationPath(input.bip32Derivation[0].path);
    
    const pubkeys = input.bip32Derivation?.map((d, index) => {
      const fullPath = this.parseDerivationPath(d.path);
      const path = fullPath.slice(-2);
      return {
        node: descriptorInfo.xpubs[index],
        address_n: path
      }
    });
    
    // For native segwit multisig, the script type is always SPENDWITNESS
    const script_type = 'SPENDWITNESS';

    const multisig: TrezorMultisig = {
      m: descriptorInfo.m,
      pubkeys: pubkeys,
      signatures: [],
      pubkeys_order: MultisigPubkeysOrder.LEXICOGRAPHIC // sortedmulti
    };
    
    // Create the input structure for Trezor
    const txInput: TrezorInput = {
      address_n,
      prev_index: inputData.index,
      prev_hash: Buffer.from(inputData.hash).reverse().toString('hex'), // Trezor expects reversed hash
      amount: input.witnessUtxo ? input.witnessUtxo.value : 0,
      script_type,
      multisig
    };
    
    txInputs.push(txInput);
  }
  
  // Process all outputs
  for (let i = 0; i < psbt.txOutputs.length; i++) {
    const output = psbt.txOutputs[i];
    
    // Basic output data
    const txOutput: TrezorOutput = {
      amount: output.value,
      script_type: 'PAYTOADDRESS',
      address: ''
    };
    
    // If there's an address property, use it
    if (output.address) {
      try {
        const scriptPubkey = output.script;
        // Generate correct address for the current network
        txOutput.address = bitcoin.address.fromOutputScript(scriptPubkey, this.network);
      } catch (e) {
        console.warn(`Error converting address format for output ${i}:`, e);
        txOutput.address = output.address; // Fallback to original address
      }
    } else if (output.script) {
      // Try to derive the address from the script
      try {
        // Use bitcoinjs-lib to convert the script to an address using the correct network
        const address = bitcoin.address.fromOutputScript(output.script, this.network);
        if (address) {
          txOutput.address = address;
        } else {
          console.warn(`Couldn't derive address for output ${i}`);
          txOutput.address = 'unknown';
        }
      } catch (e) {
        console.warn(`Error deriving address for output ${i}:`, e);
        txOutput.address = 'unknown';
      }
    }
    
    txOutputs.push(txOutput);
  }
  
  const result: TrezorTxData = {
    inputs: txInputs,
    outputs: txOutputs,
    coin: this.network === bitcoin.networks.bitcoin ? 'btc' : 'test',
  };
  
  if (refTxs.length > 0) {
    result.refTxs = refTxs;
  }
  
  return result;
}

/**
 * Parse a wallet descriptor with key origin information
 * @param descriptor - Wallet descriptor string
 * @returns Parsed descriptor info
 */
private parseWalletDescriptor(descriptor: string): {
  m: number;
  xpubs: string[];
  paths: string[];
  keyOrigins: string[];
} | null {
  try {
    // Extract the threshold (m)
    const mMatch = descriptor.match(/sortedmulti\((\d+),/);
    if (!mMatch) return null;
    const m = parseInt(mMatch[1], 10);
    
    // Extract the key origins, xpubs and paths
    // Format: [00000000/48'/1'/0'/2']tpubDFhK9h.../<0;1>/*
    const keyRegex = /\[([^\]]+)\]([a-zA-Z0-9]+)\/([^,\)]+)/g;
    let match;
    
    const xpubs: string[] = [];
    const paths: string[] = [];
    const keyOrigins: string[] = [];
    
    // Use regex with exec to find all matches
    while ((match = keyRegex.exec(descriptor)) !== null) {
      const [_, keyOrigin, xpub, path] = match;
      keyOrigins.push(keyOrigin);
      xpubs.push(xpub);
      paths.push(path);
    }
    
    return {
      m,
      xpubs,
      paths,
      keyOrigins
    };
  } catch (e) {
    console.error('Error parsing wallet descriptor:', e);
    return null;
  }
  }

  async signPsbt(policy: HardwareWalletPolicy, psbt: string, policyHmac?: Buffer) {

    const psbtObj = Psbt.fromBase64(psbt);

    const trezorTxData = this.extractTrezorTxDataFromPsbt(psbtObj, policy.descriptor);

    console.log('trezorTxData', trezorTxData);

    const signResult = await TrezorConnect.signTransaction(trezorTxData);

    if (!signResult.success) {
      throw new Error(signResult.payload.error);
    }

    const signatures = signResult.payload.signatures;
    const device = signResult.device;

    console.log('sucesfullt signed with device', device);

    console.log('signResult', signResult);

    const partialSignatures: PartialSignature[] = signatures.map((signature, index) => ({
      inputIndex: index,
      signature: signature,
      pubkey: '',
      // tapleafHash: null,
    }));

    return {
      masterFingerprint: device?.path || '',
      signatures: partialSignatures,
    };
  }

  async getWalletFingerprint(): Promise<string> {
    throw new Error('Trezor does not support getting the fingerprint');
  }
}

export default TrezorWallet;
