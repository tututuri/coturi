import { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { collection, query, getDocs, where, orderBy } from 'firebase/firestore';
import { Product, Category } from '../types';
import ProductCard from '../components/store/ProductCard';
import { Filter, Search } from 'lucide-react';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [deliveryType, setDeliveryType] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const [currentPage, setCurrentPage] = useState(1);
  const [settings, setSettings] = useState<any>({});

  useEffect(() => {
    async function loadProducts() {
      try {
        const [productsSnap, settingsSnap, categoriesSnap] = await Promise.all([
          getDocs(query(collection(db, 'products'), where('status', '==', 'active'))),
          import('firebase/firestore').then(({ getDoc, doc }) => getDoc(doc(db, 'siteSettings', 'global'))),
          getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc')))
        ]);
        
        let fetchedProducts = productsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Product);
        let fetchedCategories = categoriesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Category);
        
        if (settingsSnap.exists()) {
          const s = settingsSnap.data();
          setSettings(s);
        }
        
        setProducts(fetchedProducts);
        setCategories(fetchedCategories);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadProducts();
  }, []);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, minPrice, maxPrice, deliveryType, selectedCategory]);

  const filteredProducts = products.filter(p => {
    if (searchQuery) {
      const queryLower = searchQuery.toLowerCase();
      if (!p.name.toLowerCase().includes(queryLower) && !p.description.toLowerCase().includes(queryLower)) {
        return false;
      }
    }
    if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
    if (deliveryType !== 'all' && p.deliveryType !== deliveryType) return false;
    if (minPrice && p.price < Number(minPrice)) return false;
    if (maxPrice && p.price > Number(maxPrice)) return false;
    return true;
  });

  const productsPerPage = settings.shopProductsCount ? parseInt(settings.shopProductsCount.toString()) : 12;
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  
  const currentProducts = filteredProducts.slice(
    (currentPage - 1) * productsPerPage,
    currentPage * productsPerPage
  );

  return (
    <div className="w-full max-w-7xl mx-auto px-6 py-12">
      <div className="mb-10 text-center">
         <h1 className="text-4xl font-bold text-text-primary mb-4">All Accounts</h1>
         <p className="text-text-secondary max-w-2xl mx-auto">Browse our complete inventory of premium, verified accounts ready for instant delivery.</p>
      </div>

      {/* Filters */}
      <div className="mb-8 flex flex-col gap-4">
        <div className="relative w-full max-w-2xl mx-auto">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-text-muted" />
          </div>
          <input
            type="text"
            placeholder="Search accounts by name or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-xl outline-none focus:ring-2 focus:ring-primary/50 text-text-primary transition-all shadow-sm"
          />
        </div>
        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-4 rounded-2xl flex flex-col md:flex-row items-center gap-4">
          <div className="flex items-center gap-2 text-text-primary font-medium mr-auto">
            <Filter className="w-5 h-5"/> Filters
          </div>
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <input 
              type="number" 
              placeholder="Min Price" 
              value={minPrice} 
              onChange={e=>setMinPrice(e.target.value)}
              className="w-full md:w-32 bg-background border border-border dark:border-border-dark px-3 py-2 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/50 text-text-primary"
            />
            <input 
              type="number" 
              placeholder="Max Price" 
              value={maxPrice} 
              onChange={e=>setMaxPrice(e.target.value)}
              className="w-full md:w-32 bg-background border border-border dark:border-border-dark px-3 py-2 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/50 text-text-primary"
            />
            <select 
              value={deliveryType} 
              onChange={e=>setDeliveryType(e.target.value)}
              className="w-full md:w-36 bg-background border border-border dark:border-border-dark px-3 py-2 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/50 text-text-primary"
            >
              <option value="all">Delivery</option>
              <option value="instant">Instant</option>
              <option value="manual">Manual</option>
            </select>
            <select 
              value={selectedCategory} 
              onChange={e=>setSelectedCategory(e.target.value)}
              className="w-full md:w-40 bg-background border border-border dark:border-border-dark px-3 py-2 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/50 text-text-primary"
            >
              <option value="all">All Categories</option>
              {categories.map(c => (
                 <option key={c.id} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      
      {loading ? (
         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
           {[...Array(8)].map((_, i) => (
             <div key={i} className="h-80 bg-surface dark:bg-surface-dark animate-pulse rounded-xl border border-border dark:border-border-dark"></div>
           ))}
         </div>
      ) : currentProducts.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {currentProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-12">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-xl text-text-primary disabled:opacity-50 transition-colors hover:bg-surface-dark dark:hover:bg-background"
              >
                Previous
              </button>
              
              <div className="flex items-center gap-1">
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`w-10 h-10 rounded-xl font-medium transition-colors ${
                      currentPage === i + 1 
                        ? 'bg-primary text-white' 
                        : 'bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text-primary hover:bg-surface-dark dark:hover:bg-background'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-xl text-text-primary disabled:opacity-50 transition-colors hover:bg-surface-dark dark:hover:bg-background"
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="w-full py-32 flex flex-col items-center justify-center border border-dashed border-border dark:border-border-dark rounded-2xl bg-surface/50 dark:bg-surface-dark/50">
          <Search className="w-12 h-12 text-border dark:text-border-dark mx-auto mb-4" />
          <p className="text-text-primary font-medium text-lg">No accounts found.</p>
          <p className="text-text-muted text-sm mt-1">Try adjusting your search or filters.</p>
        </div>
      )}
    </div>
  )
}
