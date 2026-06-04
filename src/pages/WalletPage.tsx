import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../lib/firebase';
import { collection, addDoc, doc, getDoc, query, where, getDocs, orderBy } from 'firebase/firestore';
import { Wallet, Copy, CheckCircle, ArrowDownLeft, ArrowUpRight, Clock, ChevronLeft, ChevronRight } from 'lucide-react';

export default function WalletPage() { 
  const { user } = useAuth();
  const [settings, setSettings] = useState<any>(null);
  
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [reference, setReference] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'' | 'success' | 'error'>('');
  
  const [copiedIndex, setCopiedIndex] = useState<number | string>(-1);
  const [showConfirm, setShowConfirm] = useState(false);

  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingTx, setLoadingTx] = useState(true);
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    async function load() {
      try {
        const d = await getDoc(doc(db, 'siteSettings', 'global'));
        if(d.exists()) {
          const data = d.data();
          setSettings(data);
          if (data.depositAccounts && Object.keys(data.depositAccounts).length > 0) {
            const firstKey = Object.keys(data.depositAccounts)[0];
            setPaymentMethod(firstKey);
          } else if (data.bankName) {
            setPaymentMethod('Bank Transfer');
          } else {
             setPaymentMethod('Bank Transfer');
          }
        } else {
          setSettings({});
          setPaymentMethod('Bank Transfer');
        }
      } catch (err) {
        console.error("Failed to load settings", err);
        setSettings({});
        setPaymentMethod('Bank Transfer');
      }
    }
    load();
  }, []);

  useEffect(() => {
    async function loadTransactions() {
      if (!user) return;
      setLoadingTx(true);
      try {
        const depositsReq = getDocs(query(collection(db, 'deposits'), where('userId', '==', user.id)));
        const ordersReq = getDocs(query(collection(db, 'orders'), where('buyerId', '==', user.id)));
        const [depSnap, ordSnap] = await Promise.all([depositsReq, ordersReq]);
        
        const txs: any[] = [];
        depSnap.forEach(d => {
          const data = d.data();
          txs.push({
            id: d.id,
            type: 'deposit',
            amount: data.amount,
            status: data.status,
            date: data.createdAt?.toMillis ? data.createdAt.toMillis() : (data.createdAt || Date.now()),
            desc: `Deposit (${data.paymentMethod})`
          });
        });
        ordSnap.forEach(o => {
          const data = o.data();
          txs.push({
             id: o.id,
             type: 'purchase',
             amount: data.amount,
             status: data.paymentStatus === 'completed' ? 'completed' : 'pending',
             date: data.createdAt?.toMillis ? data.createdAt.toMillis() : (data.createdAt || Date.now()),
             desc: `Purchase`
          });
        });

        txs.sort((a, b) => b.date - a.date);
        setTransactions(txs);
      } catch (err) {
        console.error(err);
      }
      setLoadingTx(false);
    }
    loadTransactions();
  }, [user]);

  const handleDepositRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setShowConfirm(true);
  };

  const confirmDeposit = async () => {
    if (!user || !amount) return;
    setLoading(true);
    setStatus('');
    try {
      await addDoc(collection(db, 'deposits'), {
        userId: user.id,
        amount: Number(amount),
        currency: ['crypto', 'bitcoin', 'usdt'].includes(paymentMethod.toLowerCase()) ? 'USD' : (user.currency || 'NGN'),
        paymentMethod,
        reference,
        status: 'pending',
        createdAt: Date.now()
      });
      setStatus('success');
      setAmount('');
      setReference('');
      setShowConfirm(false);
    } catch (err: any) {
      console.error(err);
      setStatus('error');
    }
    setLoading(false);
  };

  const copyToClipboard = (text: string, index: number | string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(-1), 2000);
  };

  if (!user || !settings) {
    return <div className="p-10 text-center text-text-primary">Loading wallet...</div>;
  }

  const availableMethods = Array.from(new Set([
    ...(settings.depositAccounts ? Object.keys(settings.depositAccounts) : []),
    'Bank Transfer',
    'OPay',
    'Crypto',
    'Selar',
    ...(settings.customPaymentMethods || [])
  ])).filter(method => !['Flutterwave', 'Stripe', 'Kuda', 'Paystack'].includes(method));

  const activeAccount = settings.depositAccounts?.[paymentMethod] || {
    bankName: paymentMethod === 'Bank Transfer' ? settings.bankName || '-' : '-',
    accountNumber: paymentMethod === 'Bank Transfer' ? settings.accountNumber || '-' : '-',
    accountName: paymentMethod === 'Bank Transfer' ? settings.accountName || '-' : '-'
  };

  const totalPages = Math.ceil(transactions.length / itemsPerPage);
  const paginatedTransactions = transactions.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-text-primary">My Wallet</h1>

      <div className="bg-primary/10 border border-primary/20 p-6 rounded-2xl flex items-center justify-between">
        <div>
           <p className="text-text-muted font-medium mb-1">Available Balance</p>
           <p className="text-3xl font-bold text-primary">{user.currency} {(user.walletBalance || 0).toLocaleString()}</p>
        </div>
        <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-white shadow-lg">
           <Wallet className="w-6 h-6" />
        </div>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl shadow-sm">
        <h2 className="text-lg font-bold text-text-primary mb-6">Deposit Funds</h2>
        
        {status === 'success' ? (
          <div className="text-center py-8">
             <CheckCircle className="w-16 h-16 text-success mx-auto mb-4" />
             <h3 className="text-xl font-bold text-text-primary mb-2">Deposit Submitted!</h3>
             <p className="text-text-muted mb-6">Your deposit request is pending approval. Your wallet balance will update once confirmed by an admin.</p>
             <button onClick={() => setStatus('')} className="bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-xl font-medium transition-colors">Make another deposit</button>
          </div>
        ) : (
          <form onSubmit={handleDepositRequest} className="space-y-6">
            
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">Select Payment Method</label>
              <div className="flex flex-wrap gap-2">
                 {availableMethods.map(method => (
                    <button 
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors border ${paymentMethod === method ? 'bg-primary text-white border-primary shadow-sm' : 'bg-background text-text-secondary border-border dark:border-border-dark hover:border-primary/50'}`}
                    >
                      {method}
                    </button>
                 ))}
              </div>
            </div>

            {/* Instruction Box */}
            <div className="bg-background border border-border dark:border-border-dark p-4 rounded-xl space-y-4">
               <div className="flex flex-col mb-2">
                 <p className="text-sm font-medium text-text-secondary">Please strictly follow these payment instructions:</p>
                 {paymentMethod.toLowerCase() === 'selar' && (
                    <p className="text-sm text-text-muted mt-2 bg-primary/10 p-3 rounded-lg text-primary border border-primary/20">
                      <strong>Selar Instructions:</strong> Visit our Selar payment page via the link below (or Account Number). 
                      After completing the payment on Selar, <strong>copy your Selar Transaction ID and the email you used to pay</strong>, 
                      and paste them in the <strong>Account Details</strong> box below. 
                      Submit this request, and also WhatsApp us your Selar receipt for instant confirmation.
                    </p>
                 )}
                 {(paymentMethod.toLowerCase() === 'crypto' || paymentMethod.toLowerCase() === 'bitcoin' || paymentMethod.toLowerCase() === 'usdt') && (
                    <p className="text-sm text-text-muted mt-2 bg-primary/10 p-3 rounded-lg text-primary border border-primary/20">
                      <strong>Crypto Instructions:</strong> Send the exact deposit amount (converted to USDT or BTC) to the crypto address provided below. 
                      After sending, paste the <strong>Transaction Hash (TXID)</strong> and network used in the <strong>Account Details</strong> box below to claim your deposit.
                    </p>
                 )}
                 {paymentMethod.toLowerCase() === 'opay' && (
                    <p className="text-sm text-text-muted mt-2 bg-primary/10 p-3 rounded-lg text-primary border border-primary/20">
                      <strong>OPay Instructions:</strong> Transfer from your OPay app to the OPay account details below. 
                      In the Account Details box, paste the <strong>Sender Name</strong> and <strong>Session ID or Receipt Number</strong> to speed up confirmation.
                    </p>
                 )}
                 {!['selar', 'crypto', 'bitcoin', 'usdt', 'opay'].includes(paymentMethod.toLowerCase()) && (
                    <p className="text-xs text-text-muted mt-1 bg-primary/10 p-2 rounded-lg text-primary border border-primary/20">
                      **Payment Instructions:** Follow the details provided below to make your payment. If a payment link is provided, click it to automatically process your payment. Once completed, enter your exact transaction reference, sender name, or receipt number in the Account Details field below and submit your request.
                    </p>
                 )}
               </div>
               
               {paymentMethod.toLowerCase() === 'crypto' ? (
                 <div className="space-y-3">
                   {(settings?.cryptoWallets || []).length > 0 ? (
                     settings.cryptoWallets.map((wallet: any, idx: number) => (
                       <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-3 rounded-xl border-dashed">
                         <div className="flex flex-col gap-1 items-start">
                           <p className="text-xs text-text-muted">Crypto Name / Network</p>
                           <div className="flex items-center gap-2">
                             <p className="font-semibold text-text-primary">{wallet.name}</p>
                             <button
                               onClick={() => copyToClipboard(wallet.name, `crypto_name_${idx}`)}
                               className="flex items-center gap-1 px-2 py-1 rounded bg-surface/50 border border-border dark:border-border-dark text-xs hover:bg-surface transition-colors text-text-muted hover:text-primary"
                             >
                               {copiedIndex === `crypto_name_${idx}` ? <><CheckCircle className="w-3 h-3 text-success"/> Copied</> : <><Copy className="w-3 h-3"/> Copy</>}
                             </button>
                           </div>
                         </div>
                         <div className="flex flex-col gap-1 items-start overflow-hidden">
                           <p className="text-xs text-text-muted">Crypto Address</p>
                           <div className="flex items-center gap-2 max-w-full">
                             <p className="font-semibold text-text-primary font-mono truncate">{wallet.address}</p>
                             <button
                               onClick={() => copyToClipboard(wallet.address, `crypto_addr_${idx}`)}
                               className="flex items-center gap-1 px-2 py-1 rounded bg-surface/50 border border-border dark:border-border-dark text-xs hover:bg-surface transition-colors text-text-muted hover:text-primary shrink-0"
                             >
                               {copiedIndex === `crypto_addr_${idx}` ? <><CheckCircle className="w-3 h-3 text-success"/> Copied</> : <><Copy className="w-3 h-3"/> Copy</>}
                             </button>
                           </div>
                         </div>
                       </div>
                     ))
                   ) : (
                     <div className="p-4 bg-background border border-border dark:border-border-dark text-center rounded-xl text-text-muted text-sm">
                        No crypto addresses available currently.
                     </div>
                   )}
                 </div>
               ) : (
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-surface dark:bg-surface-dark p-3 rounded-lg border border-border dark:border-border-dark transition-colors flex flex-col items-start gap-1">
                      <p className="text-xs text-text-muted">Bank / Service</p>
                      <div className="flex items-center gap-2">
                         <p className="font-semibold text-text-primary">{activeAccount.bankName || '-'}</p>
                         <button
                           onClick={() => copyToClipboard(activeAccount.bankName, 1)}
                           className="flex items-center gap-1 px-2 py-1 rounded bg-background border border-border dark:border-border-dark text-xs hover:bg-surface transition-colors text-text-muted hover:text-primary"
                         >
                           {copiedIndex === 1 ? <><CheckCircle className="w-3 h-3 text-success"/> Copied</> : <><Copy className="w-3 h-3"/> Copy</>}
                         </button>
                      </div>
                    </div>
                    
                    {activeAccount.accountNumber?.startsWith('http') ? (
                      <div className="bg-surface dark:bg-surface-dark p-3 rounded-lg border border-border dark:border-border-dark flex flex-col items-start gap-1">
                        <p className="text-xs text-text-muted">Payment Link</p>
                        <div className="flex items-center gap-2 max-w-full">
                           <a href={activeAccount.accountNumber} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline truncate max-w-[200px]">{activeAccount.accountNumber}</a>
                           <ArrowUpRight className="w-4 h-4 text-primary shrink-0"/>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-surface dark:bg-surface-dark p-3 rounded-lg border border-border dark:border-border-dark transition-colors flex flex-col items-start gap-1 max-w-full overflow-hidden">
                        <p className="text-xs text-text-muted">Account Number / Address</p>
                        <div className="flex items-center gap-2 max-w-full">
                           <p className="font-semibold text-text-primary font-mono truncate">{activeAccount.accountNumber || '-'}</p>
                           <button
                             onClick={() => copyToClipboard(activeAccount.accountNumber, 2)}
                             className="flex items-center gap-1 px-2 py-1 rounded bg-background border border-border dark:border-border-dark text-xs hover:bg-surface transition-colors text-text-muted hover:text-primary shrink-0"
                           >
                             {copiedIndex === 2 ? <><CheckCircle className="w-3 h-3 text-success"/> Copied</> : <><Copy className="w-3 h-3"/> Copy</>}
                           </button>
                        </div>
                      </div>
                    )}
  
                    <div className="bg-surface dark:bg-surface-dark p-3 rounded-lg border border-border dark:border-border-dark sm:col-span-2 transition-colors flex flex-col items-start gap-1">
                      <p className="text-xs text-text-muted">Account / Receiver Name</p>
                      <div className="flex items-center gap-2">
                         <p className="font-semibold text-text-primary">{activeAccount.accountName || '-'}</p>
                         <button
                           onClick={() => copyToClipboard(activeAccount.accountName, 3)}
                           className="flex items-center gap-1 px-2 py-1 rounded bg-background border border-border dark:border-border-dark text-xs hover:bg-surface transition-colors text-text-muted hover:text-primary"
                         >
                           {copiedIndex === 3 ? <><CheckCircle className="w-3 h-3 text-success"/> Copied</> : <><Copy className="w-3 h-3"/> Copy</>}
                         </button>
                      </div>
                    </div>
                 </div>
               )}
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">Amount Paid ({['crypto', 'bitcoin', 'usdt'].includes(paymentMethod.toLowerCase()) ? 'USD $' : user.currency})</label>
              <input required type="number" min="0" step="any" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.00" className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">Account Details</label>
              <textarea required value={reference} onChange={e=>setReference(e.target.value)} placeholder={['crypto', 'bitcoin', 'usdt'].includes(paymentMethod.toLowerCase()) ? "Paste your Transaction Hash (TXID) or Receipt Number here..." : (paymentMethod.toLowerCase() === 'selar' ? "Enter your Email and Selar ID..." : "Type your Name, Bank Account Name, and Account Number here...")} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary min-h-[100px]" />
            </div>
            
            <div className="bg-primary/10 border border-primary/20 p-4 rounded-xl text-center shadow-sm">
                <p className="text-sm font-bold text-primary mb-2">IMPORTANT: After Payment Instructions</p>
                <p className="text-sm text-text-primary mb-3">After you make the payment, please ensure you send your payment details (receipt, email, {paymentMethod.toLowerCase() === 'selar' ? "Selar ID" : "Account details"}) to our admin WhatsApp account for instant confirmation.</p>
                <a href="https://wa.me/2349052133836" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#20bd5a] text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm">
                   WhatsApp: 0 905 213 3836 / +234 905 213 3836
                </a>
            </div>

            <button type="submit" className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white py-4 rounded-xl font-medium transition-colors shadow-sm">
              Review & Submit Deposit Request
            </button>
            
            {status === 'error' && <p className="text-error text-sm text-center">Failed to submit deposit. Please try again.</p>}
          </form>
        )}
      </div>

      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
             <div className="p-6">
                <h3 className="font-bold text-lg mb-4 text-text-primary">Confirm Deposit Request</h3>
                <div className="space-y-3 text-sm">
                   <div className="flex justify-between pb-2 border-b border-border dark:border-border-dark">
                      <span className="text-text-muted">Method</span>
                      <span className="font-semibold text-text-primary">{paymentMethod}</span>
                   </div>
                   <div className="flex justify-between pb-2 border-b border-border dark:border-border-dark">
                      <span className="text-text-muted">Amount</span>
                      <span className="font-semibold text-text-primary">{['crypto', 'bitcoin', 'usdt'].includes(paymentMethod.toLowerCase()) ? 'USD $' : user?.currency} {Number(amount).toLocaleString()}</span>
                   </div>
                   <div className="pt-2">
                      <span className="text-text-muted block mb-1">Provided Details:</span>
                      <p className="text-text-primary bg-background p-3 rounded-lg border border-border dark:border-border-dark break-words whitespace-pre-wrap">{reference}</p>
                   </div>
                </div>
                <p className="text-xs text-text-muted mt-4">
                  Please confirm that you have actually transferred the funds and that the details provided are correct. False claims may result in account suspension.
                </p>
             </div>
             <div className="p-4 border-t border-border dark:border-border-dark bg-background/50 flex gap-3">
                <button 
                  onClick={() => setShowConfirm(false)} 
                  disabled={loading}
                  className="flex-1 py-2.5 rounded-xl font-medium hover:bg-surface-dark transition-colors border border-transparent hover:border-border dark:hover:border-border-dark text-text-primary"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmDeposit} 
                  disabled={loading} 
                  className="flex-1 py-2.5 bg-primary text-white rounded-xl font-medium shadow-sm hover:opacity-90 disabled:opacity-50 flex items-center justify-center"
                >
                  {loading ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : 'Confirm & Submit'}
                </button>
             </div>
          </div>
        </div>
      )}

      {/* Transaction History Section */}
      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl shadow-sm mt-8">
        <h2 className="text-lg font-bold text-text-primary mb-6 flex items-center gap-2">
          <Clock className="w-5 h-5"/> Transaction History
        </h2>
        
        {loadingTx ? (
           <div className="space-y-4">
             {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex items-center justify-between p-4 rounded-xl border border-border dark:border-border-dark bg-background animate-pulse">
                  <div className="flex items-center gap-4">
                     <div className="w-10 h-10 rounded-full bg-border dark:bg-border-dark"></div>
                     <div className="space-y-2">
                        <div className="h-4 w-24 bg-border dark:bg-border-dark rounded"></div>
                        <div className="h-3 w-32 bg-border dark:bg-border-dark rounded"></div>
                     </div>
                  </div>
                  <div className="text-right space-y-2">
                     <div className="h-4 w-16 bg-border dark:bg-border-dark rounded ml-auto"></div>
                     <div className="h-3 w-12 bg-border dark:bg-border-dark rounded ml-auto"></div>
                  </div>
                </div>
             ))}
           </div>
        ) : transactions.length === 0 ? (
           <p className="text-sm text-text-muted">No transactions found.</p>
        ) : (
           <div className="space-y-4">
             {transactions.map(tx => (
                <div key={tx.id} className="flex items-center justify-between p-4 rounded-xl border border-border dark:border-border-dark bg-background">
                  <div className="flex items-center gap-4">
                     <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.type === 'deposit' ? 'bg-success/10 text-success' : 'bg-primary/10 text-primary'}`}>
                        {tx.type === 'deposit' ? <ArrowDownLeft className="w-5 h-5"/> : <ArrowUpRight className="w-5 h-5"/>}
                     </div>
                     <div>
                        <p className="font-semibold text-text-primary capitalize">{tx.desc}</p>
                        <p className="text-xs text-text-muted">{new Date(tx.date).toLocaleDateString()} {new Date(tx.date).toLocaleTimeString()}</p>
                     </div>
                  </div>
                  <div className="text-right">
                     <p className={`font-bold ${tx.type === 'deposit' ? 'text-success' : 'text-text-primary'}`}>
                       {tx.type === 'deposit' ? '+' : '-'}{user?.currency} {tx.amount.toLocaleString()}
                     </p>
                     <p className={`text-xs uppercase font-medium mt-1 ${tx.status === 'completed' || tx.status === 'approved' ? 'text-success' : 'text-text-muted'}`}>
                       {tx.status}
                     </p>
                  </div>
                </div>
             ))}
             
             {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-border dark:border-border-dark mt-4">
                  <span className="text-sm text-text-muted">
                    Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, transactions.length)} of {transactions.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-2 border border-border dark:border-border-dark rounded-lg hover:bg-surface disabled:opacity-50 transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5 text-text-primary" />
                    </button>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-2 border border-border dark:border-border-dark rounded-lg hover:bg-surface disabled:opacity-50 transition-colors"
                    >
                      <ChevronRight className="w-5 h-5 text-text-primary" />
                    </button>
                  </div>
                </div>
             )}
           </div>
        )}
      </div>
    </div>
  ); 
}