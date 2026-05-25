import { useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Loader2, Package, Truck, CheckCircle, Clock, MapPin } from 'lucide-react';
import { useBlitzTracking } from '@/hooks/useBlitz';
import { ScrollArea } from '@/components/ui/scroll-area';

interface TrackingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  awbCode?: string;
  shipmentId?: string;
  orderNumber?: string;
}

const statusConfig: Record<string, { color: string; icon: React.ReactNode }> = {
  'Delivered': { color: 'bg-green-500', icon: <CheckCircle className="h-4 w-4" /> },
  'In Transit': { color: 'bg-blue-500', icon: <Truck className="h-4 w-4" /> },
  'Out for Delivery': { color: 'bg-orange-500', icon: <Truck className="h-4 w-4" /> },
  'Picked Up': { color: 'bg-purple-500', icon: <Package className="h-4 w-4" /> },
  'Pending': { color: 'bg-yellow-500', icon: <Clock className="h-4 w-4" /> },
  'default': { color: 'bg-muted', icon: <Package className="h-4 w-4" /> },
};

export function TrackingModal({ 
  open, 
  onOpenChange, 
  awbCode, 
  shipmentId,
  orderNumber 
}: TrackingModalProps) {
  const { trackShipment, isTracking, tracking, error, reset } = useBlitzTracking();

  useEffect(() => {
    if (open && (awbCode || orderNumber)) {
      trackShipment({ awbCode, orderNumber });
    }
    if (!open) {
      reset();
    }
  }, [open, awbCode, orderNumber, trackShipment, reset]);

  const getStatusConfig = (status: string) => {
    const normalizedStatus = Object.keys(statusConfig).find(
      key => status.toLowerCase().includes(key.toLowerCase())
    );
    return statusConfig[normalizedStatus || 'default'];
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Track Shipment {orderNumber && `- ${orderNumber}`}
          </DialogTitle>
        </DialogHeader>

        {isTracking ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Loading tracking info...</span>
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <p className="text-destructive">{error}</p>
            <p className="text-sm text-muted-foreground mt-2">
              Unable to fetch tracking information
            </p>
          </div>
        ) : tracking ? (
          <div className="space-y-6">
            {/* Status Header */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Current Status</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge 
                      className={`${getStatusConfig(tracking.current_status).color} text-white`}
                    >
                      {getStatusConfig(tracking.current_status).icon}
                      <span className="ml-1">{tracking.current_status}</span>
                    </Badge>
                  </div>
                </div>
                {tracking.etd && (
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Expected Delivery</p>
                    <p className="font-medium">{tracking.etd}</p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
                <div>
                  <p className="text-xs text-muted-foreground">AWB Number</p>
                  <p className="font-mono text-sm">{tracking.awb_code || awbCode || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Courier</p>
                  <p className="text-sm">{tracking.courier_name || 'N/A'}</p>
                </div>
              </div>
            </div>

            {/* Timeline */}
            {tracking.activities && tracking.activities.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-3">Tracking Timeline</h4>
                <ScrollArea className="h-[250px] pr-4">
                  <div className="relative">
                    {/* Timeline line */}
                    <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-border" />
                    
                    <div className="space-y-4">
                      {tracking.activities.map((activity, index) => (
                        <div key={index} className="relative pl-6">
                          {/* Timeline dot */}
                          <div 
                            className={`absolute left-0 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-background ${
                              index === 0 ? 'bg-primary' : 'bg-muted-foreground/30'
                            }`} 
                          />
                          
                          <div className="bg-card border rounded-lg p-3">
                            <p className="text-sm font-medium">{activity.activity}</p>
                            <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                              <span>{activity.date}</span>
                              {activity.location && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3" />
                                  {activity.location}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            No tracking information available
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}