import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function satsToCurrency(sats: number | null | undefined, currency: string) {
  // TODO: Handle currency conversion
  const btcUsd = 85000;

  if (!sats) {
    return 0;
  }

  if (currency === 'USD') {
    return (sats / 1e8) * btcUsd;
  } else if (currency === 'BTC') {
    return sats / 1e8;
  } else {
    return (sats / 1e8) * btcUsd;
  }
}

export function currencyToSats(value: number, currency: string) {
  // TODO: Handle currency conversion
  const btcUsd = 85000;

  if (!currency) {
    return 0;
  }

  if (currency === 'USD') {
    return Math.round((value * 1e8) / btcUsd);
  } else if (currency === 'BTC') {
    return Math.round(value * 1e8);
  } else {
    return Math.round((value * 1e8) / btcUsd);
  }
}
