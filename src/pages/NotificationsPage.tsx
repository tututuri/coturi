import { useState, useEffect } from 'react';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { BellRing, Calendar, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const deletedIds = JSON.parse(localStorage.getItem('deletedNotifications') || '[]');
        const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        let notifs = snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
        notifs = notifs.filter(n => n.isGlobal && !deletedIds.includes(n.id));
        setNotifications(notifs); 
      } catch (error) {
        console.error("Error fetching notifications", error);
      } finally {
        setLoading(false);
      }
    }
    fetchNotifications();
  }, []);

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this notification?')) {
      const deletedIds = JSON.parse(localStorage.getItem('deletedNotifications') || '[]');
      deletedIds.push(id);
      localStorage.setItem('deletedNotifications', JSON.stringify(deletedIds));
      setNotifications(prev => prev.filter(n => n.id !== id));
      
      const totalPages = Math.ceil((notifications.length - 1) / itemsPerPage);
      if (currentPage > totalPages && totalPages > 0) {
        setCurrentPage(totalPages);
      }
    }
  };

  const totalPages = Math.ceil(notifications.length / itemsPerPage);
  const currentNotifications = notifications.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <BellRing className="w-8 h-8 text-primary" />
        <h1 className="text-3xl font-bold text-text-primary">Notifications</h1>
      </div>

      <div className="bg-surface dark:bg-surface-dark p-6 rounded-2xl shadow-sm border border-border dark:border-border-dark space-y-6">
        {loading ? (
          <p className="text-text-muted">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <p className="text-text-muted">You have no new notifications.</p>
        ) : (
          <>
            <div className="space-y-4">
              {currentNotifications.map(n => (
                <div key={n.id} className="p-4 rounded-xl border border-border dark:border-border-dark bg-background flex flex-col sm:flex-row sm:items-start gap-4 relative group">
                    <button onClick={() => handleDelete(n.id)} className="absolute top-4 right-4 text-text-muted hover:text-error opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 className="w-5 h-5" />
                    </button>
                    <div className="bg-primary/10 p-3 rounded-full shrink-0">
                      <BellRing className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1 pr-8">
                        <h3 className="font-bold text-lg text-text-primary">{n.title}</h3>
                        <p className="text-text-secondary mt-1">{n.message}</p>
                        <div className="flex items-center gap-2 mt-3 text-xs text-text-muted">
                          <Calendar className="w-3 h-3" />
                          {new Date(n.createdAt).toLocaleString()}
                        </div>
                    </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-border dark:border-border-dark mt-6">
                <p className="text-sm text-text-muted">
                  Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, notifications.length)} of {notifications.length}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 border border-border dark:border-border-dark rounded-lg hover:bg-background disabled:opacity-50 disabled:hover:bg-transparent"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 border border-border dark:border-border-dark rounded-lg hover:bg-background disabled:opacity-50 disabled:hover:bg-transparent"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
