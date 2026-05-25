import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Star, Plus, X, GripVertical, Search, ArrowUp, ArrowDown, ImageIcon, Layers } from "lucide-react";
import { useAllProducts, useUpdateProduct, Product } from "@/hooks/useProducts";
import { useProductVariants } from "@/hooks/useVariants";
import { useCurrency } from "@/contexts/CurrencyContext";
import { ResolvedImage } from "@/components/ResolvedImage";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";

const VariantCount = ({ productId }: { productId: number }) => {
  const { data: variants = [] } = useProductVariants(productId);
  if (variants.length === 0) return null;
  return variants.length;
  //   (
  //   <Badge variant="secondary" className="text-[10px] gap-0.5">
  //     <Layers className="h-2.5 w-2.5" />
  //     {variants.length} variants
  //   </Badge>
  // );
};

const FeaturedProducts = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const { data: allProducts = [], isLoading } = useAllProducts();
  const updateProduct = useUpdateProduct();
  const { formatPrice } = useCurrency();
  const isMobile = useIsMobile();

  const featuredProducts = allProducts
    .filter((p) => p.is_featured && !p.is_archived)
    .sort((a, b) => (a.featured_order || 0) - (b.featured_order || 0));

  const availableProducts = allProducts
    .filter((p) => !p.is_featured && !p.is_archived)
    .filter((p) =>
      searchQuery
        ? p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.brand.toLowerCase().includes(searchQuery.toLowerCase())
        : true,
    )
    .slice(0, 10);

  const handleAddToFeatured = async (product: Product) => {
    const maxOrder = Math.max(0, ...featuredProducts.map((p) => p.featured_order || 0));
    await updateProduct.mutateAsync({
      id: product.id,
      updates: { is_featured: true, featured_order: maxOrder + 1 },
    });
    toast.success(`${product.name} added to featured`);
  };

  const handleRemoveFromFeatured = async (product: Product) => {
    await updateProduct.mutateAsync({
      id: product.id,
      updates: { is_featured: false, featured_order: 0 },
    });
    toast.success(`${product.name} removed from featured`);
  };

  const handleMoveUp = async (product: Product, index: number) => {
    if (index === 0) return;
    const prevProduct = featuredProducts[index - 1];
    await Promise.all([
      updateProduct.mutateAsync({
        id: product.id,
        updates: { featured_order: prevProduct.featured_order || index - 1 },
      }),
      updateProduct.mutateAsync({ id: prevProduct.id, updates: { featured_order: product.featured_order || index } }),
    ]);
  };

  const handleMoveDown = async (product: Product, index: number) => {
    if (index === featuredProducts.length - 1) return;
    const nextProduct = featuredProducts[index + 1];
    await Promise.all([
      updateProduct.mutateAsync({
        id: product.id,
        updates: { featured_order: nextProduct.featured_order || index + 1 },
      }),
      updateProduct.mutateAsync({ id: nextProduct.id, updates: { featured_order: product.featured_order || index } }),
    ]);
  };

  const renderFeaturedMobile = () => (
    <div className="space-y-2">
      {featuredProducts.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Star className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No featured products yet</p>
          <p className="text-sm mt-1">Add products from below</p>
        </div>
      ) : (
        featuredProducts.map((product, index) => (
          <Card key={product.id} className="overflow-hidden">
            <CardContent className="p-3">
              <div className="flex items-center gap-3">
                <div className="flex flex-col items-center gap-0.5 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => handleMoveUp(product, index)}
                    disabled={index === 0 || updateProduct.isPending}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <span className="text-xs font-bold text-muted-foreground w-5 text-center">{index + 1}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => handleMoveDown(product, index)}
                    disabled={index === featuredProducts.length - 1 || updateProduct.isPending}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <ResolvedImage
                  url={product.image_url}
                  alt={product.name}
                  className="h-14 w-14 rounded-lg object-cover bg-muted shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="font-semibold text-sm line-clamp-1">{product.name}</p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs text-muted-foreground">{product.brand}</span>
                    <span className="text-xs font-bold">{formatPrice(product.price)}</span>
                    <VariantCount productId={product.id} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="text-[10px]">
                      {product.category}
                    </Badge>
                    {product.badge && (
                      <Badge className={`text-[10px] ${product.badge_color || "bg-primary"}`}>{product.badge}</Badge>
                    )}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive shrink-0"
                  onClick={() => handleRemoveFromFeatured(product)}
                  disabled={updateProduct.isPending}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );

  const renderAvailableMobile = () => (
    <div className="space-y-2">
      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading...</div>
      ) : availableProducts.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <ImageIcon className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">{searchQuery ? "No matching products" : "All products are featured"}</p>
        </div>
      ) : (
        availableProducts.map((product) => (
          <Card key={product.id}>
            <CardContent className="p-3">
              <div className="flex items-center gap-3">
                <ResolvedImage
                  url={product.image_url}
                  alt={product.name}
                  className="h-10 w-10 rounded-lg object-cover bg-muted shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm line-clamp-1">{product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {product.brand} · {formatPrice(product.price)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 h-8 text-xs"
                  onClick={() => handleAddToFeatured(product)}
                  disabled={updateProduct.isPending}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );

  return (
    <AdminLayout>
      <div className="space-y-4 md:space-y-6">
        <div>
          <h1 className="text-xl md:text-3xl font-bold flex items-center gap-2">
            <Star className="h-6 w-6 md:h-8 md:w-8 text-amber-500" />
            Featured Products
            <Badge variant="secondary" className="text-sm">
              {featuredProducts.length}
            </Badge>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Control which products appear on the homepage</p>
        </div>

        {/* Featured Products List */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <GripVertical className="h-4 w-4 text-muted-foreground" />
              Current Featured
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {isMobile ? (
              renderFeaturedMobile()
            ) : featuredProducts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Star className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No featured products yet</p>
                <p className="text-sm mt-1">Add products from below</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="w-[60px]">Order</TableHead>
                    <TableHead className="w-[70px]">Image</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Variants</TableHead>
                    <TableHead>Badge</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {featuredProducts.map((product, index) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="flex flex-col items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => handleMoveUp(product, index)}
                            disabled={index === 0 || updateProduct.isPending}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <span className="text-sm font-bold">{index + 1}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => handleMoveDown(product, index)}
                            disabled={index === featuredProducts.length - 1 || updateProduct.isPending}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <ResolvedImage
                          url={product.image_url}
                          alt={product.name}
                          className="h-12 w-12 rounded-lg object-cover bg-muted"
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-semibold text-sm">{product.name}</p>
                          <p className="text-xs text-muted-foreground">{product.brand}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {product.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-semibold">{formatPrice(product.price)}</TableCell>
                      <TableCell>
                        <VariantCount productId={product.id} />
                      </TableCell>
                      <TableCell>
                        {product.badge ? (
                          <Badge className={`text-xs ${product.badge_color || "bg-primary"}`}>{product.badge}</Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleRemoveFromFeatured(product)}
                          disabled={updateProduct.isPending}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Add Products Section */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="h-4 w-4 text-muted-foreground" />
              Add Products
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or brand..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            {isMobile ? (
              renderAvailableMobile()
            ) : isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : availableProducts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {searchQuery ? "No matching products found." : "All products are already featured."}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="w-[70px]">Image</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Variants</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {availableProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <ResolvedImage
                          url={product.image_url}
                          alt={product.name}
                          className="h-10 w-10 rounded-lg object-cover bg-muted"
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{product.name}</p>
                          <p className="text-xs text-muted-foreground">{product.brand}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {product.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-semibold text-sm">{formatPrice(product.price)}</TableCell>
                      <TableCell>
                        <VariantCount productId={product.id} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleAddToFeatured(product)}
                          disabled={updateProduct.isPending}
                        >
                          <Plus className="h-3.5 w-3.5 mr-1" /> Add
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default FeaturedProducts;
