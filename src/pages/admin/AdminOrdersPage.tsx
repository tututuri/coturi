import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, query, getDocs, updateDoc, doc, orderBy } from 'firebase/firestore';
import { Order } from '../../types';
import { CheckCircle, Clock, Package, Eye } from 'lucide-react';
import { useCurrency } from '../../contexts/CurrencyContext';

export default function OrdersPage() {
  const { formatCurrency } = useCurrency();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Order));
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const markDelivered = async (orderId: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
         deliveryStatus: 'delivered',
         deliveredAt: Date.now()
      });
      fetchOrders();
    } catch(err) {
      console.error(err);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">Orders Management</h1>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden shadow-sm">
         <div className="overflow-x-auto">
           <table className="w-full text-left text-sm whitespace-nowrap">
             <thead className="bg-background/50 border-b border-border dark:border-border-dark text-text-muted">
               <tr>
                 <th className="py-4 font-medium px-6">Order ID</th>
                 <th className="py-4 font-medium px-6">Product / Buyer</th>
                 <th className="py-4 font-medium px-6">Amount</th>
                 <th className="py-4 font-medium px-6">Status</th>
                 <th className="py-4 font-medium px-6">Delivery</th>
                 <th className="py-4 font-medium px-6 text-right">Actions</th>
               </tr>
             </thead>
             <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="py-8 text-center">Loading...</td></tr>
                ) : orders.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-text-muted">No orders yet.</td></tr>
                ) : (
                  orders.map(order => (
                    <tr key={order.id} className="border-b border-border dark:border-border-dark/50 last:border-0 hover:bg-background/50">
                      <td className="py-4 px-6 text-xs font-mono">{order.id.slice(0, 8)}</td>
                      <td className="py-4 px-6">
                         <div className="font-semibold text-text-primary">{order.productId.slice(0, 8)}...</div>
                         <div className="text-xs text-text-muted">{order.buyerId.slice(0,8)}...</div>
                      </td>
                      <td className="py-4 px-6 font-medium text-primary">
                         {formatCurrency(order.amount, order.currency)}
                      </td>
                      <td className="py-4 px-6">
                         <span className={`px-2 py-1 rounded-full text-xs font-medium ${order.paymentStatus === 'completed' ? 'bg-success-light text-success' : 'bg-warning/10 text-warning'}`}>
                           {order.paymentStatus}
                         </span>
                      </td>
                      <td className="py-4 px-6">
                         <span className={`px-2 py-1 flex items-center w-max gap-1 rounded-full text-xs font-medium ${order.deliveryStatus === 'delivered' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                           {order.deliveryStatus === 'delivered' ? <CheckCircle className="w-3 h-3"/> : <Clock className="w-3 h-3"/>}
                           {order.deliveryStatus}
                         </span>
                      </td>
                      <td className="py-4 px-6 text-right space-x-2">
                         {order.deliveryStatus === 'pending' && (
                           <button onClick={() => markDelivered(order.id)} className="p-2 text-text-primary hover:text-success transition-colors bg-background rounded-lg border border-border" title="Mark manually delivered">
                             <Package className="w-4 h-4" />
                           </button>
                         )}
                      </td>
                    </tr>
                  ))
                )}
             </tbody>
           </table>
         </div>
      </div>
    </div>
  )
}
