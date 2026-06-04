import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, orderBy, doc, getDoc } from 'firebase/firestore';
import { Order, Credential } from '../types';
import { Package, CheckCircle, Clock, ChevronLeft, ChevronRight, Copy, Check } from 'lucide-react';
import { useCurrency } from '../contexts/CurrencyContext';
import { decryptData } from '../lib/encryption';
import { Link } from 'react-router';

interface OrderWithCreds extends Order {
  productName?: string;
  credentials?: Credential[];
}

export default function OrdersPage() {
  const { formatCurrency } = useCurrency();
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderWithCreds[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    if (!user) return;
    async function fetchOrders() {
      setLoading(true);
      try {
        const q = query(collection(db, 'orders'), where('buyerId', '==', user?.id), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        
        const ordersData = await Promise.all(snap.docs.map(async (d) => {
          const o = { id: d.id, ...d.data() } as OrderWithCreds;
          // Fetch Product Name
          const pDoc = await getDoc(doc(db, 'products', o.productId));
          if(pDoc.exists()) {
             o.productName = pDoc.data().name;
          }

          if (o.paymentStatus === 'completed' || o.deliveryStatus === 'delivered') {
             const credQ = query(collection(db, 'credentials'), where('soldToOrderId', '==', o.id), where('buyerId', '==', user.id));
             const credSnap = await getDocs(credQ);
             o.credentials = credSnap.docs.map(c => ({ id: c.id, ...c.data() } as Credential));
          }
          return o;
        }));
        setOrders(ordersData);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    }
    fetchOrders();
  }, [user]);

  if (loading) return <div className="p-10 text-center text-text-primary">Loading orders...</div>;

  const totalPages = Math.ceil(orders.length / itemsPerPage);
  const paginatedOrders = orders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-text-primary mb-6">My Orders</h1>
      {orders.length === 0 ? (
        <div className="text-center py-10 bg-surface dark:bg-surface-dark rounded-2xl border border-border text-text-muted">
          <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>You haven't made any orders yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedOrders.map(order => (
            <div key={order.id} className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl">
               <div className="flex justify-between items-start mb-4">
                  <div>
                     <h3 className="font-semibold text-lg text-text-primary">{order.productName || 'Unknown Product'}</h3>
                     <p className="text-sm text-text-muted">Order ID: {order.id}</p>
                     <p className="text-xs text-text-muted mt-1">{order.createdAt ? new Date(order.createdAt).toLocaleString() : 'Date unavailable'}</p>
                  </div>
                  <div className="text-right">
                     <p className="font-bold text-xl text-primary">{formatCurrency(order.amount, order.currency)}</p>
                     <div className="mt-2 flex flex-col gap-1 items-end">
                       {order.paymentStatus === 'completed' ? (
                         <span className="flex items-center gap-1 text-xs font-semibold px-2 py-1 bg-success/10 text-success rounded-full"><CheckCircle className="w-3 h-3"/> Paid</span>
                       ) : (
                         <span className="flex items-center gap-1 text-xs font-semibold px-2 py-1 bg-warning/10 text-warning rounded-full"><Clock className="w-3 h-3"/> {order.paymentStatus}</span>
                       )}
                     </div>
                  </div>
               </div>
               
               {/* Display Credentials if available */}
               {order.credentials && order.credentials.length > 0 && (
                 <div className="mt-4 pt-4 border-t border-border dark:border-border-dark">
                   <h4 className="text-sm font-semibold mb-2 text-text-primary">Access Details:</h4>
                   <div className="space-y-2">
                     {order.credentials.map((cred, idx) => {
                       const decrypted = decryptData(cred.accountData);
                       return (
                         <div key={cred.id} className="p-3 bg-background rounded-xl border border-border text-sm font-mono text-text-secondary break-all flex items-center justify-between gap-4">
                           <div>
                             <span className="text-text-muted uppercase text-xs font-bold mr-2">Item {idx + 1}:</span>
                             {decrypted}
                           </div>
                           <button 
                             onClick={() => {
                               navigator.clipboard.writeText(decrypted);
                               setCopiedId(cred.id);
                               setTimeout(() => setCopiedId(null), 2000);
                             }}
                             className="shrink-0 p-2 text-text-muted hover:text-primary bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-lg transition-colors"
                             title="Copy to clipboard"
                           >
                             {copiedId === cred.id ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                           </button>
                         </div>
                       );
                     })}
                   </div>
                   <div className="mt-4 p-4 bg-primary/10 border border-primary/20 rounded-xl text-center">
                      <p className="text-sm text-text-primary mb-2 font-medium">Have an issue with this credential?</p>
                      <Link to="/support" className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-5 py-2 rounded-lg font-medium transition-colors text-sm">
                         Contact Support
                      </Link>
                   </div>
                 </div>
               )}
            </div>
          ))}
          
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-6 border-t border-border dark:border-border-dark">
              <span className="text-sm text-text-muted">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, orders.length)} of {orders.length} orders
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 border border-border dark:border-border-dark rounded-lg hover:bg-surface dark:hover:bg-surface-dark disabled:opacity-50 transition-colors"
                >
                  <ChevronLeft className="w-5 h-5 text-text-primary" />
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${currentPage === i + 1 ? 'bg-primary text-white' : 'hover:bg-surface text-text-secondary border border-border dark:border-border-dark'}`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 border border-border dark:border-border-dark rounded-lg hover:bg-surface dark:hover:bg-surface-dark disabled:opacity-50 transition-colors"
                >
                  <ChevronRight className="w-5 h-5 text-text-primary" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
