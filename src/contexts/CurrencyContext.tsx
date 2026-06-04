import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';

interface CurrencyContextType {
  currency: string;
  formatCurrency: (amount: number, overrideCurrency?: string) => string;
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency: 'USD', 
  formatCurrency: (amount: number) => `$${amount.toFixed(2)}`
});

export const CurrencyProvider = ({ children }: { children: ReactNode }) => {
  const [currency, setCurrency] = useState('USD');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(doc(db, 'siteSettings', 'global'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.defaultCurrency) {
          setCurrency(data.defaultCurrency);
        }
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const formatCurrency = useCallback((amount: number, overrideCurrency?: string) => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: overrideCurrency || currency,
      }).format(amount);
    } catch (e) {
      return `${overrideCurrency || currency} ${amount.toFixed(2)}`;
    }
  }, [currency]);

  if (loading) return null; // Or some spinner if you want, but it's fast

  return (
    <CurrencyContext.Provider value={{ currency, formatCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);
