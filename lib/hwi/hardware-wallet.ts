import { WalletType, NetworkType, AddressFormat } from '../types';
import { HardwareWalletOptions, HardwareWalletPolicy, HardwareWalletInterface } from './interface';
import LedgerWallet from './ledger';
import TrezorWallet from './trezor';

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
): Promise<{ xpub: string; masterFingerprint: string | null }> {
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

/**
 * Sign a PSBT with the hardware wallet.
 * @param walletType The type of wallet to sign the PSBT.
 * @param options The options for the wallet.
 * @param walletName The name of the wallet to sign the PSBT.
 * @param publicKeys The public keys of the wallet to sign the PSBT.
 */
export async function signPsbt({
  walletType,
  options,
  policy,
  psbt,
  policyHmac,
}: {
  walletType: WalletType;
  options: HardwareWalletOptions;
  policy: HardwareWalletPolicy;
  psbt: string;
  policyHmac?: Buffer | null;
}) {
  const wallet = createHardwareWallet(walletType, options);

  try {
    await wallet.connect();
    const result = await wallet.signPsbt(policy, psbt, policyHmac);
    return result;
  } finally {
    await wallet.disconnect();
  }
}

/**
 * Register a wallet on the hardware wallet.
 * @param walletType The type of wallet to register.
 * @param options The options for the wallet.
 * @param policy The policy of the wallet to register.
 */
export async function registerWallet({
  walletType,
  options,
  policy,
}: {
  walletType: WalletType;
  options: HardwareWalletOptions;
  policy: HardwareWalletPolicy;
}): Promise<{ policyId: Buffer; policyHmac: Buffer }> {
  const wallet = createHardwareWallet(walletType, options);

  try {
    await wallet.connect();
    const result = await wallet.registerWallet(policy);
    return result;
  } finally {
    await wallet.disconnect();
  }
}

export async function getWalletFingerprint(walletType: WalletType, options: HardwareWalletOptions) {
  const wallet = createHardwareWallet(walletType, options);

  try {
    await wallet.connect();
    const result = await wallet.getWalletFingerprint();
    return result;
  } finally {
    await wallet.disconnect();
  }
}
