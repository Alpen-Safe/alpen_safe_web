'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Shield,
  ChevronRight,
  ChevronLeft,
  KeyRound,
  Check,
  ArrowRight,
  AlertCircle,
  Wallet,
  Settings,
  FileCheck,
  InfoIcon,
  Home,
  Briefcase,
  Smartphone,
  Lock,
  PenTool,
  Chrome,
  ArrowUpCircle,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { ProgressSteps } from '@/components/progress-steps';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { NEXT_PUBLIC_NETWORK, NEXT_PUBLIC_BACKEND_URL } from '@/lib/conf';
import { WalletType } from '@/lib/types';
import { exportPublicKey, getXPubDerivationPath } from '@/lib/hwi/hardware-wallet';
import BackendApi from '@/lib/api/backend';
import { SUPPORTED_HARDWARE_WALLETS } from '@/lib/conf';

// Define types
type SignatureScheme = '2of3' | '3of5';
type ConnectionState = 'disconnected' | 'connecting' | 'verifying' | 'connected' | 'error';

// Signature type
interface xPub {
  xPub: string;
  device: string;
  dateCollected: string;
  derivationPath: string;
  label: string | null;
  masterFingerprint: string | null;
}

export default function CreateWalletPage() {
  const router = useRouter();
  const backendApi = new BackendApi({ baseUrl: NEXT_PUBLIC_BACKEND_URL });

  // State for multi-step form
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [walletName, setWalletName] = useState<string>('');
  const [signaturesScheme, setSignaturesScheme] = useState<SignatureScheme>('2of3');
  const [collectedXPubs, setCollectedXPubs] = useState<xPub[]>([]);
  const [isCreatingWallet, setIsCreatingWallet] = useState<boolean>(false);
  const [walletError, setWalletError] = useState<string | null>(null);

  // State for device connection modal
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [currentSignatureIndex, setCurrentSignatureIndex] = useState<number>(0);
  const [selectedDeviceType, setSelectedDeviceType] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [deviceName, setDeviceName] = useState<string>('');
  const [selectedLabelOption, setSelectedLabelOption] = useState<string>('Safe Key');
  const [isCustomLabel, setIsCustomLabel] = useState<boolean>(false);
  const [derivationPath, setDerivationPath] = useState<string>(
    getXPubDerivationPath(NEXT_PUBLIC_NETWORK, 0)
  ); // first account by default
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [showRequirements, setShowRequirements] = useState<boolean>(false);

  // Calculate total signatures needed based on scheme
  const totalSignatures = signaturesScheme === '2of3' ? 2 : 4; // For 3of5, we need 4 user signatures + 1 Alpen signature

  // Define steps for the progress bar
  const steps = [
    { label: 'Prerequisites', icon: InfoIcon },
    { label: 'Configure', icon: Settings },
    { label: 'Public Keys', icon: KeyRound },
    { label: 'Review', icon: FileCheck },
  ];

  // Make sure the UI properly refreshes when the collectedXPubs state changes
  useEffect(() => {
    console.log('Updated collectedXPubs:', collectedXPubs);
    console.log('Current used labels:', getUsedLabels());
  }, [collectedXPubs]);

  // Check if a label is already used
  const isLabelUsed = (label: string): boolean => {
    if (!label || label === 'Custom') return false;
    // Check if this label exists in any of the collected XPubs except the current one
    const usedLabels = collectedXPubs
      .filter((_, index) => index !== currentSignatureIndex) // Exclude current XPub
      .map(xpub => xpub.label)
      .filter((label): label is string => !!label);
    return usedLabels.includes(label);
  };

  // Get list of used labels
  const getUsedLabels = (): string[] => {
    return collectedXPubs.map(xpub => xpub.label).filter((label): label is string => !!label);
  };

  // Handle label selection
  const handleLabelSelection = (value: string): void => {
    setSelectedLabelOption(value);

    if (value === 'Custom') {
      setIsCustomLabel(true);
      setDeviceName('');
    } else {
      setIsCustomLabel(false);
      setDeviceName(value);
    }
  };

  // Reset device connection modal state
  const resetDeviceModal = (): void => {
    setConnectionState('disconnected');
    setSelectedDeviceType(null);
    setDeviceName('');

    // Get all currently used labels
    const usedLabels = collectedXPubs.map(xpub => xpub.label);

    // Get list of labels based on signature scheme
    const labelOptions =
      signaturesScheme === '2of3'
        ? ['Safe Key', 'Home Key', 'Office Key']
        : ['Office Key', 'Home Key', 'Phone Key', 'Safe Key'];

    // Find the first unused label, or fall back to Custom
    let defaultLabel = 'Custom';
    for (const label of labelOptions) {
      if (!usedLabels.includes(label)) {
        defaultLabel = label;
        break;
      }
    }

    console.log('Used labels:', usedLabels);
    console.log('Selected default label:', defaultLabel);

    setSelectedLabelOption(defaultLabel);
    setIsCustomLabel(defaultLabel === 'Custom');

    if (defaultLabel !== 'Custom') {
      setDeviceName(defaultLabel);
    } else {
      setDeviceName('');
    }
  };

  // Open device connection modal
  const openDeviceModal = (index: number): void => {
    setCurrentSignatureIndex(index);
    console.log('Opening device modal for index:', index);
    console.log('Currently collected XPubs:', collectedXPubs);

    // Reset all modal states
    setConnectionState('disconnected');
    setSelectedDeviceType(null);
    setShowRequirements(false);

    // Force a UI refresh by creating a temporary state variable
    resetDeviceModal();
    setIsModalOpen(true);
  };

  // Simulate device connection
  const connectDevice = async (): Promise<void> => {
    if (!selectedDeviceType) {
      return;
    }

    setConnectionState('connecting');
    setErrorMessage('');

    console.log('selectedDeviceType', selectedDeviceType);
    console.log('currentSignatureIndex before connection:', currentSignatureIndex);

    try {
      const options = {
        network: NEXT_PUBLIC_NETWORK,
      };
      const { xpub, masterFingerprint } = await exportPublicKey(
        selectedDeviceType as WalletType,
        derivationPath,
        options
      );

      console.log('collected xpub', xpub);
      console.log('currentSignatureIndex during connection:', currentSignatureIndex);

      // Check for duplicate xpub
      const isDuplicate = collectedXPubs.some(x => x.xPub === xpub);
      if (isDuplicate) {
        setConnectionState('error');
        setErrorMessage('Duplicate device detected. Please connect a different device.');
        return;
      }

      // Determine the final label to use
      const finalLabel = isCustomLabel ? deviceName : selectedLabelOption;

      // Add to collectedXPubs with the proper label
      const newXPub = {
        xPub: xpub,
        device: selectedDeviceType,
        derivationPath: derivationPath,
        dateCollected: new Date().toISOString(),
        label: finalLabel,
        masterFingerprint: masterFingerprint,
      };

      console.log('Adding new XPub with label:', finalLabel);
      console.log('Current collectedXPubs length:', collectedXPubs.length);

      // Set the new xpub at the correct index in the array
      const updatedXPubs = [...collectedXPubs];
      updatedXPubs[currentSignatureIndex] = newXPub;
      setCollectedXPubs(updatedXPubs);

      setConnectionState('connected');
    } catch (error) {
      console.error('Error collecting xpub', error);
      setConnectionState('error');
      setErrorMessage(
        error instanceof Error ? error.message : 'Failed to connect to device. Please try again.'
      );
    }
  };

  // Handle confirmation of device connection
  const confirmDeviceConnection = (): void => {
    setIsModalOpen(false);
    resetDeviceModal();
  };

  // Step 0: Prerequisites
  const renderStep0 = () => (
    <div className="space-y-6">
      <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
        <InfoIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <AlertTitle>Before You Begin</AlertTitle>
        <AlertDescription>
          Please ensure you meet all the following requirements before creating your wallet.
        </AlertDescription>
      </Alert>

      <div className="space-y-4">
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                  <Chrome className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h4 className="font-medium">Browser Requirements</h4>
                  <p className="text-sm text-muted-foreground">
                    You must be using the Chrome browser to create a wallet. Other browsers are not
                    supported.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center flex-shrink-0">
                  <ArrowUpCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h4 className="font-medium">Hardware Device Updates</h4>
                  <p className="text-sm text-muted-foreground">
                    Ensure all your hardware devices are running the latest firmware version.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center flex-shrink-0">
                  <Shield className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h4 className="font-medium">Ledger Device Requirements</h4>
                  <p className="text-sm text-muted-foreground">
                    Ledger devices must have the Bitcoin app version 2.1 or above installed to be
                    compatible with this wallet.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // Step 1: Configure wallet basics
  const renderStep1 = () => (
    <div className="space-y-6">
      <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
        <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <AlertTitle>Create a new multi-signature wallet</AlertTitle>
        <AlertDescription>
          Set up a secure Bitcoin wallet that requires multiple signatures to authorize
          transactions. Alpen will securely hold one key, while you maintain full control of the
          others.
        </AlertDescription>
      </Alert>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="wallet-name">Wallet Name</Label>
          <Input
            id="wallet-name"
            placeholder="e.g., Company Treasury, Family Savings"
            value={walletName}
            onChange={e => setWalletName(e.target.value)}
          />
          <p className="text-sm text-muted-foreground">
            Choose a descriptive name to identify this wallet.
          </p>
        </div>

        <div className="space-y-2">
          <Label>Signature Scheme</Label>
          <Tabs
            defaultValue="2of3"
            value={signaturesScheme}
            onValueChange={value => setSignaturesScheme(value as SignatureScheme)}
            className="w-full"
          >
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="2of3">2-of-3 Multi-Signature</TabsTrigger>
              <TabsTrigger value="3of5">3-of-5 Multi-Signature</TabsTrigger>
            </TabsList>
            <TabsContent value="2of3" className="space-y-4 mt-4">
              <div className="p-4 border rounded-lg bg-muted/50">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium">2-of-3 Signature Setup</h3>
                  <Badge variant="outline">Recommended</Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-sm">
                    A 2-of-3 setup requires 2 signatures to authorize transactions:
                  </p>
                  <ul className="text-sm space-y-2 list-disc pl-5">
                    <li>You'll manage 2 keys</li>
                    <li>Alpen securely holds 1 key</li>
                    <li>Perfect balance of security and convenience</li>
                    <li>Protection against single point of failure</li>
                  </ul>
                </div>
              </div>
            </TabsContent>
            <TabsContent value="3of5" className="space-y-4 mt-4">
              <div className="p-4 border rounded-lg bg-muted/50">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium">3-of-5 Signature Setup</h3>
                  <Badge variant="outline">Maximum Security</Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-sm">
                    A 3-of-5 setup requires 3 signatures to authorize transactions:
                  </p>
                  <ul className="text-sm space-y-2 list-disc pl-5">
                    <li>You'll manage 4 keys</li>
                    <li>Alpen securely holds 1 key</li>
                    <li>Highest security for significant holdings</li>
                    <li>Greater redundancy and distribution of keys</li>
                  </ul>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );

  // Step 2: Collect Signatures
  const renderStep2 = () => (
    <div className="space-y-6">
      <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
        <KeyRound className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <AlertTitle>Connect Hardware Devices</AlertTitle>
        <AlertDescription>
          Connect your hardware wallets to generate the required public keys. For maximum security,
          we recommend using different device types or brands when possible.
        </AlertDescription>
      </Alert>

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-medium text-lg">
            {collectedXPubs.length}/{totalSignatures} Public Keys Collected
          </h3>
          <Badge variant="outline">{signaturesScheme === '2of3' ? '2-of-3' : '3-of-5'} Setup</Badge>
        </div>

        <Progress value={(collectedXPubs.length / totalSignatures) * 100} className="h-2" />

        <div className="space-y-4 mt-4">
          {Array.from({ length: totalSignatures }).map((_, index) => {
            const isComplete = index < collectedXPubs.length;
            const isCurrent = index === collectedXPubs.length;

            return (
              <Card
                key={index}
                className={`border-2 ${isCurrent ? 'border-blue-500 dark:border-blue-400' : ''}`}
              >
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          isComplete ? 'bg-green-100 dark:bg-green-900' : 'bg-muted'
                        }`}
                      >
                        {isComplete ? (
                          <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                        ) : (
                          <KeyRound className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-medium">
                          Public Key {index + 1}
                          {isComplete && (
                            <Badge variant="outline" className="ml-2">
                              {collectedXPubs[index].device}
                            </Badge>
                          )}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {isComplete
                            ? `Generated on ${new Date(collectedXPubs[index].dateCollected).toLocaleDateString()}`
                            : isCurrent
                              ? 'Ready to connect'
                              : 'Waiting for previous public key'}
                        </p>
                      </div>
                    </div>

                    {isCurrent && (
                      <Button onClick={() => openDeviceModal(index)} disabled={!isCurrent}>
                        Connect Device
                      </Button>
                    )}

                    {isComplete && (
                      <Button variant="ghost" size="icon" disabled>
                        <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="p-4 rounded-lg border bg-card mt-8">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
              <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h4 className="font-medium">Alpen Recovery Key</h4>
              <p className="text-sm text-muted-foreground">
                Alpen will securely manage one key to help you recover access if needed
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Step 3: Review and confirm
  const renderStep3 = () => (
    <div className="space-y-6">
      <Alert className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
        <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
        <AlertTitle>Ready to Create Wallet</AlertTitle>
        <AlertDescription>
          All public keys have been collected. Please review the details below before creating your
          wallet.
        </AlertDescription>
      </Alert>

      {walletError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{walletError}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Wallet Summary</CardTitle>
          <CardDescription>Review your wallet configuration</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Wallet Name</p>
              <p className="font-medium">{walletName}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Signature Scheme</p>
              <p className="font-medium">
                {signaturesScheme === '2of3' ? '2-of-3' : '3-of-5'} Multi-Signature
              </p>
            </div>
          </div>

          <div className="border-t pt-4">
            <p className="text-sm text-muted-foreground mb-2">Public Keys</p>
            <div className="space-y-2">
              {collectedXPubs.map((sig, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                    <Check className="h-3 w-3 text-green-600 dark:text-green-400" />
                  </div>
                  <p className="text-sm">
                    User Key {index + 1} - {sig.device}
                  </p>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                  <Shield className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                </div>
                <p className="text-sm">Alpen Recovery Key</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-muted/50">
        <CardContent className="pt-6">
          <div className="space-y-4">
            <h4 className="font-medium">Important Security Information</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  Backup your device information securely. Loss of multiple devices may result in
                  loss of funds.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>Keep your devices in separate physical locations when possible.</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  Alpen never has access to your complete wallet - you always maintain control.
                </span>
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // Handle creation of wallet
  const handleCreateWallet = async () => {
    setIsCreatingWallet(true);
    setWalletError(null);

    console.log('collectedXPubs to be sent to backend', collectedXPubs);

    try {
      const res = await backendApi.create2of3Wallet({
        walletName,
        userXPubs: collectedXPubs.map(xpub => ({
          xpub: xpub.xPub,
          path: xpub.derivationPath,
          device: xpub.device,
          label: xpub.label,
          masterFingerprint: xpub.masterFingerprint,
        })),
      });

      const walletId = res.walletId;

      console.log('wallet created', walletId);

      // redirect to the wallet dashboard
      router.push(`/user/wallet/create/success/${walletId}`);
    } catch (error) {
      setIsCreatingWallet(false);
      setWalletError(
        error instanceof Error ? error.message : 'Failed to create wallet. Please try again.'
      );
      console.error('Error creating wallet', error);
    }
  };

  // Device connection modal
  const renderDeviceConnectionModal = () => (
    <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect Hardware Wallet</DialogTitle>
          <DialogDescription>
            Connect your hardware wallet to generate public key {currentSignatureIndex + 1}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {!selectedDeviceType ? (
            <div className="space-y-2">
              <Label htmlFor="device-type">Select Hardware Wallet</Label>
              <Select value={selectedDeviceType || undefined} onValueChange={setSelectedDeviceType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select device type" />
                </SelectTrigger>
                <SelectContent>
                  {SUPPORTED_HARDWARE_WALLETS.map(device => (
                    <SelectItem key={device.id} value={device.id}>
                      {device.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : !showRequirements ? (
            <div className="space-y-4">
              <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
                <InfoIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertTitle>Before Connecting</AlertTitle>
                <AlertDescription>
                  Please confirm you meet the following requirements for your{' '}
                  {selectedDeviceType === 'ledger' ? 'Ledger' : 'Trezor'} device:
                </AlertDescription>
              </Alert>

              <div className="space-y-3">
                {selectedDeviceType === 'ledger' ? (
                  <>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                        <Chrome className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <p className="text-sm">You are running the Chrome browser</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                        <Wallet className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <p className="text-sm">
                        Your Ledger device is physically connected to your computer via USB and the
                        Ledger Live app is closed
                      </p>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center flex-shrink-0">
                        <ArrowUpCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                      </div>
                      <p className="text-sm">
                        Your Ledger device has the Bitcoin app version 2.1 or above installed
                      </p>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-amber-100 dark:bg-amber-900 rounded-full flex items-center justify-center flex-shrink-0">
                        <Wallet className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      </div>
                      <p className="text-sm">Your Bitcoin app is opened on the Ledger device</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                        <Chrome className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <p className="text-sm">You are running the Chrome browser</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                        <Wallet className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      </div>
                      <p className="text-sm">
                        Your Trezor device is physically connected to your computer via USB
                      </p>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center flex-shrink-0">
                        <ArrowUpCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                      </div>
                      <p className="text-sm">Your Trezor device is updated to the latest version</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="device-label">Device Label</Label>
                <Select value={selectedLabelOption} onValueChange={handleLabelSelection}>
                  <SelectTrigger
                    id="device-label"
                    className={isLabelUsed(selectedLabelOption) ? 'border-amber-500' : ''}
                  >
                    <SelectValue placeholder="Select a label" />
                  </SelectTrigger>
                  <SelectContent>
                    {signaturesScheme === '2of3' ? (
                      <>
                        {/* Safe Key */}
                        <SelectItem
                          key={'Safe Key' + (isLabelUsed('Safe Key') ? '-used' : '')}
                          value="Safe Key"
                          className="flex items-center"
                        >
                          <div
                            className={`flex items-center gap-2 ${isLabelUsed('Safe Key') ? 'opacity-50 filter blur-[0.5px]' : ''}`}
                          >
                            <Lock
                              className={`h-4 w-4 ${isLabelUsed('Safe Key') ? 'text-muted-foreground' : 'text-blue-600 dark:text-blue-400'}`}
                            />
                            <span
                              className={isLabelUsed('Safe Key') ? 'text-muted-foreground' : ''}
                            >
                              Safe Key
                            </span>
                            {isLabelUsed('Safe Key') && (
                              <span className="text-xs text-muted-foreground ml-2">(used)</span>
                            )}
                          </div>
                        </SelectItem>
                        {/* Home Key */}
                        <SelectItem
                          key={'Home Key' + (isLabelUsed('Home Key') ? '-used' : '')}
                          value="Home Key"
                          className="flex items-center"
                        >
                          <div
                            className={`flex items-center gap-2 ${isLabelUsed('Home Key') ? 'opacity-50 filter blur-[0.5px]' : ''}`}
                          >
                            <Home
                              className={`h-4 w-4 ${isLabelUsed('Home Key') ? 'text-muted-foreground' : 'text-green-600 dark:text-green-400'}`}
                            />
                            <span
                              className={isLabelUsed('Home Key') ? 'text-muted-foreground' : ''}
                            >
                              Home Key
                            </span>
                            {isLabelUsed('Home Key') && (
                              <span className="text-xs text-muted-foreground ml-2">(used)</span>
                            )}
                          </div>
                        </SelectItem>
                        {/* Office Key */}
                        <SelectItem
                          key={'Office Key' + (isLabelUsed('Office Key') ? '-used' : '')}
                          value="Office Key"
                          className="flex items-center"
                        >
                          <div
                            className={`flex items-center gap-2 ${isLabelUsed('Office Key') ? 'opacity-50 filter blur-[0.5px]' : ''}`}
                          >
                            <Briefcase
                              className={`h-4 w-4 ${isLabelUsed('Office Key') ? 'text-muted-foreground' : 'text-amber-600 dark:text-amber-400'}`}
                            />
                            <span
                              className={isLabelUsed('Office Key') ? 'text-muted-foreground' : ''}
                            >
                              Office Key
                            </span>
                            {isLabelUsed('Office Key') && (
                              <span className="text-xs text-muted-foreground ml-2">(used)</span>
                            )}
                          </div>
                        </SelectItem>
                        {/* Custom */}
                        <SelectItem key="Custom" value="Custom" className="flex items-center">
                          <div className="flex items-center gap-2">
                            <PenTool className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                            <span>Custom</span>
                          </div>
                        </SelectItem>
                      </>
                    ) : (
                      <>
                        {/* Office Key */}
                        <SelectItem
                          key={'Office Key' + (isLabelUsed('Office Key') ? '-used' : '')}
                          value="Office Key"
                          className="flex items-center"
                        >
                          <div
                            className={`flex items-center gap-2 ${isLabelUsed('Office Key') ? 'opacity-50 filter blur-[0.5px]' : ''}`}
                          >
                            <Briefcase
                              className={`h-4 w-4 ${isLabelUsed('Office Key') ? 'text-muted-foreground' : 'text-amber-600 dark:text-amber-400'}`}
                            />
                            <span
                              className={isLabelUsed('Office Key') ? 'text-muted-foreground' : ''}
                            >
                              Office Key
                            </span>
                            {isLabelUsed('Office Key') && (
                              <span className="text-xs text-muted-foreground ml-2">(used)</span>
                            )}
                          </div>
                        </SelectItem>
                        {/* Home Key */}
                        <SelectItem
                          key={'Home Key' + (isLabelUsed('Home Key') ? '-used' : '')}
                          value="Home Key"
                          className="flex items-center"
                        >
                          <div
                            className={`flex items-center gap-2 ${isLabelUsed('Home Key') ? 'opacity-50 filter blur-[0.5px]' : ''}`}
                          >
                            <Home
                              className={`h-4 w-4 ${isLabelUsed('Home Key') ? 'text-muted-foreground' : 'text-green-600 dark:text-green-400'}`}
                            />
                            <span
                              className={isLabelUsed('Home Key') ? 'text-muted-foreground' : ''}
                            >
                              Home Key
                            </span>
                            {isLabelUsed('Home Key') && (
                              <span className="text-xs text-muted-foreground ml-2">(used)</span>
                            )}
                          </div>
                        </SelectItem>
                        {/* Phone Key */}
                        <SelectItem
                          key={'Phone Key' + (isLabelUsed('Phone Key') ? '-used' : '')}
                          value="Phone Key"
                          className="flex items-center"
                        >
                          <div
                            className={`flex items-center gap-2 ${isLabelUsed('Phone Key') ? 'opacity-50 filter blur-[0.5px]' : ''}`}
                          >
                            <Smartphone
                              className={`h-4 w-4 ${isLabelUsed('Phone Key') ? 'text-muted-foreground' : 'text-indigo-600 dark:text-indigo-400'}`}
                            />
                            <span
                              className={isLabelUsed('Phone Key') ? 'text-muted-foreground' : ''}
                            >
                              Phone Key
                            </span>
                            {isLabelUsed('Phone Key') && (
                              <span className="text-xs text-muted-foreground ml-2">(used)</span>
                            )}
                          </div>
                        </SelectItem>
                        {/* Safe Key */}
                        <SelectItem
                          key={'Safe Key' + (isLabelUsed('Safe Key') ? '-used' : '')}
                          value="Safe Key"
                          className="flex items-center"
                        >
                          <div
                            className={`flex items-center gap-2 ${isLabelUsed('Safe Key') ? 'opacity-50 filter blur-[0.5px]' : ''}`}
                          >
                            <Lock
                              className={`h-4 w-4 ${isLabelUsed('Safe Key') ? 'text-muted-foreground' : 'text-blue-600 dark:text-blue-400'}`}
                            />
                            <span
                              className={isLabelUsed('Safe Key') ? 'text-muted-foreground' : ''}
                            >
                              Safe Key
                            </span>
                            {isLabelUsed('Safe Key') && (
                              <span className="text-xs text-muted-foreground ml-2">(used)</span>
                            )}
                          </div>
                        </SelectItem>
                        {/* Custom */}
                        <SelectItem key="Custom" value="Custom" className="flex items-center">
                          <div className="flex items-center gap-2">
                            <PenTool className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                            <span>Custom</span>
                          </div>
                        </SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
                {isLabelUsed(selectedLabelOption) && (
                  <div className="mt-2 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    Warning: "{selectedLabelOption}" has already been used. We recommend using
                    different labels for each device.
                  </div>
                )}
                {isCustomLabel && (
                  <div className="mt-2">
                    <Input
                      id="custom-device-name"
                      placeholder="Enter custom label"
                      value={deviceName}
                      onChange={e => setDeviceName(e.target.value)}
                    />
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Label to identify devices stored in different physical locations
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-muted">
                <p className="text-xs font-medium text-muted-foreground mb-3">ADVANCED</p>
                <div className="space-y-2 opacity-70">
                  <Label htmlFor="derivation-path" className="text-muted-foreground">
                    Derivation Path
                  </Label>
                  <Input
                    id="derivation-path"
                    value={derivationPath}
                    onChange={e => setDerivationPath(e.target.value)}
                    className="border-muted"
                  />
                  <p className="text-xs text-muted-foreground">
                    BIP48 derivation path that will be requested from your device
                  </p>
                  <div className="flex items-center gap-1">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger className="flex items-center text-xs text-muted-foreground">
                          <span>BIP48 Path Structure</span>
                          <InfoIcon className="h-3 w-3 ml-1" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-80 p-3 bg-card border border-border shadow-md">
                          <p className="font-medium mb-1 text-primary">
                            Derivation Path Structure for xPubs:
                          </p>
                          <p className="text-sm text-foreground">
                            m / purpose' / coin_type' / account' / script_type'
                          </p>
                          <ul className="text-xs mt-2 space-y-1 text-muted-foreground">
                            <li>
                              <strong className="text-foreground">purpose':</strong> BIP48 = 48'
                            </li>
                            <li>
                              <strong className="text-foreground">coin_type':</strong> Bitcoin = 0'
                              (mainnet) or 1' (testnet)
                            </li>
                            <li>
                              <strong className="text-foreground">account':</strong> User account
                              number
                            </li>
                            <li>
                              <strong className="text-foreground">script_type':</strong>{' '}
                              Multi-signature type (1' for Nested Segwit, 2' for Native Segwit)
                            </li>
                          </ul>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>
              </div>
            </>
          )}

          {connectionState === 'connecting' && (
            <div className="flex justify-center items-center p-6">
              <div className="text-center space-y-4">
                <div className="flex justify-center">
                  <Wallet className="h-12 w-12 text-blue-600 dark:text-blue-400 animate-pulse" />
                </div>
                <div>
                  <p className="font-medium">Connecting to device...</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Please follow any prompts on your hardware wallet
                  </p>
                </div>
              </div>
            </div>
          )}

          {connectionState === 'verifying' && (
            <div className="flex justify-center items-center p-6">
              <div className="text-center space-y-4">
                <div className="flex justify-center">
                  <KeyRound className="h-12 w-12 text-blue-600 dark:text-blue-400 animate-pulse" />
                </div>
                <div>
                  <p className="font-medium">Verifying public key...</p>
                  <p className="text-sm text-muted-foreground mt-1">This will just take a moment</p>
                </div>
              </div>
            </div>
          )}

          {connectionState === 'connected' && (
            <div className="p-6 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-md">
              <div className="text-center space-y-4">
                <div className="flex justify-center">
                  <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                    <Check className="h-6 w-6 text-green-600 dark:text-green-400" />
                  </div>
                </div>
                <div>
                  <h4 className="font-medium">Public Key Generated</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    Public key collected successfully
                  </p>
                </div>
              </div>
            </div>
          )}

          {connectionState === 'error' && (
            <div className="p-6 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-md">
              <div className="text-center space-y-4">
                <div className="flex justify-center">
                  <div className="w-12 h-12 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
                    <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
                  </div>
                </div>
                <div>
                  <h4 className="font-medium">Connection Error</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    {errorMessage || 'An error occurred while connecting to your device.'}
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
              setShowRequirements(false);
              setSelectedDeviceType(null);
            }}
            disabled={connectionState === 'connecting' || connectionState === 'verifying'}
          >
            Cancel
          </Button>
          <div className="flex gap-2">
            {selectedDeviceType && !showRequirements && (
              <Button onClick={() => setShowRequirements(true)}>Confirm Requirements</Button>
            )}

            {showRequirements &&
              (connectionState === 'error' || connectionState === 'disconnected') && (
                <Button onClick={connectDevice} disabled={!selectedDeviceType}>
                  Connect Device
                </Button>
              )}

            {connectionState === 'connected' && (
              <Button onClick={confirmDeviceConnection}>Confirm Public Key</Button>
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
  );

  return (
    <div className="max-w-3xl mx-auto pt-8 pb-16">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Create New Wallet</h1>
        <p className="text-muted-foreground">Set up a secure multi-signature Bitcoin wallet</p>
      </div>

      <ProgressSteps steps={steps} currentStep={currentStep + 1} />

      <Card className="mb-8">
        <CardContent className="pt-6 pb-6">
          {currentStep === 0 && renderStep0()}
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
        </CardContent>
        <CardFooter className="flex justify-between border-t p-6 bg-muted/10">
          <Button
            variant="outline"
            onClick={() => setCurrentStep(currentStep - 1)}
            disabled={currentStep === 0}
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            Back
          </Button>

          {currentStep < 3 ? (
            <Button
              onClick={() => setCurrentStep(currentStep + 1)}
              disabled={
                (currentStep === 1 && !walletName) ||
                (currentStep === 2 && collectedXPubs.length < totalSignatures)
              }
            >
              Continue
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleCreateWallet} disabled={isCreatingWallet}>
              {isCreatingWallet ? 'Creating...' : 'Create Wallet'}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* Device connection modal */}
      {renderDeviceConnectionModal()}
    </div>
  );
}
