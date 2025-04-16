"use client"

import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { CheckCircle2, ArrowRight, Download, Copy, ClipboardCheck, Shield, Info, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import SupabaseData from "@/lib/supabase-data";
import { createClient } from "@/utils/supabase/client";

interface Signer {
  device: string;
  publicKey: string;
}

interface WalletInfo {
  name: string;
  scheme: string;
  walletAddress: string;
  recoveryFile: string;
  signers: Signer[];
  alpenRecoveryKey: string;
}

export default function WalletSuccessPage() {
  const router = useRouter();
  const params = useParams();
  const walletId = params?.id as string;
  const supabase = createClient();
  const supabaseData = new SupabaseData(supabase);

  const [progress, setProgress] = useState(100);
  const [copyState, setCopyState] = useState({
    address: false,
    xpub: false
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Mock wallet data - in a real app, this would come from the previous step or API
  const [walletInfo, setWalletInfo] = useState<WalletInfo>({
    name: "",
    scheme: "",
    walletAddress: "",
    recoveryFile: "",
    signers: [],
    alpenRecoveryKey: ""
  });

  useEffect(() => {
    fetchWalletData();
  }, [walletId]);
  
  const fetchWalletData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const walletData = await supabaseData.getSensitiveWalletInfo(walletId);
      console.log(walletData);

      const scheme = `${walletData.m}-of-${walletData.n}`;
      const recoveryFile = 'company-treasury-backup-2025-03-23.json';
      const signers = walletData.user_signers.map((signer) => ({
        device: signer.public_keys.device,
        publicKey: signer.public_keys.xpub
      }));

      const alpenRecoveryKey = walletData.server_signers_limited[0].xpub as string;
      const walletAddress = walletData.addresses[0].address as string;
  
      setWalletInfo({
        name: walletData.name,
        scheme: scheme,
        walletAddress: walletAddress,
        recoveryFile: recoveryFile,
        signers: signers,
        alpenRecoveryKey,
      });
    } catch (error) {
      console.error('Error fetching wallet data:', error);
      setError('Failed to load wallet information. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Handle copy to clipboard
  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopyState({
        ...copyState,
        [type]: true
      });
      
      // Reset copy state after 2 seconds
      setTimeout(() => {
        setCopyState({
          ...copyState,
          [type]: false
        });
      }, 2000);
    });
  };
  
  // Mock function to download recovery file
  const downloadRecoveryFile = () => {
    alert("In a real app, this would download a recovery file with wallet information");
  };
  
  return (
    <div className="max-w-3xl mx-auto py-8">
      {isLoading ? (
        <div className="flex flex-col items-center justify-center space-y-4 py-12">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-muted-foreground">Loading wallet information...</p>
        </div>
      ) : error ? (
        <div className="text-center space-y-4 mb-8">
          <div className="w-20 h-20 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="h-10 w-10 text-red-600 dark:text-red-400" />
          </div>
          <h1 className="text-2xl font-bold">Something went wrong</h1>
          <p className="text-muted-foreground max-w-md mx-auto">{error}</p>
          <Button onClick={() => fetchWalletData()} className="mt-4">
            Try Again
          </Button>
        </div>
      ) : (
        <>
          <div className="text-center space-y-4 mb-8">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-10 w-10 text-green-600 dark:text-green-400" />
            </div>
            <h1 className="text-3xl font-bold">Wallet Created Successfully!</h1>
            <p className="text-muted-foreground max-w-md mx-auto">
              Your {walletInfo.scheme} multi-signature Bitcoin wallet "{walletInfo.name}" is now ready to use.
            </p>
          </div>
          
          {/* Wallet initialization progress */}
          {progress < 100 ? (
            <Card className="mb-8">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium">Wallet Initialization</h3>
                  <span className="text-sm text-muted-foreground">{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
                <p className="text-sm text-muted-foreground">
                  Your wallet is being initialized on the Bitcoin network. This may take a few minutes.
                </p>
              </CardContent>
            </Card>
          ) : (
            <Alert className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800 mb-8">
              <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
              <AlertTitle>Wallet is Ready</AlertTitle>
              <AlertDescription>
                Your wallet has been fully initialized and is ready to receive Bitcoin.
              </AlertDescription>
            </Alert>
          )}
          
          {/* Wallet details */}
          <div className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Wallet Details</CardTitle>
                <CardDescription>Information about your new multi-signature wallet</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Wallet Name</p>
                    <p className="font-medium">{walletInfo.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Signature Scheme</p>
                    <p className="font-medium">
                      {walletInfo.scheme} Multi-Signature
                    </p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-sm">Receive Address</Label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 p-3 bg-muted/30 border rounded-md text-sm font-mono overflow-x-auto">
                      {walletInfo.walletAddress}
                    </div>
                    <Button 
                      variant="outline" 
                      size="icon"
                      onClick={() => handleCopy(walletInfo.walletAddress, 'address')}
                    >
                      {copyState.address ? (
                        <ClipboardCheck className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    This is your wallet's first address. You can generate additional addresses in the wallet dashboard.
                  </p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Wallet Security</CardTitle>
                <CardDescription>Extended public keys and recovery information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Tabs defaultValue="keys">
                  <TabsList className="grid grid-cols-2 w-full">
                    <TabsTrigger value="keys">Extended Public Keys</TabsTrigger>
                    <TabsTrigger value="backup">Backup Information</TabsTrigger>
                  </TabsList>
                  <TabsContent value="keys" className="space-y-4 mt-4">
                    <div className="space-y-4">
                      {walletInfo.signers.map((signer, index) => (
                        <div key={index} className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{signer.device}</Badge>
                            <span className="text-sm text-muted-foreground">Key {index + 1}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 p-3 bg-muted/30 border rounded-md text-xs font-mono overflow-x-auto">
                              {signer.publicKey}
                            </div>
                            <Button 
                              variant="outline" 
                              size="icon"
                              onClick={() => handleCopy(signer.publicKey, 'xpub')}
                            >
                              {copyState.xpub ? (
                                <ClipboardCheck className="h-4 w-4 text-green-600" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </div>
                      ))}
                      
                      <Separator className="my-4" />
                      
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900">
                            Alpen Recovery Key
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md text-xs font-mono overflow-x-auto">
                            {walletInfo.alpenRecoveryKey}
                          </div>
                          <Button 
                            variant="outline" 
                            size="icon"
                            onClick={() => handleCopy(walletInfo.alpenRecoveryKey, 'xpub')}
                          >
                            {copyState.xpub ? (
                              <ClipboardCheck className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="backup" className="space-y-4 mt-4">
                    <Alert className="bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800">
                      <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      <AlertTitle>Important Backup Information</AlertTitle>
                      <AlertDescription>
                        Download and securely store your wallet recovery information. This file contains extended public keys and wallet configuration.
                      </AlertDescription>
                    </Alert>
                    
                    <Card className="border-dashed">
                      <CardContent className="p-6">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                              <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                              <p className="font-medium">{walletInfo.recoveryFile}</p>
                              <p className="text-sm text-muted-foreground">
                                Recovery file with wallet configuration
                              </p>
                            </div>
                          </div>
                          <Button onClick={downloadRecoveryFile}>
                            <Download className="mr-2 h-4 w-4" />
                            Download
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <div className="p-4 border rounded-lg bg-muted/30 space-y-3">
                      <div className="flex items-start gap-2">
                        <Info className="h-4 w-4 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium">What to do with this file:</p>
                          <ul className="text-sm space-y-1 list-disc pl-5 mt-1">
                            <li>Store it in a secure offline location</li>
                            <li>Keep a backup in a separate physical location</li>
                            <li>Use it to recover your wallet if needed</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
          
          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 mt-8">
            <Button variant="outline" className="flex-1">
              Send Bitcoin
            </Button>
            <Button variant="outline" className="flex-1">
              Receive Bitcoin
            </Button>
            <Button className="flex-1" onClick={() => router.push("/user")}>
              Go to Dashboard
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}