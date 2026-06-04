import { Link, useLocation } from 'react-router';
import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { 
  LayoutDashboard, 
  Package, 
  Key, 
  ShoppingCart, 
  Wallet, 
  CreditCard, 
  Settings, 
  Users, 
  UserCircle,
  Store,
  BellRing,
  MessageSquare,
  Code
} from 'lucide-react';
import { cn } from '../../lib/utils';
import ThemeToggle from '../shared/ThemeToggle';

export default function AdminSidebar({ isOpen, setIsOpen }: { isOpen: boolean, setIsOpen: (val: boolean) => void }) {
  const { pathname } = useLocation();

  const [siteIcon, setSiteIcon] = useState<{url: string, size: number} | null>(null);
  const [siteName, setSiteName] = useState('Turi Socials');
  const [siteIconColor, setSiteIconColor] = useState('');

  useEffect(() => {
    import('firebase/firestore').then(({ getDoc, doc }) => {
      getDoc(doc(db, 'siteSettings', 'global')).then(snap => {
         if(snap.exists()) {
           const d = snap.data();
           if(d.siteIcon) {
             setSiteIcon({ url: d.siteIcon, size: d.siteIconSize ? Math.min(d.siteIconSize, 28) : 24 });
           }
           if (d.siteName) setSiteName(d.siteName);
           if (d.siteIconColor) setSiteIconColor(d.siteIconColor);
         }
      })
    });
  }, []);

  const navItems = [
    { label: 'Store (Frontend)', path: '/', icon: Store },
    { label: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { label: 'Categories', path: '/admin/categories', icon: LayoutDashboard },
    { label: 'Products', path: '/admin/products', icon: Package },
    { label: 'Credentials', path: '/admin/credentials', icon: Key },
    { label: 'Orders', path: '/admin/orders', icon: ShoppingCart },
    { label: 'Deposits', path: '/admin/deposits', icon: Wallet },
    { label: 'Payments', path: '/admin/payments', icon: CreditCard },
    { label: 'Users', path: '/admin/users', icon: Users },
    { label: 'Affiliates', path: '/admin/affiliates', icon: Users },
    { label: 'Fraud Detection (AI)', path: '/admin/fraud', icon: ShoppingCart }, 
    { label: 'Notifications', path: '/admin/notifications', icon: BellRing },
    { label: 'Testimonials', path: '/admin/testimonials', icon: MessageSquare },
    { label: 'Settings', path: '/admin/settings', icon: Settings },
    { label: 'Profile', path: '/admin/profile', icon: UserCircle },
  ];

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-secondary/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <aside className={cn(
        "fixed lg:sticky top-0 left-0 h-screen w-64 bg-surface dark:bg-surface-dark border-r border-border dark:border-border-dark flex flex-col transition-transform z-50",
        isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <div className="p-6">
          <Link to="/" className="font-bold text-2xl text-primary flex items-center gap-2">
            {siteIcon ? <img src={siteIcon.url} alt="Logo" style={{ width: siteIcon.size, height: siteIcon.size }} className="object-contain" /> : <Code className="w-6 h-6" style={{ color: siteIconColor || undefined }} />}
            {siteName.split(' ').map((word, i) => i === 0 ? <span key={i}>{word}</span> : <span key={i} className="text-text-primary ml-1">{word}</span>)}
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-2 flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.path;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-colors font-medium text-sm",
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-text-secondary hover:bg-background hover:text-text-primary"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-primary" : "text-text-muted")} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-border dark:border-border-dark flex items-center justify-between">
           <span className="text-sm font-medium text-text-muted px-2">Theme</span>
           <ThemeToggle />
        </div>
      </aside>
    </>
  );
}
