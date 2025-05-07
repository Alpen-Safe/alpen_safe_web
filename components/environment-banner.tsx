'use client';

import { AlertTriangle } from 'lucide-react';

export function EnvironmentBanner() {
  const environment = process.env.NEXT_PUBLIC_ENVIRONMENT || 'dev';
  const network = process.env.NEXT_PUBLIC_NETWORK;

  if (environment === 'prod') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-xs w-full opacity-90 hover:opacity-100 transition-opacity">
      <div className="bg-amber-500/95 backdrop-blur-sm text-black rounded-lg shadow-lg p-3 border border-amber-600 hover:shadow-xl transition-all transform hover:-translate-y-0.5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 flex-shrink-0 text-amber-900" />
          <p className="text-sm font-medium">
            <span className="font-bold">{environment}</span> environment on{' '}
            <span className="font-bold">{network}</span> network
          </p>
        </div>
        <p className="text-xs mt-1 text-amber-900 font-medium">Use test funds only</p>
      </div>
    </div>
  );
}
