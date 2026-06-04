import { useState, useEffect } from 'react';
import { auth, db } from '../../lib/firebase';
import { collection, query, getDocs, updateDoc, doc, orderBy, setDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { sendPasswordResetEmail } from 'firebase/auth';
import { Edit2, Save, X, Mail, Download } from 'lucide-react';

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editData, setEditData] = useState({ name: '', walletBalance: 0, currency: 'NGN', role: 'user', newPassword: '' });
  const [saving, setSaving] = useState(false);

  // Roles and settings
  const [siteCurrencies, setSiteCurrencies] = useState<any[]>([]);

  const fetchUsersAndSettings = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const fetchedUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // We also need to know who is an admin.
      const adminsSnap = await getDocs(collection(db, 'admins'));
      const adminIds = new Set(adminsSnap.docs.map(d => d.id));
      
      setUsers(fetchedUsers.map(u => ({ ...u, role: adminIds.has(u.id) ? 'admin' : 'user' })));

      // Fetch site settings for currencies
      const defaultCurrencies = [
        { code: 'NGN' }, { code: 'USD' }, { code: 'GBP' }, { code: 'EUR' }, { code: 'KES' }, { code: 'ZAR' }
      ];
      const settingsDoc = await getDoc(doc(db, 'siteSettings', 'global'));
      if (settingsDoc.exists()) {
         const customCurrencies = settingsDoc.data().customCurrencies || [];
         setSiteCurrencies([...defaultCurrencies, ...customCurrencies]);
      } else {
         setSiteCurrencies(defaultCurrencies);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUsersAndSettings();
  }, []);

  const openEditModal = (user: any) => {
    setEditingUser(user);
    setEditData({
      name: user.name || '',
      walletBalance: user.walletBalance || 0,
      currency: user.currency || 'NGN',
      role: user.role || 'user',
      newPassword: ''
    });
  };

  const saveEdit = async () => {
    if (!editingUser) return;
    setSaving(true);
    try {
      // Update basic fields
      await updateDoc(doc(db, 'users', editingUser.id), {
        name: editData.name,
        walletBalance: Number(editData.walletBalance),
        currency: editData.currency,
        ...(editData.newPassword ? { tempPasswordForAdmin: editData.newPassword } : {})
      });
      
      // Update role
      if (editData.role === 'admin' && editingUser.role !== 'admin') {
        await setDoc(doc(db, 'admins', editingUser.id), {
          email: editingUser.email,
          role: 'admin',
          grantedAt: Date.now()
        });
      } else if (editData.role === 'user' && editingUser.role === 'admin') {
        await deleteDoc(doc(db, 'admins', editingUser.id));
      }
      
      if (editData.newPassword) {
         alert("Notice: Direct password changes on Firebase Auth require a backend server. The new password has been saved to the user's database record (tempPasswordForAdmin), but their login credentials remain unchanged.");
      }

      setUsers(users.map(u => u.id === editingUser.id ? { ...u, ...editData } : u));
      setEditingUser(null);
    } catch (err) {
      console.error("Failed to update user:", err);
      alert("Failed to update user data.");
    }
    setSaving(false);
  };

  const handlePasswordReset = async (email: string) => {
    if (!email) return;
    try {
      await sendPasswordResetEmail(auth, email);
      alert(`Password reset email sent to ${email}`);
    } catch (err) {
      console.error("Failed to send reset email:", err);
      alert("Error sending password reset email.");
    }
  };

  const exportCSV = () => {
    const headers = ['ID', 'Name', 'Email', 'Role', 'Wallet Balance', 'Currency', 'Joined'];
    const rows = users.map(u => [
      u.id, 
      `"${(u.name || '').replace(/"/g, '""')}"`, 
      u.email, 
      u.role || 'user', 
      u.walletBalance || 0, 
      u.currency || 'NGN',
      new Date(u.createdAt?.seconds ? u.createdAt.seconds * 1000 : u.createdAt).toLocaleDateString()
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "users.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportTXT = () => {
    const lines = users.map(u => `ID: ${u.id} | Name: ${u.name || 'Anonymous'} | Email: ${u.email} | Role: ${u.role || 'user'} | Wallet: ${u.currency || 'NGN'} ${u.walletBalance || 0} | Joined: ${new Date(u.createdAt?.seconds ? u.createdAt.seconds * 1000 : u.createdAt).toLocaleDateString()}`);
    const txtContent = "data:text/plain;charset=utf-8," + lines.join('\n');
    const encodedUri = encodeURI(txtContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "users.txt");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">Users</h1>
        <div className="flex items-center gap-2">
            <button onClick={exportCSV} className="flex items-center gap-1.5 text-sm font-medium bg-surface dark:bg-surface-dark border border-border dark:border-border-dark px-3 py-1.5 rounded-lg hover:border-primary transition-colors text-text-primary">
                <Download className="w-4 h-4"/> CSV
            </button>
            <button onClick={exportTXT} className="flex items-center gap-1.5 text-sm font-medium bg-surface dark:bg-surface-dark border border-border dark:border-border-dark px-3 py-1.5 rounded-lg hover:border-primary transition-colors text-text-primary">
                <Download className="w-4 h-4"/> TXT
            </button>
        </div>
      </div>

      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl overflow-hidden shadow-sm">
         <div className="overflow-x-auto">
           <table className="w-full text-left text-sm whitespace-nowrap">
             <thead className="bg-background/50 border-b border-border dark:border-border-dark text-text-muted">
               <tr>
                 <th className="py-4 font-medium px-6">User</th>
                 <th className="py-4 font-medium px-6">Role</th>
                 <th className="py-4 font-medium px-6">Wallet Balance</th>
                 <th className="py-4 font-medium px-6">Joined</th>
                 <th className="py-4 font-medium px-6 text-right">Actions</th>
               </tr>
             </thead>
             <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="py-8 text-center">Loading...</td></tr>
                ) : users.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-text-muted">No users yet.</td></tr>
                ) : (
                  users.map(user => (
                    <tr key={user.id} className="border-b border-border dark:border-border-dark/50 last:border-0 hover:bg-background/50">
                      <td className="py-4 px-6">
                         <div className="font-semibold text-text-primary">{user.name || 'Anonymous'}</div>
                         <div className="text-xs text-text-muted">{user.email}</div>
                      </td>
                      <td className="py-4 px-6">
                         <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${user.role === 'admin' ? 'bg-primary/10 text-primary' : 'bg-surface-dark text-text-secondary'}`}>
                           {user.role || 'user'}
                         </span>
                      </td>
                      <td className="py-4 px-6 font-medium text-primary">
                         {user.currency} {(user.walletBalance || 0).toLocaleString()}
                      </td>
                      <td className="py-4 px-6 text-text-muted text-xs">
                         {new Date(user.createdAt?.seconds ? user.createdAt.seconds * 1000 : user.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-6 text-right">
                         <button 
                           onClick={() => openEditModal(user)} 
                           className="p-2 text-text-muted hover:text-primary transition-colors bg-surface-dark rounded-lg border border-border-dark shadow-sm inline-flex items-center justify-center"
                           title="Edit User"
                         >
                            <Edit2 className="w-4 h-4" />
                         </button>
                      </td>
                    </tr>
                  ))
                )}
             </tbody>
           </table>
         </div>
      </div>

      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl shadow-xl w-full max-w-md overflow-hidden relative">
             <div className="flex items-center justify-between p-4 border-b border-border dark:border-border-dark">
                <h3 className="font-bold text-lg">Edit User Config</h3>
                <button onClick={() => setEditingUser(null)} className="text-text-muted hover:text-text-primary p-2">
                   <X className="w-5 h-5"/>
                </button>
             </div>
             
             <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div>
                   <label className="block text-xs font-semibold text-text-secondary uppercase mb-1">Name</label>
                   <input type="text" value={editData.name} onChange={e => setEditData({...editData, name: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:border-primary text-text-primary" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                   <div>
                      <label className="block text-xs font-semibold text-text-secondary uppercase mb-1">Role</label>
                      <select value={editData.role} onChange={e => setEditData({...editData, role: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:border-primary text-text-primary">
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                   </div>
                   <div>
                      <label className="block text-xs font-semibold text-text-secondary uppercase mb-1">Currency</label>
                      <select value={editData.currency} onChange={e => setEditData({...editData, currency: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:border-primary text-text-primary">
                        {siteCurrencies.map(c => (
                          <option key={c.code} value={c.code}>{c.code}</option>
                        ))}
                      </select>
                   </div>
                </div>

                <div>
                   <label className="block text-xs font-semibold text-text-secondary uppercase mb-1">Wallet Balance</label>
                   <input type="number" min="0" value={editData.walletBalance} onChange={e => setEditData({...editData, walletBalance: Number(e.target.value)})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:border-primary text-text-primary" />
                </div>

                <div className="pt-4 border-t border-border dark:border-border-dark">
                   <p className="text-xs text-text-muted mb-2">Change User Password (frontend-only method)</p>
                   <input 
                     type="text" 
                     placeholder="Enter new password..." 
                     value={editData.newPassword} 
                     onChange={e => setEditData({...editData, newPassword: e.target.value})} 
                     className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:border-primary text-text-primary mb-3" 
                   />
                   <p className="text-xs text-warning bg-warning/10 p-2 rounded-lg mb-3">
                     Note: Without a Node.js backend using the Firebase Admin SDK, direct password changes via the admin panel are not possible on Firebase Auth. This will only save to the user's database record.
                   </p>
                   <button 
                     type="button" 
                     onClick={() => handlePasswordReset(editingUser.email)}
                     className="w-full flex items-center justify-center gap-2 bg-background hover:bg-surface-dark border border-border dark:border-border-dark py-2.5 rounded-xl font-medium transition-all text-sm shadow-sm"
                   >
                     <Mail className="w-4 h-4"/>
                     Send Reset Email
                   </button>
                </div>
             </div>

             <div className="p-4 border-t border-border dark:border-border-dark bg-background/50 flex gap-3">
                <button onClick={() => setEditingUser(null)} className="flex-1 py-2.5 rounded-xl font-medium hover:bg-surface-dark transition-colors border border-transparent hover:border-border dark:hover:border-border-dark">Cancel</button>
                <button onClick={saveEdit} disabled={saving} className="flex-1 py-2.5 bg-primary text-white rounded-xl font-medium shadow-sm hover:opacity-90 flex justify-center items-center gap-2">
                  {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/> : <><Save className="w-4 h-4"/> Save</>}
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  )
}
