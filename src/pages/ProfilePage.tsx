import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { auth, db } from '../lib/firebase';
import { signOut, updatePassword } from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, addDoc, collection } from 'firebase/firestore';
import { useNavigate, Link } from 'react-router';
import { User, Settings, Lock, LogOut, Heart } from 'lucide-react';
import { Product } from '../types';
import ProductCard from '../components/store/ProductCard';

export default function ProfilePage() { 
  const { user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [currency, setCurrency] = useState(user?.currency || 'NGN');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [loadingWishlist, setLoadingWishlist] = useState(false);
  
  const [payoutMethod, setPayoutMethod] = useState('Wallet');
  const [payoutDetails, setPayoutDetails] = useState('');
  const [requestingPayout, setRequestingPayout] = useState(false);
  const [payoutMsg, setPayoutMsg] = useState('');

  useEffect(() => {
    async function fetchWishlist() {
      if (!user || !user.wishlist || user.wishlist.length === 0) {
        setWishlistProducts([]);
        return;
      }
      setLoadingWishlist(true);
      try {
        const products: Product[] = [];
        // Fetch each individually to avoid 30 limit, or use 'in' query.
        // For simplicity, fetching directly:
        for (const id of user.wishlist) {
          const d = await getDoc(doc(db, 'products', id));
          if (d.exists()) {
            products.push({ id, ...d.data() } as Product);
          }
        }
        setWishlistProducts(products);
      } catch (err) {
        console.error("Failed to load wishlist:", err);
      }
      setLoadingWishlist(false);
    }
    fetchWishlist();
  }, [user?.wishlist]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      await setDoc(doc(db, 'users', user.id), {
        name,
        currency
      }, { merge: true });
      setMsg('Profile updated successfully');
    } catch(err: any) {
      setMsg(err.message);
    }
    setLoading(false);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !password) return;
    setLoading(true);
    try {
      await updatePassword(auth.currentUser, password);
      setMsg('Password updated successfully');
      setPassword('');
    } catch(err: any) {
      setMsg(err.message);
    }
    setLoading(false);
  };

  const requestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.affiliateBalance || user.affiliateBalance <= 0) return;
    
    setRequestingPayout(true);
    try {
      if (payoutMethod === 'Wallet') {
        // Automatically credit wallet
        await updateDoc(doc(db, 'users', user.id), {
           walletBalance: (user.walletBalance || 0) + user.affiliateBalance,
           affiliateBalance: 0,
           affiliateEarned: (user.affiliateEarned || 0) + user.affiliateBalance
        });
        await addDoc(collection(db, 'affiliatePayouts'), {
           userId: user.id,
           userEmail: user.email,
           amount: user.affiliateBalance,
           method: 'Wallet',
           status: 'completed',
           createdAt: Date.now()
        });
        setPayoutMsg('Wallet credited successfully!');
      } else {
        // Request payout via bank crypto etc
        await addDoc(collection(db, 'affiliatePayoutRequests'), {
           userId: user.id,
           userEmail: user.email,
           amount: user.affiliateBalance,
           method: payoutMethod,
           details: payoutDetails,
           status: 'pending',
           createdAt: Date.now()
        });
        await updateDoc(doc(db, 'users', user.id), {
           affiliateBalance: 0,
           affiliateEarned: (user.affiliateEarned || 0) + user.affiliateBalance
        });
        setPayoutMsg('Payout request submitted successfully!');
      }
      setPayoutDetails('');
    } catch(err: any) {
      setPayoutMsg(err.message);
    }
    setRequestingPayout(false);
  };

  return (
    <div className="max-w-xl mx-auto px-6 py-6 md:py-12 space-y-6">
      <h1 className="text-2xl font-bold text-text-primary text-center">My Account</h1>
      
      {msg && <div className="p-3 bg-primary/10 text-primary rounded-xl text-sm text-center font-medium">{msg}</div>}

      {user ? (
        <>
          <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center font-bold text-2xl uppercase">
                {user.name ? user.name[0] : user.email[0]}
              </div>
              <div>
                <h2 className="text-lg font-bold text-text-primary">{user.name || 'User'}</h2>
                <p className="text-sm text-text-muted">{user.email}</p>
                <div className="mt-1">
                  <span className="text-xs font-bold uppercase px-2 py-1 bg-primary/10 text-primary rounded-full">{user.role}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-text-primary flex items-center gap-2 mb-4"><Settings className="w-5 h-5"/> Profile Settings</h3>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
               <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Full Name</label>
                  <input type="text" value={name} onChange={e=>setName(e.target.value)} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary"/>
               </div>
               <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">Preferred Currency</label>
                  <select value={currency} onChange={e=>setCurrency(e.target.value)} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary">
                    <option value="NGN">NGN - Nigerian Naira</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="GBP">GBP - British Pound</option>
                  </select>
               </div>
               <button disabled={loading} type="submit" className="bg-background hover:bg-surface-dark border border-border dark:border-border-dark px-4 py-2 rounded-xl text-sm font-medium text-text-primary transition-colors">Update Profile</button>
            </form>
          </div>

          <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-text-primary flex items-center gap-2 mb-4"><Lock className="w-5 h-5"/> Security</h3>
            <form onSubmit={handleUpdatePassword} className="space-y-4">
               <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">New Password</label>
                  <input type="password" minLength={6} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Minimum 6 characters" className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary"/>
               </div>
               <button disabled={loading} type="submit" className="bg-background hover:bg-surface-dark border border-border dark:border-border-dark px-4 py-2 rounded-xl text-sm font-medium text-text-primary transition-colors">Change Password</button>
            </form>
          </div>

          <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-text-primary flex items-center gap-2 mb-4"><Heart className="w-5 h-5"/> My Wishlist</h3>
            {loadingWishlist ? (
               <p className="text-sm text-text-muted">Loading wishlist...</p>
            ) : wishlistProducts.length > 0 ? (
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 {wishlistProducts.map(p => (
                    <ProductCard key={p.id} product={p} />
                 ))}
               </div>
            ) : (
               <p className="text-sm text-text-muted">Your wishlist is empty.</p>
            )}
          </div>

          <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-text-primary flex items-center gap-2 mb-4"><User className="w-5 h-5"/> Referral & Affiliate</h3>
            <p className="text-sm text-text-secondary mb-4">Earn wallet credits for every purchase your referrals make! Share your unique link below.</p>
            <div className="bg-background border border-border dark:border-border-dark p-3 flex gap-2 rounded-xl mb-6">
                <input readOnly value={`${window.location.origin}${window.location.pathname.replace(/\/profile$/, '')}/?ref=${user.id}`} className="bg-transparent flex-1 text-sm text-text-primary outline-none" />
                <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname.replace(/\/profile$/, '')}/?ref=${user.id}`); alert('Link copied!'); }} className="text-primary hover:text-primary-hover text-sm font-medium px-2 border-l border-border dark:border-border-dark">Copy</button>
            </div>
            
            <div className="grid grid-cols-3 gap-4 text-center border-t border-border dark:border-border-dark pt-4 mb-8">
               <div>
                  <p className="text-xs text-text-muted mb-1">Visitors</p>
                  <p className="font-bold text-lg text-text-primary">{user.totalVisitors || 0}</p>
               </div>
               <div>
                  <p className="text-xs text-text-muted mb-1">Signups</p>
                  <p className="font-bold text-lg text-text-primary">{user.totalDepositors || 0}</p>
               </div>
               <div>
                  <p className="text-xs text-text-muted mb-1">Buyers</p>
                  <p className="font-bold text-lg text-primary">{user.totalBuyers || 0}</p>
               </div>
            </div>

            <div className="border border-border dark:border-border-dark rounded-xl p-4 bg-background">
               <div className="flex justify-between items-center mb-4">
                  <h4 className="font-bold text-text-primary text-sm">Withdraw Earnings</h4>
                  <div className="text-right">
                     <p className="text-xs text-text-muted">Available Balance</p>
                     <p className="font-bold text-primary">${(user.affiliateBalance || 0).toFixed(2)}</p>
                  </div>
               </div>
               
               {payoutMsg && <div className="mb-4 p-3 bg-primary/10 text-primary rounded-xl text-sm font-medium">{payoutMsg}</div>}
               
               <form onSubmit={requestPayout} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-text-primary mb-1">Payout Method</label>
                    <select value={payoutMethod} onChange={e=>setPayoutMethod(e.target.value)} className="w-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-xl px-3 py-2 text-sm outline-none">
                      <option value="Wallet">Store Wallet (Instant Credit)</option>
                      <option value="Bank">Bank Transfer</option>
                      <option value="Crypto">Crypto (USDT)</option>
                    </select>
                  </div>
                  {payoutMethod !== 'Wallet' && (
                    <div>
                      <label className="block text-xs font-medium text-text-primary mb-1">{payoutMethod === 'Bank' ? 'Bank Details (Bank, Account Name, Account Number)' : 'Crypto Address (USDT TRC20)'}</label>
                      <textarea required value={payoutDetails} onChange={e=>setPayoutDetails(e.target.value)} rows={2} className="w-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-xl px-3 py-2 text-sm outline-none p-2" placeholder={`Enter your ${payoutMethod} details...`}></textarea>
                    </div>
                  )}
                  <button type="submit" disabled={requestingPayout || (user.affiliateBalance || 0) <= 0} className="w-full py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50">
                    {payoutMethod === 'Wallet' ? 'Credit Store Wallet Instantly' : 'Submit Payout Request'}
                  </button>
               </form>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 mt-8">
            <button onClick={() => { signOut(auth); navigate('/'); }} className="flex items-center gap-2 px-6 py-3 bg-error/10 hover:bg-error/20 text-error font-medium rounded-xl transition-colors"><LogOut className="w-5 h-5"/> Logout</button>
            {user.role === 'admin' && (
               <Link to="/admin" className="px-6 py-3 bg-primary hover:bg-primary-hover text-white font-medium rounded-xl transition-colors">Go to Admin Dashboard</Link>
            )}
          </div>
        </>
      ) : <p className="text-center text-text-muted">Not logged in.</p>}
    </div>
  ); 
}
