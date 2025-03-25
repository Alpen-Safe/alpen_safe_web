"use client"

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

// Types
interface TransactionInput {
  txid: string;
  vout: number;
  address: string;
  amount: number;
}

interface TransactionOutput {
  address: string;
  amount: number;
  label?: string;
}

interface FinalizedTransaction {
  id: string;
  walletId: string;
  status: "confirmed" | "pending";
  inputs: TransactionInput[];
  outputs: TransactionOutput[];
  fee: number;
  txid: string;
  confirmations: number;
  timestamp: string;
}

// Mock data
const mockTransaction: FinalizedTransaction = {
  id: "tx-1",
  walletId: "wallet-1",
  status: "pending",
  inputs: [
    {
      txid: "7f8e0d5a3b1c2e9f4a6b8c0d2e9f4a6b8c0d2e9f4a6b8c0d2e9f4a6b8c0d2e9f",
      vout: 0,
      address: "bc1q83w5z7xd8nkj53hhxvqd6ys3pj0e6tzhkzx0tf",
      amount: 0.25
    },
    {
      txid: "3a2b1c4d5e6f7g8h9i0j1k2l3m4n5o6p7q8r9s0t1u2v3w4x5y6z7a8b9c0d1e2f",
      vout: 1,
      address: "bc1q83w5z7xd8nkj53hhxvqd6ys3pj0e6tzhkzx0tf",
      amount: 0.15
    }
  ],
  outputs: [
    {
      address: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
      amount: 0.1,
      label: "Office Rent"
    },
    {
      address: "bc1q83w5z7xd8nkj53hhxvqd6ys3pj0e6tzhkzx0tf",
      amount: 0.299,
      label: "Change"
    }
  ],
  fee: 0.001,
  txid: "1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p7q8r9s0t1u2v3w4x5y6z7a8b9c0d1e2f",
  confirmations: 0,
  timestamp: "2024-05-01T14:32:45Z"
};

export default function FinalizeTransactionPage() {
  const router = useRouter();
  const params = useParams();
  const walletId = params?.id as string;
  const transactionId = params?.["tx-id"] as string;
  
  // State
  const [transaction, setTransaction] = useState<FinalizedTransaction | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  
  // Format BTC
  const formatBitcoin = (amount: number): string => {
    return amount.toFixed(8);
  };
  
  // Format timestamp
  const formatTimestamp = (timestamp: string): string => {
    return new Date(timestamp).toLocaleString();
  };
  
  // Calculate total input amount
  const calculateTotalInput = (): number => {
    if (!transaction) return 0;
    return transaction.inputs.reduce((sum, input) => sum + input.amount, 0);
  };
  
  // Calculate total output amount
  const calculateTotalOutput = (): number => {
    if (!transaction) return 0;
    return transaction.outputs.reduce((sum, output) => sum + output.amount, 0);
  };
  
  // Truncate transaction ID
  const truncateTxid = (txid: string): string => {
    return `${txid.substring(0, 10)}...${txid.substring(txid.length - 10)}`;
  };
  
  // Get mempool explorer URL
  const getMempoolUrl = (txid: string): string => {
    return `https://mempool.space/tx/${txid}`;
  };
  
  // Simulate loading transaction data
  useEffect(() => {
    if (walletId && transactionId) {
      // Simulate API fetch
      setTimeout(() => {
        setTransaction({
          ...mockTransaction,
          id: transactionId,
          walletId: walletId
        });
        setIsLoading(false);
      }, 1000);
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
              {transaction.status === "confirmed" ? "Confirmed" : "Pending"}
            </Badge>
          </CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-8">
          <Alert className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
            <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
            <AlertTitle>Transaction Broadcast Successfully</AlertTitle>
            <AlertDescription>
              Your transaction has been successfully broadcast to the Bitcoin network and is awaiting confirmation.
              {transaction.confirmations > 0 && ` Current confirmations: ${transaction.confirmations}`}
            </AlertDescription>
          </Alert>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-muted-foreground">Transaction ID</h3>
              <a 
                href={getMempoolUrl(transaction.txid)} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center text-blue-600 dark:text-blue-400 hover:underline font-mono text-sm"
              >
                {transaction.txid}
                <ExternalLink className="h-3 w-3 ml-1" />
              </a>
            </div>
            
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-muted-foreground">Timestamp</h3>
              <span className="text-sm">{formatTimestamp(transaction.timestamp)}</span>
            </div>
          </div>
          
          <Separator />
          
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Inputs</h3>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="py-3 px-4 text-left text-sm font-medium">Transaction ID</th>
                    <th className="py-3 px-4 text-left text-sm font-medium">Vout</th>
                    <th className="py-3 px-4 text-left text-sm font-medium">Address</th>
                    <th className="py-3 px-4 text-right text-sm font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transaction.inputs.map((input, index) => (
                    <tr key={index} className="border-t">
                      <td className="py-3 px-4 text-sm font-mono break-all">
                        <a 
                          href={getMempoolUrl(input.txid)} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          {truncateTxid(input.txid)}
                        </a>
                      </td>
                      <td className="py-3 px-4 text-sm">{input.vout}</td>
                      <td className="py-3 px-4 text-sm font-mono break-all">
                        {input.address.substring(0, 8)}...{input.address.substring(input.address.length - 8)}
                      </td>
                      <td className="py-3 px-4 text-sm text-right">
                        {formatBitcoin(input.amount)} BTC
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t bg-muted/50">
                    <td colSpan={3} className="py-3 px-4 text-sm font-medium">
                      Total Inputs
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-right">
                      {formatBitcoin(calculateTotalInput())} BTC
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Outputs</h3>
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
                  {transaction.outputs.map((output, index) => (
                    <tr key={index} className="border-t">
                      <td className="py-3 px-4 text-sm font-mono break-all">
                        {output.address.substring(0, 10)}...{output.address.substring(output.address.length - 10)}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {output.label || "-"}
                      </td>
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
              <Button variant="outline">
                Return to Wallet
              </Button>
            </Link>
            
            <a 
              href={getMempoolUrl(transaction.txid)} 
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