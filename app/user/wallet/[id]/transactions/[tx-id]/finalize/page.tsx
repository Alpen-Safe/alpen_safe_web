'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, ExternalLink, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { createClient } from '@/utils/supabase/client';
import SupabaseData from '@/lib/supabase-data';
import BackendApi from '@/lib/api/backend';
import { NEXT_PUBLIC_BACKEND_URL } from '@/lib/conf';
import { TransactionData } from '@/lib/types';
import { fetchUnsignedTransactionData } from '@/lib/fetchers';




const supabase = createClient();
const supabaseData = new SupabaseData(supabase);
const backendApi = new BackendApi({ baseUrl: NEXT_PUBLIC_BACKEND_URL });

export default function FinalizeTransactionPage() {
  const router = useRouter();
  const params = useParams();
  const walletId = params?.id as string;
  const transactionId = params?.['tx-id'] as string;

  // State
  const [transaction, setTransaction] = useState<TransactionData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Format BTC
  const formatBitcoin = (amount: number): string => {
    return amount.toFixed(8);
  };

  // Format timestamp
  const formatTimestamp = (timestamp: string): string => {
    return new Date(timestamp).toLocaleString();
  };

  // Calculate total input amount - for display purposes only with mock data
  const calculateTotalInput = (): number => {
    // In a real app, this would use actual input data from the transaction
    return transaction ? transaction.amount + transaction.fee : 0;
  };

  // Calculate total output amount
  const calculateTotalOutput = (): number => {
    if (!transaction) return 0;
    return transaction.recipients.reduce((sum, output) => sum + output.amount, 0);
  };

  // Truncate transaction ID
  const truncateTxid = (txid: string): string => {
    return `${txid.substring(0, 10)}...${txid.substring(txid.length - 10)}`;
  };

  // Get mempool explorer URL
  const getMempoolUrl = (txid: string): string => {
    return `https://mempool.space/tx/${txid}`;
  };

  const broadcastTransactionIfNeeded = async (walletId: string, transactionId: string) => {
    const transactionData = await fetchUnsignedTransactionData(transactionId, walletId);

    console.log('Transaction data', transactionData);

    setTransaction(transactionData);

    if (transactionData.status === 'broadcast' || transactionData.status === 'confirmed') {
      setIsLoading(false);
      return;
    }

    if (transactionData.status !== 'signed') {
      setIsLoading(false);
      setError('Transaction has not collected enough signatures');
      return;
    }

    console.log('Broadcasting transaction', transactionId);

    try {
      const broadcastedTransaction = await backendApi.broadcastTransaction(walletId, {
        unsignedTransactionId: transactionId,
      });
  
      setIsLoading(false);
      setTransaction({
        ...transactionData,
        status: 'broadcast',
        txid: broadcastedTransaction.txid,
      });

      return broadcastedTransaction;
    } catch (err) {
      setIsLoading(false);
      setError('Failed to broadcast transaction');
      console.error('Broadcast error:', err);
      return null;
    }
  }

  // Simulate loading transaction data
  useEffect(() => {
    if (walletId && transactionId) {
      broadcastTransactionIfNeeded(walletId, transactionId);
    }
  }, [walletId, transactionId]);

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Broadcasting transaction...</p>
        </div>
      </div>
    );
  }

  // Show error if there is one
  if (error) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <Link href={`/user/wallet/${walletId}`}>
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold">Transaction Error</h1>
        </div>

        <Card>
          <CardContent className="pt-6">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Transaction Failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </CardContent>
          <CardFooter className="border-t p-6">
            <Link href={`/user/wallet/${walletId}`}>
              <Button>Return to Wallet</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Show error if transaction is not found
  if (!transaction) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <Alert variant="destructive" className="max-w-md">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            Transaction not found or failed to load. Please try again.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <Link href={`/user/wallet/${walletId}`}>
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-2xl md:text-3xl font-bold">Transaction Broadcast</h1>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between">
            <span>Transaction Details</span>
            <Badge className="bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300">
              {transaction.status === 'confirmed' ? 'Confirmed' : 'Pending'}
            </Badge>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-8">
          <Alert className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
            <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
            <AlertTitle>
              {transaction.status === 'confirmed' 
                ? 'Transaction Confirmed' 
                : 'Transaction Broadcast Successfully'}
            </AlertTitle>
                          <AlertDescription>
                {transaction.status === 'confirmed'
                  ? 'Your transaction has been confirmed on the Bitcoin network.'
                  : 'Your transaction has been successfully broadcast to the Bitcoin network and is awaiting confirmation.'}
              </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-muted-foreground">Transaction ID</h3>
              <a
                href={transaction.txid ? getMempoolUrl(transaction.txid) : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center text-blue-600 dark:text-blue-400 hover:underline font-mono text-sm"
              >
                {transaction.txid || 'Pending...'}
                <ExternalLink className="h-3 w-3 ml-1" />
              </a>
            </div>

            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-muted-foreground">Timestamp</h3>
              <span className="text-sm">{formatTimestamp(transaction.createdAt)}</span>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h3 className="text-lg font-medium">Transaction Summary</h3>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="py-3 px-4 text-left text-sm font-medium">Address</th>
                    <th className="py-3 px-4 text-left text-sm font-medium">Label</th>
                    <th className="py-3 px-4 text-right text-sm font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transaction.recipients.map((output, index) => (
                    <tr key={index} className="border-t">
                      <td className="py-3 px-4 text-sm font-mono break-all">
                        {output.address.substring(0, 10)}...
                        {output.address.substring(output.address.length - 10)}
                      </td>
                      <td className="py-3 px-4 text-sm">{output.label || '-'}</td>
                      <td className="py-3 px-4 text-sm text-right">
                        {formatBitcoin(output.amount)} BTC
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
                      Total Outputs
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-right">
                      {formatBitcoin(calculateTotalOutput())} BTC
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>

        <CardFooter className="border-t p-6">
          <div className="flex justify-between w-full">
            <Link href={`/user/wallet/${walletId}`}>
              <Button variant="outline">Return to Wallet</Button>
            </Link>

            <a 
              href={transaction.txid ? getMempoolUrl(transaction.txid) : '#'} 
              target="_blank" 
              rel="noopener noreferrer"
            >
              <Button variant="secondary">
                View on Block Explorer
                <ExternalLink className="h-4 w-4 ml-2" />
              </Button>
            </a>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
