import { Link, useLocation } from 'react-router';
import { Home, Store, Wallet, Receipt, User, Code, LogIn, LogOut, Bell } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../hooks/useAuth';
import { auth, db } from '../../lib/firebase';
import { signOut } from 'firebase/auth';
import ThemeToggle from './ThemeToggle';
import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';

export default function Header() {
  const { pathname } = useLocation();
  const { user } = useAuth();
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
             setSiteIcon({ url: d.siteIcon, size: d.siteIconSize || 32 });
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

  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <header className="hidden md:flex fixed top-0 w-full h-16 bg-surface dark:bg-surface-dark border-b border-border dark:border-border-dark z-50 items-center justify-between px-8">
      <Link to="/" className="font-bold text-2xl text-primary flex items-center gap-2">
        {siteIcon ? <img fetchPriority="high" src={siteIcon.url} alt="Logo" style={{ width: siteIcon.size, height: siteIcon.size }} className="object-contain" /> : <Code className="w-6 h-6" style={{ color: siteIconColor || undefined }} />}
        {siteName.split(' ').map((word, i) => i === 0 ? <span key={i}>{word}</span> : <span key={i} className="text-text-primary font-medium ml-1.5">{word}</span>)}
      </Link>

      <nav className="flex items-center gap-6">
        <Link to="/" className={cn("text-sm font-medium transition-colors", pathname === '/' ? "text-primary" : "text-text-secondary hover:text-text-primary")}>Home</Link>
        <Link to="/products" className={cn("text-sm font-medium transition-colors", pathname === '/products' ? "text-primary" : "text-text-secondary hover:text-text-primary")}>Shop</Link>
        {user && <Link to="/wallet" className={cn("text-sm font-medium transition-colors", pathname === '/wallet' ? "text-primary" : "text-text-secondary hover:text-text-primary")}>Wallet</Link>}
        {user && <Link to="/orders" className={cn("text-sm font-medium transition-colors", pathname === '/orders' ? "text-primary" : "text-text-secondary hover:text-text-primary")}>Orders</Link>}
        <Link to="/support" className={cn("text-sm font-medium transition-colors", pathname === '/support' ? "text-primary" : "text-text-secondary hover:text-text-primary")}>Support</Link>
      </nav>

      <div className="flex items-center gap-4">
        <ThemeToggle />
        {user ? (
          <>
            <Link to="/notifications" className="text-text-secondary hover:text-text-primary px-2 transition-colors relative">
               <Bell className="w-5 h-5" />
               {notificationCount > 0 && (
                 <span className="absolute top-0 right-1 w-4 h-4 bg-error text-white text-[10px] font-bold flex items-center justify-center rounded-full border border-surface dark:border-surface-dark">
                    {notificationCount}
                 </span>
               )}
            </Link>
            <div className="flex items-center gap-2 bg-background dark:bg-background px-3 py-1.5 rounded-full border border-border dark:border-border-dark">
               <Wallet className="w-4 h-4 text-primary" />
               <span className="text-sm font-semibold">{user.currency} {(user.walletBalance || 0).toLocaleString()}</span>
            </div>
            <Link to="/profile" className="flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-text-primary px-2">
               <User className="w-5 h-5" /> {user.name?.split(' ')[0] || 'Profile'}
            </Link>
            {user?.role === 'admin' && (
              <Link to="/admin" className="text-sm font-bold text-warning hover:opacity-80 transition-opacity">Admin</Link>
            )}
            <button onClick={handleLogout} className="text-text-muted hover:text-error transition-colors">
              <LogOut className="w-5 h-5" />
            </button>
          </>
        ) : (
          <Link to="/login" className="flex items-center gap-2 bg-primary text-white hover:bg-primary-hover px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <LogIn className="w-4 h-4" />
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
}
