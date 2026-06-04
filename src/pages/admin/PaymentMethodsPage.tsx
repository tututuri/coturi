import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, query, getDocs, updateDoc, doc, orderBy, setDoc } from 'firebase/firestore';

export default function PaymentMethodsPage() {
  const [methods, setMethods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMethods = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'paymentMethods'), orderBy('sortOrder', 'asc'));
      const snapshot = await getDocs(q);
      setMethods(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMethods();
  }, []);

  const toggleActive = async (id: string, currentStatus: boolean) => {
    await updateDoc(doc(db, 'paymentMethods', id), { isActive: !currentStatus });
    fetchMethods();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">Payment Methods</h1>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden shadow-sm">
         <div className="overflow-x-auto">
           <table className="w-full text-left text-sm whitespace-nowrap">
             <thead className="bg-background/50 border-b border-border dark:border-border-dark text-text-muted">
               <tr>
                 <th className="py-4 font-medium px-6">Method Name</th>
                 <th className="py-4 font-medium px-6">Type</th>
                 <th className="py-4 font-medium px-6">Details / Keys</th>
                 <th className="py-4 font-medium px-6">Status</th>
                 <th className="py-4 font-medium px-6 text-right">Actions</th>
               </tr>
             </thead>
             <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="py-8 text-center">Loading...</td></tr>
                ) : methods.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-text-muted">No payment methods configured. Seed from DB required.</td></tr>
                ) : (
                  methods.map(method => (
                    <tr key={method.id} className="border-b border-border dark:border-border-dark/50 last:border-0 hover:bg-background/50">
                      <td className="py-4 px-6 font-semibold text-text-primary">{method.name}</td>
                      <td className="py-4 px-6 capitalize">{method.type} ({method.category})</td>
                      <td className="py-4 px-6 text-xs text-text-muted whitespace-normal max-w-xs truncate">
                         {method.accountDetails || method.instructions || 'Configured via ENV / DB'}
                      </td>
                      <td className="py-4 px-6">
                         <span className={`px-2 py-1 rounded-full text-xs font-medium ${method.isActive ? 'bg-success-light text-success' : 'bg-background text-text-muted border border-border dark:border-border-dark'}`}>
                           {method.isActive ? 'Active' : 'Disabled'}
                         </span>
                      </td>
                      <td className="py-4 px-6 text-right space-x-2">
                         <button onClick={() => toggleActive(method.id, method.isActive)} className="px-3 py-1 text-xs font-medium bg-background border border-border rounded-lg hover:bg-surface">
                           {method.isActive ? 'Disable' : 'Enable'}
                         </button>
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
