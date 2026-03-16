import React, { useState, useEffect, useCallback } from 'react';
import { 
  ArrowLeftRight, 
  TrendingUp, 
  History, 
  Wallet as WalletIcon, 
  RefreshCw, 
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  Coins,
  DollarSign,
  Eye,
  EyeOff,
  Copy,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import axios from 'axios';
import { cn } from './lib/utils';
import { 
  RateResponse, 
  Transaction, 
  Wallet,
  SUPPORTED_FIAT, 
  SUPPORTED_CRYPTO 
} from './types';

export default function App() {
  const [mode, setMode] = useState<'fiat-to-crypto' | 'crypto-to-fiat'>('fiat-to-crypto');
  const [fiat, setFiat] = useState(SUPPORTED_FIAT[0]);
  const [crypto, setCrypto] = useState(SUPPORTED_CRYPTO[0]);
  const [amount, setAmount] = useState<string>('');
  const [rates, setRates] = useState<RateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showWallet, setShowWallet] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showPrivateKey, setShowPrivateKey] = useState(false);

  const fetchRates = useCallback(async () => {
    try {
      const response = await axios.get('/api/rates');
      setRates(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to update rates. Using cached data if available.');
    }
  }, []);

  const fetchTransactions = useCallback(async () => {
    try {
      const response = await axios.get('/api/transactions');
      setTransactions(response.data);
    } catch (err) {
      console.error('Failed to fetch transactions');
    }
  }, []);

  const fetchWallet = useCallback(async () => {
    try {
      const response = await axios.get('/api/wallet');
      setWallet(response.data);
    } catch (err) {
      console.error('Failed to fetch wallet info');
    }
  }, []);

  useEffect(() => {
    fetchRates();
    fetchTransactions();
    fetchWallet();
    const interval = setInterval(fetchRates, 30000); // Update every 30s
    return () => clearInterval(interval);
  }, [fetchRates, fetchTransactions, fetchWallet]);

  const currentRate = rates?.[crypto.id]?.[fiat.code] || 0;
  
  const convertedValue = React.useMemo(() => {
    if (!amount || !currentRate) return '0.00';
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) return '0.00';

    if (mode === 'fiat-to-crypto') {
      return (numAmount / currentRate).toFixed(8);
    } else {
      return (numAmount * currentRate).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    }
  }, [amount, currentRate, mode]);

  const handleSwap = () => {
    setMode(prev => prev === 'fiat-to-crypto' ? 'crypto-to-fiat' : 'fiat-to-crypto');
    setAmount('');
  };

  const handleConvert = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    
    // Check if selling more than wallet balance
    if (mode === 'crypto-to-fiat') {
      const balance = wallet?.balances[crypto.code] || 0;
      if (parseFloat(amount) > balance) {
        setError(`Insufficient ${crypto.code} balance in wallet.`);
        return;
      }
    }

    setIsConverting(true);
    try {
      const transactionData = {
        type: mode,
        fromAmount: parseFloat(amount),
        fromCurrency: mode === 'fiat-to-crypto' ? fiat.code.toUpperCase() : crypto.code,
        toAmount: parseFloat(convertedValue.replace(/,/g, '')),
        toCurrency: mode === 'fiat-to-crypto' ? crypto.code : fiat.code.toUpperCase(),
        rate: currentRate
      };

      await axios.post('/api/transactions', transactionData);
      await fetchTransactions();
      await fetchWallet();
      
      setSuccessMessage(mode === 'fiat-to-crypto' ? `Deposited to wallet!` : 'Conversion successful!');
      setTimeout(() => setSuccessMessage(null), 3000);
      setAmount('');
    } catch (err) {
      setError('Transaction failed. Please try again.');
    } finally {
      setIsConverting(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Could add a toast here
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-emerald-100">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b border-black/5 z-50">
        <div className="max-w-xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">CryptoSwap</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowHistory(!showHistory)}
              className="p-2 hover:bg-black/5 rounded-full transition-colors"
            >
              <History className="w-5 h-5 text-gray-600" />
            </button>
            <button 
              onClick={() => setShowWallet(!showWallet)}
              className="flex items-center gap-2 bg-black text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-black/90 transition-all active:scale-95"
            >
              <WalletIcon className="w-4 h-4" />
              <span>Wallet</span>
            </button>
          </div>
        </div>
      </header>

      <main className="pt-24 pb-12 px-6 max-w-xl mx-auto">
        {/* Wallet Quick View */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 bg-emerald-500 text-white rounded-3xl p-6 shadow-lg shadow-emerald-500/20 flex items-center justify-between overflow-hidden relative"
        >
          <div className="relative z-10">
            <p className="text-xs font-bold uppercase tracking-widest opacity-80 mb-1">Total Balance (Est.)</p>
            <h3 className="text-3xl font-bold">
              {fiat.symbol}{((wallet?.balances['BTC'] || 0) * (rates?.['bitcoin']?.[fiat.code] || 0) + (wallet?.balances['ETH'] || 0) * (rates?.['ethereum']?.[fiat.code] || 0)).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </h3>
          </div>
          <WalletIcon className="w-24 h-24 absolute -right-4 -bottom-4 opacity-10 rotate-12" />
          <button 
            onClick={() => setShowWallet(true)}
            className="relative z-10 bg-white/20 hover:bg-white/30 backdrop-blur-md p-2 rounded-xl transition-colors"
          >
            <ExternalLink className="w-5 h-5" />
          </button>
        </motion.div>

        {/* Main Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl shadow-black/5 border border-black/5 p-8"
        >
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold tracking-tight">
              {mode === 'fiat-to-crypto' ? 'Buy Crypto' : 'Sell Crypto'}
            </h2>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
              <TrendingUp className="w-3 h-3" />
              <span>Live Rates</span>
            </div>
          </div>

          <div className="space-y-4">
            {/* Input Section */}
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  You Pay
                </label>
                {mode === 'crypto-to-fiat' && (
                  <span className="text-[10px] text-gray-500">
                    Balance: {wallet?.balances[crypto.code]?.toFixed(4)} {crypto.code}
                  </span>
                )}
              </div>
              <div className="relative group">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-gray-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl p-6 text-3xl font-bold outline-none transition-all placeholder:text-gray-300"
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 bg-white border border-black/5 shadow-sm rounded-xl p-2 cursor-pointer hover:bg-gray-50 transition-colors">
                  {mode === 'fiat-to-crypto' ? (
                    <select 
                      value={fiat.code}
                      onChange={(e) => setFiat(SUPPORTED_FIAT.find(f => f.code === e.target.value)!)}
                      className="appearance-none bg-transparent font-bold pr-6 outline-none cursor-pointer"
                    >
                      {SUPPORTED_FIAT.map(f => (
                        <option key={f.code} value={f.code}>{f.code.toUpperCase()}</option>
                      ))}
                    </select>
                  ) : (
                    <select 
                      value={crypto.id}
                      onChange={(e) => setCrypto(SUPPORTED_CRYPTO.find(c => c.id === e.target.value)!)}
                      className="appearance-none bg-transparent font-bold pr-6 outline-none cursor-pointer"
                    >
                      {SUPPORTED_CRYPTO.map(c => (
                        <option key={c.id} value={c.id}>{c.code}</option>
                      ))}
                    </select>
                  )}
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-2 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Swap Button */}
            <div className="flex justify-center -my-2 relative z-10">
              <button 
                onClick={handleSwap}
                className="bg-white border-2 border-gray-50 p-3 rounded-2xl shadow-lg hover:shadow-xl hover:border-emerald-100 transition-all active:scale-90 group"
              >
                <ArrowLeftRight className="w-6 h-6 text-emerald-500 group-hover:rotate-180 transition-transform duration-500" />
              </button>
            </div>

            {/* Output Section */}
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  You Receive
                </label>
                {mode === 'fiat-to-crypto' && (
                  <span className="text-[10px] text-emerald-600 font-medium">
                    Auto-deposit to Wallet
                  </span>
                )}
              </div>
              <div className="relative">
                <div className="w-full bg-gray-50 border-2 border-transparent rounded-2xl p-6 text-3xl font-bold text-gray-900">
                  {convertedValue}
                </div>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 bg-white border border-black/5 shadow-sm rounded-xl p-2">
                  {mode === 'fiat-to-crypto' ? (
                    <select 
                      value={crypto.id}
                      onChange={(e) => setCrypto(SUPPORTED_CRYPTO.find(c => c.id === e.target.value)!)}
                      className="appearance-none bg-transparent font-bold pr-6 outline-none cursor-pointer"
                    >
                      {SUPPORTED_CRYPTO.map(c => (
                        <option key={c.id} value={c.id}>{c.code}</option>
                      ))}
                    </select>
                  ) : (
                    <select 
                      value={fiat.code}
                      onChange={(e) => setFiat(SUPPORTED_FIAT.find(f => f.code === e.target.value)!)}
                      className="appearance-none bg-transparent font-bold pr-6 outline-none cursor-pointer"
                    >
                      {SUPPORTED_FIAT.map(f => (
                        <option key={f.code} value={f.code}>{f.code.toUpperCase()}</option>
                      ))}
                    </select>
                  )}
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-2 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* Rate Info */}
          <div className="mt-6 p-4 bg-gray-50 rounded-2xl flex items-center justify-between text-sm">
            <span className="text-gray-500">Exchange Rate</span>
            <span className="font-mono font-medium">
              1 {crypto.code} = {fiat.symbol}{currentRate.toLocaleString()}
            </span>
          </div>

          {/* Action Button */}
          <button 
            onClick={handleConvert}
            disabled={isConverting || !amount || parseFloat(amount) <= 0}
            className={cn(
              "w-full mt-8 py-5 rounded-2xl text-lg font-bold transition-all active:scale-[0.98] flex items-center justify-center gap-3",
              isConverting || !amount || parseFloat(amount) <= 0
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20"
            )}
          >
            {isConverting ? (
              <RefreshCw className="w-6 h-6 animate-spin" />
            ) : (
              <>
                <span>{mode === 'fiat-to-crypto' ? 'Buy & Deposit' : 'Confirm Sale'}</span>
                <ArrowLeftRight className="w-5 h-5" />
              </>
            )}
          </button>

          {/* Messages */}
          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 flex items-center gap-2 text-red-500 text-sm bg-red-50 p-3 rounded-xl"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
            {successMessage && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 flex items-center gap-2 text-emerald-600 text-sm bg-emerald-50 p-3 rounded-xl"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </main>

      {/* History Overlay */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-white shadow-2xl z-[70] p-8 overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-bold">History</h3>
                <button 
                  onClick={() => setShowHistory(false)}
                  className="p-2 hover:bg-gray-100 rounded-full"
                >
                  <ChevronDown className="w-6 h-6 rotate-90" />
                </button>
              </div>

              <div className="space-y-4">
                {transactions.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <History className="w-12 h-12 mx-auto mb-4 opacity-20" />
                    <p>No transactions yet</p>
                  </div>
                ) : (
                  transactions.map((tx) => (
                    <div key={tx.id} className="p-4 bg-gray-50 rounded-2xl border border-black/5">
                      <div className="flex items-center justify-between mb-2">
                        <span className={cn(
                          "text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full",
                          tx.type === 'fiat-to-crypto' ? "bg-blue-100 text-blue-600" : "bg-purple-100 text-purple-600"
                        )}>
                          {tx.type.replace(/-/g, ' ')}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          {new Date(tx.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-lg font-bold">
                            {tx.fromAmount} {tx.fromCurrency}
                          </span>
                          <span className="text-xs text-gray-400">From</span>
                        </div>
                        <ArrowLeftRight className="w-4 h-4 text-gray-300" />
                        <div className="flex flex-col items-end">
                          <span className="text-lg font-bold text-emerald-600">
                            {tx.toAmount} {tx.toCurrency}
                          </span>
                          <span className="text-xs text-gray-400">To</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Wallet Overlay */}
      <AnimatePresence>
        {showWallet && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowWallet(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 h-[85vh] bg-white rounded-t-[40px] shadow-2xl z-[70] p-8 overflow-y-auto"
            >
              <div className="max-w-xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-bold">My Wallet</h3>
                  <button 
                    onClick={() => setShowWallet(false)}
                    className="p-2 hover:bg-gray-100 rounded-full"
                  >
                    <ChevronDown className="w-6 h-6" />
                  </button>
                </div>

                {/* Wallet Info Card */}
                <div className="bg-black text-white rounded-3xl p-8 mb-8 relative overflow-hidden">
                  <div className="relative z-10">
                    <p className="text-xs font-bold uppercase tracking-widest opacity-50 mb-4">Wallet Address</p>
                    <div className="flex items-center gap-3 mb-8">
                      <code className="text-sm font-mono break-all opacity-90">{wallet?.address}</code>
                      <button 
                        onClick={() => copyToClipboard(wallet?.address || '')}
                        className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 p-3 bg-white/10 rounded-2xl border border-white/10">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      <span className="text-xs font-medium">Keys stored with AES-256 encryption</span>
                    </div>
                  </div>
                  <WalletIcon className="w-48 h-48 absolute -right-12 -bottom-12 opacity-5 rotate-12" />
                </div>

                {/* Balances */}
                <div className="space-y-4 mb-8">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-gray-400 px-1">Assets</h4>
                  {SUPPORTED_CRYPTO.map(c => (
                    <div key={c.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-black/5">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                          <span className="font-bold text-xs">{c.code[0]}</span>
                        </div>
                        <div>
                          <p className="font-bold">{c.name}</p>
                          <p className="text-xs text-gray-400">{c.code}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{wallet?.balances[c.code]?.toFixed(4) || '0.0000'}</p>
                        <p className="text-xs text-gray-400">
                          {fiat.symbol}{((wallet?.balances[c.code] || 0) * (rates?.[c.id]?.[fiat.code] || 0)).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Private Key Section */}
                <div className="p-6 bg-red-50 rounded-3xl border border-red-100">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-red-600">
                      <AlertCircle className="w-5 h-5" />
                      <span className="font-bold text-sm">Security Area</span>
                    </div>
                    <button 
                      onClick={() => setShowPrivateKey(!showPrivateKey)}
                      className="text-xs font-bold text-red-600 hover:underline flex items-center gap-1"
                    >
                      {showPrivateKey ? <><EyeOff className="w-3 h-3" /> Hide</> : <><Eye className="w-3 h-3" /> View Private Key</>}
                    </button>
                  </div>
                  {showPrivateKey && (
                    <div className="space-y-3">
                      <p className="text-xs text-red-500 leading-relaxed">
                        Never share your private key. Anyone with this key can access your funds.
                      </p>
                      <div className="bg-white p-4 rounded-xl border border-red-200 flex items-center justify-between gap-3">
                        <code className="text-[10px] font-mono break-all text-gray-600">
                          {wallet?.encryptedPrivateKey}
                        </code>
                        <button 
                          onClick={() => copyToClipboard(wallet?.encryptedPrivateKey || '')}
                          className="p-2 hover:bg-gray-100 rounded-lg shrink-0"
                        >
                          <Copy className="w-4 h-4 text-gray-400" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Footer Stats */}
      <footer className="max-w-xl mx-auto px-6 pb-12">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-6 rounded-3xl border border-black/5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-50 rounded-xl">
                <Coins className="w-4 h-4 text-blue-500" />
              </div>
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Market Cap</span>
            </div>
            <p className="text-xl font-bold">$2.4T</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-black/5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-emerald-50 rounded-xl">
                <DollarSign className="w-4 h-4 text-emerald-500" />
              </div>
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">24h Volume</span>
            </div>
            <p className="text-xl font-bold">$84.2B</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
