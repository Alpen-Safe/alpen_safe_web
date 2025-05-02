"use client"

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  AlertCircle, 
  Info, 
  ChevronLeft, 
  ChevronRight,
  Shield,
  Users,
  ArrowRight,
  Check
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardFooter, 
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { ProgressSteps } from "@/components/progress-steps";
import { createClient } from "@/utils/supabase/client";
import SupabaseData from "@/lib/supabase-data";
import BackendApi from "@/lib/api/backend";
import { NEXT_PUBLIC_BACKEND_URL } from "@/lib/conf";
import { satsToCurrency, currencyToSats } from "@/lib/utils";



// Mock wallet data type and example
interface WalletData {
  id: string;
  name: string;
  balance: number;
  value: number;
  scheme: string;
  signers: Array<{
    name: string;
    status: string;
  }>;
}

// Mock recipient type
interface Recipient {
  id: string;
  address: string;
  amount: string;
  label: string;
}

export default function SendTransactionPage() {
  const router = useRouter();
  const params = useParams();
  const walletId = params?.id as string;

  const supabase = createClient();
  const supabaseData = new SupabaseData(supabase);
  const backendApi = new BackendApi({ baseUrl: NEXT_PUBLIC_BACKEND_URL });
  
  // States
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [recipients, setRecipients] = useState<Recipient[]>([
    { id: "recipient-1", address: "", amount: "", label: "" }
  ]);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [feePerByte, setFeePerByte] = useState<string>("3");
  const [feeType, setFeeType] = useState<string>("regular");
  const [isCreatingTransaction, setIsCreatingTransaction] = useState<boolean>(false);
  const [transactionId, setTransactionId] = useState<string>("");
  const [estimatedSize, setEstimatedSize] = useState<number>(225); // Estimated tx size in vbytes
  const [bitcoinDenomination, setBitcoinDenomination] = useState<string>("BTC");
  
  // Calculate total amount
  const totalAmount = recipients.reduce(
    (sum, recipient) => sum + (parseFloat(recipient.amount) || 0), 
    0
  );
  
  // Calculate fee in BTC based on sat/vB rate and estimated size
  const feeInBTC = (parseFloat(feePerByte) * estimatedSize) / 100000000;
  
  // Add potential fee
  const totalWithFee = totalAmount + feeInBTC;
  
  // Check if we have sufficient balance
  const hasSufficientBalance = wallet ? totalWithFee <= wallet.balance : false;
  
  // Fetch wallet data when walletId changes
  useEffect(() => {

    const loadWalletData = async () => {
      const walletData = await supabaseData.getWalletInfo(walletId);
      const walletBalance = await supabaseData.getWalletBalance(walletId);

      const signers = walletData.user_signers.map((signer) => ({
        name: signer.public_keys.label || signer.public_keys.device,
        status: 'active',
      }));

      const walletDataExtended = {
        id: walletId,
        name: walletData.name,
        balance: satsToCurrency(walletBalance.balance, 'BTC'),
        value: satsToCurrency(walletBalance.balance, 'USD'),
        scheme: `${walletData.m} of ${walletData.n}`,
        signers: signers,
      }

      setWallet(walletDataExtended);
    }

    loadWalletData();
  }, [walletId]);
  
  // Format BTC
  const formatBitcoin = (amount: number): string => {
    return amount.toFixed(8);
  };
  
  // Handle adding a new recipient
  const addRecipient = (): void => {
    setRecipients([
      ...recipients,
      { 
        id: `recipient-${recipients.length + 1}-${Date.now()}`, 
        address: "", 
        amount: "", 
        label: "" 
      }
    ]);
  };
  
  // Handle removing a recipient
  const removeRecipient = (id: string): void => {
    if (recipients.length > 1) {
      setRecipients(recipients.filter(recipient => recipient.id !== id));
    }
  };
  
  // Update recipient field
  const updateRecipient = (id: string, field: keyof Recipient, value: string): void => {
    setRecipients(
      recipients.map(recipient => 
        recipient.id === id ? { ...recipient, [field]: value } : recipient
      )
    );
  };
  
  // Handle fee type selection
  const handleFeeTypeChange = (value: string): void => {
    setFeeType(value);
    
    // Set default fee amounts based on selection (in sat/vB)
    switch (value) {
      case "low":
        setFeePerByte("1");
        break;
      case "regular":
        setFeePerByte("3");
        break;
      case "priority":
        setFeePerByte("5");
        break;
      case "custom":
        // Keep current fee for custom
        break;
      default:
        setFeePerByte("3");
    }
  };
  
  // Check if form is valid for current step
  const isFormValid = (): boolean => {
    if (currentStep === 1) {
      return recipients.every(recipient => 
        recipient.address.trim() !== "" && 
        parseFloat(recipient.amount) > 0
      ) && hasSufficientBalance;
    }
    return true;
  };
  
  // Handle creating transaction
  const handleCreateTransaction = async () => {
    try {
      setIsCreatingTransaction(true);

      const request = {
        receivers: recipients.map((recipient) => ({
          address: recipient.address,
          value: currencyToSats(parseFloat(recipient.amount), bitcoinDenomination),
          label: recipient.label,
        })),
        feePerByte: parseInt(feePerByte),
      };

      console.log('tx initiate request', request);
      const res = await backendApi.initiateTransaction(walletId, request);

      setTransactionId(res.internalTransactionId);
      setIsCreatingTransaction(false);
      setCurrentStep(3);
    } catch (error) {
      console.error('Error creating transaction', error);
      setIsCreatingTransaction(false);
    }
  };
  
  // If wallet data is not loaded yet, show a loading state
  if (!wallet) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-muted animate-pulse" />
          <div className="h-9 w-40 bg-muted rounded-md animate-pulse" />
        </div>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="h-5 w-32 bg-muted rounded-md animate-pulse mb-2" />
            <div className="flex items-center gap-2 mt-1">
              <div className="h-5 w-24 bg-muted rounded-full animate-pulse" />
              <div className="h-4 w-36 bg-muted rounded-md animate-pulse" />
            </div>
          </div>
        </div>
        
        <div className="flex justify-between mb-2">
          {[1, 2, 3].map((step) => (
            <div key={step} className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-muted animate-pulse mb-2" />
              <div className="h-4 w-16 bg-muted rounded-md animate-pulse" />
            </div>
          ))}
        </div>
        
        <div className="rounded-lg border overflow-hidden">
          <div className="p-6 space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-5 w-24 bg-muted rounded-md animate-pulse" />
                <div className="h-8 w-32 bg-muted rounded-md animate-pulse" />
              </div>
              
              <div className="p-4 border rounded-lg space-y-4">
                <div className="flex items-center justify-between">
                  <div className="h-5 w-28 bg-muted rounded-md animate-pulse" />
                  <div className="h-8 w-8 bg-muted rounded-full animate-pulse" />
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="h-4 w-32 bg-muted rounded-md animate-pulse" />
                    <div className="h-10 w-full bg-muted rounded-md animate-pulse" />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="h-4 w-24 bg-muted rounded-md animate-pulse" />
                      <div className="h-10 w-full bg-muted rounded-md animate-pulse" />
                    </div>
                    
                    <div className="space-y-2">
                      <div className="h-4 w-24 bg-muted rounded-md animate-pulse" />
                      <div className="h-10 w-full bg-muted rounded-md animate-pulse" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="border-t p-6 flex justify-between">
            <div className="h-10 w-24 bg-muted rounded-md animate-pulse" />
            <div className="h-10 w-24 bg-muted rounded-md animate-pulse" />
          </div>
        </div>
      </div>
    );
  }
  
  // Render steps progress
  const renderProgress = () => (
    <ProgressSteps
      steps={[
        { label: "Recipients", icon: Users },
        { label: "Review", icon: Shield },
        { label: "Approve", icon: Check }
      ]}
      currentStep={currentStep}
    />
  );
  
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => router.push(`/user/wallet/${walletId}`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl md:text-3xl font-bold">Send Bitcoin</h1>
      </div>
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="font-medium">{wallet.name}</h2>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="outline">{wallet.scheme} Multi-Signature</Badge>
            <p className="text-sm text-muted-foreground">
              Balance: {formatBitcoin(wallet.balance)} BTC
            </p>
          </div>
        </div>
      </div>
      
      {renderProgress()}
      
      <Card>
        <CardContent className="p-6">
          {/* Step 1: Add Recipients */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium">Recipients</h3>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={addRecipient}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Recipient
                  </Button>
                </div>
                
                {recipients.map((recipient, index) => (
                  <div 
                    key={recipient.id} 
                    className="p-4 border rounded-lg space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Recipient {index + 1}</h4>
                      {recipients.length > 1 && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => removeRecipient(recipient.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      )}
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor={`address-${recipient.id}`}>Bitcoin Address</Label>
                        <Input 
                          id={`address-${recipient.id}`}
                          placeholder="Enter recipient Bitcoin address"
                          value={recipient.address}
                          onChange={(e) => updateRecipient(recipient.id, "address", e.target.value)}
                          className="font-mono text-sm"
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`amount-${recipient.id}`}>Amount (BTC)</Label>
                          <Input 
                            id={`amount-${recipient.id}`}
                            type="number"
                            placeholder="0.00000000"
                            min="0"
                            step="0.00000001"
                            value={recipient.amount}
                            onChange={(e) => updateRecipient(recipient.id, "amount", e.target.value)}
                            onWheel={(e) => e.currentTarget.blur()}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor={`label-${recipient.id}`}>Label (Optional)</Label>
                          <Input 
                            id={`label-${recipient.id}`}
                            placeholder="E.g., Office Rent, Client Payment"
                            value={recipient.label}
                            onChange={(e) => updateRecipient(recipient.id, "label", e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-medium">Transaction Fee</h3>
                  <div className="relative group">
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-72 p-3 bg-popover text-popover-foreground text-sm rounded-md shadow-md opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity z-50 pointer-events-none border">
                      <p className="font-medium mb-1">About Transaction Fees</p>
                      <p>Fees are measured in sat/vB (satoshis per virtual byte). Higher fees increase the likelihood of your transaction being processed quickly. Current network conditions may affect confirmation times.</p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Fee Priority</Label>
                  <Select
                    value={feeType}
                    onValueChange={handleFeeTypeChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select fee priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low Priority (Slower)</SelectItem>
                      <SelectItem value="regular">Regular</SelectItem>
                      <SelectItem value="priority">High Priority (Faster)</SelectItem>
                      <SelectItem value="custom">Custom Fee</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {feeType === "custom" && (
                  <div className="space-y-2">
                    <Label htmlFor="custom-fee">Custom Fee (sat/vB)</Label>
                    <Input 
                      id="custom-fee"
                      type="number"
                      placeholder="0"
                      min="1"
                      step="1"
                      value={feePerByte}
                      onChange={(e) => setFeePerByte(e.target.value)}
                    />
                  </div>
                )}
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Fee Rate:</span>
                  <span>{parseFloat(feePerByte)} sat/vB</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Total Bitcoin Amount:</span>
                  <span className="font-bold">{totalAmount.toFixed(8)} BTC</span>
                </div>
              </div>
              
              {!hasSufficientBalance && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Insufficient Balance</AlertTitle>
                  <AlertDescription>
                    Your current wallet balance ({formatBitcoin(wallet.balance)} BTC) is not enough to cover this transaction.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
          
          {/* Step 2: Review Transaction */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
                <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertTitle>Review Transaction</AlertTitle>
                <AlertDescription>
                  Please verify all transaction details before creating the transaction.
                  Once created, signers will need to approve it.
                </AlertDescription>
              </Alert>
              
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Transaction Summary</h3>
                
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
                      {recipients.map((recipient, index) => (
                        <tr key={recipient.id} className="border-t">
                          <td className="py-3 px-4 text-sm font-mono break-all">
                            {recipient.address.substring(0, 10)}...{recipient.address.substring(recipient.address.length - 10)}
                          </td>
                          <td className="py-3 px-4 text-sm">
                            {recipient.label || "-"}
                          </td>
                          <td className="py-3 px-4 text-sm text-right">
                            {parseFloat(recipient.amount).toFixed(8)} BTC
                          </td>
                        </tr>
                      ))}
                      
                      <tr className="border-t bg-muted/30">
                        <td colSpan={2} className="py-3 px-4 text-sm font-medium">
                          Network Fee
                        </td>
                        <td className="py-3 px-4 text-sm text-right">
                          {parseFloat(feePerByte)} sat/vB
                        </td>
                      </tr>
                      
                      <tr className="border-t bg-muted/50">
                        <td colSpan={2} className="py-3 px-4 text-sm font-medium">
                          Total
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-right">
                          {totalAmount.toFixed(8)} BTC
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Multi-Signature Approval</h3>
                
                <div className="p-4 border rounded-lg bg-muted/30 space-y-3">
                  <p className="text-sm">
                    This transaction requires {wallet.scheme.split(" ")[0]} signatures from the following signers:
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {wallet.signers.map((signer, index) => (
                      <Badge 
                        key={index} 
                        variant={signer.status === "active" ? "default" : "secondary"}
                        className="font-normal"
                      >
                        {signer.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* Step 3: Transaction Created */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="text-center space-y-4 py-4">
                <div className="w-20 h-20 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto">
                  <Check className="h-10 w-10 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="text-xl font-medium">Transaction Created</h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  The transaction has been created and is now waiting for approval from the required signers.
                </p>
              </div>
              
              <div className="border rounded-lg p-4">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Transaction ID</p>
                  <p className="font-mono font-medium">{transactionId}</p>
                </div>
              </div>
              
              <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
                <Info className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertTitle>Next Steps</AlertTitle>
                <AlertDescription>
                  <p className="mb-2">
                    To complete this transaction, follow these steps:
                  </p>
                  <ol className="list-decimal pl-5 space-y-1">
                    <li>Notify the required signers to review and approve the transaction</li>
                    <li>Each signer will need to connect their hardware wallet to sign</li>
                    <li>Once {wallet.scheme.split(" ")[0]} signatures are collected, the transaction will be broadcast</li>
                  </ol>
                </AlertDescription>
              </Alert>
              
              <div className="p-4 border rounded-lg bg-muted/30">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h4 className="font-medium">Approval Status</h4>
                    <p className="text-sm text-muted-foreground">
                      0 of {wallet.scheme.split(" ")[0]} required signatures collected
                    </p>
                  </div>
                  <Button onClick={() => router.push(`/user/wallet/${walletId}/transactions/${transactionId}`)}>
                    View Details
                  </Button>
                </div>
                <Progress value={0} className="h-2 mt-4" />
              </div>
            </div>
          )}
        </CardContent>
        
        <CardFooter className="border-t p-6 flex justify-between">
          {currentStep < 3 ? (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  if (currentStep > 1) {
                    setCurrentStep(currentStep - 1);
                  } else {
                    router.push(`/user/wallet/${walletId}`);
                  }
                }}
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                {currentStep === 1 ? "Cancel" : "Back"}
              </Button>
              
              <Button
                onClick={() => {
                  if (currentStep === 1) {
                    setCurrentStep(2);
                  } else if (currentStep === 2) {
                    handleCreateTransaction();
                  }
                }}
                disabled={!isFormValid() || isCreatingTransaction}
              >
                {currentStep === 1 ? "Continue" : isCreatingTransaction ? "Creating..." : "Create Transaction"}
                {isCreatingTransaction ? (
                  <div className="ml-2 animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <ChevronRight className="h-4 w-4 ml-2" />
                )}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => router.push(`/user/wallet/${walletId}`)}
              >
                Return to Wallet
              </Button>
              
              <Button
                onClick={() => router.push(`/user/wallet/${walletId}/transactions/${transactionId}`)}
              >
                View Transaction Details
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}