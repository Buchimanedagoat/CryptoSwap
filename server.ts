import express from 'express';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import axios from 'axios';
import crypto from 'crypto';

// Encryption setup
const ENCRYPTION_KEY = process.env.WALLET_ENCRYPTION_KEY || 'v-7h-z_p-8k-m_q-2w-x_r-9l-n_s-4j-t'; // 32 bytes
const IV_LENGTH = 16;

function encrypt(text: string) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Mock Wallet State
  const wallet = {
    address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    encryptedPrivateKey: encrypt('mock_private_key_5j8k2m9n4p7q3r1t'),
    balances: {
      BTC: 0.025,
      ETH: 1.5,
      USDT: 500,
      SOL: 10,
      XRP: 1000
    } as Record<string, number>
  };

  // API Routes
  app.get('/api/rates', async (req, res) => {
    try {
      const response = await axios.get('https://api.coingecko.com/api/v3/simple/price', {
        params: {
          ids: 'bitcoin,ethereum,tether,binancecoin,solana,cardano,ripple,polkadot,dogecoin,usd-coin',
          vs_currencies: 'usd,eur,gbp,jpy,aud,cad,chf,cny,ngn,inr'
        }
      });
      res.json(response.data);
    } catch (error) {
      console.error('Error fetching rates:', error);
      res.status(500).json({ error: 'Failed to fetch exchange rates' });
    }
  });

  // Wallet Endpoints
  app.get('/api/wallet', (req, res) => {
    res.json(wallet);
  });

  // Mock transaction history
  const transactions: any[] = [];

  app.post('/api/transactions', (req, res) => {
    const { type, fromAmount, fromCurrency, toAmount, toCurrency } = req.body;
    
    const transaction = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      ...req.body,
      walletUpdated: true
    };

    // Update wallet balances
    if (type === 'fiat-to-crypto') {
      // Deposit crypto
      if (wallet.balances[toCurrency]) {
        wallet.balances[toCurrency] += toAmount;
      } else {
        wallet.balances[toCurrency] = toAmount;
      }
    } else {
      // Withdraw crypto
      if (wallet.balances[fromCurrency]) {
        wallet.balances[fromCurrency] -= fromAmount;
      }
    }

    transactions.unshift(transaction);
    res.status(201).json(transaction);
  });

  app.get('/api/transactions', (req, res) => {
    res.json(transactions.slice(0, 10));
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
