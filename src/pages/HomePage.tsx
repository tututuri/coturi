import HeroSection from '../components/store/HeroSection';
import FeaturesSection from '../components/store/FeaturesSection';
import HowItWorks from '../components/store/HowItWorks';
import ProductCard from '../components/store/ProductCard';
import { Testimonial, Product } from '../types';
import { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { collection, query, limit, getDocs, where, orderBy, getDoc, doc } from 'firebase/firestore';
import { Link } from 'react-router';
import { ArrowRight, Wallet, Star } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/utils';

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    async function loadData() {
      try {
        const globalSettingsSnap = await getDoc(doc(db, 'siteSettings', 'global'));
        const settingsData = globalSettingsSnap.exists() ? globalSettingsSnap.data() : {};
        
        const q = query(
          collection(db, 'products'), 
          where('status', '==', 'active')
        );
        const snapshot = await getDocs(q);
        const allProducts = snapshot.docs.map(t => ({ id: t.id, ...t.data() }) as Product);
        
        let featured = allProducts.filter(p => (p as any).isFeatured);
        if (featured.length === 0) {
           featured = allProducts;
        }
        
        const pCount = settingsData.homeProductsCount ? parseInt(settingsData.homeProductsCount.toString()) : 6;
        setFeaturedProducts(featured.slice(0, pCount));

        const tCount = settingsData.home_testimonials_count ? parseInt(settingsData.home_testimonials_count.toString()) : 3;
        
        if (tCount > 0) {
            const tq = query(collection(db, 'testimonials'), orderBy('createdAt', 'desc'), limit(tCount));
            const tSnapshot = await getDocs(tq);
            setTestimonials(tSnapshot.docs.map(d => ({id: d.id, ...d.data()} as Testimonial)));
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadData();
  }, []);

  return (
    <div className="w-full flex flex-col items-center">
      {user && (
        <div className="w-full bg-primary/5 py-4 px-6 border-b border-border dark:border-border-dark flex justify-center">
          <div className="max-w-7xl w-full flex items-center justify-between md:justify-end gap-4">
             <div className="text-sm font-medium text-text-secondary">
               Welcome back, <span className="font-bold text-text-primary">{user.name || user.email?.split('@')[0]}</span>
             </div>
             <Link to="/wallet" className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-xl font-bold shadow-sm hover:bg-primary/20 transition-colors">
               <Wallet className="w-5 h-5"/>
               {user.currency} {(user.walletBalance || 0).toLocaleString()}
             </Link>
          </div>
        </div>
      )}
      <HeroSection />
      <FeaturesSection />
      
      {/* Featured Accounts */}
      <section className="w-full bg-surface dark:bg-surface-dark py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-10">
             <div>
                <h2 className="text-3xl font-bold text-text-primary mb-2">Featured Accounts</h2>
                <p className="text-text-secondary text-sm">Grab them before they're gone</p>
             </div>
             <Link to="/products" className="hidden sm:flex items-center gap-1 text-primary hover:text-primary-hover font-medium">
               View All <ArrowRight className="w-4 h-4" />
             </Link>
          </div>
          
          {featuredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {featuredProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="w-full py-20 flex items-center justify-center border border-dashed border-border dark:border-border-dark rounded-2xl">
              <p className="text-text-muted">No accounts listed yet.</p>
            </div>
          )}
          
          <div className="mt-8 sm:hidden flex justify-center">
             <Link to="/products" className="flex items-center gap-2 text-primary hover:text-primary-hover font-medium w-full justify-center py-3 border border-border dark:border-border-dark rounded-xl">
               View All Accounts <ArrowRight className="w-4 h-4" />
             </Link>
          </div>
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 w-full mb-20 text-center mt-20">
          <h2 className="text-3xl font-bold text-text-primary mb-2">What Our Customers Say</h2>
          <p className="text-text-secondary mb-10">Trusted by thousands of users worldwide</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
            {testimonials.map(t => (
              <div key={t.id} className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow flex flex-col h-full">
                <div className="flex gap-1 text-warning mb-4">
                  {Array.from({length: 5}).map((_, i) => (
                    <Star key={i} className={cn("w-4 h-4", i < t.rating ? "fill-warning" : "text-border dark:text-border-dark")} />
                  ))}
                </div>
                <p className="text-text-secondary text-sm italic mb-6 flex-1">"{t.content}"</p>
                <div className="flex items-center gap-3">
                  {t.imageUrl ? (
                    <img loading="lazy" src={t.imageUrl} alt={t.name} className="w-10 h-10 rounded-full object-cover bg-border dark:bg-border-dark" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                      {t.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="font-semibold text-text-primary text-sm">{t.name}</div>
                    <div className="text-xs text-text-muted">Verified Customer</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <HowItWorks />
    </div>
  );
}
