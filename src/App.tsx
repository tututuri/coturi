import { useEffect, useState, lazy, Suspense } from 'react';
import { Routes, Route, Outlet, Navigate, Link } from 'react-router';
import { db, isFirebaseConfigured } from './lib/firebase';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import Header from './components/shared/Header';
import MobileHeader from './components/shared/MobileHeader';
import BottomNav from './components/shared/BottomNav';
import WhatsAppWidget from './components/shared/WhatsAppWidget';
import ScrollToTop from './components/shared/ScrollToTop';
import AdminSidebar from './components/admin/AdminSidebar';
import SetupWizard from './components/shared/SetupWizard';
import { useAuth } from './hooks/useAuth';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const WalletPage = lazy(() => import('./pages/WalletPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const SupportPage = lazy(() => import('./pages/SupportPage'));

// Admin pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminProductsPage = lazy(() => import('./pages/admin/ProductsPage'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'));
const CredentialsPage = lazy(() => import('./pages/admin/CredentialsPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const DepositsPage = lazy(() => import('./pages/admin/DepositsPage'));
const PaymentMethodsPage = lazy(() => import('./pages/admin/PaymentMethodsPage'));
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'));
const UsersPage = lazy(() => import('./pages/admin/UsersPage'));
const AdminProfilePage = lazy(() => import('./pages/admin/AdminProfilePage'));
const AdminNotificationsPage = lazy(() => import('./pages/admin/AdminNotificationsPage'));
const AdminTestimonialsPage = lazy(() => import('./pages/admin/AdminTestimonialsPage'));
const AdminFraudPage = lazy(() => import('./pages/admin/AdminFraudPage'));
const AdminAffiliatesPage = lazy(() => import('./pages/admin/AdminAffiliatesPage'));

const colorPalettes: Record<string, { primary: string, primaryHover: string, darkBg: string, darkSurface: string }> = {
  'Ocean Core': { primary: '#2563EB', primaryHover: '#1D4ED8', darkBg: '#0F172A', darkSurface: '#1E293B' },
  'Cosmic Indigo': { primary: '#6366F1', primaryHover: '#4F46E5', darkBg: '#0F0F1A', darkSurface: '#1A1A2E' },
  'Arctic Sky': { primary: '#0EA5E9', primaryHover: '#0284C7', darkBg: '#020617', darkSurface: '#0C1A2E' },
  'Terminal Green': { primary: '#10B981', primaryHover: '#059669', darkBg: '#0A1628', darkSurface: '#132A1E' },
  'Solar Dark': { primary: '#F59E0B', primaryHover: '#D97706', darkBg: '#0F1117', darkSurface: '#1C1A10' },
  'Neon Rose': { primary: '#EC4899', primaryHover: '#DB2777', darkBg: '#12071C', darkSurface: '#1E0A2E' },
  'Slate Professional': { primary: '#2563EB', primaryHover: '#1D4ED8', darkBg: '#1E293B', darkSurface: '#334155' },
  'Blue x Coral': { primary: '#FF6B35', primaryHover: '#E55A2B', darkBg: '#0F172A', darkSurface: '#1E293B' },
  'Zinc Minimal': { primary: '#2563EB', primaryHover: '#1D4ED8', darkBg: '#18181B', darkSurface: '#27272A' },
  'Nebula': { primary: '#C084FC', primaryHover: '#A855F7', darkBg: '#0F172A', darkSurface: '#1E293B' }
};

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center p-10 text-center"><span className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></span></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export function StoreLayout() {
  const { user, loading } = useAuth();
  const [footerSettings, setFooterSettings] = useState({ 
    siteName: 'Turi Socials', 
    copyrightYear: new Date().getFullYear().toString() 
  });
  
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'siteSettings', 'global'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setFooterSettings({
           siteName: data.siteName || 'Turi Socials',
           copyrightYear: data.copyrightYear || new Date().getFullYear().toString()
        });
        if (data.siteLogo) {
          let favicon = document.getElementById('dynamic-favicon') as HTMLLinkElement;
          if (!favicon) {
            favicon = document.createElement('link');
            favicon.id = 'dynamic-favicon';
            favicon.rel = 'icon';
            document.head.appendChild(favicon);
          }
          favicon.href = data.siteLogo;
        }
      }
    });
    return () => unsub();
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center p-10 text-center"><span className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></span></div>;

  return (
    <div className="min-h-screen pb-[64px] lg:pb-0 pt-[56px] lg:pt-[64px] bg-background text-text-primary">
      <Header />
      <MobileHeader />
      <main className="w-full flex-grow">
        <Outlet />
      </main>
      
      {/* Store Footer */}
      <footer className="w-full bg-surface dark:bg-surface-dark border-t border-border dark:border-border-dark py-6 mt-12 mb-[64px] lg:mb-0">
         <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
             <div className="text-sm text-text-muted">
                &copy; {footerSettings.copyrightYear} {footerSettings.siteName}. All rights reserved.
             </div>
             <div className="flex items-center gap-6">
                <Link to="/support" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">
                   Support & Contact
                </Link>
             </div>
         </div>
      </footer>

      <BottomNav />
      <WhatsAppWidget />
      <ScrollToTop />
    </div>
  );
}

