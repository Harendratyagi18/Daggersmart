import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
// import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { TableRowSkeleton } from '@/components/skeletons/TableSkeleton';
import { supabase } from '@/integrations/supabase/client';
import { useIsMobile } from '@/hooks/use-mobile';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Check, X, Eye, Download } from 'lucide-react';

interface ReturnRequest {
  id: string;
  order_id: string;
  order_item_id: string;
  user_id: string;
  reason: string;
  description: string | null;
  status: string;
  created_at: string;
  order_number?: string;
  product_name?: string;
}

// const RETURN_STATUSES = ['all', 'pending', 'approved', 'rejected', 'processed'];

const ReturnRequests = () => {
  const isMobile = useIsMobile();
  const [requests, setRequests] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedRequest, setSelectedRequest] = useState<ReturnRequest | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [updating, setUpdating] = useState(false);

  const loadRequests = async () => {
    setLoading(true);

    const { data: returnData, error } = await supabase
      .from('return_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading return requests:', error);
      setLoading(false);
      return;
    }

    // Fetch related order and item info
    const enrichedRequests = await Promise.all(
      (returnData || []).map(async (request) => {
        const { data: orderData } = await supabase
          .from('orders')
          .select('order_number')
          .eq('id', request.order_id)
          .single();

        const { data: itemData } = await supabase
          .from('order_items')
          .select('product_name')
          .eq('id', request.order_item_id)
          .single();

        return {
          ...request,
          order_number: orderData?.order_number || 'N/A',
          product_name: itemData?.product_name || 'N/A',
        };
      })
    );

    setRequests(enrichedRequests);
    setLoading(false);
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const filteredRequests = requests.filter(request => {
    return statusFilter === 'all' || request.status === statusFilter;
  });

  // const getStatusColor = (status: string) => {
  //   switch (status) {
  //     case 'pending': return 'bg-yellow-500/20 text-yellow-700';
  //     case 'approved': return 'bg-green-500/20 text-green-700';
  //     case 'rejected': return 'bg-red-500/20 text-red-700';
  //     case 'processed': return 'bg-blue-500/20 text-blue-700';
  //     default: return 'bg-muted text-muted-foreground';
  //   }
  // };

  const updateRequestStatus = async (requestId: string, newStatus: string) => {
    setUpdating(true);

    const { error } = await supabase
      .from('return_requests')
      .update({ status: newStatus })
      .eq('id', requestId);

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to update return request',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Success',
        description: `Return request ${newStatus}`,
      });
      loadRequests();
      setModalOpen(false);
    }

    setUpdating(false);
  };

  const handleExportCSV = async () => {
    const headers = ['Order #', 'Product', 'Reason', 'Description', 'Status', 'Date'];
    const rows = filteredRequests.map(r => [
      r.order_number || '', r.product_name || '', r.reason, r.description || '', r.status,
      format(new Date(r.created_at), 'yyyy-MM-dd'),
    ]);
    const csv = [headers, ...rows].map(row => row.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const { nativeDownload } = await import('@/lib/nativeDownload');
    await nativeDownload(blob, `return-requests-${format(new Date(), 'yyyy-MM-dd')}.csv`);
  };

  // Mobile card view
  const renderMobileView = () => (
    <div className="space-y-3">
      {loading ? (
        Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4 space-y-2">
              <div className="h-4 bg-muted rounded w-1/3" />
              <div className="h-4 bg-muted rounded w-1/2" />
              <div className="h-4 bg-muted rounded w-1/4" />
            </CardContent>
          </Card>
        ))
      ) : filteredRequests.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            No return requests found
          </CardContent>
        </Card>
      ) : (
        filteredRequests.map((request) => (
          <Card key={request.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 flex-1 min-w-0">
                  {/* <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm">{request.order_number}</span>
                    <Badge className={getStatusColor(request.status)}>{request.status}</Badge>
                  </div> */}
                  <p className="text-sm truncate">{request.product_name}</p>
                  <p className="text-sm text-muted-foreground">{request.reason}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(request.created_at), 'PP')}
                  </p>
                </div>
                <Button variant="ghost" size="sm"
                  onClick={() => {
                    setSelectedRequest(request);
                    setModalOpen(true);
                  }}
                >
                  <Eye className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );

  // Desktop table view
  const renderDesktopView = () => (
    <div className="border rounded-lg">
      <ScrollArea className="w-full">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order #</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Date</TableHead>
              {/* <TableHead>Status</TableHead> */}
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} columns={6} />)
            ) : filteredRequests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No return requests found
                </TableCell>
              </TableRow>
            ) : (
              filteredRequests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-medium">{request.order_number}</TableCell>
                  <TableCell>{request.product_name}</TableCell>
                  <TableCell>{request.reason}</TableCell>
                  <TableCell>{format(new Date(request.created_at), 'PP')}</TableCell>
                  {/* <TableCell>
                    <Badge className={getStatusColor(request.status)}>{request.status}</Badge>
                  </TableCell> */}
                  <TableCell>
                    <Button variant="ghost" size="sm"
                      onClick={() => {
                        setSelectedRequest(request);
                        setModalOpen(true);
                      }} >
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>
                  </TableCell>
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
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Return Requests</h1>
          <div className="flex gap-2 flex-col sm:flex-row">
            {/* <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {RETURN_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status === 'all' ? 'All Statuses' : status.charAt(0).toUpperCase() + status.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select> */}
            <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={filteredRequests.length === 0} className="gap-1.5">
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        </div>

        {isMobile ? renderMobileView() : renderDesktopView()}

        <p className="text-sm text-muted-foreground">
          Showing {filteredRequests.length} of {requests.length} requests
        </p>

        {/* Detail Modal */}
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Return Request Details</DialogTitle>
            </DialogHeader>

            {selectedRequest && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Order:</span>
                    <p className="font-medium">{selectedRequest.order_number}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Product:</span>
                    <p className="font-medium">{selectedRequest.product_name}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Reason:</span>
                    <p className="font-medium">{selectedRequest.reason}</p>
                  </div>
                  {/* <div>
                    <span className="text-muted-foreground">Status:</span>
                    <Badge className={getStatusColor(selectedRequest.status)}>
                      {selectedRequest.status}
                    </Badge>
                  </div> */}
                  <div>
                    <span className="text-muted-foreground">Date:</span>
                    <p className="font-medium">{format(new Date(selectedRequest.created_at), 'PPp')}</p>
                  </div>
                </div>

                {selectedRequest.description && (
                  <div>
                    <span className="text-sm text-muted-foreground">Description:</span>
                    <p className="mt-1 text-sm bg-muted p-3 rounded-lg">{selectedRequest.description}</p>
                  </div>
                )}

                {selectedRequest.status === 'pending' && (
                  <DialogFooter className="gap-2">
                    <Button variant="outline" disabled={updating} className="text-destructive"
                      onClick={() => updateRequestStatus(selectedRequest.id, 'rejected')} >
                      <X className="h-4 w-4 mr-1" />Reject
                    </Button>

                    <Button onClick={() => updateRequestStatus(selectedRequest.id, 'approved')}
                      disabled={updating} >
                      <Check className="h-4 w-4 mr-1" />Approve
                    </Button>
                  </DialogFooter>
                )}

                {selectedRequest.status === 'approved' && (
                  <DialogFooter>
                    <Button onClick={() => updateRequestStatus(selectedRequest.id, 'processed')}
                      disabled={updating} >Mark as Processed
                    </Button>
                  </DialogFooter>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default ReturnRequests;
