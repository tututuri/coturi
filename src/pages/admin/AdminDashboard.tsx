import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, query, where, doc, getDoc } from 'firebase/firestore';
import StatCard from '../../components/admin/StatCard';
import { ShoppingCart, Users, Package, Wallet, ArrowRight, Key, Database, TrendingUp, Clock, Activity } from 'lucide-react';
import { Link } from 'react-router';
import { Order, Product, User } from '../../types';
import { seedDemoData } from '../../lib/seed';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from 'recharts';
import { useCurrency } from '../../contexts/CurrencyContext';

export default function AdminDashboard() {
  const { formatCurrency } = useCurrency();
  const [stats, setStats] = useState({
    totalSales: 0,
    ordersToday: 0,
    activeUsers: 0,
    newUsersToday: 0,
    pendingDeposits: 0,
    lowStock: 0
  });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [isSeeding, setIsSeeding] = useState(false);
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [ordersData, setOrdersData] = useState<any[]>([]);

  const handleSeed = async () => {
    try {
      setIsSeeding(true);
      const { seedDemoData } = await import('../../lib/seed');
      await seedDemoData();
      alert('Seed complete!');
      window.location.reload();
    } catch (err: any) {
      console.error('Error seeding data:', err);
      alert('Error seeding data: ' + err.message);
    } finally {
      setIsSeeding(false);
    }
  };

  useEffect(() => {
    async function loadStats() {
      // Very naive implementation for "today"
      const startOfToday = new Date().setHours(0, 0, 0, 0);

      // Orders
      const orderDocs = await getDocs(collection(db, 'orders'));
      const orders = orderDocs.docs.map(d => ({ id: d.id, ...d.data() }) as Order);
      
      const sales = orders.reduce((acc, order) => acc + (order.paymentStatus === 'completed' ? order.amount : 0), 0);
      const todayOrders = orders.filter(o => o.createdAt >= startOfToday).length;

      // Users
      const userDocs = await getDocs(collection(db, 'users'));
      const activeUsers = userDocs.size;
      const newUsersToday = userDocs.docs.filter(u => {
        const data = u.data();
        if (!data.createdAt) return false;
        const ts = data.createdAt.seconds ? data.createdAt.seconds * 1000 : data.createdAt;
        return ts >= startOfToday;
      }).length;

      // Pending deposits
      const depDocs = await getDocs(query(collection(db, 'deposits'), where('status', '==', 'pending')));
      const pendingDeposits = depDocs.size;

      // Low stock
      const prodDocs = await getDocs(query(collection(db, 'products'), where('stockCount', '<=', 5)));
      const lowStock = prodDocs.size;

      setStats({
        totalSales: sales,
        ordersToday: todayOrders,
        activeUsers,
        newUsersToday,
        pendingDeposits,
        lowStock
      });

      setRecentOrders(orders.sort((a, b) => b.createdAt - a.createdAt).slice(0, 5));

      const settingsSnap = await getDoc(doc(db, 'siteSettings', 'global'));

      // Generate chart data based on orders, last 7 days
      const last7Days: any[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        last7Days.push({
          name: d.toLocaleDateString('en-US', { weekday: 'short' }),
          dateString: d.toDateString(),
          revenue: 0,
          ordersCount: 0
        });
      }

      orders.forEach(o => {
          if (o.createdAt) {
              const d = new Date(o.createdAt);
              const dayStr = d.toDateString();
              
              const dayObj = last7Days.find(day => day.dateString === dayStr);
              if (dayObj) {
                  if (o.paymentStatus === 'completed') {
                      dayObj.revenue += o.amount;
                  }
                  dayObj.ordersCount += 1;
              }
          }
      });
      
      setRevenueData(last7Days);
      setOrdersData(last7Days);
    }
    loadStats();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">Dashboard Overview</h1>
        <div className="text-sm text-text-muted">{new Date().toLocaleDateString()}</div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard 
          title="Total Sales" 
          value={formatCurrency(stats.totalSales || 0)} 
          icon={<Wallet className="text-primary w-5 h-5" />} 
          trend={{ value: 12.5, label: "from last month" }}
        />
        <StatCard 
          title="New Sales Today" 
          value={stats.ordersToday} 
          icon={<ShoppingCart className="text-success w-5 h-5" />} 
        />
        <StatCard 
          title="Total Users" 
          value={stats.activeUsers} 
          icon={<Users className="text-text-secondary w-5 h-5" />} 
        />
        <StatCard 
          title="New Users Today" 
          value={stats.newUsersToday} 
          icon={<Users className="text-primary w-5 h-5" />} 
        />
        <StatCard 
          title="Pending Deposits" 
          value={stats.pendingDeposits} 
          icon={<Wallet className="text-warning w-5 h-5" />} 
          className={stats.pendingDeposits > 0 ? "border-warning/50 bg-warning/5" : ""}
        />
        <StatCard 
          title="Stock Alerts" 
          value={stats.lowStock} 
          icon={<Package className="text-error w-5 h-5" />} 
          className={stats.lowStock > 0 ? "border-error/50 bg-error/5" : ""}
        />
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold flex items-center gap-2"><TrendingUp className="w-5 h-5 text-primary"/> Revenue Graph</h2>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => formatCurrency(value)} />
                <Tooltip formatter={(value: any) => [formatCurrency(value), 'Revenue']} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Area type="monotone" dataKey="revenue" stroke="#4f46e5" fillOpacity={1} fill="url(#colorRev)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold flex items-center gap-2"><ShoppingCart className="w-5 h-5 text-success"/> Orders (Last 7 Days)</h2>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ordersData}>
                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value: any) => [value, 'Orders']} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} cursor={{fill: 'rgba(0,0,0,0.05)'}} />
                <Bar dataKey="ordersCount" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6">
           <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold">Recent Orders</h2>
              <Link to="/admin/orders" className="text-sm text-primary font-medium flex items-center gap-1 hover:underline">View All <ArrowRight className="w-4 h-4" /></Link>
           </div>
           
           <div className="overflow-x-auto">
             <table className="w-full text-left text-sm whitespace-nowrap">
               <thead className="border-b border-border dark:border-border-dark text-text-muted">
                 <tr>
                   <th className="pb-3 font-medium px-4">Order ID</th>
                   <th className="pb-3 font-medium px-4">Buyer ID</th>
                   <th className="pb-3 font-medium px-4">Amount</th>
                   <th className="pb-3 font-medium px-4">Status</th>
                 </tr>
               </thead>
               <tbody>
                  {recentOrders.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-text-muted">No recent orders</td>
                    </tr>
                  )}
                 {recentOrders.map(order => (
                   <tr key={order.id} className="border-b border-border dark:border-border-dark/50 last:border-0 hover:bg-background/50">
                     <td className="py-3 px-4 text-xs font-mono">{order.id.slice(0, 8)}</td>
                     <td className="py-3 px-4">{order.buyerId.slice(0, 8)}</td>
                     <td className="py-3 px-4 font-medium">{formatCurrency(order.amount, order.currency)}</td>
                     <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${order.paymentStatus === 'completed' ? 'bg-success-light text-success' : 'bg-warning/10 text-warning'}`}>
                           {order.paymentStatus}
                        </span>
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
           </div>
        </div>

        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6">
           <h2 className="text-lg font-bold mb-6">Quick Actions</h2>
           <div className="flex flex-col gap-3">
             <button onClick={handleSeed} disabled={isSeeding} className="cursor-pointer text-left flex items-center justify-between p-4 rounded-xl border border-border dark:border-border-dark hover:bg-background transition-colors group disabled:opacity-50">
               <div className="flex items-center gap-3 font-medium">
                 <div className="w-10 h-10 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center">
                   <Database className="w-5 h-5" />
                 </div>
                 {isSeeding ? 'Seeding Demo Data...' : 'Seed Demo Data'}
               </div>
               <ArrowRight className="w-4 h-4 text-text-muted group-hover:text-primary transition-colors" />
             </button>
             <Link to="/admin/products" className="flex items-center justify-between p-4 rounded-xl border border-border dark:border-border-dark hover:bg-background transition-colors group">
               <div className="flex items-center gap-3 font-medium">
                 <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                   <Package className="w-5 h-5" />
                 </div>
                 Add Product
               </div>
               <ArrowRight className="w-4 h-4 text-text-muted group-hover:text-primary transition-colors" />
             </Link>
             <Link to="/admin/credentials" className="flex items-center justify-between p-4 rounded-xl border border-border dark:border-border-dark hover:bg-background transition-colors group">
               <div className="flex items-center gap-3 font-medium">
                 <div className="w-10 h-10 rounded-full bg-success/10 text-success flex items-center justify-center">
                   <Key className="w-5 h-5" />
                 </div>
                 Add Credentials
               </div>
               <ArrowRight className="w-4 h-4 text-text-muted group-hover:text-primary transition-colors" />
             </Link>
             <Link to="/admin/deposits" className="flex items-center justify-between p-4 rounded-xl border border-border dark:border-border-dark hover:bg-background transition-colors group">
               <div className="flex items-center gap-3 font-medium">
                 <div className="w-10 h-10 rounded-full bg-warning/10 text-warning flex items-center justify-center">
                   <Wallet className="w-5 h-5" />
                 </div>
                 View Deposits
               </div>
               <ArrowRight className="w-4 h-4 text-text-muted group-hover:text-primary transition-colors" />
             </Link>
           </div>
        </div>
      </div>
    </div>
  )
}
