'use client';

import { createClient } from '@/utils/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Users, Clock, ChevronRight, Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import SupabaseData from '@/lib/supabase-data';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { User } from '@supabase/supabase-js';
import { Skeleton } from '@/components/ui/skeleton';
import { satsToCurrency } from '@/lib/utils';

// Define wallet type
type Signer = {
  name: string;
  status: string;
};

type Wallet = {
  id: string;
  name: string;
  balance: number;
  value: number;
  scheme: string;
  signers: Signer[];
  serverSigners: number;
  createdAt: string;
  lastActivity: string;
};

const supabase = createClient();
const supabaseData = new SupabaseData(supabase);

export default function ProtectedPage() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function loadUserAndWallets() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.push('/sign-in');
          return;
        }

        setUser(user);

        const wallets = await supabaseData.getUserWallets();
        console.log('user wallets', wallets);

        const balancePromises = wallets.map(async wallet => {
          const balance = await supabaseData.getWalletBalance(wallet.id);
          return {
            id: wallet.id,
            balance: balance.balance,
          };
        });

        const lastActivityPromises = wallets.map(async wallet => {
          const lastActivity = await supabaseData.getLastWalletActivity(wallet.id);
          return {
            id: wallet.id,
            lastActivity: lastActivity,
          };
        });

        const [walletBalances, lastWalletActivity] = await Promise.all([
          Promise.all(balancePromises),
          Promise.all(lastActivityPromises)
        ]);

        const walletDataExtended = wallets.map(wallet => ({
          ...wallet,
          balance: walletBalances.find(balance => balance.id === wallet.id)?.balance || 0,
          lastActivity:
            lastWalletActivity.find(activity => activity.id === wallet.id)?.lastActivity ||
            wallet.created_at,
        }));

        const walletDataWithCurrency = await Promise.all(
          walletDataExtended.map(async wallet => ({
            id: wallet.id,
            name: wallet.name,
            balance: await satsToCurrency(wallet.balance, 'BTC'),
            value: await satsToCurrency(wallet.balance, 'USD'),
            scheme: `${wallet.m} of ${wallet.n}`,
            signers: wallet.user_signers.map(signer => ({
              name: signer.public_keys.label || signer.public_keys.device,
              status: 'active',
            })),
            serverSigners: wallet.server_signers,
            createdAt: wallet.created_at,
            lastActivity: wallet.lastActivity,
          }))
        );

        const walletData = walletDataWithCurrency
          .sort((a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime());

        console.log('walletData', walletData);

        setWallets(walletData);
      } catch (error) {
        console.error('Error loading user data:', error);
      } finally {
        setLoading(false);
      }
    }

    loadUserAndWallets();
  }, [router]);

  if (loading) {
    return (
      <div className="flex-1 w-full flex flex-col gap-12">
        {/* Header and welcome section skeleton */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <Skeleton className="h-9 w-64 mb-2" />
            <Skeleton className="h-5 w-80" />
          </div>
          <Skeleton className="h-10 w-36" />
        </div>

        {/* Overview summary cards skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="overflow-hidden">
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-36 mb-1" />
                <Skeleton className="h-8 w-28" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Wallets section skeleton */}
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-9 w-20" />
          </div>

          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="overflow-hidden">
                <div className="border-l-4 border-blue-600/30 dark:border-blue-400/30 h-full animate-pulse">
                  <div className="p-6">
                    <div className="flex flex-col sm:flex-row justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-6 w-40" />
                          <Skeleton className="h-5 w-16" />
                        </div>

                        <div className="flex items-baseline gap-3">
                          <Skeleton className="h-6 w-32" />
                          <Skeleton className="h-4 w-24" />
                        </div>
                      </div>

                      <div className="flex gap-2 sm:self-start">
                        <Skeleton className="h-9 w-20" />
                        <Skeleton className="h-9 w-20" />
                      </div>
                    </div>

                    <div className="mt-6 flex flex-col sm:flex-row gap-6">
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-24 mb-1" />
                        <div className="flex flex-wrap gap-2">
                          {[1, 2, 3].map(idx => (
                            <Skeleton key={idx} className="h-6 w-16" />
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-24 mb-1" />
                        <div className="grid grid-cols-2 gap-y-1">
                          <Skeleton className="h-4 w-16" />
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-4 w-20" />
                          <Skeleton className="h-4 w-24" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Create wallet CTA skeleton */}
        <Card className="bg-gradient-to-r from-blue-600/30 to-indigo-600/30 text-white border-none animate-pulse">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2">
                <Skeleton className="h-6 w-56 bg-white/20" />
                <Skeleton className="h-4 w-80 bg-white/20" />
              </div>
              <Skeleton className="h-10 w-32 bg-white/40" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return null; // Router will handle redirect
  }

  // Helper function to format Bitcoin amounts
  const formatBitcoin = (amount: number) => {
    return amount.toFixed(8);
  };

  // Helper function to format USD amounts
  const formatUSD = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  // Helper function to format dates
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  };

  return (
    <div className="flex-1 w-full flex flex-col gap-12">
      {/* Header and welcome section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Welcome, {user.email?.split('@')[0]}</h1>
          <p className="text-muted-foreground">
            Manage your secure Bitcoin multi-signature wallets
          </p>
        </div>
        <Link href="/user/wallet/create">
          <Button className="font-medium">
            <Plus className="mr-2 h-4 w-4" />
            Create New Wallet
          </Button>
        </Link>
      </div>

      {/* Overview summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Bitcoin Balance</CardDescription>
            <CardTitle className="text-3xl">
              {formatBitcoin(wallets.reduce((sum, w) => sum + w.balance, 0))} BTC
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              {formatUSD(wallets.reduce((sum, w) => sum + w.value, 0))} USD
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Wallets</CardDescription>
            <CardTitle className="text-3xl">{wallets.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Across {wallets.reduce((total, w) => total + w.signers.length, 0)} signers
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending Actions</CardDescription>
            <CardTitle className="text-3xl">0</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">No transactions awaiting your approval</p>
          </CardContent>
        </Card>
      </div>

      {/* Wallets section */}
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Your Wallets</h2>
          <Button variant="outline" size="sm">
            View All
          </Button>
        </div>

        <div className="space-y-4">
          {wallets.map(wallet => (
            <Card key={wallet.id} className="overflow-hidden">
              <div className="border-l-4 border-blue-600 dark:border-blue-400 h-full">
                <div className="p-6">
                  <div className="flex flex-col sm:flex-row justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-bold">{wallet.name}</h3>
                        <Badge variant="outline" className="font-normal">
                          {wallet.scheme}
                        </Badge>
                      </div>

                      <div className="flex items-baseline gap-3">
                        <span className="text-xl font-medium">
                          {formatBitcoin(wallet.balance)} BTC
                        </span>
                        <span className="text-muted-foreground">{formatUSD(wallet.value)}</span>
                      </div>
                    </div>

                    <div className="flex gap-2 sm:self-start">
                      <Link href={`/user/wallet/${wallet.id}`}>
                        <Button variant="outline" size="sm">
                          Details
                        </Button>
                      </Link>
                      <Link href={`/user/wallet/${wallet.id}/send`}>
                        <Button size="sm">Send</Button>
                      </Link>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row gap-6">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <Users size={16} />
                        <span>Signers ({wallet.signers.length + wallet.serverSigners})</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {wallet.signers.map((signer, idx) => (
                          <Badge
                            key={`user-${idx}`}
                            variant={signer.status === 'active' ? 'default' : 'secondary'}
                            className="font-normal"
                          >
                            {signer.name}
                            {signer.status === 'pending' && <Clock className="ml-1 h-3 w-3" />}
                          </Badge>
                        ))}
                        {/* Server signers (blurred) */}
                        {Array.from({ length: wallet.serverSigners }).map((_, idx) => (
                          <Badge
                            key={`server-${idx}`}
                            variant="secondary"
                            className="font-normal opacity-80"
                          >
                            Alpen
                            {/* <span className="ml-1 text-xs opacity-70">(server)</span> */}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <Info size={16} />
                        <span>Wallet Info</span>
                      </div>
                      <div className="grid grid-cols-2 text-sm gap-y-1">
                        <span className="text-muted-foreground">Created:</span>
                        <span>{formatDate(wallet.createdAt)}</span>
                        <span className="text-muted-foreground">Last Activity:</span>
                        <span>{formatDate(wallet.lastActivity)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Create wallet CTA */}
      <Card className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-none">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2">
              <h3 className="text-xl font-bold">Ready to create a new wallet?</h3>
              <p className="opacity-90">
                Set up a new multi-signature wallet and invite trusted signers
              </p>
            </div>
            <Link href="/user/wallet/create">
              <Button variant="secondary" className="font-medium whitespace-nowrap">
                Create Wallet
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
