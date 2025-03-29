import { NetworkType } from './types';

export const NEXT_PUBLIC_NETWORK: NetworkType = (process.env.NEXT_PUBLIC_NETWORK as NetworkType) || 'mainnet';