export function AdminLayout() {
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) return <div className="p-10 text-center">Loading...</div>;
  if (!user) {
    return <Navigate to="/login" />;
  }
  if (user.role !== 'admin') {
    return <Navigate to="/" />;
  }

  return (
    <div className="min-h-screen bg-background flex">
       <AdminSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
       <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-surface dark:bg-surface-dark border-b border-border dark:border-border-dark flex items-center px-4 lg:hidden sticky top-0 z-30">
            <button onClick={() => setSidebarOpen(true)} className="p-2 text-text-primary">
               <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
            </button>
            <span className="font-bold text-lg ml-2">Admin Dashboard</span>
          </header>
          <main className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col">
            <div className="flex-1">
              <Outlet />
            </div>
            
            {/* Secured Admin Footer */}
            <footer className="mt-8 py-4 text-center text-sm text-text-muted border-t border-border dark:border-border-dark select-none">
              This website script was designed by <a href="https://www.turischool.com/contact" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">Turischool</a>.
            </footer>
          </main>
       </div>
    </div>
  )
}

export default function App() {
  if (!isFirebaseConfigured) {
    return <SetupWizard />;
  }

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'siteSettings', 'global'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const palette = colorPalettes[data.colorPalette || 'Ocean Core'] || colorPalettes['Ocean Core'];
        
        // Overwrite root CSS vars for primary and dark theme backgrounds
        const root = document.documentElement;
        root.style.setProperty('--primary', palette.primary);
        root.style.setProperty('--primary-hover', palette.primaryHover);
        
        if (root.classList.contains('dark')) {
          root.style.setProperty('--background', palette.darkBg);
          root.style.setProperty('--surface', palette.darkSurface);
          root.style.setProperty('--surface-dark', palette.darkBg);
        } else {
          root.style.removeProperty('--background');
          root.style.removeProperty('--surface');
          root.style.removeProperty('--surface-dark');
        }
        
        // Apply Favicon
        if (data.site_favicon) {
           let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
           if (!link) {
             link = document.createElement('link');
             link.rel = 'icon';
             document.head.appendChild(link);
           }
           link.href = data.site_favicon;
        }

        // Apply SEO Meta Description
        if (data.seo_meta_description) {
           let meta = document.querySelector('meta[name="description"]') as HTMLMetaElement;
           if (!meta) {
             meta = document.createElement('meta');
             meta.name = 'description';
             document.head.appendChild(meta);
           }
           meta.content = data.seo_meta_description;
        }

        // Apply theme observer to re-apply if classList changes
        const observer = new MutationObserver(() => {
          if (root.classList.contains('dark')) {
            root.style.setProperty('--background', palette.darkBg);
            root.style.setProperty('--surface', palette.darkSurface);
            root.style.setProperty('--surface-dark', palette.darkBg);
          } else {
            root.style.removeProperty('--background');
            root.style.removeProperty('--surface');
            root.style.removeProperty('--surface-dark');
          }
        });
        observer.observe(root, { attributes: true, attributeFilter: ['class'] });
        
        return () => observer.disconnect();
      }
    });
    return () => unsub();
  }, []);

  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center p-10"><span className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></span></div>}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<StoreLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/product/:id" element={<ProductDetailPage />} />
          <Route path="/wallet" element={<ProtectedRoute><WalletPage /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        </Route>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/categories" element={<AdminCategoriesPage />} />
          <Route path="/admin/products" element={<AdminProductsPage />} />
          <Route path="/admin/credentials" element={<CredentialsPage />} />
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
          <Route path="/admin/deposits" element={<DepositsPage />} />
          <Route path="/admin/payments" element={<PaymentMethodsPage />} />
          <Route path="/admin/settings" element={<SettingsPage />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/admin/affiliates" element={<AdminAffiliatesPage />} />
          <Route path="/admin/fraud" element={<AdminFraudPage />} />
          <Route path="/admin/profile" element={<AdminProfilePage />} />
          <Route path="/admin/notifications" element={<AdminNotificationsPage />} />
          <Route path="/admin/testimonials" element={<AdminTestimonialsPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
