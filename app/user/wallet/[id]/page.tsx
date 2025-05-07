'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Copy,
  ClipboardCheck,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Filter,
  Download,
  ChevronDown,
  Eye,
  EyeOff,
  RefreshCw,
  Shield,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { createClient } from '@/utils/supabase/client';
import SupabaseData from '@/lib/supabase-data';
import { satsToCurrency } from '@/lib/utils';
import BackendApi from '@/lib/api/backend';
import { NEXT_PUBLIC_BACKEND_URL } from '@/lib/conf';
import { QRCodeSVG } from 'qrcode.react';

interface Transaction {
  id: string;
  txid: string;
  type: 'incoming' | 'outgoing';
  amount: number;
  confirmed: boolean;
  timestamp: string;
}

interface WalletData {
  id?: string;
  name?: string;
  balance?: number | null;
  value?: number;
  scheme?: string;
  signers?: Array<{
    name: string;
    status: string;
  }>;
  currentAddress?: string;
  balanceHistory?: Array<{
    date: string;
    balance: number;
    value: number;
  }>;
  transactions?: Array<Transaction>;
}

// Mock data for the wallet
const mockWalletData: WalletData = {
  id: 'wallet-1',
  name: 'Company Treasury',
  balance: 2.75893,
  value: 166832.14,
  scheme: '2 of 3',
  signers: [
    { name: 'You', status: 'active' },
    { name: 'John Doe', status: 'active' },
    { name: 'Alice Smith', status: 'active' },
  ],
  currentAddress: 'bc1q8dnzc9c678fpj26xvvhyza3mcrz8jf5nk34xdw',
  balanceHistory: [
    { date: '2025-03-01', balance: 2.5, value: 156250.0 },
    { date: '2025-03-05', balance: 2.65, value: 162650.0 },
    { date: '2025-03-12', balance: 2.7, value: 162000.0 },
    { date: '2025-03-18', balance: 2.75893, value: 165535.8 },
    { date: '2025-03-22', balance: 2.75893, value: 166832.14 },
  ],
  transactions: [
    {
      id: 'tx1',
      txid: 'tx1',
      type: 'incoming',
      amount: 0.05893,
      confirmed: false,
      timestamp: '2025-03-18T14:22:00Z',
    },
    {
      id: 'tx2',
      txid: 'tx2',
      type: 'incoming',
      amount: 0.05,
      confirmed: true,
      timestamp: '2025-03-12T09:15:00Z',
    },
    {
      id: 'tx3',
      txid: 'tx3',
      type: 'incoming',
      amount: 0.15,
      confirmed: true,
      timestamp: '2025-03-05T16:30:00Z',
    },
    {
      id: 'tx4',
      txid: 'tx4',
      type: 'outgoing',
      amount: 0.1,
      confirmed: true,
      timestamp: '2025-03-05T11:45:00Z',
    },
    {
      id: 'tx5',
      txid: 'tx5',
      type: 'incoming',
      amount: 2.5,
      confirmed: true,
      timestamp: '2025-03-01T08:20:00Z',
    },
  ],
};

