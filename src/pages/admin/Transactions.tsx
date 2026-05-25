import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { supabase } from '@/integrations/supabase/client';
import { useIsMobile } from '@/hooks/use-mobile';
import { Search, Download, TrendingUp, TrendingDown, Loader2, CalendarIcon, X, IndianRupee, ArrowUpRight, ArrowDownLeft, CreditCard, Wallet } from 'lucide-react';
import { format, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { cn } from '@/lib/utils';

interface Transaction {
  id: string;
  order_id: string | null;
  user_id: string | null;
  type: string;
  amount: number;
  currency: string;
  payment_method: string | null;
  razorpay_payment_id: string | null;
  status: string;
  description: string | null;
  created_at: string;
  order_total?: number | null;
  order_number?: string | null;
}

const TRANSACTION_TYPES = ['all', 'payment', 'refund', 'cod_advance', 'cod_balance'];
const TRANSACTION_STATUSES = ['all', 'pending', 'completed', 'failed'];

const Transactions = () => {
  const isMobile = useIsMobile();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);

  const loadTransactions = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('transactions')
      .select('*, orders:order_id(total_amount, order_number)')
      .order('created_at', { ascending: false });
    if (error) console.error('Error loading transactions:', error);
    else {
      const enriched = (data || []).map((t: any) => ({
        ...t,
        order_total: t.orders?.total_amount ?? null,
        order_number: t.orders?.order_number ?? null,
        orders: undefined,
      }));
      setTransactions(enriched);
    }
    setLoading(false);
  };

  useEffect(() => { loadTransactions(); }, []);

  const filteredTransactions = transactions.filter(txn => {
    const matchesSearch = search === '' ||
      txn.razorpay_payment_id?.toLowerCase().includes(search.toLowerCase()) ||
      txn.order_id?.toLowerCase().includes(search.toLowerCase()) ||
      txn.description?.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === 'all' || txn.type === typeFilter;
    const matchesStatus = statusFilter === 'all' || txn.status === statusFilter;

    let matchesDateRange = true;
    if (startDate || endDate) {
      const txnDate = new Date(txn.created_at);
      if (startDate && endDate) {
        matchesDateRange = isWithinInterval(txnDate, { start: startOfDay(startDate), end: endOfDay(endDate) });
      } else if (startDate) {
        matchesDateRange = txnDate >= startOfDay(startDate);
      } else if (endDate) {
        matchesDateRange = txnDate <= endOfDay(endDate);
      }
    }
    return matchesSearch && matchesType && matchesStatus && matchesDateRange;
  });

  const totalRevenue = filteredTransactions.filter(t => t.status === 'completed' && t.type !== 'refund').reduce((sum, t) => sum + Number(t.amount), 0);
  const totalRefunds = filteredTransactions.filter(t => t.type === 'refund' && t.status === 'completed').reduce((sum, t) => sum + Number(t.amount), 0);
  const pendingCOD = filteredTransactions.filter(t => t.type === 'cod_balance' && t.status === 'pending').reduce((sum, t) => sum + Number(t.amount), 0);
  const expectedTotal = totalRevenue - totalRefunds + pendingCOD;
  const totalCount = filteredTransactions.length;

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'payment': return <ArrowDownLeft className="h-3.5 w-3.5" />;
      case 'refund': return <ArrowUpRight className="h-3.5 w-3.5" />;
      case 'cod_advance': return <CreditCard className="h-3.5 w-3.5" />;
      case 'cod_balance': return <Wallet className="h-3.5 w-3.5" />;
      default: return null;
    }
  };

  const getTypeBadge = (type: string) => {
    const configs: Record<string, string> = {
      payment: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200',
      refund: 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-200',
      cod_advance: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-200',
      cod_balance: 'bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-200',
    };
    const label = type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
    return (
      <Badge className={`text-xs border gap-1 ${configs[type] || 'bg-muted text-muted-foreground'}`}>
        {getTypeIcon(type)}
        {label}
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const configs: Record<string, string> = {
      completed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200',
      pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200',
      failed: 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-200',
    };
    return (
      <Badge className={`text-xs border ${configs[status] || 'bg-muted text-muted-foreground'}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const clearDateFilters = () => { setStartDate(undefined); setEndDate(undefined); };

  const exportCSV = async () => {
    const headers = ['Date', 'Type', 'Amount', 'Currency', 'Status', 'Payment Method', 'Payment ID', 'Order ID', 'Description'];
    const rows = filteredTransactions.map(t => [
      format(new Date(t.created_at), 'yyyy-MM-dd HH:mm'), t.type, t.amount, t.currency, t.status,
      t.payment_method || '', t.razorpay_payment_id || '', t.order_id || '', t.description || '',
    ]);
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    let filename = 'transactions';
    if (startDate) filename += `-from-${format(startDate, 'yyyy-MM-dd')}`;
    if (endDate) filename += `-to-${format(endDate, 'yyyy-MM-dd')}`;
    if (!startDate && !endDate) filename += `-${format(new Date(), 'yyyy-MM-dd')}`;
    filename += '.csv';
    const { nativeDownload } = await import('@/lib/nativeDownload');
    await nativeDownload(blob, filename);
  };

  const renderMobileView = () => (
    <div className="space-y-2">
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : filteredTransactions.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <IndianRupee className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No transactions found</p>
          </CardContent>
        </Card>
      ) : (
        filteredTransactions.map(txn => (
          <Card key={txn.id}>
            <CardContent className="p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {getTypeBadge(txn.type)}
                  {getStatusBadge(txn.status)}
                </div>
                <p className={cn("text-base font-bold tabular-nums", txn.type === 'refund' ? 'text-red-600' : 'text-emerald-600')}>
                  {txn.type === 'refund' ? '-' : '+'}₹{Number(txn.amount).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-muted-foreground">{format(new Date(txn.created_at), 'dd MMM, hh:mm a')}</p>
                {txn.order_number && (
                  <Badge variant="outline" className="text-[10px] font-mono">{txn.order_number}</Badge>
                )}
              </div>
              {txn.order_total != null && (
                <p className="text-[10px] text-muted-foreground mt-1">Order Total: ₹{Number(txn.order_total).toLocaleString('en-IN')}</p>
              )}
              {txn.description && <p className="text-xs text-muted-foreground mt-1 truncate">{txn.description}</p>}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );

  const renderDesktopView = () => (
    <div className="border rounded-lg">
      <ScrollArea className="w-full">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Order Total</TableHead>
              {/* <TableHead>Status</TableHead> */}
              <TableHead>Order ID</TableHead>
              <TableHead>Payment ID</TableHead>
              {/* <TableHead>Description</TableHead> */}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : filteredTransactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                  <IndianRupee className="h-10 w-10 mx-auto mb-3 opacity-40" />
                  <p className="font-medium">No transactions found</p>
                </TableCell>
              </TableRow>
            ) : (
              filteredTransactions.map(txn => (
                <TableRow key={txn.id}>
                  <TableCell className="text-sm">{format(new Date(txn.created_at), 'dd MMM yyyy, hh:mm a')}</TableCell>
                  <TableCell>{getTypeBadge(txn.type)}</TableCell>
                  <TableCell className="text-right font-bold tabular-nums">
                    <span className={txn.type === 'refund' ? 'text-red-600' : 'text-emerald-600'}>
                      {txn.type === 'refund' ? '-' : '+'}₹{Number(txn.amount).toLocaleString('en-IN')}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground tabular-nums">
                    {txn.order_total != null ? `₹${Number(txn.order_total).toLocaleString('en-IN')}` : '—'}
                  </TableCell>
                  {/* <TableCell>{getStatusBadge(txn.status)}</TableCell> */}
                  <TableCell className="text-xs font-mono">{txn.order_number || '—'}</TableCell>
                  <TableCell className="max-w-[150px] truncate text-xs text-muted-foreground font-mono">{txn.razorpay_payment_id || '—'}</TableCell>
                  {/* <TableCell className="max-w-[200px] truncate text-xs">{txn.description || '—'}</TableCell> */}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );

  return (
    <AdminLayout>
      <div className="space-y-4 md:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-xl md:text-3xl font-bold">Transactions</h1>
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5 w-full sm:w-auto">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
          <Card>
            <CardContent className="p-3 md:p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                <TrendingUp className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-[10px] md:text-xs text-muted-foreground">Revenue</p>
                <p className="text-sm md:text-xl font-bold text-emerald-600">₹{totalRevenue.toLocaleString('en-IN')}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 md:p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                <TrendingDown className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-[10px] md:text-xs text-muted-foreground">Refunds</p>
                <p className="text-sm md:text-xl font-bold text-red-600">₹{totalRefunds.toLocaleString('en-IN')}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 md:p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0">
                <Wallet className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-[10px] md:text-xs text-muted-foreground">Pending COD</p>
                <p className="text-sm md:text-xl font-bold text-amber-600">₹{pendingCOD.toLocaleString('en-IN')}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 md:p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                <CreditCard className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-[10px] md:text-xs text-muted-foreground">Expected Total</p>
                <p className="text-sm md:text-xl font-bold text-blue-600">₹{expectedTotal.toLocaleString('en-IN')}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row flex-wrap gap-2 md:gap-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search payment ID, order..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              {TRANSACTION_TYPES.map(type => (
                <SelectItem key={type} value={type}>
                  {type === 'all' ? 'All Types' : type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              {TRANSACTION_STATUSES.map(status => (
                <SelectItem key={status} value={status}>
                  {status === 'all' ? 'All Statuses' : status.charAt(0).toUpperCase() + status.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Date pickers - always available */}
          <div className="flex gap-2 w-full sm:w-auto">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className={cn("flex-1 sm:flex-none sm:w-[140px] justify-start text-left text-xs", !startDate && "text-muted-foreground")}>
                  <CalendarIcon className="mr-1.5 h-3.5 w-3.5" />
                  {startDate ? format(startDate, "dd MMM") : "From"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={startDate} onSelect={setStartDate} initialFocus className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className={cn("flex-1 sm:flex-none sm:w-[140px] justify-start text-left text-xs", !endDate && "text-muted-foreground")}>
                  <CalendarIcon className="mr-1.5 h-3.5 w-3.5" />
                  {endDate ? format(endDate, "dd MMM") : "To"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={endDate} onSelect={setEndDate} initialFocus className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>
            {(startDate || endDate) && (
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={clearDateFilters}>
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {isMobile ? renderMobileView() : renderDesktopView()}

        <p className="text-xs md:text-sm text-muted-foreground text-center">
          Showing {filteredTransactions.length} of {transactions.length} transactions
        </p>
      </div>
    </AdminLayout>
  );
};

export default Transactions;
