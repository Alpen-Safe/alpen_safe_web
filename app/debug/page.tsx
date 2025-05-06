'use client';

import Link from 'next/link';

export default function DebugIndexPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Debug Tools</h1>
      
      <div className="grid gap-4">
        <Link 
          href="/debug/export-xpub" 
          className="p-4 border border-border rounded bg-card text-card-foreground hover:bg-accent transition-colors"
        >
          <h2 className="font-medium text-lg">Export XPub</h2>
          <p className="text-muted-foreground">Test Ledger and Trezor connections and public key exports</p>
        </Link>
        
        <Link 
          href="/debug/sign-psbt" 
          className="p-4 border border-border rounded bg-card text-card-foreground hover:bg-accent transition-colors"
        >
          <h2 className="font-medium text-lg">Sign PSBT</h2>
          <p className="text-muted-foreground">Test signing PSBTs with hardware wallets</p>
        </Link>
        
        {/* Additional debug tools can be added here */}
      </div>
    </div>
  );
} 