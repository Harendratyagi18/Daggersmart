import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardGridSkeleton } from '@/components/skeletons/DashboardSkeleton';
import { supabase } from '@/integrations/supabase/client';
import { useLowStockCount } from '@/hooks/useProducts';
import { ShoppingCart, Package, RotateCcw, IndianRupee, Plus, Eye, Tag, AlertTriangle, FileText, ArrowRight } from 'lucide-react';

interface Stats {
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
  pendingReturns: number;
}

const Dashboard = () => {
  const [stats, setStats] = useState<Stats>({
    totalOrders: 0,
    pendingOrders: 0,
    totalRevenue: 0,
    pendingReturns: 0
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { data: lowStockCount = 0 } = useLowStockCount();

  useEffect(() => {
    const fetchStats = async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayISO = today.toISOString();

      const [todayOrdersRes, pendingOrdersRes, revenueRes, returnsRes] = await Promise.all([
        supabase.from('orders').select('id', { count: 'exact', head: true }).gte('created_at', todayISO),
        supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('transactions').select('amount').eq('type', 'payment').eq('status', 'completed'),
        supabase.from('return_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);
      const totalRevenue = revenueRes.data?.reduce((sum, t) => sum + Number(t.amount), 0) || 0;
      setStats({
        totalOrders: todayOrdersRes.count || 0,
        pendingOrders: pendingOrdersRes.count || 0,
        totalRevenue,
        pendingReturns: returnsRes.count || 0
      });
      setLoading(false);
    };
    fetchStats();
  }, []);

  const statCards = [
    { title: "Today's Orders", value: stats.totalOrders.toString(), icon: ShoppingCart, color: 'text-blue-600' },
    { title: 'Pending Orders', value: stats.pendingOrders.toString(), icon: Package, color: 'text-yellow-600' },
    { title: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-green-600' },
    { title: 'Pending Returns', value: stats.pendingReturns.toString(), icon: RotateCcw, color: 'text-red-600' },
  ];

  const quickActions = [
    { label: 'Add Product', icon: Plus, path: '/admin/products?action=add', color: 'text-primary' },
    { label: 'View Orders', icon: Eye, path: '/admin/orders', color: 'text-blue-600' },
    { label: 'Manage Coupons', icon: Tag, path: '/admin/coupons', color: 'text-purple-600' },
    { label: 'Check Returns', icon: RotateCcw, path: '/admin/returns', color: 'text-orange-600' },
    { label: `Low Stock (${lowStockCount})`, icon: AlertTriangle, path: '/admin/products?filter=low-stock', color: 'text-red-600' },
    { label: 'Transactions', icon: FileText, path: '/admin/transactions', color: 'text-green-600' },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="text-2xl md:text-3xl font-bold">Dashboard</h1>
        
        {loading ? <DashboardGridSkeleton /> : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {statCards.map(stat => (
              <Card key={stat.title}>
                <CardHeader className="flex flex-row items-center justify-between pb-2 px-3 pt-3 md:px-6 md:pt-6">
                  <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <stat.icon className={`h-4 w-4 md:h-5 md:w-5 ${stat.color}`} />
                </CardHeader>
                <CardContent className="px-3 pb-3 md:px-6 md:pb-6">
                  <p className="text-lg md:text-2xl font-bold">{stat.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Quick Actions */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {quickActions.map(action => (
              <button
                key={action.label}
                onClick={() => navigate(action.path)}
                className="flex flex-col items-center gap-2 p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors text-center group"
              >
                <action.icon className={`h-6 w-6 ${action.color}`} />
                <span className="text-xs md:text-sm font-medium">{action.label}</span>
                <ArrowRight className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
