import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { MultiImageUpload } from './MultiImageUpload';
import { useProductVariants, useCreateVariant, useUpdateVariant, useDeleteVariant, ProductVariant } from '@/hooks/useVariants';
import { useAllProducts } from '@/hooks/useProducts';
import { ChevronDown, ChevronUp, Plus, Trash2, Loader2, Package, Link2, Search } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';

interface VariantFormSectionProps {
  productId: number | undefined;
}

interface VariantFormData {
  sku: string;
  name: string;
  price: number;
  original_price: number | null;
  stock_quantity: number;
  low_stock_threshold: number;
  image_urls: string[];
  attributes: Record<string, string>;
  is_active: boolean;
}

const emptyVariant: VariantFormData = {
  sku: '',
  name: '',
  price: 0,
  original_price: null,
  stock_quantity: 0,
  low_stock_threshold: 5,
  image_urls: [],
  attributes: {},
  is_active: true,
};

export const VariantFormSection = ({ productId }: VariantFormSectionProps) => {
  const { data: variants = [], isLoading } = useProductVariants(productId);
  const createVariant = useCreateVariant();
  const updateVariant = useUpdateVariant();
  const deleteVariant = useDeleteVariant();
  const { data: allProducts = [] } = useAllProducts();

  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState<VariantFormData>(emptyVariant);
  const [attrKey, setAttrKey] = useState('');
  const [attrValue, setAttrValue] = useState('');
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');

  if (!productId) {
    return (
      <div className="border rounded-lg p-4 bg-muted/50">
        <p className="text-sm text-muted-foreground">Save the product first, then add variants.</p>
      </div>
    );
  }

  // Filter out the current product from the search list
  const searchableProducts = allProducts.filter(
    (p) => p.id !== productId && p.name.toLowerCase().includes(productSearch.toLowerCase())
  );

  const handleLinkProduct = (product: typeof allProducts[0]) => {
    setFormData({
      sku: `PROD-${product.id}`,
      name: product.name,
      price: product.price,
      original_price: product.original_price,
      stock_quantity: product.stock_quantity,
      low_stock_threshold: product.low_stock_threshold,
      image_urls: product.image_urls || [],
      attributes: { source_product_id: product.id.toString() },
      is_active: true,
    });
    setShowAddForm(true);
    setProductSearchOpen(false);
    setProductSearch('');
  };

  const handleEdit = (variant: ProductVariant) => {
    setEditingId(variant.id);
    setFormData({
      sku: variant.sku,
      name: variant.name,
      price: variant.price,
      original_price: variant.original_price,
      stock_quantity: variant.stock_quantity,
      low_stock_threshold: variant.low_stock_threshold,
      image_urls: variant.image_urls || [],
      attributes: (variant.attributes as Record<string, string>) || {},
      is_active: variant.is_active,
    });
    setShowAddForm(false);
  };

  const handleSave = async () => {
    if (!formData.sku || !formData.name) return;

    if (editingId) {
      await updateVariant.mutateAsync({ id: editingId, updates: formData });
      setEditingId(null);
    } else {
      await createVariant.mutateAsync({
        ...formData,
        product_id: productId,
        display_order: variants.length,
      });
      setShowAddForm(false);
    }
    setFormData(emptyVariant);
  };

  const handleDelete = async (id: string) => {
    await deleteVariant.mutateAsync({ id, productId });
    if (editingId === id) {
      setEditingId(null);
      setFormData(emptyVariant);
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setShowAddForm(false);
    setFormData(emptyVariant);
  };

  const addAttribute = () => {
    if (!attrKey.trim()) return;
    setFormData({ ...formData, attributes: { ...formData.attributes, [attrKey.trim()]: attrValue.trim() } });
    setAttrKey('');
    setAttrValue('');
  };

  const removeAttribute = (key: string) => {
    const { [key]: _, ...rest } = formData.attributes;
    setFormData({ ...formData, attributes: rest });
  };

  const isSaving = createVariant.isPending || updateVariant.isPending;

  const renderForm = () => (
    <div className="space-y-4 p-4 border rounded-lg bg-background">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Variant Name *</Label>
          <Input placeholder="e.g. Red / Large" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label>SKU *</Label>
          <Input placeholder="e.g. PROD-RED-L" value={formData.sku} onChange={e => setFormData({ ...formData, sku: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label>Price (₹)</Label>
          <Input type="number" step="0.01" value={formData.price} onChange={e => setFormData({ ...formData, price: Number(e.target.value) })} />
        </div>
        <div className="space-y-2">
          <Label>Original Price</Label>
          <Input type="number" step="0.01" placeholder="Optional" value={formData.original_price || ''} onChange={e => setFormData({ ...formData, original_price: e.target.value ? Number(e.target.value) : null })} />
        </div>
        <div className="space-y-2">
          <Label>Stock Quantity</Label>
          <Input type="number" value={formData.stock_quantity} onChange={e => setFormData({ ...formData, stock_quantity: Number(e.target.value) })} />
        </div>
        <div className="space-y-2">
          <Label>Low Stock Threshold</Label>
          <Input type="number" value={formData.low_stock_threshold} onChange={e => setFormData({ ...formData, low_stock_threshold: Number(e.target.value) })} />
        </div>
      </div>

      {/* Attributes */}
      <div className="space-y-2">
        <Label>Attributes</Label>
        <div className="flex flex-wrap gap-2 mb-2">
          {Object.entries(formData.attributes).map(([key, value]) => (
            <span key={key} className="inline-flex items-center gap-1 px-2 py-1 bg-muted rounded text-sm">
              <strong>{key}:</strong> {value}
              <button type="button" onClick={() => removeAttribute(key)} className="text-destructive hover:text-destructive/80">×</button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <Input placeholder="Key (e.g. color)" value={attrKey} onChange={e => setAttrKey(e.target.value)} className="flex-1" />
          <Input placeholder="Value (e.g. Red)" value={attrValue} onChange={e => setAttrValue(e.target.value)} className="flex-1" />
          <Button type="button" variant="outline" size="sm" onClick={addAttribute}>Add</Button>
        </div>
      </div>

      {/* Images */}
      <div className="space-y-2">
        <Label>Variant Images</Label>
        <MultiImageUpload value={formData.image_urls} onChange={urls => setFormData({ ...formData, image_urls: urls })} maxImages={6} />
      </div>

      {/* Active toggle */}
      <div className="flex items-center gap-2">
        <Switch checked={formData.is_active} onCheckedChange={v => setFormData({ ...formData, is_active: v })} />
        <Label>Active</Label>
      </div>

      <div className="flex gap-2">
        <Button type="button" onClick={handleSave} disabled={isSaving || !formData.sku || !formData.name}>
          {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {editingId ? 'Update Variant' : 'Add Variant'}
        </Button>
        <Button type="button" variant="outline" onClick={handleCancel}>Cancel</Button>
      </div>
    </div>
  );

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button type="button" variant="outline" className="w-full justify-between">
          <span className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Variants ({variants.length})
          </span>
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-3 mt-3">
        {isLoading ? (
          <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin" /></div>
        ) : (
          <>
            {/* Existing variants list */}
            {variants.map(v => (
              <Card key={v.id} className={`${!v.is_active ? 'opacity-60' : ''}`}>
                <CardContent className="p-3">
                  {editingId === v.id ? renderForm() : (
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{v.name}</p>
                        <p className="text-xs text-muted-foreground">SKU: {v.sku} · Stock: {v.stock_quantity} · ₹{v.price}</p>
                      </div>
                      <div className="flex gap-1">
                        <Button type="button" variant="ghost" size="sm" onClick={() => handleEdit(v)}>Edit</Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => handleDelete(v.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}

            {/* Add new variant form */}
            {showAddForm && !editingId ? renderForm() : null}

            {!showAddForm && !editingId && (
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => { setShowAddForm(true); setFormData(emptyVariant); }} className="flex-1">
                  <Plus className="h-4 w-4 mr-1" /> Add Variant
                </Button>
                <Popover open={productSearchOpen} onOpenChange={setProductSearchOpen}>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="outline" size="sm" className="flex-1">
                      <Link2 className="h-4 w-4 mr-1" /> Link from Product
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80 p-2" align="start">
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                          placeholder="Search products..."
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          className="pl-8 h-8 text-sm"
                        />
                      </div>
                      <ScrollArea className="h-[200px]">
                        {searchableProducts.length === 0 ? (
                          <p className="text-xs text-muted-foreground text-center py-4">No products found</p>
                        ) : (
                          <div className="space-y-1">
                            {searchableProducts.slice(0, 20).map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                className="w-full text-left px-2 py-1.5 rounded hover:bg-accent text-sm flex items-center gap-2"
                                onClick={() => handleLinkProduct(p)}
                              >
                                {p.image_url && (
                                  <img src={p.image_url} alt="" className="h-8 w-8 rounded object-cover shrink-0" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-medium text-xs">{p.name}</p>
                                  <p className="text-[10px] text-muted-foreground">₹{p.price} · Stock: {p.stock_quantity}</p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </ScrollArea>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            )}
          </>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
};
