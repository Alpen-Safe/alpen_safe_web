'use client';

import { useState } from 'react';
import { WalletType, NetworkType } from '@/lib/types';
import { signPsbt, registerWallet } from '@/lib/hwi/hardware-wallet';
import { HardwareWalletOptions, HardwareWalletPolicy } from '@/lib/hwi/interface';

export default function SignPsbtPage() {
  const [walletType, setWalletType] = useState<WalletType>('ledger');
  const [network, setNetwork] = useState<NetworkType>('testnet');
  const [psbtBase64, setPsbtBase64] = useState<string>('');
  const [walletDescriptor, setWalletDescriptor] = useState<string>('');
  const [walletName, setWalletName] = useState<string>('');
  const [publicKeys, setPublicKeys] = useState<string[]>(['', '', '']);
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [transactionId, setTransactionId] = useState<string>('custom');
  const [policyHmacHex, setPolicyHmacHex] = useState<string>('');

  const handleSignPsbt = async () => {
    setLoading(true);
    setError(null);
    setResult('');

    try {
      const policy: HardwareWalletPolicy = {
        walletName: walletName,
        descriptor: walletDescriptor,
        publicKeys: publicKeys,
      };

      const options: HardwareWalletOptions = {
        network: network,
      };

      // Convert hex string to Buffer if present
      const policyHmac = policyHmacHex ? Buffer.from(policyHmacHex, 'hex') : undefined;

      console.log('policyHmac', policyHmac);

      const result = await signPsbt({
        walletType,
        options,
        policy,
        psbt: psbtBase64,
        policyHmac,
      });

      console.log('result', result);

      // Placeholder for actual signing functionality
      // This will be implemented later by the user
      setResult(`Ready to sign PSBT with ${walletType} on ${network}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('Error signing PSBT:', errorMessage);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterWallet = async () => {
    setLoading(true);
    setError(null);
    setResult('');

    try {
      const policy: HardwareWalletPolicy = {
        walletName: walletName,
        descriptor: walletDescriptor,
        publicKeys: publicKeys,
      };

      const options: HardwareWalletOptions = {
        network: network,
      };

      const result = await registerWallet({
        walletType,
        options,
        policy,
      });

      const { policyId, policyHmac } = result;

      console.log('Register wallet hmac:', policyHmac.toString('hex'));
      setPolicyHmacHex(policyHmac.toString('hex'));
      setResult(`Wallet registered successfully with ${walletType} on ${network}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('Error registering wallet:', errorMessage);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handlePublicKeyChange = (index: number, value: string) => {
    const newPublicKeys = [...publicKeys];
    newPublicKeys[index] = value;
    setPublicKeys(newPublicKeys);
  };

  const addPublicKeyField = () => {
    if (publicKeys.length < 5) {
      setPublicKeys([...publicKeys, '']);
    }
  };

  const removePublicKeyField = (index: number) => {
    if (publicKeys.length > 1) {
      const newPublicKeys = publicKeys.filter((_, i) => i !== index);
      setPublicKeys(newPublicKeys);
    }
  };

  const handleLoadTransaction = () => {
    setLoading(true);
    setError(null);

    try {
      // If custom is selected, clear the fields and let user input
      if (transactionId === 'custom') {
        setWalletName('Asd');
        setWalletDescriptor('wsh(sortedmulti(2,@0/**,@1/**,@2/**))');
        //setWalletDescriptor(`wsh(sortedmulti(2,[00000000/48'/1'/0'/2']tpubDFhMD9c8J9zf4wZ8tpecdGw9KuLNPgWLe1Rukynq1Yw7QMDBXnbnErK3xbsz8srUoBvDQ9w3ZhMy4yW12MWKrWov39cQ1ubRQbDxnj2MmTQ/**,[428f8713/48'/1'/0'/2']tpubDFRzvugMc1gKy96y5Kt4fRN44aEgHTWEc4wH8Dt7wq5JkKVz4NyMW8Wut2WY2JX6fNYL5TuHBVywZwXBBreA75TE53QnLMHbuSEtAdxX1as/**,[428f8713/48'/1'/1'/2']tpubDEvN39G5h5VauvQpq3wvkzQo3fSvf1kbKvd9Y6JSVrKSsdAEXH7ysV2D1DGwdS6KSB7GeKXSmhFkHru3mugDgSJQ2eay5jnQmHHJfsgvafu/**))`);
        setPublicKeys(
          [
            `[00000000/48'/1'/0'/2']tpubDFhMD9c8J9zf4wZ8tpecdGw9KuLNPgWLe1Rukynq1Yw7QMDBXnbnErK3xbsz8srUoBvDQ9w3ZhMy4yW12MWKrWov39cQ1ubRQbDxnj2MmTQ`, 
            `[428f8713/48'/1'/0'/2']tpubDFRzvugMc1gKy96y5Kt4fRN44aEgHTWEc4wH8Dt7wq5JkKVz4NyMW8Wut2WY2JX6fNYL5TuHBVywZwXBBreA75TE53QnLMHbuSEtAdxX1as`, 
            `[428f8713/48'/1'/1'/2']tpubDEvN39G5h5VauvQpq3wvkzQo3fSvf1kbKvd9Y6JSVrKSsdAEXH7ysV2D1DGwdS6KSB7GeKXSmhFkHru3mugDgSJQ2eay5jnQmHHJfsgvafu`,
          ]);
        setPsbtBase64('cHNidP8BAH0CAAAAAVCuWXpSk++T39zSYg10OHdMYGGnqBCFs6qtwPLqdn5XAQAAAAD/////AugDAAAAAAAAFgAUz4vAf45+FhqucmG+sjc9Lt21vuAjBgAAAAAAACIAICJ+qS5xLFlsJeThZ9z4v+B7HG0Zuha8vtt5ibhIHJIDAAAAAAABAP0VAQIAAAAAAQE+fLI89JyV9CsiWqFFesMXsCkI1a63gwITy9IKGSclgAEAAAAA/f///wMK8OUFAAAAABYAFFv9m8QmcNrylW+9c416iJcvcMmjuAsAAAAAAAAiACCi7LuNNo278bUoGKsmW1sNRUoZbV33bLAEZ4seOgt8BdAHAAAAAAAAIgAgWXEuzRiwSQRHyKHVGlikgG7JjJebCtnrOe67k+1iiigCRzBEAiBy9ezvddnmIpwjwlgCEfKyvMwtZM8jxSjcc9au5Dca0wIgGtgcAbod4y/N95uvHAnikR3354hhZm6Mmdfy28ZHLXgBIQJesOhOmR+f9uj3wGPo795U67x6aAFiClXyNuJDw6Swxoy5AwABASu4CwAAAAAAACIAIKLsu402jbvxtSgYqyZbWw1FShltXfdssARnix46C3wFAQVpUiECcTG6wm+BenV3OQ+fK/DbsErVmOnxX46G57Gw5sCPCbchAwR46QqCBE813uyRkoLlOy8vtuNQUT0Ws6Y0VSHSAVVJIQO4XCtpT2kLTCQg3rHh/i9WKQ9Okb/1aCGXvc3GGc0EgVOuIgYCcTG6wm+BenV3OQ+fK/DbsErVmOnxX46G57Gw5sCPCbccQo+HEzAAAIABAACAAAAAgAIAAIAAAAAAAAAAACIGAwR46QqCBE813uyRkoLlOy8vtuNQUT0Ws6Y0VSHSAVVJHEKPhxMwAACAAQAAgAEAAIACAACAAAAAAAAAAAAiBgO4XCtpT2kLTCQg3rHh/i9WKQ9Okb/1aCGXvc3GGc0EgQwAAAAAAAAAAAAAAAAAAAA=');
        setPolicyHmacHex('f6023f092226c05b98029f713f8609dc1c1c623f40f9924206decc4f752e6f7f');
        setResult('Fields cleared. Ready for custom input.');
        setLoading(false);
        return;
      }

      // Different mock data based on wallet type and transaction ID
      let mockData;
      
      const psbt = 'cHNidP8BAH0CAAAAASfzFoif+w4WGHwiX1/9iqoWiEdSXz9FG6VjXDYsCwShAAAAAAD/////AugDAAAAAAAAFgAUz4vAf45+FhqucmG+sjc9Lt21vuALgQEAAAAAACIAIFwiGWp3QMUpOCXNVBM+RaEVRD1Ct8+CGUsuR0fB3xImAAAAAAABAOoCAAAAAAEB2+TT04KXhjY76bgVuhXWkMEB6v08IDx3cu7KtuBEJW8BAAAAAP3///8CoIYBAAAAAAAiACDzMXIZgICTgJxDlw+1GSdp8zHUpqLwcvHgg1yYaq2s1Cdi5AUAAAAAFgAUUNjYUdFUVfZH8AYsuEEZGeSG2f8CRzBEAiAmtCv8GkLSFnql2v+s9s4ViVn2LYGBWX1F3194oUnxGAIgSPAbpcKyr40+yX9M7NAeybjf0k+hPfJyKNQeiysCJwIBIQN7UTzZoJxJpmQFmBHOYmvM1yMsIKV5wKPyv5iAY5YF8OHVAwABASughgEAAAAAACIAIPMxchmAgJOAnEOXD7UZJ2nzMdSmovBy8eCDXJhqrazUAQVpUiECcTG6wm+BenV3OQ+fK/DbsErVmOnxX46G57Gw5sCPCbchA1KkO8/UeD7T9TkLAU2Krr7E0o+/ysIn0dZs39P8m052IQP1k7UDRQ1pysLBJOUJhhecPofQXMDO73+tdMQjcpTa+VOuIgYCcTG6wm+BenV3OQ+fK/DbsErVmOnxX46G57Gw5sCPCbccQo+HEzAAAIABAACAAAAAgAIAAIAAAAAAAAAAACIGA1KkO8/UeD7T9TkLAU2Krr7E0o+/ysIn0dZs39P8m052HAAAAAAwAACAAQAAgAAAAIACAACAAAAAAAAAAAAiBgP1k7UDRQ1pysLBJOUJhhecPofQXMDO73+tdMQjcpTa+QwAAAAAAAAAAAAAAAAAAAA=';
      const walletName = 'Ledger + Trezor';
      const pubkeys = [
        `[00000000/48'/1'/0'/2']tpubDFhK9hNSjDLAXAzrhYKZy51tzPvxjTuGZKFHWw24KWLdB6Htd7kNnxmc59j6kgdSExyRtME336tAvZLVyzeWPGMjLvkF2S7xDE4CTALkN46`,
        `[00000000/48'/1'/0'/2']tpubDEgcGKjS9wYUGyvN6ZXX1xy2TtySq5bBH1Uy64cUFw7Y9rdkeFkXYZ8KJcWqVkPU2Xx6Xs8vAp8bzkmpiSJaC3QX43bdY2cT3cHMm3jifhV`,
        `[428f8713/48'/1'/0'/2']tpubDFRzvugMc1gKy96y5Kt4fRN44aEgHTWEc4wH8Dt7wq5JkKVz4NyMW8Wut2WY2JX6fNYL5TuHBVywZwXBBreA75TE53QnLMHbuSEtAdxX1as`,
      ];

      if (transactionId === 'ledger-trezor') {
        if (walletType === 'trezor') {
          mockData = {
            walletName: walletName,
            descriptor: `wsh(sortedmulti(2,[00000000/48'/1'/0'/2']tpubDFhK9hNSjDLAXAzrhYKZy51tzPvxjTuGZKFHWw24KWLdB6Htd7kNnxmc59j6kgdSExyRtME336tAvZLVyzeWPGMjLvkF2S7xDE4CTALkN46/<0;1>/*,[00000000/48'/1'/0'/2']tpubDEgcGKjS9wYUGyvN6ZXX1xy2TtySq5bBH1Uy64cUFw7Y9rdkeFkXYZ8KJcWqVkPU2Xx6Xs8vAp8bzkmpiSJaC3QX43bdY2cT3cHMm3jifhV/<0;1>/*,[m/48'/1'/0'/2']tpubDFRzvugMc1gKy96y5Kt4fRN44aEgHTWEc4wH8Dt7wq5JkKVz4NyMW8Wut2WY2JX6fNYL5TuHBVywZwXBBreA75TE53QnLMHbuSEtAdxX1as/<0;1>/*))`,
            pubKeys: pubkeys,
            psbt: psbt,
            policyHmac: '',
          };
          setResult(`Trezor transaction loaded successfully`);
        } else {
          // Default Ledger mock data
          mockData = {
            walletName: walletName,
            descriptor: `wsh(sortedmulti(2,@0/**,@1/**,@2/**))`,
            pubKeys: pubkeys,
            psbt: psbt,
            policyHmac: '628c43d2a58a7e72d6026ac134fb19d9be7ad663b2725e12d4f251c09eb037b2',
          };
          setResult(`Ledger transaction loaded successfully`);
        }
        
        setPolicyHmacHex(mockData.policyHmac);
        setWalletName(mockData.walletName);
        setWalletDescriptor(mockData.descriptor);
        setPublicKeys(mockData.pubKeys);
        setPsbtBase64(mockData.psbt);
      } else {
        setError(`Unknown transaction ID: ${transactionId}`);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      setError(`Error loading transaction: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-3xl">
      <h1 className="text-2xl font-bold mb-6">Sign PSBT</h1>

      <div className="grid gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium mb-1">Transaction ID</label>
          <div className="flex gap-2">
            <select
              className="p-2 border border-input rounded flex-grow bg-background text-foreground"
              value={transactionId}
              onChange={e => setTransactionId(e.target.value)}
            >
              <option value="custom">Custom (New Transaction)</option>
              <option value="ledger-trezor">Ledger + Trezor</option>
              {/* Add more transaction templates as needed */}
            </select>
            <button
              className="bg-secondary text-secondary-foreground hover:bg-secondary/90 py-2 px-4 rounded"
              onClick={handleLoadTransaction}
              disabled={loading}
            >
              Load Transaction
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Wallet Type</label>
          <select
            className="p-2 border border-input rounded w-full bg-background text-foreground"
            value={walletType}
            onChange={e => setWalletType(e.target.value as WalletType)}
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
            onChange={e => setNetwork(e.target.value as NetworkType)}
          >
            <option value="mainnet">Mainnet</option>
            <option value="testnet">Testnet</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Wallet Name</label>
          <input
            type="text"
            className="p-2 border border-input rounded w-full bg-background text-foreground"
            value={walletName}
            onChange={e => setWalletName(e.target.value)}
            placeholder="Enter wallet name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Wallet Descriptor</label>
          <input
            type="text"
            className="p-2 border border-input rounded w-full bg-background text-foreground font-mono"
            value={walletDescriptor}
            onChange={e => setWalletDescriptor(e.target.value)}
            placeholder="Enter wallet descriptor"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Public Keys</label>
          {publicKeys.map((key, index) => (
            <div key={index} className="flex mb-2 gap-2">
              <input
                type="text"
                className="p-2 border border-input rounded flex-grow bg-background text-foreground font-mono"
                value={key}
                onChange={e => handlePublicKeyChange(index, e.target.value)}
                placeholder={`Public Key ${index + 1}`}
              />
              <button
                className="p-2 bg-destructive text-destructive-foreground rounded hover:bg-destructive/90"
                onClick={() => removePublicKeyField(index)}
                disabled={publicKeys.length <= 1}
              >
                Remove
              </button>
            </div>
          ))}
          {publicKeys.length < 5 && (
            <button
              className="p-2 bg-secondary text-secondary-foreground rounded hover:bg-secondary/90 text-sm mt-1"
              onClick={addPublicKeyField}
            >
              Add Public Key
            </button>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">PSBT Base64</label>
          <textarea
            className="p-2 border border-input rounded w-full bg-background text-foreground font-mono h-32"
            value={psbtBase64}
            onChange={e => setPsbtBase64(e.target.value)}
            placeholder="Paste your PSBT Base64 string here"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Policy Hmac (Hex)</label>
          <input
            type="text"
            className="p-2 border border-input rounded w-full bg-background text-foreground font-mono"
            value={policyHmacHex}
            onChange={e => setPolicyHmacHex(e.target.value)}
            placeholder="Policy Hmac in hex format (provided after registering wallet)"
          />
        </div>
      </div>

      <button
        className="bg-primary text-primary-foreground hover:bg-primary/90 py-2 px-4 rounded"
        onClick={handleSignPsbt}
        disabled={loading || !psbtBase64.trim()}
      >
        {loading ? 'Processing...' : 'Sign PSBT'}
      </button>

      <button
        className="bg-secondary text-secondary-foreground hover:bg-secondary/90 py-2 px-4 rounded ml-2"
        onClick={handleRegisterWallet}
        disabled={loading || !walletDescriptor.trim() || publicKeys.some(key => !key.trim())}
      >
        {loading ? 'Processing...' : 'Register Wallet'}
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
          <li>Select your wallet type and network</li>
          <li>Enter your wallet descriptor</li>
          <li>Add your public keys (minimum 1, maximum 5)</li>
          <li>Paste the PSBT Base64 string</li>
          <li>Click "Sign PSBT"</li>
          <li>Follow prompts on your hardware device</li>
        </ol>
      </div>
    </div>
  );
}
