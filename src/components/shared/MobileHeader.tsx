import { Link } from 'react-router';
import { Menu, User, LogOut, Code, Smartphone, Bell } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useState, useEffect } from 'react';
import ThemeToggle from './ThemeToggle';
import { auth, db } from '../../lib/firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';

export default function MobileHeader() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [siteIcon, setSiteIcon] = useState<{url: string, size: number} | null>(null);
  const [siteName, setSiteName] = useState('Turi Socials');
  const [siteIconColor, setSiteIconColor] = useState('');

  useEffect(() => {
    import('firebase/firestore').then(({ getDoc, doc }) => {
      getDoc(doc(db, 'siteSettings', 'global')).then(snap => {
         if(snap.exists()) {
           const d = snap.data();
           if(d.siteIcon) {
             // For mobile we might want a slightly smaller icon by default if large, but we'll use size
             setSiteIcon({ url: d.siteIcon, size: d.siteIconSize ? Math.min(d.siteIconSize, 28) : 24 });
           }
           if (d.siteName) setSiteName(d.siteName);
           if (d.siteIconColor) setSiteIconColor(d.siteIconColor);
         }
      })
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snap) => {
       const deletedIds = JSON.parse(localStorage.getItem('deletedNotifications') || '[]');
       const notifs = snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
       setNotificationCount(notifs.filter(n => n.isGlobal && !deletedIds.includes(n.id)).length);
    });
    return () => unsubscribe();
  }, [user]);

  return (
    <header className="md:hidden fixed top-0 w-full h-14 bg-surface dark:bg-surface-dark border-b border-border dark:border-border-dark z-50 flex items-center justify-between px-4">
      <button onClick={() => setIsOpen(!isOpen)} className="p-2 -ml-2 text-text-primary">
        <Menu className="w-6 h-6" />
      </button>
      
      <Link to="/" className="font-bold text-lg text-primary flex items-center gap-2">
        {siteIcon ? <img fetchPriority="high" src={siteIcon.url} alt="Logo" style={{ width: siteIcon.size, height: siteIcon.size }} className="object-contain" /> : <Code className="w-5 h-5" style={{ color: siteIconColor || undefined }} />}
        {siteName.split(' ').map((word, i) => i === 0 ? <span key={i}>{word}</span> : <span key={i} className="text-text-primary font-medium ml-1">{word}</span>)}
      </Link>

      <div className="flex items-center gap-3">
        {user ? (
          <>
            <Link to="/notifications" className="text-text-secondary relative">
               <Bell className="w-5 h-5" />
               {notificationCount > 0 && (
                 <span className="absolute -top-1 -right-1 w-3 h-3 bg-error text-white text-[8px] font-bold flex items-center justify-center rounded-full border border-border dark:border-border-dark">
                    {notificationCount}
                 </span>
               )}
            </Link>
            <div className="flex items-center gap-1.5 bg-background dark:bg-background px-2.5 py-1 rounded-full border border-border dark:border-border-dark text-sm font-semibold text-primary">
               {user.currency} {(user.walletBalance || 0).toLocaleString()}
            </div>
            <Link to="/profile" className="p-2 -mr-2 text-text-secondary">
              <User className="w-5 h-5" />
            </Link>
          </>
        ) : (
          <Link to="/login" className="text-sm font-medium text-primary bg-primary/10 px-3 py-1.5 rounded-lg active:scale-95 transition-transform">Login</Link>
        )}
      </div>

      {/* Slide down menu */}
      {isOpen && (
        <div className="absolute top-14 left-0 w-full bg-surface dark:bg-surface-dark border-b border-border dark:border-border-dark shadow-lg py-4 px-6 flex flex-col gap-4 backdrop-blur-md">
          <Link to="/" onClick={() => setIsOpen(false)} className="text-text-primary text-lg font-medium">Home</Link>
          <Link to="/products" onClick={() => setIsOpen(false)} className="text-text-primary text-lg font-medium">Accounts</Link>
          <Link to="/wallet" onClick={() => setIsOpen(false)} className="text-text-primary text-lg font-medium">Wallet</Link>
          <Link to="/orders" onClick={() => setIsOpen(false)} className="text-text-primary text-lg font-medium">My Orders</Link>
          <Link to="/support" onClick={() => setIsOpen(false)} className="text-text-primary text-lg font-medium">Support</Link>
          {user?.role === 'admin' && (
            <Link to="/admin" onClick={() => setIsOpen(false)} className="text-warning text-lg font-bold">Admin Dashboard</Link>
          )}
        </div>
      )}
    </header>
  );
}
