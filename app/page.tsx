import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Shield, Lock, Users, ArrowRight, ChevronRight } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col gap-16 w-full">
      {/* Hero Section */}
      <section className="flex flex-col md:flex-row gap-8 items-center">
        <div className="flex-1 space-y-6">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
            Secure Your Bitcoin with
            <span className="text-blue-600 dark:text-blue-400"> Alpen</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-md">
            Institutional-grade multi-signature wallets that give you complete control over your
            Bitcoin assets.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Button size="lg" className="font-medium">
              Get Started
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" className="font-medium">
              Learn More
            </Button>
          </div>
        </div>
        <div className="flex-1 flex justify-center">
          <div className="relative w-full max-w-md aspect-square">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-purple-600/20 rounded-3xl blur-3xl" />
            <div className="relative bg-card border rounded-2xl shadow-xl p-6 h-full">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center space-x-2">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                    <Shield className="text-white h-5 w-5" />
                  </div>
                  <span className="text-2xl font-bold">Alpen</span>
                </div>
                <div className="px-3 py-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-sm rounded-full">
                  Secure
                </div>
              </div>
              <div className="space-y-6">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Total Balance</p>
                  <p className="text-3xl font-bold">3.141592 BTC</p>
                  <p className="text-muted-foreground">≈ $189,452.16 USD</p>
                </div>
                <div className="h-32 bg-muted/50 rounded-lg flex items-center justify-center">
                  <p className="text-muted-foreground">Bitcoin Price Chart</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Button variant="outline" size="sm" className="w-full">
                    Receive
                  </Button>
                  <Button size="sm" className="w-full">
                    Send
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="space-y-8">
        <div className="text-center space-y-4">
          <h2 className="text-3xl font-bold">Why Choose Alpen</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Alpen combines the security of multi-signature technology with an intuitive user
            experience.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mb-4">
                <Lock className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <CardTitle>Multi-Signature Security</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Require multiple approvals for transactions, eliminating single points of failure
                and protecting against theft.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <CardTitle>Collaborative Management</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Share wallet access with trusted partners, family members, or team members with
                customizable permissions.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <CardTitle>Self-Custody</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Maintain complete control of your private keys. Your bitcoin is always yours, never
                held by a third party.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-8 text-white">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4 max-w-md">
            <h2 className="text-3xl font-bold">Ready to secure your Bitcoin?</h2>
            <p className="opacity-90">
              Join thousands of users who trust Alpen to secure over $500M in digital assets.
            </p>
          </div>
          <Button size="lg" variant="secondary" className="font-medium whitespace-nowrap">
            Create Your Wallet
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </section>

      {/* Testimonials */}
      <section className="space-y-8">
        <h2 className="text-3xl font-bold text-center">Trusted by Bitcoiners</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardContent className="pt-6">
              <p className="italic text-muted-foreground mb-4">
                "Alpen has completely transformed how our company manages Bitcoin treasury reserves.
                The multi-sig setup gives us the perfect balance of security and accessibility."
              </p>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900" />
                <div>
                  <p className="font-medium">Sarah Johnson</p>
                  <p className="text-sm text-muted-foreground">CFO, TechVentures</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <p className="italic text-muted-foreground mb-4">
                "As a family office, we needed a solution that allows multiple stakeholders to
                participate in securing our Bitcoin holdings. Alpen delivered exactly what we
                needed."
              </p>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900" />
                <div>
                  <p className="font-medium">Michael Chen</p>
                  <p className="text-sm text-muted-foreground">Director, Heritage Investments</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
