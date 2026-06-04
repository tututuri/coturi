import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, addDoc, deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { Testimonial } from '../../types';
import { MessageSquare, Star, Trash2, AlertCircle, Edit } from 'lucide-react';
import { cn } from '../../lib/utils';

export default function AdminTestimonialsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [testimonialsCount, setTestimonialsCount] = useState(3);
  const [errorMsg, setErrorMsg] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const qs = await getDocs(collection(db, 'testimonials'));
      const list = qs.docs.map(t => ({ id: t.id, ...t.data() }) as Testimonial);
      list.sort((a, b) => b.createdAt - a.createdAt);
      setTestimonials(list);

      const d = await getDoc(doc(db, 'siteSettings', 'global'));
      if(d.exists() && d.data().home_testimonials_count !== undefined) {
         setTestimonialsCount(parseInt(d.data().home_testimonials_count.toString()));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleEditClick = (t: Testimonial) => {
    setEditingId(t.id);
    setName(t.name);
    setRating(t.rating);
    setContent(t.content);
    setImageUrl(t.imageUrl || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setName('');
    setRating(5);
    setContent('');
    setImageUrl('');
    setErrorMsg('');
  };

  const handleAddOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    
    // Validation
    const trimmedName = name.trim();
    const trimmedContent = content.trim();
    
    if (trimmedName.length < 2) {
      setErrorMsg('Name must be at least 2 characters long.');
      return;
    }
    if (rating < 1 || rating > 5) {
      setErrorMsg('Rating must be between 1 and 5.');
      return;
    }
    if (trimmedContent.length < 10) {
      setErrorMsg('Testimonial content must be at least 10 characters long.');
      return;
    }
    if (trimmedContent.length > 500) {
      setErrorMsg('Testimonial content is too long (max 500 characters).');
      return;
    }
    
    setAdding(true);
    try {
      const timestamp = Date.now();
      if (editingId) {
        await updateDoc(doc(db, 'testimonials', editingId), {
          name: trimmedName,
          rating,
          content: trimmedContent,
          imageUrl: imageUrl.trim() || null
        });
        setTestimonials(prev => prev.map(t => t.id === editingId ? {
          ...t,
          name: trimmedName,
          rating,
          content: trimmedContent,
          imageUrl: imageUrl.trim() || undefined
        } : t));
        setEditingId(null);
      } else {
        const docRef = await addDoc(collection(db, 'testimonials'), {
          name: trimmedName,
          rating,
          content: trimmedContent,
          imageUrl: imageUrl.trim() || null,
          createdAt: timestamp
        });
        
        setTestimonials(prev => [{
          id: docRef.id,
          name: trimmedName,
          rating,
          content: trimmedContent,
          imageUrl: imageUrl.trim() || undefined,
          createdAt: timestamp
        }, ...prev]);
      }
      
      setName('');
      setRating(5);
      setContent('');
      setImageUrl('');
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to save testimonial. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this testimonial?")) return;
    
    setTestimonials(prev => prev.filter(t => t.id !== id));
    
    try {
      await deleteDoc(doc(db, 'testimonials', id));
    } catch (err) {
      console.error(err);
      loadData();
    }
  };

  const handleSaveSettings = async () => {
      try {
          await setDoc(doc(db, 'siteSettings', 'global'), { home_testimonials_count: testimonialsCount }, { merge: true });
          alert("Settings saved!");
      } catch (err) {
          console.error(err);
      }
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-text-primary mb-6 flex items-center gap-3">
        <MessageSquare className="w-6 h-6" /> Manage Testimonials
      </h1>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl shadow-sm">
         <h2 className="text-lg font-bold text-text-primary mb-4">Display Settings</h2>
         <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 max-w-md">
             <div className="w-full">
                 <label className="block text-sm font-medium text-text-primary mb-2">Number of Testimonials on Homepage</label>
                 <input type="number" min="0" value={testimonialsCount} onChange={(e) => setTestimonialsCount(parseInt(e.target.value) || 0)} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
             </div>
             <button onClick={handleSaveSettings} className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white font-medium rounded-xl transition-colors">
                 Save
             </button>
         </div>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl shadow-sm">
        <h2 className="text-lg font-bold text-text-primary mb-4">{editingId ? 'Edit Testimonial' : 'Add New Testimonial'}</h2>
        
        {errorMsg && (
          <div className="mb-4 p-3 bg-error/10 border border-error/20 text-error rounded-xl flex items-center gap-2 text-sm font-medium">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        
        <form onSubmit={handleAddOrUpdate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Customer Name</label>
              <input required type="text" value={name} onChange={e => setName(e.target.value)} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Rating (1-5)</label>
              <select value={rating} onChange={e => setRating(Number(e.target.value))} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary">
                {[5,4,3,2,1].map(r => <option key={r} value={r}>{r} Stars</option>)}
              </select>
            </div>
          </div>
          <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Customer Image URL</label>
              <input type="url" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://..." className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
              <p className="text-xs text-text-muted mt-1">Recommended size: 64x64px square image or avatar.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Testimony Content</label>
            <textarea required value={content} onChange={e => setContent(e.target.value)} rows={3} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={adding} className="px-6 py-3 bg-success hover:bg-success/90 text-white font-medium rounded-xl transition-colors disabled:opacity-50 w-full md:w-auto flex items-center justify-center gap-2">
              {adding ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span> : null}
              {adding ? 'Saving...' : (editingId ? 'Update Testimonial' : 'Add Testimonial')}
            </button>
            {editingId && (
              <button type="button" onClick={handleCancelEdit} className="px-6 py-3 bg-surface-dark border border-border-dark hover:bg-border-dark text-text-primary font-medium rounded-xl transition-colors w-full md:w-auto">
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading && testimonials.length === 0 ? <p className="text-text-muted col-span-2">Loading...</p> : 
         testimonials.length === 0 ? <p className="text-text-muted col-span-2">No testimonials added yet.</p> :
         testimonials.map(t => (
           <div key={t.id} className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-sm flex flex-col relative group">
               <div className="absolute top-4 right-4 flex opacity-0 group-hover:opacity-100 transition-opacity">
                   <button onClick={() => handleEditClick(t)} className="text-primary p-2 hover:bg-primary/10 rounded-lg transition-colors">
                      <Edit className="w-4 h-4" />
                   </button>
                   <button onClick={() => handleDelete(t.id)} className="text-error p-2 hover:bg-error/10 rounded-lg transition-colors">
                      <Trash2 className="w-4 h-4" />
                   </button>
               </div>
               <div className="flex gap-1 text-warning mb-2">
                   {Array.from({length: 5}).map((_, i) => (
                       <Star key={i} className={cn("w-4 h-4", i < t.rating ? "fill-warning" : "text-border dark:text-border-dark")} />
                   ))}
               </div>
               <p className="text-text-secondary text-sm italic mb-6 flex-1">"{t.content}"</p>
               <div className="flex items-center gap-3">
                   {t.imageUrl ? (
                       <img src={t.imageUrl} alt={t.name} className="w-10 h-10 rounded-full object-cover bg-border dark:bg-border-dark" />
                   ) : (
                       <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                           {t.name.charAt(0).toUpperCase()}
                       </div>
                   )}
                   <span className="font-semibold text-text-primary text-sm">{t.name}</span>
               </div>
           </div>
         ))}
      </div>
    </div>
  );
}
