import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Save, Plus, Pencil, Trash2, Warehouse, Star } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

interface ShippingSettingsData {
  id?: string;
  seller_name: string;
  seller_address: string;
  seller_city: string;
  seller_state: string;
  seller_pincode: string;
  seller_phone: string;
  warehouse_name: string;
  default_email: string;
  default_landmark: string;
  default_alternative_mobile: string;
  default_length: number;
  default_breadth: number;
  default_height: number;
  default_weight: number;
  fragile_default: boolean;
}

interface WarehouseData {
  id?: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  contact_person: string;
  is_default: boolean;
  is_active: boolean;
}

const emptyWarehouse: WarehouseData = {
  name: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  phone: '',
  contact_person: '',
  is_default: false,
  is_active: true,
};

const defaults: ShippingSettingsData = {
  seller_name: 'PetStore',
  seller_address: '',
  seller_city: '',
  seller_state: '',
  seller_pincode: '',
  seller_phone: '',
  warehouse_name: 'Primary',
  default_email: '',
  default_landmark: 'Near Main Road',
  default_alternative_mobile: '',
  default_length: 20,
  default_breadth: 15,
  default_height: 10,
  default_weight: 0.5,
  fragile_default: false,
};

const ShippingSettings = () => {
  const [settings, setSettings] = useState<ShippingSettingsData>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  // Warehouses state
  const [warehouses, setWarehouses] = useState<(WarehouseData & { id: string })[]>([]);
  const [warehouseModalOpen, setWarehouseModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<WarehouseData>(emptyWarehouse);
  const [savingWarehouse, setSavingWarehouse] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    const [settingsRes, warehousesRes] = await Promise.all([
      supabase.from('shipping_settings').select('*').limit(1).maybeSingle(),
      supabase.from('warehouses' as any).select('*').order('is_default', { ascending: false }).order('name'),
    ]);
    if (!settingsRes.error && settingsRes.data) {
      setSettings(settingsRes.data as any);
    }
    if (!warehousesRes.error && warehousesRes.data) {
      setWarehouses(warehousesRes.data as any);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    const { id, ...rest } = settings;
    const payload = { ...rest, ...(id ? { id } : {}) };

    const { error } = await supabase
      .from('shipping_settings')
      .upsert(payload as any, { onConflict: 'id' });

    setSaving(false);
    if (error) {
      toast({ title: 'Error saving settings', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Settings saved successfully' });
    }
  };

  const update = (key: keyof ShippingSettingsData, value: any) =>
    setSettings((prev) => ({ ...prev, [key]: value }));

  // Warehouse CRUD
  const openAddWarehouse = () => {
    setEditingWarehouse(emptyWarehouse);
    setWarehouseModalOpen(true);
  };

  const openEditWarehouse = (wh: WarehouseData & { id: string }) => {
    setEditingWarehouse(wh);
    setWarehouseModalOpen(true);
  };

  const handleSaveWarehouse = async () => {
    if (!editingWarehouse.name.trim()) {
      toast({ title: 'Warehouse name is required', variant: 'destructive' });
      return;
    }
    setSavingWarehouse(true);

    // If marking as default, unset others first
    if (editingWarehouse.is_default) {
      await supabase.from('warehouses' as any).update({ is_default: false } as any).neq('id', editingWarehouse.id || '');
    }

    const { id, ...rest } = editingWarehouse;
    let error;
    if (id) {
      ({ error } = await supabase.from('warehouses' as any).update(rest as any).eq('id', id));
    } else {
      ({ error } = await supabase.from('warehouses' as any).insert(rest as any));
    }

    setSavingWarehouse(false);
    setWarehouseModalOpen(false);
    if (error) {
      toast({ title: 'Error saving warehouse', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: id ? 'Warehouse updated' : 'Warehouse added' });
      loadAll();
    }
  };

  const handleDeleteWarehouse = async (id: string) => {
    const { error } = await supabase.from('warehouses' as any).delete().eq('id', id);
    if (error) {
      toast({ title: 'Error deleting warehouse', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Warehouse deleted' });
      loadAll();
    }
  };

  const updateWh = (key: keyof WarehouseData, value: any) =>
    setEditingWarehouse((prev) => ({ ...prev, [key]: value }));

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-3xl">
        <h1 className="text-2xl font-bold text-foreground">Shipping Settings</h1>

        {/* Warehouses Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Warehouse className="h-5 w-5" /> Warehouses
                </CardTitle>
                <CardDescription>Manage pickup locations for BlitzShipz orders</CardDescription>
              </div>
              <Button size="sm" onClick={openAddWarehouse} className="gap-1.5">
                <Plus className="h-4 w-4" /> Add Warehouse
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {warehouses.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No warehouses yet. Add one to get started.</p>
            )}
            {warehouses.map((wh) => (
              <div
                key={wh.id}
                className="flex items-start justify-between gap-4 p-4 rounded-lg border bg-card"
              >
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium truncate">{wh.name}</p>
                    {wh.is_default && (
                      <Badge variant="secondary" className="gap-1 text-xs">
                        <Star className="h-3 w-3" /> Default
                      </Badge>
                    )}
                    {!wh.is_active && <Badge variant="outline" className="text-xs">Inactive</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {[wh.address, wh.city, wh.state, wh.pincode].filter(Boolean).join(', ') || 'No address set'}
                  </p>
                  {wh.phone && <p className="text-xs text-muted-foreground">📞 {wh.phone}</p>}
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="icon" onClick={() => openEditWarehouse(wh)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteWarehouse(wh.id)}
                    disabled={wh.is_default}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Seller Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Seller & Default Warehouse Info</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Seller Name</Label>
              <Input value={settings.seller_name} onChange={(e) => update('seller_name', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Warehouse Name (BlitzShipz)</Label>
              <Input value={settings.warehouse_name} onChange={(e) => update('warehouse_name', e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Seller Address</Label>
              <Input value={settings.seller_address} onChange={(e) => update('seller_address', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>City</Label>
              <Input value={settings.seller_city} onChange={(e) => update('seller_city', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>State</Label>
              <Input value={settings.seller_state} onChange={(e) => update('seller_state', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Pincode</Label>
              <Input value={settings.seller_pincode} onChange={(e) => update('seller_pincode', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={settings.seller_phone} onChange={(e) => update('seller_phone', e.target.value)} />
            </div>
          </CardContent>
        </Card>

        {/* Default Drop Fields */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Default Drop Fields</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Fallback Email</Label>
              <Input type="email" value={settings.default_email} onChange={(e) => update('default_email', e.target.value)} placeholder="noreply@example.com" />
            </div>
            <div className="space-y-1.5">
              <Label>Default Landmark</Label>
              <Input value={settings.default_landmark} onChange={(e) => update('default_landmark', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Default Alternative Mobile</Label>
              <Input value={settings.default_alternative_mobile} onChange={(e) => update('default_alternative_mobile', e.target.value)} />
            </div>
          </CardContent>
        </Card>

        {/* Default Package Dimensions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Default Package Dimensions</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Length (cm)</Label>
              <Input type="number" value={settings.default_length} onChange={(e) => update('default_length', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="space-y-1.5">
              <Label>Breadth (cm)</Label>
              <Input type="number" value={settings.default_breadth} onChange={(e) => update('default_breadth', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="space-y-1.5">
              <Label>Height (cm)</Label>
              <Input type="number" value={settings.default_height} onChange={(e) => update('default_height', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="space-y-1.5">
              <Label>Weight (kg)</Label>
              <Input type="number" step="0.1" value={settings.default_weight} onChange={(e) => update('default_weight', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="flex items-center gap-3 sm:col-span-2">
              <Switch checked={settings.fragile_default} onCheckedChange={(v) => update('fragile_default', v)} />
              <Label>Mark packages as fragile by default</Label>
            </div>
          </CardContent>
        </Card>

        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Settings
        </Button>
      </div>

      {/* Warehouse Add/Edit Modal */}
      <Dialog open={warehouseModalOpen} onOpenChange={setWarehouseModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingWarehouse.id ? 'Edit Warehouse' : 'Add Warehouse'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2 py-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Warehouse Name *</Label>
              <Input value={editingWarehouse.name} onChange={(e) => updateWh('name', e.target.value)} placeholder="e.g. Mumbai Hub" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Address</Label>
              <Input value={editingWarehouse.address} onChange={(e) => updateWh('address', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>City</Label>
              <Input value={editingWarehouse.city} onChange={(e) => updateWh('city', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>State</Label>
              <Input value={editingWarehouse.state} onChange={(e) => updateWh('state', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Pincode</Label>
              <Input value={editingWarehouse.pincode} onChange={(e) => updateWh('pincode', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={editingWarehouse.phone} onChange={(e) => updateWh('phone', e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Contact Person</Label>
              <Input value={editingWarehouse.contact_person} onChange={(e) => updateWh('contact_person', e.target.value)} />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={editingWarehouse.is_default} onCheckedChange={(v) => updateWh('is_default', v)} />
              <Label>Default warehouse</Label>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={editingWarehouse.is_active} onCheckedChange={(v) => updateWh('is_active', v)} />
              <Label>Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWarehouseModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveWarehouse} disabled={savingWarehouse} className="gap-1.5">
              {savingWarehouse && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingWarehouse.id ? 'Update' : 'Add'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default ShippingSettings;