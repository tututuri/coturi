import React, { useState, useEffect, useRef } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, addDoc, updateDoc, doc, deleteDoc, query, orderBy, getDoc } from 'firebase/firestore';
import { Product, Category } from '../../types';
import IconUploader from '../../components/admin/IconUploader';
import { Package, Plus, Edit2, Trash2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCurrency } from '../../contexts/CurrencyContext';

const defaultCurrencies = [
  { country: 'Nigeria', name: 'Nigerian Naira', code: 'NGN' },
  { country: 'United States', name: 'US Dollar', code: 'USD' },
  { country: 'United Kingdom', name: 'British Pound', code: 'GBP' },
  { country: 'European Union', name: 'Euro', code: 'EUR' },
  { country: 'Kenya', name: 'Kenyan Shilling', code: 'KES' },
  { country: 'South Africa', name: 'South African Rand', code: 'ZAR' }
];

export default function ProductsPage() {
  const { formatCurrency } = useCurrency();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [soldCounts, setSoldCounts] = useState<Record<string, number>>({});
  const [allCurrencies, setAllCurrencies] = useState<any[]>(defaultCurrencies);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const applyFormat = (formatType: 'bold' | 'caps' | 'paragraph') => {
    const textarea = descriptionRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = formData.description.substring(start, end);
    let newText = '';

    if (formatType === 'bold') {
      newText = `**${selectedText}**`;
    } else if (formatType === 'caps') {
      newText = selectedText.toUpperCase();
    } else if (formatType === 'paragraph') {
      newText = `\n\n${selectedText}\n\n`;
    }

    const newDescription = formData.description.substring(0, start) + newText + formData.description.substring(end);
    setFormData({ ...formData, description: newDescription });
    
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + newText.length, start + newText.length);
    }, 0);
  };

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: 0,
    currency: 'USD',
    stockCount: 0,
    deliveryType: 'instant',
    status: 'active',
    categoryId: 'social', // default
    iconUrl: '',
    isFeatured: false
  });

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const catQ = query(collection(db, 'categories'), orderBy('sortOrder', 'asc'));
      const catSnap = await getDocs(catQ);
      setCategories(catSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Category));

      const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const fetchedProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Product);
      setProducts(fetchedProducts);

      const credQ = query(collection(db, 'credentials'));
      const credSnap = await getDocs(credQ);
      const counts: Record<string, number> = {};
      credSnap.docs.forEach(doc => {
        const data = doc.data();
        if (data.isSold && data.productId) {
          counts[data.productId] = (counts[data.productId] || 0) + 1;
        }
      });
      setSoldCounts(counts);

      const d = await getDoc(doc(db, 'siteSettings', 'global'));
      if (d.exists() && d.data().customCurrencies) {
        setAllCurrencies([...defaultCurrencies, ...d.data().customCurrencies]);
      }

    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const openAddModal = () => {
    setFormData({
      name: '', description: '', price: 0, currency: 'USD', stockCount: 0,
      deliveryType: 'instant', status: 'active', categoryId: 'social', iconUrl: '', isFeatured: false
    });
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setFormData({
      name: p.name, description: p.description, price: p.price, currency: p.currency || 'USD',
      stockCount: p.stockCount, deliveryType: p.deliveryType, status: p.status, categoryId: p.categoryId, iconUrl: p.iconUrl || '', isFeatured: p.isFeatured || false
    });
    setEditingId(p.id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'products', id));
      fetchProducts();
    } catch(err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = { ...formData, price: Number(formData.price), stockCount: Number(formData.stockCount) };
      if (editingId) {
        await updateDoc(doc(db, 'products', editingId), { 
           ...data, 
           updatedAt: Date.now() 
        });
      } else {
        await addDoc(collection(db, 'products'), { 
           ...data, 
           createdAt: Date.now() 
        });
      }
      setIsModalOpen(false);
      fetchProducts();
    } catch(err) {
      console.error(err);
    }
  };

  const totalPages = Math.ceil(products.length / itemsPerPage);
  const paginatedProducts = products.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">Products Management</h1>
        <button onClick={openAddModal} className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden shadow-sm">
         <div className="overflow-x-auto">
           <table className="w-full text-left text-sm whitespace-nowrap">
             <thead className="bg-background/50 border-b border-border dark:border-border-dark text-text-muted">
               <tr>
                 <th className="py-4 font-medium px-6">Product</th>
                 <th className="py-4 font-medium px-6">Price</th>
                 <th className="py-4 font-medium px-6">Stock</th>
                 <th className="py-4 font-medium px-6">Sold Credentials</th>
                 <th className="py-4 font-medium px-6">Delivery</th>
                 <th className="py-4 font-medium px-6">Status</th>
                 <th className="py-4 font-medium px-6 text-right">Actions</th>
               </tr>
             </thead>
             <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="py-8 text-center">Loading...</td></tr>
                ) : products.length === 0 ? (
                  <tr><td colSpan={7} className="py-8 text-center text-text-muted">No products found. Add one above.</td></tr>
                ) : (
                  paginatedProducts.map(product => (
                    <tr key={product.id} className="border-b border-border dark:border-border-dark/50 last:border-0 hover:bg-background/50">
                      <td className="py-4 px-6 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-background flex items-center justify-center p-1 border border-border">
                          {product.iconUrl ? <img src={product.iconUrl} className="max-w-full max-h-full object-contain" alt="" /> : <Package className="w-5 h-5 text-text-muted" />}
                        </div>
                        <div>
                           <div className="font-semibold text-text-primary">{product.name}</div>
                           <div className="text-xs text-text-muted truncate max-w-[200px]">{product.description}</div>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-medium text-primary">
                         {formatCurrency(product.price, product.currency)}
                      </td>
                      <td className="py-4 px-6">
                         <span className={`px-2 py-1 rounded-full text-xs font-bold ${product.stockCount > 0 ? 'bg-success/10 text-success' : 'bg-error/10 text-error'}`}>
                            {product.stockCount} in stock
                         </span>
                      </td>
                      <td className="py-4 px-6">
                         <span className="font-semibold text-text-primary">{soldCounts[product.id] || 0}</span> sold
                      </td>
                      <td className="py-4 px-6 capitalize">{product.deliveryType}</td>
                      <td className="py-4 px-6">
                         <span className={`px-2 py-1 rounded-full text-xs font-medium ${product.status === 'active' ? 'bg-success-light text-success' : 'bg-background text-text-muted border border-border dark:border-border-dark'}`}>
                           {product.status}
                         </span>
                      </td>
                      <td className="py-4 px-6 text-right space-x-2">
                        <button onClick={() => openEditModal(product)} className="p-2 text-text-muted hover:text-primary transition-colors bg-background rounded-lg border border-border"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(product.id)} className="p-2 text-text-muted hover:text-error transition-colors bg-background rounded-lg border border-border"><Trash2 className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  ))
                )}
             </tbody>
           </table>
           
           {!loading && totalPages > 1 && (
             <div className="flex items-center justify-between p-4 border-t border-border dark:border-border-dark bg-background/50">
               <span className="text-sm text-text-muted">
                 Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, products.length)} of {products.length}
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
           <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark w-full max-w-2xl rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between p-6 border-b border-border dark:border-border-dark">
                <h2 className="text-xl font-bold text-text-primary">{editingId ? 'Edit Product' : 'Add New Product'}</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-text-muted hover:text-error transition-colors"><X className="w-5 h-5"/></button>
              </div>
              <div className="p-6 overflow-y-auto">
                 <form id="productForm" onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-text-primary mb-1">Product Name</label>
                            <input required type="text" value={formData.name} onChange={e=>setFormData({...formData, name: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-text-primary mb-1">Price</label>
                            <div className="flex gap-2">
                              {/* Simple currency select */}
                              <select value={formData.currency} onChange={e=>setFormData({...formData, currency: e.target.value})} className="w-24 bg-background border border-border dark:border-border-dark rounded-xl px-3 py-2.5 outline-none">
                                {allCurrencies.map(c => (
                                  <option key={c.code} value={c.code}>{c.code}</option>
                                ))}
                              </select>
                              <input required type="number" min="0" step="0.01" value={formData.price} onChange={e=>setFormData({...formData, price: Number(e.target.value)})} className="flex-1 bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-text-primary mb-1">Stock Count</label>
                            <input required type="number" min="0" value={formData.stockCount} onChange={e=>setFormData({...formData, stockCount: Number(e.target.value)})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
                          </div>
                       </div>
                       
                       <div className="space-y-4">
                          <div>
                             <label className="block text-sm font-medium text-text-primary mb-1">Product Icon Image URL</label>
                             <p className="text-xs text-text-muted mb-2">Recommended: Square image (e.g., 600x600px), transparent PNG for best alignment on all devices.</p>
                             <input type="url" placeholder="https://..." value={formData.iconUrl} onChange={e=>setFormData({...formData, iconUrl: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
                             <label className="block text-xs font-medium text-text-muted mb-1">Or Upload File:</label>
                             <IconUploader onSuccess={(url) => setFormData({...formData, iconUrl: url})} defaultUrl={formData.iconUrl} />
                          </div>
                          <div>
                             <label className="block text-sm font-medium text-text-primary mb-1">Category</label>
                             <select value={formData.categoryId} onChange={e=>setFormData({...formData, categoryId: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-3 py-2.5 outline-none text-text-primary mb-4">
                               <option value="social">Social Media (Default)</option>
                               {categories.map(c => (
                                 <option key={c.id} value={c.slug}>{c.name}</option>
                               ))}
                             </select>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-text-primary mb-1">Delivery Type</label>
                              <select value={formData.deliveryType} onChange={e=>setFormData({...formData, deliveryType: e.target.value as any})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-3 py-2.5 outline-none">
                                <option value="instant">Instant</option>
                                <option value="manual">Manual</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-text-primary mb-1">Status</label>
                              <select value={formData.status} onChange={e=>setFormData({...formData, status: e.target.value as any})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-3 py-2.5 outline-none">
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                              </select>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                             <input type="checkbox" id="isFeatured" checked={formData.isFeatured} onChange={e=>setFormData({...formData, isFeatured: e.target.checked})} className="w-4 h-4 rounded border-border text-primary focus:ring-primary" />
                             <label htmlFor="isFeatured" className="text-sm font-medium text-text-primary mb-0">Feature on Front Page</label>
                          </div>
                       </div>
                    </div>
                    
                    <div>
                       <label className="block text-sm font-medium text-text-primary mb-1">Description</label>
                       <div className="flex items-center gap-2 mb-2">
                         <button type="button" onClick={() => applyFormat('bold')} className="px-2 py-1 text-sm bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded hover:bg-background transition-colors font-bold">B</button>
                         <button type="button" onClick={() => applyFormat('caps')} className="px-2 py-1 text-sm bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded hover:bg-background transition-colors uppercase">aA</button>
                         <button type="button" onClick={() => applyFormat('paragraph')} className="px-2 py-1 text-sm bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded hover:bg-background transition-colors">¶</button>
                       </div>
                       <textarea ref={descriptionRef} required rows={4} value={formData.description} onChange={e=>setFormData({...formData, description: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary resize-none"></textarea>
                       <p className="text-xs text-text-muted mt-1">Supports Markdown (e.g., **bold**, [Link](https://url.com))</p>
                    </div>
                 </form>
              </div>
              <div className="p-6 border-t border-border dark:border-border-dark flex justify-end gap-3 bg-background/50">
                 <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl text-text-secondary font-medium hover:bg-surface transition-colors">Cancel</button>
                 <button type="submit" form="productForm" className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium transition-colors">
                   {editingId ? 'Save Changes' : 'Create Product'}
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