export default function WalletDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const walletId = params?.id as string;

  const supabase = createClient();
  const supabaseData = new SupabaseData(supabase);

  const backendApi = new BackendApi({ baseUrl: NEXT_PUBLIC_BACKEND_URL });

  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [isAddressCopied, setIsAddressCopied] = useState<boolean>(false);
  const [isBalanceHidden, setIsBalanceHidden] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [currentTab, setCurrentTab] = useState<string>('transactions');

  const generateNewAddress = async () => {
    console.log('Generating new address');
    const newAddress = await backendApi.handOutAddress(walletId, {
      isChange: false,
      amount: 1,
    });

    setWallet(currentWallet => ({
      ...currentWallet,
      currentAddress: newAddress[0].address,
    }));
  };

  // Fetch wallet balance independently
  const fetchWalletBalance = async () => {
    const walletBalance = await supabaseData.getWalletBalance(walletId);

    // Update only balance-related properties
    setWallet(currentWallet => ({
      ...currentWallet,
      balance: satsToCurrency(walletBalance.balance, 'BTC'),
      value: satsToCurrency(walletBalance.balance, 'USD'),
    }));

    console.log('Balance updated', walletBalance);
  };

  // Fetch wallet info independently
  const fetchWalletInfo = async () => {
    const walletInfo = await supabaseData.getWalletInfo(walletId);

    const scheme = `${walletInfo.m} of ${walletInfo.n}`;
    const signers = walletInfo.user_signers.map(signer => ({
      name: signer.public_keys.label || signer.public_keys.device,
      status: 'active',
    }));

    signers.push({
      name: 'Alpen',
      status: 'secondary',
    });

    // Update only info-related properties
    setWallet(currentWallet => ({
      ...currentWallet,
      name: walletInfo.name,
      scheme,
      signers,
    }));

    console.log('Info updated', walletInfo);
  };

  const fetchTransactions = async () => {
    // TODO: Paginate the transactions
    const walletTransactions = await supabaseData.getWalletTransactions(walletId);

    console.log('Wallet transactions', walletTransactions);

    const uiTransactions = [] as Array<Transaction>;

    walletTransactions.forEach(tx => {
      // Add input transaction if present
      if (tx.input_value > 0) {
        uiTransactions.push({
          id: `${tx.transaction_id}-input`,
          txid: tx.transaction_id,
          type: 'outgoing',
          amount: satsToCurrency(tx.input_value, 'BTC'),
          confirmed: tx.confirmed,
          timestamp: tx.confirmed_at || tx.created_at,
        });
      }

      // Add output transaction if present
      if (tx.output_value > 0) {
        uiTransactions.push({
          id: `${tx.transaction_id}-output`,
          txid: tx.transaction_id,
          type: 'incoming',
          amount: satsToCurrency(tx.output_value, 'BTC'),
          confirmed: tx.confirmed,
          timestamp: tx.confirmed_at || tx.created_at,
        });
      }
    });

    setWallet(currentWallet => ({
      ...currentWallet,
      transactions: uiTransactions,
    }));
  };

  const fetchCurrentAddress = async () => {
    const currentAddress = await supabaseData.getFirstReceiveWalletAddress(walletId);
    console.log('Current address', currentAddress);

    if (currentAddress.length === 0) {
      await generateNewAddress();
      return;
    }

    setWallet(currentWallet => ({
      ...currentWallet,
      currentAddress: currentAddress[0].address,
    }));
  };

  const fetchAllWalletData = async () => {
    fetchWalletBalance();
    fetchTransactions();
    fetchCurrentAddress();
  };

  // Fetch wallet data when walletId changes
  useEffect(() => {
    if (walletId) {
      // Initialize wallet with ID if it doesn't exist yet
      if (!wallet) {
        setWallet({ id: walletId });
      }

      // start fetches in parallel
      fetchWalletInfo();
      fetchAllWalletData();
    }
  }, [walletId]);

  // Poll wallet data every 5 seconds
  // TODO: use a supabase subscription instead
  useEffect(() => {
    if (walletId) {
      const intervalId = setInterval(() => {
        fetchAllWalletData();
      }, 5000);

      // Clean up interval on unmount
      return () => clearInterval(intervalId);
    }
  }, [walletId]);

  // Helper function to format Bitcoin amounts
  const formatBitcoin = (amount: number | null | undefined): string => {
    if (amount === null || amount === undefined) return '0.00000000';
    return amount.toFixed(8);
  };

  // Helper function to format USD amounts
  const formatUSD = (amount: number | null | undefined): string => {
    if (amount === null || amount === undefined) return '$0.00';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  // Helper function to format dates
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  };

  // Helper function to format timestamps
  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  };

  // Helper function to get relative time
  const getRelativeTime = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return `${diffInSeconds} seconds ago`;
    }

    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`;
    }

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours === 1 ? '' : 's'} ago`;
    }

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 30) {
      return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
    }

    const diffInMonths = Math.floor(diffInDays / 30);
    return `${diffInMonths} month${diffInMonths === 1 ? '' : 's'} ago`;
  };

  // Handle copy to clipboard
  const handleCopyAddress = (): void => {
    if (!wallet || !wallet.currentAddress) return;

    navigator.clipboard.writeText(wallet.currentAddress).then(() => {
      setIsAddressCopied(true);

      // Reset copy state after 2 seconds
      setTimeout(() => {
        setIsAddressCopied(false);
      }, 2000);
    });
  };

  // Handle wallet refresh
  const handleRefresh = async (): Promise<void> => {
    setIsRefreshing(true);

    try {
      await backendApi.scanWallet(walletId);

      // wait 3 seconds to make sure the wallet is scanned
      // because the backend will scan the wallet in the background
      await new Promise(resolve => setTimeout(resolve, 3000));

      // TODO: Refresh the wallet data
    } catch (error) {
      console.error('Failed to refresh wallet:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Handle new transaction
  const handleNewTransaction = (): void => {
    if (wallet) {
      router.push(`/user/wallet/${wallet.id}/send`);
    }
  };

  // Render transaction badge
  const renderTransactionBadge = (transaction: Transaction): React.ReactNode => {
    // For transactions that are not confirmed
    if (!transaction.confirmed) {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge
                variant="outline"
                className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300"
              >
                Waiting for confirmation
              </Badge>
            </TooltipTrigger>
            <TooltipContent>
              <p>Transaction is not yet confirmed</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    // For confirmed transactions
    return (
      <Badge
        variant="outline"
        className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
      >
        Confirmed
      </Badge>
    );
  };

  // If wallet data is not loaded yet, show a skeleton loading state
  if (!wallet) {
    return (
      <div className="flex flex-col gap-8">
        {/* Header skeleton */}
        <div className="flex flex-col md:flex-row justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" disabled>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <Skeleton className="h-9 w-48 mb-2" />
              <div className="flex items-center gap-2 mt-1">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-20" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>

        {/* Balance card skeleton */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <Skeleton className="h-4 w-32 mb-2" />
                <Skeleton className="h-10 w-56 mb-1" />
                <Skeleton className="h-6 w-36" />
              </div>

              <div className="flex gap-2 self-end md:self-auto">
                <Skeleton className="h-10 w-10" />
                <Skeleton className="h-10 w-32" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs skeleton */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1 w-full max-w-[400px] h-10 rounded-lg overflow-hidden">
            <Skeleton className="h-full rounded-l-lg" />
            <Skeleton className="h-full rounded-r-lg" />
          </div>

          {/* Transactions skeleton */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-9 w-24" />
            </div>

            {/* Transaction cards skeleton */}
            {[1, 2, 3].map(i => (
              <Card key={i} className="overflow-hidden">
                <div className="border-l-4 border-gray-200 h-full">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <Skeleton className="w-10 h-10 rounded-full" />
                        <div>
                          <div className="flex items-center gap-2">
                            <Skeleton className="h-5 w-24" />
                          </div>
                          <Skeleton className="h-4 w-32 mt-1" />
                        </div>
                      </div>

                      <div className="text-right">
                        <Skeleton className="h-5 w-28 mb-1" />
                        <Skeleton className="h-4 w-20" />
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-full" />
                      </div>
                    </div>
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Security info skeleton */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <Skeleton className="w-10 h-10 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-6 w-48 mb-2" />
                <Skeleton className="h-4 w-full mb-1" />
                <Skeleton className="h-4 w-3/4 mb-4" />
                <div className="flex flex-wrap gap-2">
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-6 w-16" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Header with back button and wallet info */}
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/user">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">{wallet.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline">{wallet.scheme} Multi-Signature</Badge>
              <Badge
                variant="outline"
                className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
              >
                Bitcoin
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Filter className="h-4 w-4 mr-2" />
                Actions
                <ChevronDown className="h-4 w-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Wallet Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>View Settings</DropdownMenuItem>
              <DropdownMenuItem>Export History</DropdownMenuItem>
              <DropdownMenuItem>View Public Keys</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-red-600 dark:text-red-400">
                Archive Wallet
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Link href={`/user/wallet/${wallet.id}/send`}>
            <Button>Send Bitcoin</Button>
          </Link>
        </div>
      </div>

      {/* Wallet balance card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Current Balance</p>
              <div className="flex items-center gap-2">
                <h2 className="text-3xl font-bold">
                  {isBalanceHidden ? '••••••••' : formatBitcoin(wallet.balance)} BTC
                </h2>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full h-8 w-8"
                  onClick={() => setIsBalanceHidden(!isBalanceHidden)}
                >
                  {isBalanceHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-lg text-muted-foreground">
                {isBalanceHidden ? '••••••••' : formatUSD(wallet.value)}
              </p>
            </div>

            <div className="flex gap-2 self-end md:self-auto">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleRefresh}
                      disabled={isRefreshing}
                    >
                      <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Refresh Balance</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">Receive Bitcoin</Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Receive Bitcoin</DialogTitle>
                    <DialogDescription>
                      Share this address to receive Bitcoin to your wallet.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="p-4 border rounded-lg bg-muted/30 flex flex-col items-center gap-4">
                      {/* QR code for wallet address */}
                      <div className="w-52 h-52 flex items-center justify-center">
                        <QRCodeSVG
                          value={wallet.currentAddress || ''}
                          size={200}
                          bgColor="#ffffff"
                          fgColor="#000000"
                          level="H"
                          includeMargin={true}
                        />
                      </div>
                      <div className="text-sm font-mono break-all text-center">
                        {wallet.currentAddress}
                      </div>
                    </div>

                    <div className="flex justify-center">
                      <Button variant="outline" onClick={handleCopyAddress}>
                        {isAddressCopied ? (
                          <>
                            <ClipboardCheck className="mr-2 h-4 w-4" />
                            Address Copied
                          </>
                        ) : (
                          <>
                            <Copy className="mr-2 h-4 w-4" />
                            Copy Address
                          </>
                        )}
                      </Button>
                    </div>

                    <div className="p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md">
                      <div className="flex items-start gap-3">
                        <Info className="h-4 w-4 mt-1 text-blue-600 dark:text-blue-400" />
                        <div className="text-sm">
                          <p className="font-medium">About Bitcoin addresses</p>
                          <p className="text-muted-foreground mt-1">
                            This is a unique address for your wallet. You can share it with others
                            to receive Bitcoin. Each transaction should use a new address for
                            privacy.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={generateNewAddress}>
                      Generate New Address
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main content tabs */}
      <Tabs
        defaultValue="transactions"
        value={currentTab}
        onValueChange={setCurrentTab}
        className="space-y-4"
      >
        <TabsList className="grid grid-cols-2">
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Transactions tab */}
        <TabsContent value="transactions" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">Transaction History</h3>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

          <div className="space-y-4">
            {wallet.transactions?.map(transaction => (
              <Card key={transaction.id} className="overflow-hidden">
                <div
                  className={`border-l-4 ${
                    transaction.type === 'incoming'
                      ? 'border-green-600 dark:border-green-400'
                      : 'border-orange-600 dark:border-orange-400'
                  } h-full`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            transaction.type === 'incoming'
                              ? 'bg-green-100 dark:bg-green-900'
                              : 'bg-orange-100 dark:bg-orange-900'
                          }`}
                        >
                          {transaction.type === 'incoming' ? (
                            <ArrowDownLeft className="h-5 w-5 text-green-600 dark:text-green-400" />
                          ) : (
                            <ArrowUpRight className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium">
                              {transaction.type === 'incoming' ? 'Received' : 'Sent'}
                            </h4>
                            {renderTransactionBadge(transaction)}
                          </div>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>{getRelativeTime(transaction.timestamp)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <p
                          className={`font-medium ${
                            transaction.type === 'incoming'
                              ? 'text-green-600 dark:text-green-400'
                              : 'text-orange-600 dark:text-orange-400'
                          }`}
                        >
                          {transaction.type === 'incoming' ? '+' : '-'}
                          {formatBitcoin(transaction.amount)} BTC
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t text-sm">
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-muted-foreground mr-2">Details:</span>
                          <a
                            href={`https://mempool.space/tx/${transaction.txid}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            {transaction.txid}
                          </a>
                        </div>
                        <div className="text-right">
                          <span className="text-muted-foreground">Date:</span>
                          <span className="ml-2">{formatTimestamp(transaction.timestamp)}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>

          {wallet.transactions?.length === 0 && (
            <Card className="border-dashed">
              <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                  <Clock className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="font-medium">No Transactions Yet</h3>
                <p className="text-sm text-muted-foreground max-w-md">
                  This wallet doesn't have any transaction history yet. Receive Bitcoin to get
                  started.
                </p>
                <div className="flex gap-2 pt-2">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline">Receive Bitcoin</Button>
                    </DialogTrigger>
                    <DialogContent>{/* Same content as above */}</DialogContent>
                  </Dialog>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Analytics tab */}
        <TabsContent value="analytics" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">Balance History</h3>
            <Button variant="outline" size="sm">
              <Filter className="h-4 w-4 mr-2" />
              Filter
            </Button>
          </div>

          <Card>
            <CardContent className="p-6">
              {/* This would be a chart in a real implementation */}
              <div className="h-64 border-2 border-dashed rounded-lg flex items-center justify-center">
                <div className="text-center p-4">
                  <p className="font-medium">Bitcoin Balance Chart</p>
                  <p className="text-sm text-muted-foreground">
                    A chart showing the balance history would be displayed here
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <h4 className="font-medium">Balance History</h4>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="py-3 px-4 text-left text-sm font-medium">Date</th>
                        <th className="py-3 px-4 text-right text-sm font-medium">BTC Balance</th>
                        <th className="py-3 px-4 text-right text-sm font-medium">USD Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {wallet.balanceHistory?.map((entry, index) => (
                        <tr key={index} className="border-t">
                          <td className="py-3 px-4 text-sm">{formatDate(entry.date)}</td>
                          <td className="py-3 px-4 text-sm text-right">
                            {formatBitcoin(entry.balance)} BTC
                          </td>
                          <td className="py-3 px-4 text-sm text-right">{formatUSD(entry.value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Wallet Statistics</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Total Received</p>
                <p className="text-2xl font-bold">
                  {formatBitcoin(
                    wallet.transactions
                      ?.filter(tx => tx.type === 'incoming')
                      ?.reduce((sum, tx) => sum + tx.amount, 0)
                  )}{' '}
                  BTC
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Total Sent</p>
                <p className="text-2xl font-bold">
                  {formatBitcoin(
                    wallet.transactions
                      ?.filter(tx => tx.type === 'outgoing')
                      ?.reduce((sum, tx) => sum + tx.amount, 0)
                  )}{' '}
                  BTC
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Transaction Count</p>
                <p className="text-2xl font-bold">{wallet.transactions?.length || 0}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Security information */}
      <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
              <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-medium">Multi-Signature Security</h3>
              <p className="text-sm text-muted-foreground mt-1">
                This wallet is protected by a {wallet.scheme || ''} multi-signature setup. Any
                transaction requires approval from at least {wallet.scheme?.split(' ')[0] || ''}{' '}
                signers.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {wallet.signers?.map((signer, index) => (
                  <Badge
                    key={index}
                    variant={signer.status === 'active' ? 'default' : 'secondary'}
                    className="font-normal"
                  >
                    {signer.name}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
