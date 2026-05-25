import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { MultiImageUpload } from './MultiImageUpload';
import { VariantFormSection } from './VariantFormSection';
import { Product, ProductInsert, useCreateProduct, useUpdateProduct } from '@/hooks/useProducts';
import { Loader2 } from 'lucide-react';

const productSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  brand: z.string().min(1, 'Brand is required').max(100),
  price: z.coerce.number().positive('Price must be positive'),
  original_price: z.coerce.number().positive().nullable().optional(),
  category: z.enum(['Grooming', 'Apparel', 'Accessories']), //, Food, 'Healthcare']),
  pet_type: z.array(z.string()).min(1, 'Select at least one pet type'),
  unit: z.enum(['kg', 'g', 'ml', 'L', 'piece', 'pack', 'set', 'count']),
  stock_quantity: z.coerce.number().int().min(0),
  low_stock_threshold: z.coerce.number().int().min(0),
  description: z.string().max(1000).nullable().optional(),
  image_urls: z.array(z.string()).max(6, 'Maximum 6 images allowed').optional(),
  video_url: z.string().url().nullable().optional().or(z.literal('')),
  badge: z.string().max(50).nullable().optional(),
  badge_color: z.string().max(50).nullable().optional(),
  sizes: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  is_archived: z.boolean().optional(),
  weight: z.coerce.number().positive().nullable().optional(),
  length: z.coerce.number().positive().nullable().optional(),
  width: z.coerce.number().positive().nullable().optional(),
  height: z.coerce.number().positive().nullable().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

interface ProductFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | null;
}

