import HeaderAuth from '@/components/header-auth';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { EnvironmentBanner } from '@/components/environment-banner';
import { hasEnvVars } from '@/utils/supabase/check-env-vars';
import { Geist } from 'next/font/google';
import { ThemeProvider } from 'next-themes';
import Link from 'next/link';
import { Shield, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import './globals.css';
import { createClient } from '@/utils/supabase/server';

const defaultUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : 'http://localhost:3000';

export const metadata = {
  metadataBase: new URL(defaultUrl),
  title: 'Alpen | Secure Bitcoin Multi-Signature Wallet',
  description:
    'Institutional-grade multi-signature Bitcoin wallets that give you complete control over your digital assets',
};

const geistSans = Geist({
  display: 'swap',
  subsets: ['latin'],
});

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Check if user is authenticated
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isLoggedIn = !!user;

  return (
    <html lang="en" className={geistSans.className} suppressHydrationWarning>
      <body className="bg-background text-foreground">
        <EnvironmentBanner />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <main className="min-h-screen flex flex-col items-center">
            <div className="flex-1 w-full flex flex-col gap-16 items-center">
              <nav className="w-full flex justify-center border-b border-b-foreground/10 h-16">
                <div className="w-full max-w-5xl flex justify-between items-center p-3 px-5">
                  <div className="flex gap-5 items-center">
                    <Link href={'/'} className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                        <Shield className="text-white h-4 w-4" />
                      </div>
                      <span className="text-xl font-bold">Alpen</span>
                    </Link>
                    {/* Only show the navigation menu when the user is logged in */}
                    {isLoggedIn && (
                      <div className="hidden md:flex gap-6 ml-8">
                        <Link
                          href="/user"
                          className="text-sm hover:text-blue-600 transition-colors"
                        >
                          Dashboard
                        </Link>
                        <Link href="#" className="text-sm hover:text-blue-600 transition-colors">
                          Support
                        </Link>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    {/* Only show the mobile menu button when the user is logged in */}
                    {isLoggedIn && (
                      <Button variant="ghost" size="icon" className="md:hidden">
                        <Menu className="h-5 w-5" />
                      </Button>
                    )}
                    {!hasEnvVars ? (
                      <Link href="/sign-in">
                        <Button>Sign In</Button>
                      </Link>
                    ) : (
                      <HeaderAuth />
                    )}
                  </div>
                </div>
              </nav>
              <div className="flex flex-col w-full max-w-5xl px-5">{children}</div>

              <footer className="w-full flex flex-col items-center justify-center border-t mt-16 py-16">
                <div className="w-full max-w-5xl px-5">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                          <Shield className="text-white h-4 w-4" />
                        </div>
                        <span className="text-xl font-bold">Alpen</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Secure, collaborative Bitcoin storage for individuals and institutions.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-semibold">Product</h4>
                      <div className="flex flex-col gap-2">
                        <Link
                          href="#"
                          className="text-sm text-muted-foreground hover:text-foreground"
                        >
                          Features
                        </Link>
                        <Link
                          href="#"
                          className="text-sm text-muted-foreground hover:text-foreground"
                        >
                          Security
                        </Link>
                        <Link
                          href="#"
                          className="text-sm text-muted-foreground hover:text-foreground"
                        >
                          Pricing
                        </Link>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-semibold">Resources</h4>
                      <div className="flex flex-col gap-2">
                        <Link
                          href="#"
                          className="text-sm text-muted-foreground hover:text-foreground"
                        >
                          Documentation
                        </Link>
                        <Link
                          href="#"
                          className="text-sm text-muted-foreground hover:text-foreground"
                        >
                          FAQs
                        </Link>
                        <Link
                          href="#"
                          className="text-sm text-muted-foreground hover:text-foreground"
                        >
                          Blog
                        </Link>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-semibold">Company</h4>
                      <div className="flex flex-col gap-2">
                        <Link
                          href="#"
                          className="text-sm text-muted-foreground hover:text-foreground"
                        >
                          About
                        </Link>
                        <Link
                          href="#"
                          className="text-sm text-muted-foreground hover:text-foreground"
                        >
                          Contact
                        </Link>
                        <Link
                          href="#"
                          className="text-sm text-muted-foreground hover:text-foreground"
                        >
                          Terms
                        </Link>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between pt-8 border-t text-sm">
                    <p className="text-muted-foreground">© 2025 Alpen. All rights reserved.</p>
                    <div className="flex items-center gap-4 mt-4 sm:mt-0">
                      <ThemeSwitcher />
                      <p className="text-muted-foreground text-xs">Made with ❤️ in Switzerland</p>
                    </div>
                  </div>
                </div>
              </footer>
            </div>
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
