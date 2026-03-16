export interface RateResponse {
  [cryptoId: string]: {
    [fiatCode: string]: number;
  };
}

export interface Transaction {
  id: string;
  timestamp: string;
  type: 'fiat-to-crypto' | 'crypto-to-fiat';
  fromAmount: number;
  fromCurrency: string;
  toAmount: number;
  toCurrency: string;
  rate: number;
  walletUpdated?: boolean;
}

export interface WalletBalance {
  [cryptoCode: string]: number;
}

export interface Wallet {
  address: string;
  encryptedPrivateKey: string;
  balances: WalletBalance;
}

export const SUPPORTED_FIAT = [
  { code: 'usd', name: 'US Dollar', symbol: '$' },
  { code: 'eur', name: 'Euro', symbol: '€' },
  { code: 'gbp', name: 'British Pound', symbol: '£' },
  { code: 'ngn', name: 'Nigerian Naira', symbol: '₦' },
  { code: 'inr', name: 'Indian Rupee', symbol: '₹' },
  { code: 'cad', name: 'Canadian Dollar', symbol: 'C$' },
];

export const SUPPORTED_CRYPTO = [
  { id: 'bitcoin', code: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', code: 'ETH', name: 'Ethereum' },
  { id: 'tether', code: 'USDT', name: 'Tether' },
  { id: 'solana', code: 'SOL', name: 'Solana' },
  { id: 'ripple', code: 'XRP', name: 'Ripple' },
];
