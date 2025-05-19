'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Shield, Check, KeyRound, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { createClient } from '@/utils/supabase/client';
import SupabaseData from '@/lib/supabase-data';
import BackendApi from '@/lib/api/backend';
import { NEXT_PUBLIC_BACKEND_URL, HARDWARE_WALLETS } from '@/lib/conf';
import { satsToCurrency } from '@/lib/utils';
import { WalletType } from '@/lib/types';
import { getWalletFingerprint, registerWallet, signPsbt } from '@/lib/hwi/hardware-wallet';
import { NEXT_PUBLIC_NETWORK } from '@/lib/conf';
import { HardwareWalletPolicy } from '@/lib/hwi/interface';

// Types
interface WalletData {
  id: string;
  name: string;
  scheme: string;
  signers: Array<{
    name: string;
    status: string;
  }>;
}

type TransactionStatus = 'pending' | 'signed' | 'broadcast' | 'cancelled' | 'confirmed' | 'failed';

type SignerStatus = 'pending' | 'signed' | 'signing';

interface TransactionData {
  id: string;
  walletId: string;
  status: TransactionStatus;
  amount: number;
  fee: number;
  recipients: Array<{
    address: string;
    amount: number;
    label?: string;
  }>;
  signatures: Array<{
    signer: string;
    status: SignerStatus;
    timestamp?: string;
  }>;
  createdAt: string;
  psbt: string;
}

interface SignerCard {
  signer: string;
  state: 'ready' | 'signing' | 'signed';
  timestamp?: string;
}

type ConnectionState = 'disconnected' | 'connecting' | 'verifying' | 'connected' | 'error';

const supabase = createClient();
const supabaseData = new SupabaseData(supabase);
const backendApi = new BackendApi({ baseUrl: NEXT_PUBLIC_BACKEND_URL });

