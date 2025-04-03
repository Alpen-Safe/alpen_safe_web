import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Shield,
  Plus,
  Users,
  ExternalLink,
  Clock,
  ChevronRight,
  Info,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import Link from "next/link";

// Mock data for wallets - in a real app, this would come from your Supabase database
const mockWallets = [
  {
    id: "wallet-1",
    name: "Company Treasury",
    balance: 2.75893,
    value: 166832.14,
    scheme: "2 of 3",
    signers: [
      { name: "You", status: "active" },
      { name: "John Doe", status: "active" },
      { name: "Alice Smith", status: "active" },
    ],
    createdAt: "2024-12-10T10:30:00Z",
    lastActivity: "2025-03-18T14:22:00Z",
  },
  {
    id: "wallet-2",
    name: "Personal Savings",
    balance: 0.38271,
    value: 23179.04,
    scheme: "2 of 2",
    signers: [
      { name: "You", status: "active" },
      { name: "Sarah Johnson", status: "active" },
    ],
    createdAt: "2025-01-05T08:15:00Z",
    lastActivity: "2025-03-10T09:45:00Z",
  },
  {
    id: "wallet-3",
    name: "Inheritance Plan",
    balance: 1.05492,
    value: 63864.56,
    scheme: "2 of 4",
    signers: [
      { name: "You", status: "active" },
      { name: "Michael Chen", status: "active" },
      { name: "Robert Taylor", status: "pending" },
      { name: "Emma Wilson", status: "pending" },
    ],
    createdAt: "2025-02-18T16:20:00Z",
    lastActivity: "2025-03-01T11:30:00Z",
  },
];

export default async function ProtectedPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  
  // TODO: Remove this, find a way to get a session for development
  console.log('session', session);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return redirect("/sign-in");
  }

  // Helper function to format Bitcoin amounts
  const formatBitcoin = (amount: number) => {
    return amount.toFixed(8);
  };

  // Helper function to format USD amounts
  const formatUSD = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  // Helper function to format dates
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  return (
    <div className="flex-1 w-full flex flex-col gap-12">
      {/* Header and welcome section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Welcome, {user.email?.split("@")[0]}</h1>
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
              {formatBitcoin(mockWallets.reduce((sum, w) => sum + w.balance, 0))} BTC
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              {formatUSD(mockWallets.reduce((sum, w) => sum + w.value, 0))} USD
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Wallets</CardDescription>
            <CardTitle className="text-3xl">{mockWallets.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Across {mockWallets.reduce((total, w) => total + w.signers.length, 0)} signers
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
          {mockWallets.map((wallet) => (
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
                        <span className="text-muted-foreground">
                          {formatUSD(wallet.value)}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2 sm:self-start">
                      <Link href={`/user/wallet/${wallet.id}`}>
                        <Button variant="outline" size="sm">
                          Details
                        </Button>
                      </Link>
                      <Link href={`/user/wallet/${wallet.id}/send`}>
                        <Button size="sm">
                          Send
                        </Button>
                      </Link>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row gap-6">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <Users size={16} />
                        <span>Signers ({wallet.signers.length})</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {wallet.signers.map((signer, idx) => (
                          <Badge 
                            key={idx} 
                            variant={signer.status === "active" ? "default" : "secondary"}
                            className="font-normal"
                          >
                            {signer.name}
                            {signer.status === "pending" && (
                              <Clock className="ml-1 h-3 w-3" />
                            )}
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