const CATEGORIES = ['Grooming', 'Apparel', 'Accessories'] as const; //, 'Food', 'Healthcare'] as const;
const PET_TYPES = ['dog', 'cat'] as const;
const UNITS = ['kg', 'g', 'ml', 'L', 'piece', 'pack', 'set', 'count'] as const;
const COMMON_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const ProductFormModal = ({ open, onOpenChange, product }: ProductFormModalProps) => {
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const isEditing = !!product;
  
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      brand: '',
      price: 0,
      original_price: null,
      category: 'Grooming',
      pet_type: [],
      unit: 'piece',
      stock_quantity: 0,
      low_stock_threshold: 5,
      description: '',
      image_urls: [],
      video_url: '',
      badge: '',
      badge_color: 'bg-primary',
      sizes: [],
      tags: [],
      is_archived: false,
      weight: null,
      length: null,
      width: null,
      height: null,
    },
  });

  useEffect(() => {
    if (product) {
      form.reset({
        name: product.name,
        brand: product.brand,
        price: product.price,
        original_price: product.original_price,
        category: product.category as any,
        pet_type: product.pet_type,
        unit: product.unit as any,
        stock_quantity: product.stock_quantity,
        low_stock_threshold: product.low_stock_threshold,
        description: product.description || '',
        image_urls: product.image_urls?.length ? product.image_urls : (product.image_url ? [product.image_url] : []),
        video_url: product.video_url || '',
        badge: product.badge || '',
        badge_color: product.badge_color || 'bg-primary',
        sizes: product.sizes || [],
        tags: product.tags || [],
        is_archived: product.is_archived,
        weight: product.weight,
        length: product.length,
        width: product.width,
        height: product.height,
      });
    } else {
      form.reset({
        name: '',
        brand: '',
        price: 0,
        original_price: null,
        category: 'Grooming',
        pet_type: [],
        unit: 'piece',
        stock_quantity: 0,
        low_stock_threshold: 5,
        description: '',
        image_urls: [],
        video_url: '',
        badge: '',
        badge_color: 'bg-primary',
        sizes: [],
        tags: [],
        is_archived: false,
        weight: null,
        length: null,
        width: null,
        height: null,
      });
    }
  }, [product, form]);

  const onSubmit = async (values: ProductFormValues) => {
    const productData: ProductInsert = {
      name: values.name,
      brand: values.brand,
      price: values.price,
      original_price: values.original_price || null,
      category: values.category,
      pet_type: values.pet_type,
      unit: values.unit,
      image_url: values.image_urls?.[0] || null,
      image_urls: values.image_urls || [],
      video_url: values.video_url || null,
      stock_quantity: values.stock_quantity,
      low_stock_threshold: values.low_stock_threshold,
      description: values.description || null,
      badge: values.badge || null,
      badge_color: values.badge_color || null,
      sizes: values.sizes || [],
      tags: values.tags || [],
      is_archived: values.is_archived || false,
      is_featured: product?.is_featured || false,
      featured_order: product?.featured_order || 0,
      rating: product?.rating || 0,
      reviews: product?.reviews || 0,
      weight: values.weight || null,
      length: values.length || null,
      width: values.width || null,
      height: values.height || null,
    };

    try {
      if (isEditing && product) {
        await updateProduct.mutateAsync({ id: product.id, updates: productData });
      } else {
        await createProduct.mutateAsync(productData);
      }
      onOpenChange(false);
    } catch (error) {
      // Error handled by mutation
    }
  };

  const isLoading = createProduct.isPending || updateProduct.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto w-[95vw] md:w-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Product' : 'Add New Product'}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Image Upload */}
            <FormField
              control={form.control}
              name="image_urls"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Images (up to 6)</FormLabel>
                  <FormControl>
                    <MultiImageUpload value={field.value || []} onChange={field.onChange} maxImages={6} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Video URL */}
            <FormField
              control={form.control}
              name="video_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Video URL (optional)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="https://youtube.com/watch?v=... or direct video URL"
                      {...field}
                      value={field.value || ''}
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    YouTube, Vimeo, or direct video link. Video appears in 2nd position of carousel.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Product Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Premium Adult Dog Dress" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="brand"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brand</FormLabel>
                    <FormControl>
                      <Input placeholder="Royal Canin" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CATEGORIES.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Pet Types */}
            <FormField
              control={form.control}
              name="pet_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pet Type</FormLabel>
                  <div className="flex gap-4">
                    {PET_TYPES.map(pet => (
                      <label key={pet} className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={field.value?.includes(pet)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              field.onChange([...field.value, pet]);
                            } else {
                              field.onChange(field.value.filter((p: string) => p !== pet));
                            }
                          }}
                        />
                        <span className="capitalize">{pet}</span>
                      </label>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Pricing & Inventory */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (₹)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="original_price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Original Price</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.01" 
                        placeholder="Optional"
                        {...field} 
                        value={field.value || ''} 
                        onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {UNITS.map(unit => (
                          <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="stock_quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stock Quantity</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="low_stock_threshold"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Low Stock Alert Threshold</FormLabel>
                  <FormControl>
                    <Input type="number" className="w-32" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Shipping & Dimensions */}
            <div className="border rounded-lg p-4 space-y-4">
              <h4 className="font-medium text-sm text-muted-foreground">Shipping & Dimensions</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <FormField
                  control={form.control}
                  name="weight"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Weight (g)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="0"
                          {...field} 
                          value={field.value || ''} 
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="length"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Length (cm)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="0"
                          {...field} 
                          value={field.value || ''} 
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="width"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Width (cm)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="0"
                          {...field} 
                          value={field.value || ''} 
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="height"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Height (cm)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="0"
                          {...field} 
                          value={field.value || ''} 
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Sizes */}
            <FormField
              control={form.control}
              name="sizes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Available Sizes</FormLabel>
                  <div className="flex flex-wrap gap-2">
                    {COMMON_SIZES.map(size => (
                      <label key={size} className="flex items-center gap-1.5 cursor-pointer">
                        <Checkbox
                          checked={field.value?.includes(size)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              field.onChange([...(field.value || []), size]);
                            } else {
                              field.onChange(field.value?.filter((s: string) => s !== size) || []);
                            }
                          }}
                        />
                        <span>{size}</span>
                      </label>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Product description..."
                      rows={3}
                      {...field}
                      value={field.value || ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Badge */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="badge"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Badge Text</FormLabel>
                    <FormControl>
                      <Input placeholder="Best Seller, New, etc." {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="badge_color"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Badge Color</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || 'bg-primary'}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="bg-primary">Primary</SelectItem>
                        <SelectItem value="bg-secondary">Secondary</SelectItem>
                        <SelectItem value="bg-accent">Accent</SelectItem>
                        <SelectItem value="bg-green-500">Green</SelectItem>
                        <SelectItem value="bg-blue-500">Blue</SelectItem>
                        <SelectItem value="bg-yellow-500">Yellow</SelectItem>
                        <SelectItem value="bg-purple-500">Purple</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Tags */}
            <FormField
              control={form.control}
              name="tags"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tags (comma-separated)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="premium, organic, hypoallergenic"
                      value={field.value?.join(', ') || ''}
                      onChange={(e) => {
                        const tags = e.target.value.split(',').map(t => t.trim()).filter(Boolean);
                        field.onChange(tags);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Variants */}
            {isEditing && product && (
              <VariantFormSection productId={product.id} />
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditing ? 'Update Product' : 'Create Product'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
