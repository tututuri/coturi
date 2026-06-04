import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, setPersistence, browserLocalPersistence, browserSessionPersistence } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useNavigate, Navigate } from 'react-router';
import { Eye, EyeOff, Code } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import ThemeToggle from '../components/shared/ThemeToggle';

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [siteName, setSiteName] = useState('Turi Socials');
  const [siteIcon, setSiteIcon] = useState<{url: string, size: number} | null>(null);
  const [siteIconColor, setSiteIconColor] = useState('');

  React.useEffect(() => {
    getDoc(doc(db, 'siteSettings', 'global')).then(snap => {
       if(snap.exists()) {
           const d = snap.data();
           if(d.siteName) setSiteName(d.siteName);
           if(d.siteIcon) setSiteIcon({ url: d.siteIcon, size: d.siteIconSize || 32 });
           if(d.siteIconColor) setSiteIconColor(d.siteIconColor);
       }
    }).catch(()=>{});
  }, []);

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><span className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></span></div>;
  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      if (isLogin) {
        await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
        await signInWithEmailAndPassword(auth, email, password);
        navigate('/');
      } else {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        const user = result.user;
        
        await setDoc(doc(db, 'users', user.uid), {
          email: user.email,
          name: name || '',
          currency: 'NGN',
          walletBalance: 0,
          createdAt: Date.now(),
          role: 'user'
        });
        navigate('/');
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
         setError('Email or phone number has already been used to create an account. Please enter a new email or phone number.');
      } else {
         setError(err.message || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);
      if (!userDoc.exists()) {
        await setDoc(userDocRef, {
          email: user.email,
          name: user.displayName || '',
          currency: 'NGN',
          walletBalance: 0,
          createdAt: Date.now(),
          role: 'user'
        });
      }
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Google authentication failed');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="max-w-md w-full bg-surface dark:bg-surface-dark p-8 rounded-2xl shadow-xl border border-border dark:border-border-dark">
        <div className="text-center mb-8">
           <div className="flex justify-center items-center gap-2 mb-4">
             {siteIcon ? (
               <img src={siteIcon.url} alt="Logo" style={{ width: (siteIcon.size || 32) * 1.5, height: (siteIcon.size || 32) * 1.5 }} className="object-contain" />
             ) : (
               <Code className="w-10 h-10 text-primary" style={{ color: siteIconColor || undefined }} />
             )}
           </div>
           <h1 className="text-3xl font-bold text-text-primary mb-2">{isLogin ? 'Welcome Back' : 'Create Account'}</h1>
           <p className="text-text-secondary">
              {isLogin ? `Sign in to your ${siteName} account` : `Sign up to start using ${siteName}`}
           </p>
        </div>
        
        {error && (
          <div className="mb-4 p-3 bg-error/10 text-error rounded-xl text-sm text-center">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-4">
           {!isLogin && (
             <div>
               <label className="block text-sm font-medium text-text-primary mb-1">Full Name</label>
               <input required type="text" value={name} onChange={e => setName(e.target.value)}
                 className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
             </div>
           )}
           <div>
             <label className="block text-sm font-medium text-text-primary mb-1">Email / Phone number</label>
             <input required type="text" value={email} onChange={e => setEmail(e.target.value)}
               className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
           </div>
           <div>
             <label className="block text-sm font-medium text-text-primary mb-1">Password</label>
             <div className="relative">
               <input required type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
                 minLength={6}
                 className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-primary pr-12" />
               <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary">
                 {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
               </button>
             </div>
           </div>
           
           {isLogin && (
             <div className="flex items-center gap-2">
               <input type="checkbox" id="rememberMe" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="rounded border-border text-primary focus:ring-primary h-4 w-4" />
               <label htmlFor="rememberMe" className="text-sm text-text-secondary cursor-pointer">Remember me</label>
             </div>
           )}

           <button 
             type="submit"
             disabled={loading || googleLoading}
             className="w-full mt-4 flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white py-4 rounded-xl font-medium transition-colors shadow-sm disabled:opacity-50"
           >
             {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
             ) : (
                isLogin ? 'Sign In' : 'Sign Up'
             )}
           </button>
        </form>

        <div className="mt-6 flex items-center">
          <div className="flex-1 border-t border-border dark:border-border-dark"></div>
          <span className="px-3 text-sm text-text-muted">or</span>
          <div className="flex-1 border-t border-border dark:border-border-dark"></div>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading || googleLoading}
          className="w-full mt-6 flex items-center justify-center gap-3 bg-surface hover:bg-surface-dark border border-border dark:border-border-dark text-text-primary py-4 rounded-xl font-medium transition-colors shadow-sm disabled:opacity-50"
        >
          {googleLoading ? (
            <span className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></span>
          ) : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Sign in with Google
            </>
          )}
        </button>
        
        <div className="mt-6 text-center text-sm text-text-muted">
           <button onClick={() => setIsLogin(!isLogin)} className="text-primary hover:underline focus:outline-none">
             {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
           </button>
        </div>
      </div>
    </div>
  )
}
