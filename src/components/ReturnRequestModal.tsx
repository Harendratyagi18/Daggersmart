import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface ReturnRequestModalProps {
  open: boolean;
  onClose: () => void;
  orderItemId: string;
  productName: string;
  orderId: string;
  onSuccess: () => void;
}

const returnReasons = [
  'Wrong size',
  'Damaged product',
  'Wrong item received',
  'Product not as described',
  'Quality not satisfactory',
  'Other',
];

export const ReturnRequestModal = ({ open, onClose, orderItemId, productName, orderId, onSuccess }: ReturnRequestModalProps) => {
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const handleSubmit = async () => {
    if (!user || !reason) return;

    setLoading(true);
    const { error } = await supabase.from('return_requests').insert({
      user_id: user.id,
      order_id: orderId,
      order_item_id: orderItemId,
      reason,
      description: description || null,
    });

    if (error) {
      toast.error('Failed to submit return request');
    } else {
      toast.success('Return request submitted successfully!');
      onSuccess();
      onClose();
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request Return for {productName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label className="mb-3 block">Reason for return</Label>
            <RadioGroup value={reason} onValueChange={setReason}>
              {returnReasons.map((r) => (
                <div key={r} className="flex items-center space-x-2">
                  <RadioGroupItem value={r} id={r} />
                  <Label htmlFor={r} className="font-normal cursor-pointer">{r}</Label>
                </div>
              ))}
            </RadioGroup>
          </div>
          <div>
            <Label htmlFor="description">Additional details (optional)</Label>
            <Textarea
              id="description"
              placeholder="Please provide any additional details about the issue"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="mt-2"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={loading || !reason}>
              {loading ? 'Submitting...' : 'Submit Request'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