export default function TransactionConfirmationPage() {
  const router = useRouter();
  const params = useParams();
  const walletId = params?.id as string;
  const transactionId = params?.['tx-id'] as string;

  // States
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transaction, setTransaction] = useState<TransactionData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedDeviceType, setSelectedDeviceType] = useState<WalletType | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [selectedSigner, setSelectedSigner] = useState<string>('');
  const [signingProgress, setSigningProgress] = useState<number>(0);
  const [signerCards, setSignerCards] = useState<SignerCard[]>([]);
  const [currentUser, setCurrentUser] = useState<string>('You'); // Track who is currently using the computer
  const [isConfirmed, setIsConfirmed] = useState<boolean>(false);

  // Calculate required signatures
  const requiredSignatures = wallet ? parseInt(wallet.scheme.split(' ')[0]) : 0;
  const hasReachedThreshold = signingProgress >= requiredSignatures;

  // Check if current user has already signed
  const hasCurrentUserSigned =
    transaction?.signatures.find(sig => sig.signer === currentUser)?.status === 'signed';

  // Check if any other user is currently signing
  const isOtherUserSigning = signerCards.some(card => card.state === 'signing');

  // Fetch wallet and transaction data
  const fetchWalletData = async (walletId: string) => {
    const walletData = await supabaseData.getWalletInfo(walletId);

    const d = {
      id: walletId,
      name: walletData.name,
      scheme: `${walletData.m} of ${walletData.n}`,
      signers: walletData.user_signers.map(signer => ({
        name: signer.public_keys.label || signer.public_keys.device,
        status: 'active',
      })),
    };

    setWallet(d);
  };

  const registerLedgerDevice = async (fingerprint: string, policy: HardwareWalletPolicy) => {
    const { policyId, policyHmac } = await registerWallet({
      walletType: 'ledger',
      policy: policy,
      options: {
        network: NEXT_PUBLIC_NETWORK,
      },
    });

    const policyString = policyId.toString('hex');
    const policyHmacString = policyHmac.toString('hex');

    const reg = {
      policyId: policyString,
      masterFingerprint: fingerprint,
      policyHmac: policyHmacString,
    }

    console.log('Register result:', reg);

    const res = await backendApi.addLedgerPolicy(walletId, reg);

    return {
      policyId: policyId,
      policyHmac: policyHmac,
    };
  };

  const getOrRegisterLedgerPolicyHmac = async (fingerprint: string, policy: HardwareWalletPolicy) => {
    const ledgerPolicy = await supabaseData.getLedgerPolicy(walletId, fingerprint);

    let hmac = null;
    if (!ledgerPolicy || ledgerPolicy.length === 0) {
      const { policyHmac } = await registerLedgerDevice(fingerprint, policy);
      hmac = policyHmac;
      console.log('registered ledger policy hmac');
    } else {
      hmac = Buffer.from(ledgerPolicy[0].policy_hmac_hex, 'hex');
      console.log('existing ledger policy hmac');
    }

    return hmac;
  }

  const fetchTransactionData = async (transactionId: string) => {
    const transactionData = await supabaseData.getUnsignedTransactionDetails(transactionId);

    const recipients = transactionData.unsigned_transaction_outputs.map(output => ({
      address: output.recipient_addresses?.address || '',
      amount: satsToCurrency(output.amount, 'BTC'),
      label: output.recipient_addresses?.label || '',
    }));

    const signers = transactionData.multi_sig_wallets.user_signers.map(signer => ({
      signer: signer.public_keys.label || signer.public_keys.device,
      status: 'pending' as SignerStatus,
    }));

    let status: TransactionStatus = transactionData.is_complete ? 'signed' : 'pending';
    if (transactionData.is_broadcasted) {
      status = 'broadcast';
    }

    if (transactionData.is_cancelled) {
      status = 'cancelled';
    }

    const amount = recipients.reduce((acc, recipient) => acc + recipient.amount, 0);

    const d = {
      id: transactionId,
      walletId: walletId,
      status: status,
      amount: amount,
      fee: satsToCurrency(transactionData.fee_base_currency_amount, 'BTC'),
      recipients: recipients,
      signatures: signers,
      psbt: transactionData.psbt_base64,
      createdAt: transactionData.created_at,
    };

    setTransaction(d);
  };

  const fetchTransactionSigners = async (transactionId: string) => {
    const txData = await supabaseData.getTransactionSigners(transactionId);

    // TODO fetch who signed the transaction
    const signerCards = txData.multi_sig_wallets.user_signers.map(signer => ({
      signer: signer.public_keys.label || signer.public_keys.device,
      state: 'ready' as const,
      timestamp: '',
    }));

    setSignerCards(signerCards);

    setSigningProgress(txData.signatures_count);
  };

  useEffect(() => {
    if (walletId && transactionId) {
      fetchWalletData(walletId);

      fetchTransactionData(transactionId);

      fetchTransactionSigners(transactionId);
    }
  }, [walletId, transactionId]);

  // Format BTC
  const formatBitcoin = (amount: number): string => {
    return amount.toFixed(8);
  };

  // Format timestamp
  const formatTimestamp = (timestamp: string): string => {
    return new Date(timestamp).toLocaleString();
  };

  // Reset device connection modal state
  const resetDeviceModal = (): void => {
    // Only reset signer card state if not confirming and not already confirmed
    if (selectedSigner && connectionState !== 'connected' && !isConfirmed) {
      setSignerCards(prev =>
        prev.map(card =>
          card.signer === selectedSigner ? { ...card, state: 'ready' as const } : card
        )
      );
    }

    // Reset all state variables
    setConnectionState('disconnected');
    setSelectedDeviceType(null);
    setSelectedSigner('');
    setIsConfirmed(false);
  };

  // Open device connection modal
  const openDeviceModal = (signer: string): void => {
    setSelectedSigner(signer);
    setIsConfirmed(false);

    // Update signer card state to signing
    setSignerCards(prev =>
      prev.map(card => (card.signer === signer ? { ...card, state: 'signing' as const } : card))
    );
    setConnectionState('disconnected');
    setSelectedDeviceType(null);
    setIsModalOpen(true);
  };

  // Simulate device connection
  const connectDevice = async (): Promise<void> => {
    if (!selectedDeviceType || !transaction?.psbt) {
      return;
    }

    setConnectionState('connecting');

    // TODO: Sign the PSBT with the device

    try {
      const { psbt } = transaction;

      console.log('PSBT to sign:', psbt);

      console.log('Connecting to device:', selectedDeviceType);

      const fingerprint = await getWalletFingerprint(selectedDeviceType, {});

      console.log('Fingerprint:', fingerprint);

      const policy = await supabaseData.getHarwareWalletPolicy(walletId);

      console.log('Policy:', policy);

      let policyHmac = null;
      if (selectedDeviceType === 'ledger') {
        policyHmac = await getOrRegisterLedgerPolicyHmac(fingerprint, policy);
      }

      const options = {
        network: NEXT_PUBLIC_NETWORK,
      }

      // Sign the PSBT with the device
      const signedPsbt = await signPsbt({
        walletType: selectedDeviceType,
        policy: policy,
        psbt: psbt,
        options: options,
        policyHmac: policyHmac,
      });

      console.log('Signed PSBT:', signedPsbt);

      // TODO: send signed PSBT to backend

      console.log('Fingerprint:', fingerprint);

      setConnectionState('connected');
    } catch (error) {
      console.error('Error connecting to device:', error);
      setConnectionState('disconnected');
      setIsModalOpen(false);
    }

    // // Simulate connection process
    // setTimeout(() => {
    //   setConnectionState('verifying');

    //   // Simulate signature verification
    //   setTimeout(() => {
    //     setConnectionState('connected');
    //   }, 1500);
    // }, 2000);
  };

  // Handle signature confirmation
  const confirmSignature = (): void => {
    if (!transaction || !wallet) return;

    // Mark as confirmed to prevent reset
    setIsConfirmed(true);

    // Update signer card state immediately to signed
    setSignerCards(prev =>
      prev.map(card =>
        card.signer === selectedSigner
          ? { ...card, state: 'signed' as const, timestamp: new Date().toISOString() }
          : card
      )
    );

    // Update signing progress
    setSigningProgress(prev => prev + 1);

    // Update transaction state
    setTransaction(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        signatures: prev.signatures.map(sig =>
          sig.signer === selectedSigner
            ? { ...sig, status: 'signed' as const, timestamp: new Date().toISOString() }
            : sig
        ),
      };
    });

    // Close modal after a brief delay to allow state to update
    setTimeout(() => {
      setIsModalOpen(false);
    }, 500);
  };

  // If data is not loaded yet, show a loading state
  if (!wallet || !transaction) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading transaction details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.push(`/user/wallet/${walletId}`)}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl md:text-3xl font-bold">Transaction Confirmation</h1>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="font-medium">{wallet.name}</h2>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="outline">{wallet.scheme} Multi-Signature</Badge>
            <p className="text-sm text-muted-foreground">Transaction ID: {transaction.id}</p>
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="space-y-6">
            <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
              <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <AlertTitle>Transaction Confirmation</AlertTitle>
              <AlertDescription>
                {hasReachedThreshold
                  ? `All required signatures have been collected. You can now finalize and send the transaction.`
                  : `This transaction requires ${requiredSignatures} signatures to be broadcast. Connect your hardware wallet to sign the transaction.`}
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">Signature Progress</h3>
                <Badge variant={hasReachedThreshold ? 'default' : 'outline'}>
                  {signingProgress} of {requiredSignatures} Signatures
                </Badge>
              </div>

              <Progress
                value={(signingProgress / requiredSignatures) * 100}
                className={`h-2 ${hasReachedThreshold ? 'bg-green-100 dark:bg-green-900' : ''}`}
              />

              <div className="space-y-4">
                {signerCards.map((card, index) => (
                  <Card
                    key={index}
                    className={`border-2 ${
                      card.state === 'signing'
                        ? 'border-blue-500 dark:border-blue-400'
                        : card.state === 'signed'
                          ? 'border-green-500 dark:border-green-400'
                          : ''
                    }`}
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              card.state === 'signed'
                                ? 'bg-green-100 dark:bg-green-900'
                                : card.state === 'signing'
                                  ? 'bg-blue-100 dark:bg-blue-900'
                                  : 'bg-muted'
                            }`}
                          >
                            {card.state === 'signed' ? (
                              <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                            ) : card.state === 'signing' ? (
                              <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full" />
                            ) : (
                              <KeyRound className="h-4 w-4 text-muted-foreground" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-medium">
                              {card.signer}
                              {card.state === 'signed' && (
                                <Badge variant="outline" className="ml-2">
                                  Signed
                                </Badge>
                              )}
                              {card.state === 'signing' && (
                                <Badge
                                  variant="outline"
                                  className="ml-2 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300"
                                >
                                  Signing...
                                </Badge>
                              )}
                            </h4>
                            <p className="text-sm text-muted-foreground">
                              {card.state === 'signed'
                                ? `Signed on ${formatTimestamp(card.timestamp!)}`
                                : card.state === 'signing'
                                  ? 'Currently signing...'
                                  : 'Ready to sign'}
                            </p>
                          </div>
                        </div>

                        {card.state === 'ready' && !isOtherUserSigning && !hasReachedThreshold && (
                          <Button
                            onClick={() => openDeviceModal(card.signer)}
                            disabled={isOtherUserSigning}
                          >
                            Sign Transaction
                          </Button>
                        )}

                        {card.state === 'signed' && (
                          <Button variant="ghost" size="icon" disabled>
                            <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                          </Button>
                        )}

                        {card.state === 'signing' && (
                          <Button variant="ghost" size="icon" disabled>
                            <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full" />
                          </Button>
                        )}

                        {card.state === 'ready' && hasReachedThreshold && (
                          <Badge variant="outline" className="bg-gray-100 dark:bg-gray-800">
                            Not needed
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h3 className="text-lg font-medium">Transaction Details</h3>

              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="py-3 px-4 text-left text-sm font-medium">Recipient</th>
                      <th className="py-3 px-4 text-left text-sm font-medium">Label</th>
                      <th className="py-3 px-4 text-right text-sm font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transaction.recipients.map((recipient, index) => (
                      <tr key={index} className="border-t">
                        <td className="py-3 px-4 text-sm font-mono break-all">
                          {recipient.address.substring(0, 10)}...
                          {recipient.address.substring(recipient.address.length - 10)}
                        </td>
                        <td className="py-3 px-4 text-sm">{recipient.label || '-'}</td>
                        <td className="py-3 px-4 text-sm text-right">
                          {formatBitcoin(recipient.amount)} BTC
                        </td>
                      </tr>
                    ))}

                    <tr className="border-t bg-muted/30">
                      <td colSpan={2} className="py-3 px-4 text-sm font-medium">
                        Network Fee
                      </td>
                      <td className="py-3 px-4 text-sm text-right">
                        {formatBitcoin(transaction.fee)} BTC
                      </td>
                    </tr>

                    <tr className="border-t bg-muted/50">
                      <td colSpan={2} className="py-3 px-4 text-sm font-medium">
                        Total
                      </td>
                      <td className="py-3 px-4 text-sm font-medium text-right">
                        {formatBitcoin(transaction.amount + transaction.fee)} BTC
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className="border-t p-6 flex justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => router.push(`/user/wallet/${walletId}`)}>
              Return to Wallet
            </Button>

            <Select
              value={currentUser}
              onValueChange={setCurrentUser}
              disabled={isOtherUserSigning}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Select user" />
              </SelectTrigger>
              <SelectContent>
                {wallet.signers.map(signer => (
                  <SelectItem key={signer.name} value={signer.name}>
                    {signer.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {hasReachedThreshold ? (
            <Link href={`/user/wallet/${walletId}/transactions/${transaction.id}/finalize`}>
              <Button className="bg-green-600 hover:bg-green-700">
                Finalize and Send Transaction
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          ) : (
            <Button
              onClick={() => {
                const nextPendingSigner = transaction.signatures.find(
                  sig => sig.status === 'pending'
                );
                if (nextPendingSigner && !isOtherUserSigning) {
                  openDeviceModal(nextPendingSigner.signer);
                }
              }}
              disabled={isOtherUserSigning}
            >
              {isOtherUserSigning ? 'Signing...' : 'Sign Next'}
              {isOtherUserSigning && (
                <div className="ml-2 animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
              )}
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* Device connection modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Connect Hardware Wallet</DialogTitle>
            <DialogDescription>
              Connect your hardware wallet to sign the transaction
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="device-type">Select Hardware Wallet</Label>
              <Select
                value={selectedDeviceType || undefined}
                onValueChange={(value: string) => setSelectedDeviceType(value as WalletType)}
                disabled={
                  connectionState === 'connecting' ||
                  connectionState === 'verifying' ||
                  connectionState === 'connected'
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select device type" />
                </SelectTrigger>
                <SelectContent>
                  {HARDWARE_WALLETS.map(device => (
                    <SelectItem key={device.id} value={device.id}>
                      {device.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {connectionState === 'connecting' && (
              <div className="p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                    <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full" />
                  </div>
                  <div>
                    <h4 className="font-medium">Connecting to Device</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      Please connect your hardware wallet and follow the prompts on the device
                    </p>
                  </div>
                </div>
              </div>
            )}

            {connectionState === 'verifying' && (
              <div className="p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                    <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full" />
                  </div>
                  <div>
                    <h4 className="font-medium">Verifying Transaction</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      Please verify the transaction details on your hardware wallet
                    </p>
                  </div>
                </div>
              </div>
            )}

            {connectionState === 'connected' && (
              <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-md">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                    <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <h4 className="font-medium">Transaction Signed</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      Transaction signature verified successfully
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              variant="outline"
              onClick={() => {
                setIsModalOpen(false);
                resetDeviceModal();
              }}
              disabled={connectionState === 'connecting' || connectionState === 'verifying'}
            >
              Cancel
            </Button>
            <div className="flex gap-2">
              {(connectionState === 'error' || connectionState === 'disconnected') && (
                <Button onClick={connectDevice} disabled={!selectedDeviceType}>
                  Connect Device
                </Button>
              )}

              {connectionState === 'connected' && (
                <Button onClick={confirmSignature}>Confirm Signature</Button>
              )}

              {(connectionState === 'connecting' || connectionState === 'verifying') && (
                <Button disabled>
                  <span className="mr-2">
                    <svg
                      className="animate-spin h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                  </span>
                  Processing...
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
