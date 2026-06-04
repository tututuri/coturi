import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, query, getDocs, updateDoc, doc, orderBy, increment } from 'firebase/firestore';
import { useCurrency } from '../../contexts/CurrencyContext';
import { Check, X, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';

export default function DepositsPage() {
  const { formatCurrency } = useCurrency();
  const [deposits, setDeposits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchDeposits = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'deposits'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      setDeposits(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDeposits();
  }, []);

  const handleAction = async (depId: string, userId: string, amount: number, status: 'completed' | 'failed') => {
    try {
      await updateDoc(doc(db, 'deposits', depId), { status });
      
      if (status === 'completed') {
         // Credit user wallet
         await updateDoc(doc(db, 'users', userId), {
           walletBalance: increment(Number(amount))
         });
      }
      fetchDeposits();
    } catch(err) {
      console.error('Failed to update deposit: ', err);
    }
  }

  const totalPages = Math.ceil(deposits.length / itemsPerPage);
  const paginatedDeposits = deposits.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">Deposit Requests</h1>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden shadow-sm">
         <div className="overflow-x-auto">
           <table className="w-full text-left text-sm whitespace-nowrap">
             <thead className="bg-background/50 border-b border-border dark:border-border-dark text-text-muted">
               <tr>
                 <th className="py-4 font-medium px-6">Reference / Date</th>
                 <th className="py-4 font-medium px-6">User ID</th>
                 <th className="py-4 font-medium px-6">Amount</th>
                 <th className="py-4 font-medium px-6">Receipt</th>
                 <th className="py-4 font-medium px-6">Status</th>
                 <th className="py-4 font-medium px-6 text-right">Actions</th>
               </tr>
             </thead>
             <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="py-8 text-center">Loading...</td></tr>
                ) : deposits.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-text-muted">No deposit requests.</td></tr>
                ) : (
                  paginatedDeposits.map(dep => (
                    <tr key={dep.id} className="border-b border-border dark:border-border-dark/50 last:border-0 hover:bg-background/50">
                      <td className="py-4 px-6">
                         <div className="font-mono text-xs mb-1">{dep.reference || dep.id.slice(0,8)}</div>
                         <div className="text-xs text-text-muted">{dep.createdAt ? new Date(dep.createdAt).toLocaleString() : 'Date unavailable'}</div>
                      </td>
                      <td className="py-4 px-6 text-xs font-mono">{dep.userId.slice(0, 8)}...</td>
                      <td className="py-4 px-6 font-medium text-primary">
                         {formatCurrency(dep.amount, dep.currency)}
                      </td>
                      <td className="py-4 px-6">
                        {dep.receiptUrl ? (
                          <a href={dep.receiptUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary hover:underline text-xs"><ExternalLink className="w-3 h-3"/> View Receipt</a>
                        ) : (
                          <span className="text-text-muted text-xs">No receipt</span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                         <span className={`px-2 py-1 rounded-full text-xs font-medium ${dep.status === 'completed' ? 'bg-success-light text-success' : dep.status === 'failed' ? 'bg-error/10 text-error' : 'bg-warning/10 text-warning'}`}>
                           {dep.status}
                         </span>
                      </td>
                      <td className="py-4 px-6 text-right space-x-2">
                         {dep.status === 'pending' && (
                           <>
                             <button onClick={() => handleAction(dep.id, dep.userId, dep.amount, 'completed')} className="p-2 text-success hover:bg-success/10 transition-colors bg-background rounded-lg border border-border" title="Approve">
                               <Check className="w-4 h-4" />
                             </button>
                             <button onClick={() => handleAction(dep.id, dep.userId, dep.amount, 'failed')} className="p-2 text-error hover:bg-error/10 transition-colors bg-background rounded-lg border border-border" title="Reject">
                               <X className="w-4 h-4" />
                             </button>
                           </>
                         )}
                      </td>
                    </tr>
                  ))
                )}
             </tbody>
           </table>

           {!loading && totalPages > 1 && (
             <div className="flex items-center justify-between p-4 border-t border-border dark:border-border-dark bg-background/50">
               <span className="text-sm text-text-muted">
                 Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, deposits.length)} of {deposits.length}
               </span>
               <div className="flex items-center gap-2">
                 <button
                   onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                   disabled={currentPage === 1}
                   className="p-1.5 border border-border dark:border-border-dark rounded-lg hover:bg-surface disabled:opacity-50 text-text-primary"
                 >
                   <ChevronLeft className="w-5 h-5" />
                 </button>
                 <button
                   onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                   disabled={currentPage === totalPages}
                   className="p-1.5 border border-border dark:border-border-dark rounded-lg hover:bg-surface disabled:opacity-50 text-text-primary"
                 >
                   <ChevronRight className="w-5 h-5" />
                 </button>
               </div>
             </div>
           )}

         </div>
      </div>
    </div>
  )
}
