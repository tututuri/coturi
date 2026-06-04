import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { db } from '../lib/firebase';
import { doc, getDoc, updateDoc, collection, addDoc, arrayUnion, arrayRemove, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { Product, Credential, Review } from '../types';
import { cn } from '../lib/utils';
import { useCurrency } from '../contexts/CurrencyContext';
import { decryptData } from '../lib/encryption';
import { Heart, Package, ShieldCheck, ArrowLeft, CheckCircle, Minus, Plus, Star } from 'lucide-react';
import ProductCard from '../components/store/ProductCard';
import Markdown from 'react-markdown';

export default function ProductDetailPage() {
  const { formatCurrency } = useCurrency();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [product, setProduct] = useState<Product | null>(null);
  const [similarProducts, setSimilarProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [hasPurchased, setHasPurchased] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [hoverRating, setHoverRating] = useState(0);

  const [siteName, setSiteName] = useState('Turi Socials');

  useEffect(() => {
    getDoc(doc(db, 'siteSettings', 'global')).then(snap => {
       if(snap.exists() && snap.data().siteName) {
           setSiteName(snap.data().siteName);
       }
    }).catch(()=>{});
  }, []);

  const inWishlist = user?.wishlist?.includes(id || '');

  const [purchasedCredentials, setPurchasedCredentials] = useState<Credential[]>([]);

  useEffect(() => {
    async function fetchProduct() {
      if (!id) return;
      try {
        const d = await getDoc(doc(db, 'products', id));
        if (d.exists()) {
          const prodData = { id, ...d.data() } as Product;
          setProduct(prodData);
          
          // Fetch similar products
          if (prodData.categoryId) {
             const simQuery = query(
               collection(db, 'products'),
               where('categoryId', '==', prodData.categoryId),
               limit(4)
             );
             const simSnap = await getDocs(simQuery);
             const simProds: Product[] = [];
             simSnap.forEach(s => {
               if (s.id !== id) simProds.push({ id: s.id, ...s.data() } as Product);
             });
             setSimilarProducts(simProds.slice(0, 3)); // Keep it to 3-4
          }

          // Fetch reviews
          const reviewsQ = query(collection(db, 'reviews'), where('productId', '==', id));
          const reviewsSnap = await getDocs(reviewsQ);
          const fetchedReviews = reviewsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Review));
          fetchedReviews.sort((a, b) => b.createdAt - a.createdAt);
          setReviews(fetchedReviews);

          // Check if user bought it to allow review
          if (user) {
             const ordQ = query(collection(db, 'orders'), where('buyerId', '==', user.id));
             const ordSnap = await getDocs(ordQ);
             const hasBought = ordSnap.docs.some(d => {
               const data = d.data();
               return data.productId === id && data.paymentStatus === 'completed';
             });
             if (hasBought) {
               setHasPurchased(true);
             }
          }

        }
      } catch (err) {
        console.error('Failed to load product:', err);
      }
      setLoading(false);
    }
    fetchProduct();
  }, [id, user?.id]);

  const toggleWishlist = async () => {
    if (!user || !id) return;
    try {
      if (inWishlist) {
        await updateDoc(doc(db, 'users', user.id), {
          wishlist: arrayRemove(id)
        });
      } else {
        await updateDoc(doc(db, 'users', user.id), {
          wishlist: arrayUnion(id)
        });
      }
    } catch (err) {
      console.error('Failed to toggle wishlist:', err);
      alert('Failed to update wishlist. Note: Ensure you are not changing wallet balance.');
    }
  };

  const handleBuy = async () => {
    if (!user || !product || !id) {
       if (!user) navigate('/login');
       return;
    }
    const totalPrice = product.price * quantity;

    if (user.walletBalance < totalPrice) {
      setErrorMsg(`Insufficient wallet balance. Total is ${formatCurrency(totalPrice, product.currency)}.`);
      setStatus('error');
      return;
    }
    
    setBuying(true);
    setStatus('idle');
    try {
      let deliveredCredentials: Credential[] = [];
      let finalDeliveryStatus = 'pending';
      let finalPaymentStatus = 'completed';

      try {
        // Check for instant delivery
        if (product.deliveryType === 'instant') {
          const credQuery = query(
            collection(db, 'credentials'),
            where('productId', '==', product.id),
            where('isSold', '==', false),
            limit(quantity)
          );
          const credSnap = await getDocs(credQuery);
          
          if (credSnap.docs.length < quantity) {
             setErrorMsg('Not enough keys available for instant delivery. Try reducing quantity.');
             setStatus('error');
             setBuying(false);
             return;
          }

          deliveredCredentials = credSnap.docs.map(d => ({id: d.id, ...d.data()}) as Credential);
          finalDeliveryStatus = 'delivered';
        }
      } catch (err: any) { throw new Error('Query credentials failed: ' + err.message); }

      let orderRef;
      try {
        // 1. Create Order
        orderRef = await addDoc(collection(db, 'orders'), {
          buyerId: user.id,
          productId: product.id,
          quantity: quantity,
          credentialId: null, // We'll manage relations via credentials collection instead
          amount: totalPrice,
          currency: product.currency || 'NGN',
          paymentStatus: finalPaymentStatus,
          deliveryStatus: finalDeliveryStatus,
          deliveredAt: finalDeliveryStatus === 'delivered' ? Date.now() : null,
          createdAt: Date.now()
        });
      } catch (err: any) { throw new Error('Create order failed: ' + err.message); }

      try {
        // Update credentials if instant
        if (deliveredCredentials.length > 0) {
          for (const cred of deliveredCredentials) {
            await updateDoc(doc(db, 'credentials', cred.id), {
              isSold: true,
              soldToOrderId: orderRef.id,
              buyerId: user.id
            });
          }
          
          await updateDoc(doc(db, 'products', product.id), {
            stockCount: Math.max(0, product.stockCount - quantity)
          });
        }
      } catch (err: any) { throw new Error('Update credentials/products failed: ' + err.message); }

      // Update wallet balance locally
      await updateDoc(doc(db, 'users', user.id), {
        walletBalance: user.walletBalance - totalPrice
      });

      setPurchasedCredentials(deliveredCredentials);
      setStatus('success');
      setHasPurchased(true);
    } catch (err: any) {
      console.error('Failed to process purchase:', err);
      setErrorMsg('Failed to process purchase: ' + err.message);
      setStatus('error');
    }
    setBuying(false);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !product) return;
    setSubmittingReview(true);
    try {
      const newReview = {
        productId: product.id,
        userId: user.id,
        userName: user.name || user.email.split('@')[0],
        rating: reviewRating,
        comment: reviewText,
        createdAt: Date.now()
      };
      const docRef = await addDoc(collection(db, 'reviews'), newReview);
      setReviews([{ id: docRef.id, ...newReview } as Review, ...reviews]);
      setReviewText('');
      setReviewRating(5);
    } catch (err) {
      console.error('Failed to submit review', err);
      // alert('Failed to submit review');
    }
    setSubmittingReview(false);
  };

  if (loading) {
    return <div className="p-10 text-center">Loading product details...</div>;
  }

  if (!product) {
    return (
      <div className="p-10 text-center">
        <h2 className="text-xl font-bold mb-4">Product Not Found</h2>
        <button onClick={() => navigate(-1)} className="text-primary hover:underline flex items-center justify-center gap-2 m-auto">
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
      </div>
    );
  }

  const inStock = product.stockCount > 0;

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <button onClick={() => navigate(-1)} className="text-text-muted hover:text-text-primary mb-6 flex items-center gap-2 transition-colors">
        <ArrowLeft className="w-5 h-5" /> Back
      </button>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden shadow-sm flex flex-col md:flex-row">
        
        {/* Left Image Area */}
        <div className="md:w-1/2 min-h-[300px] bg-background dark:bg-background relative p-8 flex items-start justify-center border-b md:border-b-0 md:border-r border-border dark:border-border-dark pt-12">
          {user && (
            <button 
              onClick={toggleWishlist}
              className="absolute top-4 right-4 p-3 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-full shadow-sm hover:scale-105 transition-transform group"
              title={inWishlist ? "Remove from Wishlist" : "Add to Wishlist"}
            >
              <Heart className={cn("w-5 h-5 transition-colors", inWishlist ? "fill-error text-error" : "text-text-muted group-hover:text-error")} />
            </button>
          )}

          {product.iconUrl ? (
             <img src={product.iconUrl} alt={product.name} className="max-w-full max-h-[300px] object-contain " />
          ) : (
             <Package className="w-32 h-32 text-text-muted opacity-50" />
          )}
          
          <div className="absolute bottom-4 left-4">
             {inStock && (
               <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full shadow-sm bg-success-light text-success">
                 In Stock
               </span>
             )}
          </div>
        </div>

        {/* Right Info Area */}
        <div className="md:w-1/2 p-8 flex flex-col">
           <div className="mb-2 flex items-center gap-2">
              <span className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md bg-secondary-light/10 text-text-secondary border border-border dark:border-border-dark">
                Category: {product.categoryId}
              </span>
           </div>
           
           <h1 className="text-2xl font-bold text-text-primary mb-2">
             {product.name}
           </h1>
           
           <div className="flex items-center gap-2 text-text-muted mb-6">
             <ShieldCheck className="w-4 h-4" />
             <span className="text-sm">{product.deliveryType === 'instant' ? "Instant Automated Delivery" : "Manual Processing Required"}</span>
           </div>
           
           <div className="text-3xl font-bold text-primary mb-6">
             {formatCurrency(product.price * quantity, product.currency)}
             {quantity > 1 && <span className="text-sm text-text-muted font-normal ml-2">({formatCurrency(product.price, product.currency)} each)</span>}
           </div>
           
           <div className="mb-8 flex-grow">
             <h3 className="text-sm font-semibold text-text-primary mb-2">Description</h3>
             <div className="text-text-secondary text-sm leading-relaxed prose prose-sm dark:prose-invert max-w-none break-words">
               <Markdown>{product.description}</Markdown>
             </div>
           </div>
           
           {/* Actions */}
           <div className="mt-auto">
             {status === 'success' ? (
               <div className="bg-success/10 border border-success/20 p-4 rounded-xl text-center">
                 <CheckCircle className="w-8 h-8 text-success mx-auto mb-2" />
                 <p className="font-bold text-success mb-1">Purchase Successful!</p>
                 <p className="text-sm text-success mt-2 mb-4">Your order has been placed successfully. You will receive an email with your credentials shortly.</p>
                 <button onClick={() => navigate('/orders')} className="mt-4 px-4 py-2 bg-success text-white rounded-lg text-sm font-semibold hover:bg-success/90 transition-colors">
                   View Order Details
                 </button>
               </div>
             ) : (
               <div className="space-y-4">
                 {status === 'error' && (
                    <div className="bg-error/10 text-error p-3 rounded-lg text-sm border border-error/20">
                      {errorMsg}
                    </div>
                 )}

                 {inStock && (
                   <div className="flex items-center gap-4 bg-background dark:bg-background border border-border dark:border-border-dark p-2 rounded-xl w-fit mb-4">
                     <button 
                       onClick={() => setQuantity(q => Math.max(1, q - 1))}
                       className="p-2 bg-surface hover:bg-surface-dark transition-colors rounded-lg text-text-secondary disabled:opacity-50 border border-border dark:border-border-dark shadow-sm"
                       disabled={buying || quantity <= 1}
                     >
                       <Minus className="w-4 h-4" />
                     </button>
                     <span className="w-8 text-center font-bold text-text-primary">{quantity}</span>
                     <button 
                       onClick={() => setQuantity(q => q + 1)} // Assuming stockCount could be large, typically limit to stockCount if known. product.stockCount?
                       className="p-2 bg-surface hover:bg-surface-dark transition-colors rounded-lg text-text-secondary disabled:opacity-50 border border-border dark:border-border-dark shadow-sm"
                       disabled={buying || quantity >= product.stockCount}
                     >
                       <Plus className="w-4 h-4" />
                     </button>
                   </div>
                 )}

                 <button 
                   onClick={handleBuy}
                   disabled={!inStock || buying}
                   className={cn(
                     "w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-sm text-lg",
                     inStock 
                       ? "bg-primary text-white hover:bg-primary-hover hover:shadow-md" 
                       : "bg-surface-dark border border-border-dark text-text-muted cursor-not-allowed"
                   )}
                 >
                   {buying ? (
                     <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                   ) : inStock ? (
                     `Purchase with Wallet`
                   ) : (
                     "Currently Unavailable"
                   )}
                 </button>
                 {!inStock && (
                     <button onClick={() => { if(!user) {navigate('/login'); return;} alert('You have been added to the waitlist! You will be notified when stock returns.'); }} className="w-full py-3 mt-2 rounded-xl border border-primary text-primary hover:bg-primary/5 transition-colors font-semibold">Join Waitlist</button>
                 )}
                 {inStock && user && (
                    <p className="text-center text-xs text-text-muted mt-2">
                      Wallet Balance: {formatCurrency(user.walletBalance, user.currency)}
                    </p>
                 )}
                 
                 <div className="mt-6 pt-6 border-t border-border dark:border-border-dark">
                    <p className="text-sm font-semibold text-text-secondary mb-3">Share this product</p>
                    <div className="flex items-center gap-3">
                       <a href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Check out ${product.name} on ${siteName}! ` + window.location.href)}`} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white flex items-center justify-center transition-colors">
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.347-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.876 1.213 3.074.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
                       </a>
                       <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-[#1877F2]/10 text-[#1877F2] hover:bg-[#1877F2] hover:text-white flex items-center justify-center transition-colors">
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/></svg>
                       </a>
                       <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out ${product.name} on ${siteName}!`)}&url=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-[#1DA1F2]/10 text-[#1DA1F2] hover:bg-[#1DA1F2] hover:text-white flex items-center justify-center transition-colors">
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z"/></svg>
                       </a>
                       <button onClick={() => {navigator.clipboard.writeText(window.location.href); alert('Link copied to clipboard!');}} className="w-10 h-10 rounded-full bg-surface-dark border border-border text-text-secondary hover:text-text-primary hover:border-text-primary flex items-center justify-center transition-colors ml-auto" title="Copy Link">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>
                       </button>
                    </div>
                 </div>
               </div>
             )}
           </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="mt-16">
        <h2 className="text-xl font-bold text-text-primary mb-6 border-b border-border dark:border-border-dark pb-4 flex items-center justify-between">
          Customer Reviews
          <span className="text-sm font-normal text-text-muted">{reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</span>
        </h2>
        
        {user ? (
          <div className="bg-surface dark:bg-surface-dark p-6 rounded-2xl border border-border dark:border-border-dark mb-8">
            <h3 className="text-lg font-semibold text-text-primary mb-4">Write a Review</h3>
            {!hasPurchased && (
               <p className="text-sm text-warning bg-warning/10 p-3 rounded-lg mb-4">
                 You haven't purchased this product yet. Only verified buyers can leave a review.
               </p>
            )}
            <form onSubmit={submitReview}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-text-secondary mb-2">Rating</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      disabled={!hasPurchased}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setReviewRating(star)}
                      className={cn("p-1 transition-colors", !hasPurchased && "opacity-50 cursor-not-allowed")}
                    >
                      <Star className={cn("w-6 h-6", (hoverRating || reviewRating) >= star ? "fill-warning text-warning" : "text-border dark:text-border-dark")} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-text-secondary mb-2">Your Review</label>
                <textarea
                  value={reviewText}
                  onChange={e => setReviewText(e.target.value)}
                  disabled={!hasPurchased}
                  className="w-full bg-background dark:bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all dark:text-text-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  rows={4}
                  placeholder={hasPurchased ? "What did you think about this product?" : "Purchase required to review"}
                  required
                />
              </div>
              <button 
                type="submit" 
                disabled={submittingReview || !reviewText.trim() || !hasPurchased}
                className="px-6 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary-hover disabled:opacity-50 transition-colors disabled:cursor-not-allowed"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        ) : (
          <div className="bg-surface dark:bg-surface-dark p-6 rounded-2xl border border-border dark:border-border-dark mb-8 text-center flex flex-col items-center">
            <h3 className="text-lg font-semibold text-text-primary mb-2">Write a Review</h3>
            <p className="text-text-muted text-sm mb-4">Please log in to share your thoughts.</p>
            <button onClick={() => navigate('/login')} className="px-6 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary-hover transition-colors">
               Log In
            </button>
          </div>
        )}

        {reviews.length > 0 ? (
          <div className="space-y-6">
            {reviews.map(review => (
              <div key={review.id} className="bg-surface dark:bg-surface-dark p-6 rounded-2xl border border-border dark:border-border-dark">
                 <div className="flex justify-between items-start mb-4">
                   <div>
                     <p className="font-bold text-text-primary">{review.userName}</p>
                     <p className="text-xs text-text-muted">{new Date(review.createdAt).toLocaleDateString()}</p>
                   </div>
                   <div className="flex gap-1">
                     {[1, 2, 3, 4, 5].map((star) => (
                       <Star key={star} className={cn("w-4 h-4", review.rating >= star ? "fill-warning text-warning" : "text-border dark:text-border-dark")} />
                     ))}
                   </div>
                 </div>
                 <p className="text-text-secondary whitespace-pre-wrap text-sm leading-relaxed">{review.comment}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 bg-surface dark:bg-surface-dark border border-dashed border-border dark:border-border-dark rounded-2xl">
            <Star className="w-12 h-12 text-border dark:text-border-dark mx-auto mb-4" />
            <p className="text-text-primary font-medium text-lg">No reviews yet for this product.</p>
            <p className="text-text-muted text-sm mt-1">Be the first to share your thoughts!</p>
          </div>
        )}
      </div>

      {/* Similar Products Section */}
      {similarProducts.length > 0 && (
        <div className="mt-16">
          <h2 className="text-xl font-bold text-text-primary mb-6">You might also like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {similarProducts.map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
