import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, addDoc, updateDoc, doc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { Category } from '../../types';
import IconUploader from '../../components/admin/IconUploader';
import { Plus, Edit2, Trash2, X, Folder } from 'lucide-react';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    iconUrl: '',
    sortOrder: 0
  });

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'categories'), orderBy('sortOrder', 'asc'));
      const snapshot = await getDocs(q);
      const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Category);
      setCategories(fetched);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const openAddModal = () => {
    setFormData({
      name: '', slug: '', iconUrl: '', sortOrder: categories.length
    });
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (c: Category) => {
    setFormData({
      name: c.name, slug: c.slug, iconUrl: c.iconUrl || '', sortOrder: c.sortOrder || 0
    });
    setEditingId(c.id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await deleteDoc(doc(db, 'categories', id));
      fetchCategories();
    } catch(err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = { ...formData, sortOrder: Number(formData.sortOrder) };
      if (editingId) {
        await updateDoc(doc(db, 'categories', editingId), data);
      } else {
        await addDoc(collection(db, 'categories'), data);
      }
      setIsModalOpen(false);
      fetchCategories();
    } catch(err) {
      console.error(err);
    }
  };

  // Auto-generate slug from name
  useEffect(() => {
    if (!editingId && formData.name) {
      setFormData(prev => ({
        ...prev,
        slug: prev.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')
      }));
    }
  }, [formData.name, editingId]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">Categories</h1>
        <button onClick={openAddModal} className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden shadow-sm">
         <div className="overflow-x-auto">
           <table className="w-full text-left text-sm whitespace-nowrap">
             <thead className="bg-background/50 border-b border-border dark:border-border-dark text-text-muted">
               <tr>
                 <th className="py-4 font-medium px-6">Category</th>
                 <th className="py-4 font-medium px-6">Slug</th>
                 <th className="py-4 font-medium px-6">Sort Order</th>
                 <th className="py-4 font-medium px-6 text-right">Actions</th>
               </tr>
             </thead>
             <tbody>
                {loading ? (
                  <tr><td colSpan={4} className="py-8 text-center">Loading...</td></tr>
                ) : categories.length === 0 ? (
                  <tr><td colSpan={4} className="py-8 text-center text-text-muted">No categories found. Add one above.</td></tr>
                ) : (
                  categories.map(category => (
                    <tr key={category.id} className="border-b border-border dark:border-border-dark/50 last:border-0 hover:bg-background/50">
                      <td className="py-4 px-6 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-background flex items-center justify-center p-1 border border-border">
                          {category.iconUrl ? <img src={category.iconUrl} className="max-w-full max-h-full object-contain" alt="" /> : <Folder className="w-5 h-5 text-text-muted" />}
                        </div>
                        <span className="font-semibold text-text-primary">{category.name}</span>
                      </td>
                      <td className="py-4 px-6 text-text-muted">{category.slug}</td>
                      <td className="py-4 px-6 font-medium text-text-primary">{category.sortOrder}</td>
                      <td className="py-4 px-6 text-right space-x-2">
                        <button onClick={() => openEditModal(category)} className="p-2 text-text-muted hover:text-primary transition-colors bg-background rounded-lg border border-border"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(category.id)} className="p-2 text-text-muted hover:text-error transition-colors bg-background rounded-lg border border-border"><Trash2 className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  ))
                )}
             </tbody>
           </table>
         </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-secondary/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
           <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark w-full max-w-md rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between p-6 border-b border-border dark:border-border-dark">
                <h2 className="text-xl font-bold text-text-primary">{editingId ? 'Edit Category' : 'Add Category'}</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-text-muted hover:text-error transition-colors"><X className="w-5 h-5"/></button>
              </div>
              <div className="p-6 overflow-y-auto">
                 <form id="categoryForm" onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-text-primary mb-1">Name</label>
                      <input required type="text" value={formData.name} onChange={e=>setFormData({...formData, name: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text-primary mb-1">Slug</label>
                      <input required type="text" value={formData.slug} onChange={e=>setFormData({...formData, slug: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text-primary mb-1">Sort Order</label>
                      <input required type="number" value={formData.sortOrder} onChange={e=>setFormData({...formData, sortOrder: Number(e.target.value)})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-1">Icon URL</label>
                        <input type="url" placeholder="https://..." value={formData.iconUrl} onChange={e=>setFormData({...formData, iconUrl: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
                        <label className="block text-xs font-medium text-text-muted mb-1">Or Upload File:</label>
                        <IconUploader onSuccess={(url) => setFormData({...formData, iconUrl: url})} defaultUrl={formData.iconUrl} />
                    </div>
                 </form>
              </div>
              <div className="p-6 border-t border-border dark:border-border-dark flex justify-end gap-3 bg-background/50">
                 <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl text-text-secondary font-medium hover:bg-surface transition-colors">Cancel</button>
                 <button type="submit" form="categoryForm" className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium transition-colors">
                   {editingId ? 'Save' : 'Create'}
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
