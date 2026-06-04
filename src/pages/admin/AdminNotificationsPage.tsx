import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Send, Trash2, BellRing } from 'lucide-react';

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const notifs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNotifications(notifs);
    } catch (error) {
      console.error(error);
    } finally {
      setFetching(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !message) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'notifications'), {
        title,
        message,
        isGlobal: true,
        createdAt: Date.now(),
      });
      setTitle('');
      setMessage('');
      fetchNotifications();
    } catch (error) {
      console.error(error);
      alert('Failed to send notification');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this notification?")) return;
    try {
      await deleteDoc(doc(db, 'notifications', id));
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <BellRing className="w-8 h-8 text-primary" />
        <h1 className="text-2xl font-bold">Send Global Notification</h1>
      </div>

      <form onSubmit={handleSend} className="bg-surface dark:bg-surface-dark p-6 rounded-2xl shadow-sm border border-border dark:border-border-dark space-y-4">
        <div>
           <label className="block text-sm font-medium mb-1">Notification Title</label>
           <input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Big Discount Today!"
             className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50" />
        </div>
        <div>
           <label className="block text-sm font-medium mb-1">Message</label>
           <textarea required value={message} onChange={(e) => setMessage(e.target.value)} rows={4} placeholder="Enter the message body..."
             className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50" />
        </div>
        <button disabled={loading} type="submit" className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-xl font-medium transition-colors disabled:opacity-50">
           {loading ? 'Sending...' : <><Send className="w-4 h-4" /> Broadcast Notification</>}
        </button>
      </form>

      <div className="bg-surface dark:bg-surface-dark p-6 rounded-2xl shadow-sm border border-border dark:border-border-dark space-y-6">
         <h2 className="text-xl font-bold">Recent Notifications</h2>
         
         {fetching ? (
            <p className="text-text-muted">Loading...</p>
         ) : notifications.length === 0 ? (
            <p className="text-text-muted">No notifications sent yet.</p>
         ) : (
            <div className="space-y-4">
               {notifications.map(n => (
                 <div key={n.id} className="relative p-4 rounded-xl border border-border dark:border-border-dark bg-background">
                    <button onClick={() => handleDelete(n.id)} className="absolute top-4 right-4 text-text-muted hover:text-error">
                      <Trash2 className="w-5 h-5" />
                    </button>
                    <h3 className="font-bold text-lg">{n.title}</h3>
                    <p className="text-text-secondary mt-1">{n.message}</p>
                    <p className="text-xs text-text-muted mt-3">{new Date(n.createdAt).toLocaleString()}</p>
                 </div>
               ))}
            </div>
         )}
      </div>
    </div>
  );
}
