import { NavLink } from '@/components/NavLink';
import { LayoutDashboard, Package, ShoppingCart, RotateCcw, LogOut, AlertTriangle, Ticket, IndianRupee, Truck, Star, Grid3X3, Eye, Settings } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLowStockCount } from '@/hooks/useProducts';

const navItems = [
  { title: 'Dashboard', url: '/admin', icon: LayoutDashboard },
  { title: 'Products', url: '/admin/products', icon: Package, showLowStock: true },
  { title: 'Featured Products', url: '/admin/featured', icon: Star },
  { title: 'Categories', url: '/admin/categories', icon: Grid3X3 },
  { title: 'Product Views', url: '/admin/product-views', icon: Eye },
  { title: 'Orders', url: '/admin/orders', icon: ShoppingCart },
  { title: 'Transactions', url: '/admin/transactions', icon: IndianRupee },
  { title: 'Coupons', url: '/admin/coupons', icon: Ticket },
  { title: 'Courier Partner', url: '/admin/courier', icon: Truck },
  { title: 'Return Requests', url: '/admin/returns', icon: RotateCcw },
  { title: 'Shipping Settings', url: '/admin/shipping-settings', icon: Settings },
];

interface AdminSidebarProps {
  onNavigate?: () => void;
}

export const AdminSidebar = ({ onNavigate }: AdminSidebarProps) => {
  const { signOut } = useAuth();
  const { data: lowStockCount = 0 } = useLowStockCount();
  const companyName = import.meta.env.VITE_COMPANY_NAME || 'Dog Store';

  const handleNavClick = () => {
    onNavigate?.();
  };

  return (
    <div className="h-full bg-card border-r border-border flex flex-col">
      <div className="p-6 border-b border-border">
        <h1 className="text-xl font-bold text-primary">{companyName} Admin</h1>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.url}
            to={item.url}
            end={item.url === '/admin'}
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            activeClassName="bg-primary/10 text-primary font-medium"
            onClick={handleNavClick}
          >
            <item.icon className="h-5 w-5" />
            <span className="flex-1">{item.title}</span>
            {item.showLowStock && lowStockCount > 0 && (
              <Badge variant="destructive" className="gap-1 text-xs">
                <AlertTriangle className="h-3 w-3" />
                {lowStockCount}
              </Badge>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-border">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive"
          onClick={() => {
            signOut();
            handleNavClick();
          }}
        >
          <LogOut className="h-5 w-5" />
          <span>Sign Out</span>
        </Button>
      </div>
    </div>
  );
};
