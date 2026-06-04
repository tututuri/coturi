import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, updateDoc, doc, addDoc, query, orderBy } from 'firebase/firestore';
import { Users, DollarSign, ArrowUpRight, Copy } from 'lucide-react';
import { User } from '../../types';
import { useCurrency } from '../../contexts/CurrencyContext';

interface AffiliatePayout {
  id: string;
  userId: string;
  userEmail: string;
  amount: number;
  createdAt: number;
}

interface AffiliatePayoutRequest {
  id: string;
  userId: string;
  userEmail: string;
  amount: number;
  method: string;
  details: string;
  status: string;
  createdAt: number;
}

export default function AdminAffiliatesPage() {
  const { formatCurrency } = useCurrency();
  const [affiliates, setAffiliates] = useState<User[]>([]);
  const [payouts, setPayouts] = useState<AffiliatePayout[]>([]);
  const [requests, setRequests] = useState<AffiliatePayoutRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const snap = await getDocs(collection(db, 'users'));
      const allUsers = snap.docs.map(d => ({ id: d.id, ...d.data() } as User));
      setAffiliates(allUsers.filter(u => u.totalVisitors > 0 || u.affiliateBalance > 0 || u.affiliateEarned > 0));

      const payoutsSnap = await getDocs(query(collection(db, 'affiliatePayouts'), orderBy('createdAt', 'desc')));
      setPayouts(payoutsSnap.docs.map(d => ({ id: d.id, ...d.data() } as AffiliatePayout)));

      const requestsSnap = await getDocs(query(collection(db, 'affiliatePayoutRequests'), orderBy('createdAt', 'desc')));
      setRequests(requestsSnap.docs.map(d => ({ id: d.id, ...d.data() } as AffiliatePayoutRequest)));

      setLoading(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const payoutToWallet = async (userId: string, currentBalance: number, currentBalanceWallet: number) => {
    if (currentBalance <= 0) return;
    try {
       const userEmail = affiliates.find(a => a.id === userId)?.email || 'Unknown';
       await updateDoc(doc(db, 'users', userId), {
          walletBalance: currentBalanceWallet + currentBalance,
          affiliateBalance: 0,
          affiliateEarned: (affiliates.find(a => a.id === userId)?.affiliateEarned || 0) + currentBalance
       });
       
       await addDoc(collection(db, 'affiliatePayouts'), {
          userId,
          userEmail,
          amount: currentBalance,
          method: 'Admin Wallet Transfer',
          createdAt: Date.now()
       });
       
       loadData();
       alert('Transferred to user wallet successfully!');
    } catch(err) {
       console.error(err);
       alert('Failed to payout.');
    }
  };

  const approveRequest = async (req: AffiliatePayoutRequest) => {
    if (!window.confirm('Mark this payout request as completed?')) return;
    try {
       await updateDoc(doc(db, 'affiliatePayoutRequests', req.id), { status: 'completed' });
       await addDoc(collection(db, 'affiliatePayouts'), {
          userId: req.userId,
          userEmail: req.userEmail,
          amount: req.amount,
          method: req.method,
          createdAt: Date.now()
       });
       loadData();
    } catch(err) {
       console.error(err);
    }
  };

  const rejectRequest = async (req: AffiliatePayoutRequest) => {
    if (!window.confirm('Reject this request and refund the affiliate balance?')) return;
    try {
       await updateDoc(doc(db, 'affiliatePayoutRequests', req.id), { status: 'failed' });
       // Refund balance
       const userDoc = affiliates.find(a => a.id === req.userId);
       if (userDoc) {
          await updateDoc(doc(db, 'users', req.userId), {
             affiliateBalance: (userDoc.affiliateBalance || 0) + req.amount,
             affiliateEarned: (userDoc.affiliateEarned || 0) - req.amount
          });
       }
       loadData();
    } catch(err) {
       console.error(err);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-text-muted">Loading affiliates...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
       <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Affiliate System</h1>
          <p className="text-text-secondary text-sm">Manage users with affiliate earnings and traffic.</p>
        </div>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden">
         <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
               <thead>
                  <tr className="border-b border-border dark:border-border-dark bg-background dark:bg-background">
                      <th className="p-4 text-xs font-semibold text-text-muted uppercase tracking-wider">User</th>
                      <th className="p-4 text-xs font-semibold text-text-muted uppercase tracking-wider">Traffic (V/D/B)</th>
                      <th className="p-4 text-xs font-semibold text-text-muted uppercase tracking-wider">Unpaid Balance</th>
                      <th className="p-4 text-xs font-semibold text-text-muted uppercase tracking-wider text-right">Actions</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-border dark:divide-border-dark">
                  {affiliates.length === 0 ? (
                     <tr><td colSpan={4} className="p-8 text-center text-text-muted">No affiliate activity yet.</td></tr>
                  ) : affiliates.map(af => (
                     <tr key={af.id} className="hover:bg-background/50 dark:hover:bg-background transition-colors">
                        <td className="p-4 flex items-center gap-3">
                           <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                              {af.email.charAt(0).toUpperCase()}
                           </div>
                           <div>
                              <div className="font-semibold text-text-primary text-sm">{af.email}</div>
                              <div className="text-xs text-text-muted">UID: {af.id}</div>
                           </div>
                        </td>
                        <td className="p-4">
                           <div className="text-sm font-medium text-text-primary">
                              {af.totalVisitors || 0} / {af.totalDepositors || 0} / {af.totalBuyers || 0}
                           </div>
                        </td>
                        <td className="p-4">
                           <div className="font-bold text-success">
                              {formatCurrency(af.affiliateBalance || 0)}
                           </div>
                        </td>
                        <td className="p-4 text-right">
                           <button 
                             onClick={() => payoutToWallet(af.id, af.affiliateBalance || 0, af.walletBalance)}
                             disabled={!af.affiliateBalance || af.affiliateBalance <= 0}
                             className="px-3 py-1.5 bg-success/10 text-success hover:bg-success hover:text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                           >
                             Payout
                           </button>
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>
      
      <div className="mt-8">
        <h2 className="text-xl font-bold text-text-primary mb-4">Pending Payout Requests</h2>
        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden">
           <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                 <thead>
                    <tr className="border-b border-border dark:border-border-dark bg-background dark:bg-background">
                        <th className="p-4 text-xs font-semibold text-text-muted uppercase tracking-wider">User</th>
                        <th className="p-4 text-xs font-semibold text-text-muted uppercase tracking-wider">Amount</th>
                        <th className="p-4 text-xs font-semibold text-text-muted uppercase tracking-wider">Method & Details</th>
                        <th className="p-4 text-xs font-semibold text-text-muted uppercase tracking-wider text-right">Actions</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-border dark:divide-border-dark">
                    {requests.filter(r => r.status === 'pending').length === 0 ? (
                       <tr><td colSpan={4} className="p-8 text-center text-text-muted">No pending requests.</td></tr>
                    ) : requests.filter(r => r.status === 'pending').map(r => (
                       <tr key={r.id} className="hover:bg-background/50 dark:hover:bg-background transition-colors">
                          <td className="p-4 flex items-center gap-3">
                             <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                                {r.userEmail.charAt(0).toUpperCase()}
                             </div>
                             <div>
                                <div className="font-semibold text-text-primary text-sm">{r.userEmail}</div>
                             </div>
                          </td>
                          <td className="p-4">
                             <div className="font-bold text-success">
                                {formatCurrency(r.amount || 0)}
                             </div>
                          </td>
                          <td className="p-4 text-sm text-text-muted">
                             <div><strong>{r.method}</strong></div>
                             <div className="max-w-xs truncate">{r.details}</div>
                          </td>
                          <td className="p-4 text-right space-x-2">
                             <button onClick={() => approveRequest(r)} className="px-3 py-1 bg-success/10 text-success hover:bg-success hover:text-white rounded-lg text-sm font-medium transition-colors">Approve</button>
                             <button onClick={() => rejectRequest(r)} className="px-3 py-1 bg-error/10 text-error hover:bg-error hover:text-white rounded-lg text-sm font-medium transition-colors">Reject</button>
                          </td>
                       </tr>
                    ))}
                 </tbody>
              </table>
           </div>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-bold text-text-primary mb-4">Affiliate Payout History</h2>
        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden">
           <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                 <thead>
                    <tr className="border-b border-border dark:border-border-dark bg-background dark:bg-background">
                        <th className="p-4 text-xs font-semibold text-text-muted uppercase tracking-wider">User</th>
                        <th className="p-4 text-xs font-semibold text-text-muted uppercase tracking-wider">Amount</th>
                        <th className="p-4 text-xs font-semibold text-text-muted uppercase tracking-wider text-right">Date</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-border dark:divide-border-dark">
                    {payouts.length === 0 ? (
                       <tr><td colSpan={3} className="p-8 text-center text-text-muted">No payout history yet.</td></tr>
                    ) : payouts.map(p => (
                       <tr key={p.id} className="hover:bg-background/50 dark:hover:bg-background transition-colors">
                          <td className="p-4 flex items-center gap-3">
                             <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                                {p.userEmail.charAt(0).toUpperCase()}
                             </div>
                             <div>
                                <div className="font-semibold text-text-primary text-sm">{p.userEmail}</div>
                             </div>
                          </td>
                          <td className="p-4">
                             <div className="font-bold text-success">
                                {formatCurrency(p.amount || 0)}
                             </div>
                          </td>
                          <td className="p-4 text-right text-sm text-text-muted">
                             {new Date(p.createdAt).toLocaleString()}
                          </td>
                       </tr>
                    ))}
                 </tbody>
              </table>
           </div>
        </div>
      </div>

    </div>
  );
}
