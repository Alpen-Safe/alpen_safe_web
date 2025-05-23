import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { createClient } from '@/utils/supabase/client';
import SupabaseData from './supabase-data';

const supabase = createClient();
const supabaseData = new SupabaseData(supabase);

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const priceCache = new Map<string, number>();

async function getPrice(currency: string, fiatCurrency: string) {
  if (priceCache.has(currency)) {
    return priceCache.get(currency)!;
  } else {
    const price = await supabaseData.getCurrentPrice(currency, fiatCurrency);
    priceCache.set(currency, price);
    return price;
  }
}

export async function satsToCurrency(sats: number | null | undefined, currency: string) {
  if (!sats) {
    return 0;
  }


  if (currency === 'BTC') {
    return sats / 1e8;
  } else {
    const price = await getPrice('BTC', 'USD');
    return (sats / 1e8) * price;
  }
}

export async function currencyToSats(value: number, currency: string) {
  if (!currency) {
    return 0;
  }

  if (currency === 'BTC') {
    return Math.round(value * 1e8);
  } else {
    const price = await getPrice('BTC', currency);

    return Math.round((value * 1e8) / price);
  }
}
