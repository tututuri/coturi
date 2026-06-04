import React from 'react';
import { Link } from 'react-router';
import { Package, ShieldCheck } from 'lucide-react';
import { Product } from '../../types';
import { cn } from '../../lib/utils';
import { useAuth } from '../../hooks/useAuth';
import { useCurrency } from '../../contexts/CurrencyContext';

export default function ProductCard({ product }: { product: Product, key?: React.Key }) {
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  
  const inStock = product.stockCount > 0;

  return (
    <div className={cn(
      "flex flex-col bg-surface dark:bg-surface-dark rounded-xl shadow-sm border border-border dark:border-border-dark overflow-hidden transition-all",
      inStock ? "hover:shadow-md group" : "opacity-75 grayscale sepia-0"
    )}>
      {/* Icon Area */}
      <div className="w-full h-40 bg-background dark:bg-background flex items-center justify-center relative p-4 border-b border-border dark:border-border-dark">
        {product.iconUrl ? (
           <img loading="lazy" src={product.iconUrl} alt={product.name} className="max-h-full max-w-full object-contain filter group-hover:scale-105 transition-transform" />
        ) : (
           <Package className="w-16 h-16 text-text-muted opacity-50" />
        )}
        
        {/* Badges */}
        <div className="absolute top-3 right-3">
           {inStock && (
             <span className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-success-light text-success">
               In Stock
             </span>
           )}
        </div>
        <div className="absolute top-3 left-3">
          <span className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-secondary-light/10 dark:bg-background text-text-secondary border border-border dark:border-border-dark">
            {product.categoryId}
          </span>
        </div>
      </div>

      {/* Content Area */}
      <div className="p-5 flex flex-col flex-grow">
        <h3 className="font-semibold text-lg text-text-primary mb-1 truncate" title={product.name}>
          {product.name}
        </h3>
        <p className="text-text-secondary text-sm line-clamp-2 min-h-[40px] mb-4">
          {product.description.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_~`#]/g, '')}
        </p>
        
        <div className="mt-auto flex items-end justify-between">
          <div>
             <span className="block text-xs text-text-muted mb-1 flex items-center gap-1">
               <ShieldCheck className="w-3 h-3" />
               {product.deliveryType === 'instant' ? "Instant Delivery" : "Manual Delivery"}
             </span>
             <span className="text-xl font-bold text-primary">
               {formatCurrency(product.price, product.currency)}
             </span>
          </div>
        </div>
        
        <div className="mt-5 w-full">
           <Link 
             to={inStock ? `/product/${product.id}` : '#'}
             className={cn(
               "w-full flex items-center justify-center py-3 rounded-lg font-medium transition-colors text-sm",
               inStock 
                 ? "bg-primary text-white hover:bg-primary-hover" 
                 : "bg-surface-dark border border-border-dark text-text-muted cursor-not-allowed"
             )}
           >
             {inStock ? "View & Buy" : "Sold Out"}
           </Link>
        </div>
      </div>
    </div>
  );
}
