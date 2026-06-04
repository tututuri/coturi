import { Link, useLocation } from 'react-router';
import { Home, Store, Wallet, Receipt, User, MessageCircle } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../hooks/useAuth';

export default function BottomNav() {
  const { pathname } = useLocation();
  const { user } = useAuth();

  const tabs = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Shop', path: '/products', icon: Store },
    { label: 'Wallet', path: '/wallet', icon: Wallet },
    { label: 'Orders', path: '/orders', icon: Receipt },
    { label: 'Support', path: '/support', icon: MessageCircle },
    { label: 'Profile', path: '/profile', icon: User },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 w-full h-[64px] bg-surface dark:bg-surface-dark border-t border-border dark:border-border-dark flex items-center justify-around z-50 safe-area-pb">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = pathname === tab.path || (tab.path !== '/' && pathname.startsWith(tab.path));
        return (
          <Link
            key={tab.path}
            to={tab.path}
            className={cn(
              "flex flex-col items-center justify-center w-full h-full gap-1",
              isActive ? "text-primary" : "text-text-secondary hover:text-text-primary"
            )}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium">{tab.label}</span>
          </Link>
        )
      })}
    </nav>
  );
}
