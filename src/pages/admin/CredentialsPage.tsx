import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, query, getDocs, addDoc, orderBy, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { Product, Credential } from '../../types';
import { encryptData, decryptData } from '../../lib/encryption';
import { Plus, Eye, KeySquare, Edit2, Trash2, X, ChevronLeft, ChevronRight, Package } from 'lucide-react';

export default function CredentialsPage() {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  const [formData, setFormData] = useState({
    productId: '',
    rawAccountData: '' // User inputs raw data, we encrypt it before saving
  });

  const [visiblePw, setVisiblePw] = useState<string | null>(null); // holds credential ID

  const fetchData = async () => {
    setLoading(true);
    try {
      const prodSnap = await getDocs(collection(db, 'products'));
      setProducts(prodSnap.docs.map(d => ({id: d.id, ...d.data()}) as Product));

      const credSnap = await getDocs(query(collection(db, 'credentials'), orderBy('createdAt', 'desc')));
      setCredentials(credSnap.docs.map(d => ({id: d.id, ...d.data()}) as Credential));
    } catch(err) {
      console.error(err);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!formData.productId || !formData.rawAccountData) return;
    
    // Support batch add by splitting by new lines if desired, or single
    const lines = formData.rawAccountData.split('\n').filter(l => l.trim() !== '');
    try {
      for(let line of lines) {
        const encrypted = encryptData(line);
        await addDoc(collection(db, 'credentials'), {
          productId: formData.productId,
          accountData: encrypted,
          isSold: false,
          soldToOrderId: null,
          createdAt: Date.now()
        });
      }
      
      // Update product stock
      const prod = products.find(p => p.id === formData.productId);
      if (prod) {
        await updateDoc(doc(db, 'products', formData.productId), {
          stockCount: (prod.stockCount || 0) + lines.length
        });
      }

      setIsModalOpen(false);
      setFormData({ productId: '', rawAccountData: '' });
      fetchData();
    } catch(err: any) {
      console.error("Failed storing credentials: ", err);
    }
  }

  const handleDelete = async (cred: Credential) => {
    try {
      if (cred.isSold) {
        await updateDoc(doc(db, 'credentials', cred.id), { hiddenForAdmin: true });
        fetchData();
        return;
      }
      await deleteDoc(doc(db, 'credentials', cred.id));
      if (!cred.isSold) {
         const prod = products.find(p => p.id === cred.productId);
         if (prod) {
           await updateDoc(doc(db, 'products', cred.productId), {
             stockCount: Math.max(0, (prod.stockCount || 0) - 1)
           });
         }
      }
      fetchData();
    } catch(err) {
      console.error(err);
    }
  }

  const activeCredentials = credentials.filter(c => !c.hiddenForAdmin);
  const availableCount = activeCredentials.filter(c => !c.isSold).length;
  const soldCount = activeCredentials.filter(c => c.isSold).length;

  const handleDeleteUsed = async () => {
    if(!window.confirm("Are you sure you want to hide all used credentials from this list? Users will still see them in their orders.")) return;
    try {
      const usedCreds = activeCredentials.filter(c => c.isSold);
      for(let c of usedCreds) {
        await updateDoc(doc(db, 'credentials', c.id), { hiddenForAdmin: true });
      }
      fetchData();
    } catch(err) {
      console.error(err);
    }
  };

  const sortedCredentials = [...activeCredentials].sort((a, b) => {
    if (a.isSold === b.isSold) return 0;
    return a.isSold ? 1 : -1;
  });

  const totalPages = Math.ceil(sortedCredentials.length / itemsPerPage);
  const paginatedCredentials = sortedCredentials.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">Credentials</h1>
        <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" /> Add Credentials
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-4 rounded-2xl flex items-center justify-between">
            <div>
              <p className="text-sm text-text-muted font-medium mb-1">Available Credentials</p>
              <p className="text-2xl font-bold text-success">{availableCount}</p>
            </div>
            <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center text-success">
               <KeySquare className="w-6 h-6" />
            </div>
        </div>
        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-4 rounded-2xl flex items-center justify-between">
            <div>
              <p className="text-sm text-text-muted font-medium mb-1">Sold Credentials</p>
              <p className="text-2xl font-bold text-warning">{soldCount}</p>
            </div>
            <div className="flex gap-2 items-center">
              {soldCount > 0 && (
                <button onClick={handleDeleteUsed} className="text-xs flex items-center gap-1 bg-error/10 text-error hover:bg-error/20 px-3 py-1.5 rounded-lg transition-colors">
                  <Trash2 className="w-4 h-4" /> Clean Used
                </button>
              )}
              <div className="w-12 h-12 rounded-full bg-warning/10 flex items-center justify-center text-warning">
                 <Eye className="w-6 h-6" />
              </div>
            </div>
        </div>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden shadow-sm mb-6">
        <div className="px-6 py-4 border-b border-border dark:border-border-dark bg-background/50">
          <h2 className="font-semibold text-text-primary text-sm flex items-center gap-2">
            <Package className="w-4 h-4" /> Product Credentials Summary
          </h2>
        </div>
        <div className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
             <thead className="bg-background/20 border-b border-border dark:border-border-dark text-text-muted">
               <tr>
                 <th className="py-3 font-medium px-6">Product</th>
                 <th className="py-3 font-medium px-6">Available (Unused)</th>
                 <th className="py-3 font-medium px-6">Sold (Used)</th>
               </tr>
             </thead>
             <tbody>
               {products.length === 0 ? (
                 <tr><td colSpan={3} className="py-4 text-center text-text-muted">No products found.</td></tr>
               ) : (
                 products.map(prod => {
                   const prodCreds = activeCredentials.filter(c => c.productId === prod.id);
                   const avail = prodCreds.filter(c => !c.isSold).length;
                   const sold = prodCreds.filter(c => c.isSold).length;
                   return (
                     <tr key={prod.id} className="border-b border-border dark:border-border-dark/50 hover:bg-background/50">
                       <td className="py-3 px-6 font-medium text-text-primary">{prod.name}</td>
                       <td className="py-3 px-6">
                         <span className={`font-semibold ${avail < 5 ? 'text-error' : 'text-success'}`}>{avail} left</span>
                       </td>
                       <td className="py-3 px-6 font-semibold text-warning">{sold} used</td>
                     </tr>
                   )
                 })
               )}
             </tbody>
          </table>
        </div>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden shadow-sm">
         <div className="overflow-x-auto">
           <table className="w-full text-left text-sm whitespace-nowrap">
             <thead className="bg-background/50 border-b border-border dark:border-border-dark text-text-muted">
               <tr>
                 <th className="py-4 font-medium px-6">Product</th>
                 <th className="py-4 font-medium px-6">Account Data (Encrypted)</th>
                 <th className="py-4 font-medium px-6">Status</th>
                 <th className="py-4 font-medium px-6 text-right">Actions</th>
               </tr>
             </thead>
             <tbody>
                {loading ? (
                  <tr><td colSpan={4} className="py-8 text-center">Loading...</td></tr>
                ) : sortedCredentials.length === 0 ? (
                  <tr><td colSpan={4} className="py-8 text-center text-text-muted">No credentials stored yet.</td></tr>
                ) : (
                  paginatedCredentials.map(cred => {
                    const prod = products.find(p => p.id === cred.productId);
                    return (
                      <tr key={cred.id} className="border-b border-border dark:border-border-dark/50 hover:bg-background/50">
                        <td className="py-4 px-6 font-medium text-text-primary">{prod?.name || 'Unknown'}</td>
                        <td className="py-4 px-6 font-mono text-xs">
                          {visiblePw === cred.id ? (
                            <span className="text-primary font-bold">{decryptData(cred.accountData)}</span>
                          ) : (
                            <span className="text-text-muted select-none">•••••••••• (AES-256)</span>
                          )}
                           <button onClick={() => setVisiblePw(visiblePw === cred.id ? null : cred.id)} className="ml-3 p-1 text-text-muted hover:text-primary transition-colors inline-block align-middle"><Eye className="w-4 h-4"/></button>
                        </td>
                        <td className="py-4 px-6">
                           <span className={`px-2 py-1 rounded-full text-xs font-medium ${cred.isSold ? 'bg-warning/10 text-warning' : 'bg-success-light text-success'}`}>
                             {cred.isSold ? 'Sold' : 'Available'}
                           </span>
                        </td>
                         <td className="py-4 px-6 text-right">
                          <button onClick={() => handleDelete(cred)} className="p-2 text-text-muted hover:text-error transition-colors bg-background rounded-lg border border-border"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    )
                  })
                )}
             </tbody>
           </table>
           
           {!loading && totalPages > 1 && (
             <div className="flex items-center justify-between p-4 border-t border-border dark:border-border-dark bg-background/50">
               <span className="text-sm text-text-muted">
                 Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, sortedCredentials.length)} of {sortedCredentials.length}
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

       {isModalOpen && (
        <div className="fixed inset-0 bg-secondary/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
           <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark w-full max-w-lg rounded-2xl shadow-xl overflow-hidden flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-border dark:border-border-dark">
                <h2 className="text-xl font-bold text-text-primary">Add Credentials</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-text-muted hover:text-error transition-colors"><X className="w-5 h-5"/></button>
              </div>
              <div className="p-6 overflow-y-auto">
                 <form id="credForm" onSubmit={handleAdd} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-text-primary mb-1">Select Product</label>
                       <select required value={formData.productId} onChange={e=>setFormData({...formData, productId: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary">
                          <option value="">-- Choose Product --</option>
                          {products.map(p => (
                             <option key={p.id} value={p.id}>{p.name} (Stock: {p.stockCount})</option>
                          ))}
                       </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text-primary mb-1 flex items-center justify-between">
                         Raw Account Data
                         <span className="text-xs text-text-muted font-normal">One per line for batch add</span>
                      </label>
                      <textarea required rows={5} value={formData.rawAccountData} onChange={e=>setFormData({...formData, rawAccountData: e.target.value})} placeholder="username:password" className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary resize-none font-mono text-sm"></textarea>
                    </div>
                    <div className="p-3 bg-primary/10 rounded-xl flex items-start gap-3 text-primary text-sm">
                       <KeySquare className="w-5 h-5 shrink-0 mt-0.5" />
                       <p>Data will be encrypted using AES-256 before being stored in the database. Raw data is never saved.</p>
                    </div>
                 </form>
              </div>
              <div className="p-6 border-t border-border dark:border-border-dark flex justify-end gap-3 bg-background/50">
                 <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl text-text-secondary font-medium hover:bg-surface transition-colors">Cancel</button>
                 <button type="submit" form="credForm" className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium transition-colors">
                   Encrypt & Save
                 </button>
              </div>
           </div>
        </div>
       )}
    </div>
  )
}
