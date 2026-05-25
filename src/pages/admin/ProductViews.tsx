import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useProductViewsAdmin, useProductViewStats, ProductViewWithProduct } from '@/hooks/useProductViews';
import { TableSkeleton } from '@/components/skeletons/TableSkeleton';
import { format } from 'date-fns';
import { Eye, Download, User, UserX, ChevronDown, ChevronRight } from 'lucide-react';
import { useState, useMemo } from 'react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';


interface GroupedViews {
  [date: string]: {
    [email: string]: ProductViewWithProduct[];
  };
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const AdminProductViews = () => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const { data: views = [], isLoading } = useProductViewsAdmin({ limit: 500, month: selectedMonth, year: selectedYear });
  const { data: stats } = useProductViewStats({ month: selectedMonth, year: selectedYear });
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});
  const [expandedEmails, setExpandedEmails] = useState<Record<string, boolean>>({});

  // Generate year options (current year and 2 previous)
  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = now.getFullYear(); y >= now.getFullYear() - 2; y--) years.push(y);
    return years;
  }, []);

  const groupedViews = useMemo(() => {
    const grouped: GroupedViews = {};
    views.forEach(view => {
      const date = format(new Date(view.viewed_at), 'yyyy-MM-dd');
      const email = view.user_email || 'Anonymous';
      if (!grouped[date]) grouped[date] = {};
      if (!grouped[date][email]) grouped[date][email] = [];
      grouped[date][email].push(view);
    });
    return grouped;
  }, [views]);

  const sortedDates = useMemo(() =>
    Object.keys(groupedViews).sort((a, b) => b.localeCompare(a)),
    [groupedViews]
  );

  const toggleDate = (date: string) => setExpandedDates(prev => ({ ...prev, [date]: !prev[date] }));
  const toggleEmail = (key: string) => setExpandedEmails(prev => ({ ...prev, [key]: !prev[key] }));

  const handleExport = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Product Views');
    ws.columns = [
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Time', key: 'time', width: 12 },
      { header: 'Product', key: 'product', width: 30 },
      // { header: 'Viewer Email', key: 'email', width: 25 },
      { header: 'Device', key: 'device', width: 12 },
      // { header: 'Referrer', key: 'referrer', width: 20 },
      { header: 'Session ID', key: 'session', width: 20 },
    ];
    views.forEach(view => {
      ws.addRow({
        date: format(new Date(view.viewed_at), 'yyyy-MM-dd'),
        time: format(new Date(view.viewed_at), 'HH:mm:ss'),
        product: view.product_name,
        // email: view.user_email || 'Anonymous',
        device: view.device_type || 'Unknown',
        // referrer: view.referrer || 'Direct',
        session: view.session_id,
      });
    });
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const filename = `product-views-${MONTHS[selectedMonth]}-${selectedYear}.xlsx`;
    const { nativeDownload } = await import('@/lib/nativeDownload');
    await nativeDownload(blob, filename);
  };

  return (
    <AdminLayout>
      <div className="space-y-4 md:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-bold">Product Views</h1>
            <p className="text-sm text-muted-foreground">Track customer product page visits</p>
          </div>
          <Button onClick={handleExport} disabled={views.length === 0} size="sm" className="w-full sm:w-auto">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>

        {/* Month/Year Filter */}
        <div className="flex gap-2">
          <Select value={String(selectedMonth)} onValueChange={v => setSelectedMonth(Number(v))}>
            <SelectTrigger className="w-full sm:w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {MONTHS.map((m, i) => (
                <SelectItem key={i} value={String(i)}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={String(selectedYear)} onValueChange={v => setSelectedYear(Number(v))}>
            <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {yearOptions.map(y => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-3 md:p-4">
              <CardTitle className="text-xs md:text-sm font-medium">Views Today</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="p-3 pt-0 md:p-4 md:pt-0">
              <div className="text-xl md:text-2xl font-bold">{stats?.viewsToday || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-3 md:p-4">
              <CardTitle className="text-xs md:text-sm font-medium">Month Total</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="p-3 pt-0 md:p-4 md:pt-0">
              <div className="text-xl md:text-2xl font-bold">{stats?.totalViews || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-3 md:p-4">
              <CardTitle className="text-xs md:text-sm font-medium">Unique Products</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="p-3 pt-0 md:p-4 md:pt-0">
              <div className="text-xl md:text-2xl font-bold">
                {Object.keys(stats?.viewsByProduct || {}).length}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="p-3 md:p-6">
            <CardTitle className="text-sm md:text-base">Views — {MONTHS[selectedMonth]} {selectedYear}</CardTitle>
          </CardHeader>
          <CardContent className="p-2 md:p-6 pt-0">
            {isLoading ? (
              <TableSkeleton columns={5} rows={10} />
            ) : views.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                No product views for this period.
              </div>
            ) : (
              <div className="space-y-1.5">
                {sortedDates.map(date => {
                  const dateViews = groupedViews[date];
                  const emails = Object.keys(dateViews).sort((a, b) => {
                    if (a === 'Anonymous') return 1;
                    if (b === 'Anonymous') return -1;
                    return a.localeCompare(b);
                  });
                  const totalDateViews = Object.values(dateViews).flat().length;
                  const isDateExpanded = expandedDates[date] ?? true;

                  return (
                    <Collapsible key={date} open={isDateExpanded} onOpenChange={() => toggleDate(date)}>
                      <CollapsibleTrigger asChild>
                        <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg cursor-pointer hover:bg-muted transition-colors">
                          {/* {isDateExpanded ? <ChevronDown className="h-3.5 w-3.5 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0" />} */}
                          <span className="font-semibold text-xs md:text-sm">
                            {format(new Date(date), 'EEE, MMM d')}
                          </span>
                          <Badge variant="secondary" className="ml-auto text-[10px] md:text-xs">
                            {totalDateViews} views
                          </Badge>
                        </div>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="ml-2 sm:ml-4 mt-1 space-y-1">
                          {emails.map(email => {
                            const emailViews = dateViews[email];
                            const emailKey = `${date}-${email}`;
                            const isEmailExpanded = expandedEmails[emailKey] ?? true;
                            // const isAnonymous = email === 'Anonymous';

                            return (
                              <Collapsible key={emailKey} open={isEmailExpanded} onOpenChange={() => toggleEmail(emailKey)}>
                                {/* <CollapsibleTrigger asChild>
                                  <div className="flex items-center gap-1.5 p-1.5 bg-background border rounded-md cursor-pointer hover:bg-muted/30 transition-colors">
                                    {isEmailExpanded ? <ChevronDown className="h-3 w-3 shrink-0" /> : <ChevronRight className="h-3 w-3 shrink-0" />}
                                    {isAnonymous ? <UserX className="h-3.5 w-3.5 text-muted-foreground shrink-0" /> : <User className="h-3.5 w-3.5 text-primary shrink-0" />}
                                    <span className={`${isAnonymous ? 'text-muted-foreground' : 'font-medium'} truncate text-xs`}>
                                      {email}
                                    </span>
                                    <Badge variant="outline" className="ml-auto text-[10px] shrink-0">
                                      {emailViews.length}
                                    </Badge>
                                  </div>
                                </CollapsibleTrigger> */}
                                <CollapsibleContent>
                                  <div className="ml-3 sm:ml-5 mt-0.5 space-y-0.5">
                                    {emailViews.map(view => (
                                      <div key={view.id} className="flex items-center justify-between p-1.5 text-xs border-l-2 border-muted pl-3 gap-2">
                                        <span className="font-medium line-clamp-1 flex-1 min-w-0">{view.product_name}</span>
                                        <span className="text-muted-foreground shrink-0">{format(new Date(view.viewed_at), 'h:mm a')}</span>
                                      </div>
                                    ))}
                                  </div>
                                </CollapsibleContent>
                              </Collapsible>
                            );
                          })}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminProductViews;
