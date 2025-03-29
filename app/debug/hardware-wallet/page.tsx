'use client';

import { useState, useEffect } from 'react';
import { WalletType, NetworkType, AddressFormat } from '@/lib/types';
import { exportPublicKey } from '@/lib/hardware-wallet';

export default function HardwareWalletDebugPage() {
  const [walletType, setWalletType] = useState<WalletType>('ledger');
  const [network, setNetwork] = useState<NetworkType>('mainnet');
  const [addressFormat, setAddressFormat] = useState<AddressFormat>('bech32');
  const [derivationPath, setDerivationPath] = useState<string>("m/48'/0'/0'/2'");
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Update derivation path when network changes
  useEffect(() => {
    const coinType = network === 'mainnet' ? '0' : '1';
    const scriptType = addressFormat === 'bech32' ? '2' : '1';
    setDerivationPath(`m/48'/${coinType}'/0'/${scriptType}'`);
  }, [network, addressFormat]);

  const handleExportPublicKey = async () => {
    setLoading(true);
    setError(null);
    setResult('');
    
    try {
      const publicKeyResult = await exportPublicKey(
        walletType,
        derivationPath,
        { network, addressFormat }
      );
      
      console.log('Public Key Result:', publicKeyResult);
      setResult(JSON.stringify(publicKeyResult, null, 2));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('Error exporting public key:', errorMessage);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-3xl">
      <h1 className="text-2xl font-bold mb-6">Hardware Wallet Debug</h1>
      
      <div className="grid gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium mb-1">Wallet Type</label>
          <select
            className="p-2 border border-input rounded w-full bg-background text-foreground"
            value={walletType}
            onChange={(e) => setWalletType(e.target.value as WalletType)}
          >
            <option value="ledger">Ledger</option>
            <option value="trezor">Trezor</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Network</label>
          <select
            className="p-2 border border-input rounded w-full bg-background text-foreground"
            value={network}
            onChange={(e) => setNetwork(e.target.value as NetworkType)}
          >
            <option value="mainnet">Mainnet</option>
            <option value="testnet">Testnet</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Address Format</label>
          <select
            className="p-2 border border-input rounded w-full bg-background text-foreground"
            value={addressFormat}
            onChange={(e) => setAddressFormat(e.target.value as AddressFormat)}
          >
            <option value="legacy">Legacy (P2PKH)</option>
            <option value="p2sh">Nested SegWit (P2SH-P2WPKH)</option>
            <option value="bech32">Native SegWit (P2WPKH)</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Derivation Path</label>
          <div className="mb-2 text-xs text-muted-foreground">
            <p>BIP 48 Path: m / purpose' / coin_type' / account' / script_type' / change / address_index</p>
            <p>Coin type: 0 for mainnet, 1 for testnet</p>
            <p>Script type: 1' for Nested Segwit (p2sh-p2wsh), 2' for Native Segwit (p2wsh)</p>
          </div>
          <input
            type="text"
            className="p-2 border border-input rounded w-full bg-background text-foreground"
            value={derivationPath}
            onChange={(e) => setDerivationPath(e.target.value)}
            placeholder="e.g. m/48'/0'/0'/2'"
          />
        </div>
      </div>
      
      <button
        className="bg-primary text-primary-foreground hover:bg-primary/90 py-2 px-4 rounded"
        onClick={handleExportPublicKey}
        disabled={loading}
      >
        {loading ? 'Connecting...' : 'Export Public Key'}
      </button>
      
      {error && (
        <div className="mt-4 p-3 bg-destructive/10 border border-destructive text-destructive rounded">
          <p className="font-semibold">Error:</p>
          <p>{error}</p>
        </div>
      )}
      
      {result && (
        <div className="mt-4">
          <h2 className="text-lg font-semibold mb-2">Result:</h2>
          <pre className="bg-muted text-muted-foreground border border-border p-3 rounded overflow-auto max-h-60">
            {result}
          </pre>
        </div>
      )}
      
      <div className="mt-6 text-sm text-muted-foreground">
        <p className="font-semibold">Instructions:</p>
        <ol className="list-decimal pl-5 space-y-1">
          <li>Connect your hardware wallet to your computer</li>
          <li>Select wallet type, network, and address format</li>
          <li>Enter derivation path (using BIP 48 for multisig wallets)</li>
          <li>Click "Export Public Key"</li>
          <li>Follow prompts on your hardware device</li>
        </ol>
      </div>
    </div>
  );
} 