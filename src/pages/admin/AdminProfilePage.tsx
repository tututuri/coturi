import { useAuth } from '../../hooks/useAuth';
import { auth } from '../../lib/firebase';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router';

export default function AdminProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-text-primary">Admin Profile</h1>
      
      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 space-y-6 shadow-sm">
         <div>
            <p className="text-sm text-text-muted mb-1">Name</p>
            <p className="font-medium text-lg">{user?.name}</p>
         </div>
         <div>
            <p className="text-sm text-text-muted mb-1">Email</p>
            <p className="font-medium text-lg">{user?.email}</p>
         </div>
         <div>
            <p className="text-sm text-text-muted mb-1">Role</p>
            <span className="px-3 py-1 bg-warning/10 text-warning rounded-full text-sm font-bold capitalize">{user?.role}</span>
         </div>
         
         <div className="pt-6 border-t border-border dark:border-border-dark">
            <button 
              onClick={() => { signOut(auth); navigate('/'); }} 
              className="bg-error hover:bg-error/90 text-white px-6 py-2.5 rounded-xl font-medium transition-colors"
            >
              Sign Out Securely
            </button>
         </div>
      </div>
    </div>
  )
}
