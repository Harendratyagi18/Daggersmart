import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ProductTableRowSkeleton } from "@/components/skeletons/TableSkeleton";
import { ProductFormModal } from "@/components/admin/ProductFormModal";
import { BulkImportModal } from "@/components/admin/BulkImportModal";
import { ResolvedImage } from "@/components/ResolvedImage";
import { useAllProducts, useDeleteProduct, useArchiveProduct, useUpdateProduct, Product } from "@/hooks/useProducts";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { Search, Plus, Pencil, Trash2, Archive, ArchiveRestore, Upload, AlertTriangle, Download } from "lucide-react";

const downloadCSVTemplate = async () => {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Products');
  const headers = ['name','brand','price','original_price','category','pet_type','unit','stock_quantity','low_stock_threshold','description','image_url','video_url','badge','badge_color','sizes','tags','weight','length','width','height'];
  ws.addRow(headers);
  ws.addRow(['Example Product','Brand Name',999,1299,'Food','dog,cat','kg',100,10,'Product description here','https://example.com/image.jpg','https://youtube.com/watch?v=example','New','bg-primary','S,M,L','premium,organic',500,20,15,10]);
  const buffer = await workbook.csv.writeBuffer();
  const blob = new Blob([buffer], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'product-import-template.csv';
  a.click();
  URL.revokeObjectURL(url);
};

const Products = () => {
  const { formatPrice } = useCurrency();
  const isMobile = useIsMobile();
  const { data: products = [], isLoading } = useAllProducts();
  const deleteProduct = useDeleteProduct();
  const archiveProduct = useArchiveProduct();
  const updateProduct = useUpdateProduct();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [petTypeFilter, setPetTypeFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  const categories = [...new Set(products.map((p) => p.category))];
  const petTypes = [...new Set(products.flatMap((p) => p.pet_type))];

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      product.brand.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "all" || product.category === categoryFilter;
    const matchesPetType = petTypeFilter === "all" || product.pet_type.includes(petTypeFilter);

    let matchesStock = true;
    if (stockFilter === "in-stock")
      matchesStock = product.in_stock && product.stock_quantity > product.low_stock_threshold;
    if (stockFilter === "low-stock")
      matchesStock = product.stock_quantity <= product.low_stock_threshold && product.stock_quantity > 0;
    if (stockFilter === "out-of-stock") matchesStock = !product.in_stock;
    if (stockFilter === "archived") matchesStock = product.is_archived;

    return matchesSearch && matchesCategory && matchesPetType && matchesStock;
  });

  const handleAddProduct = () => {
    setEditingProduct(null);
    setFormModalOpen(true);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setFormModalOpen(true);
  };

  const handleDeleteProduct = async () => {
    if (deletingProduct) {
      await deleteProduct.mutateAsync(deletingProduct.id);
      setDeletingProduct(null);
    }
  };

  const handleArchiveProduct = async (product: Product) => {
    await archiveProduct.mutateAsync({ id: product.id, archived: !product.is_archived });
  };

  const handleStockChange = async (product: Product, newStock: number) => {
    await updateProduct.mutateAsync({ id: product.id, updates: { stock_quantity: newStock } });
  };

  const getStockBadge = (product: Product) => {
    if (product.is_archived) {
      return <Badge variant="secondary">Archived</Badge>;
    }
    if (!product.in_stock) {
      return <Badge variant="destructive">Out of Stock</Badge>;
    }
    if (product.stock_quantity <= product.low_stock_threshold) {
      return (
        <Badge className="bg-yellow-500/20 text-yellow-700 gap-1">
          <AlertTriangle className="h-3 w-3" />
          Low Stock
        </Badge>
      );
    }
    return <Badge className="bg-green-500/20 text-green-700">In Stock</Badge>;
  };

  // Mobile card view
  const renderMobileView = () => (
    <div className="space-y-3">
      {isLoading ? (
        Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4 flex gap-3">
              <div className="w-16 h-16 bg-muted rounded" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-1/2" />
              </div>
            </CardContent>
          </Card>
        ))
      ) : filteredProducts.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">No products found</CardContent>
        </Card>
      ) : (
        filteredProducts.map((product) => (
          <Card key={product.id} className={product.is_archived ? "opacity-60" : ""}>
            <CardContent className="p-4">
              <div className="flex gap-3">
                <ResolvedImage
                  url={product.image_url}
                  alt={product.name}
                  className="w-16 h-16 object-cover rounded shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="font-medium text-sm truncate">{product.name}</p>
                  <p className="text-sm text-muted-foreground">{product.brand}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold">₹{product.price.toLocaleString("en-IN")}</span>
                    {getStockBadge(product)}
                  </div>
                  <div className="flex items-center gap-1 pt-1">
                    <span className="text-xs text-muted-foreground">Stock:</span>
                    <Input
                      type="number"
                      value={product.stock_quantity}
                      onChange={(e) => handleStockChange(product, parseInt(e.target.value) || 0)}
                      className="w-16 h-7 text-xs text-center"
                      min={0}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditProduct(product)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleArchiveProduct(product)}>
                    {product.is_archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    onClick={() => setDeletingProduct(product)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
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
              <TableHead className="w-[80px]">Image</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Pet Type</TableHead>
              <TableHead className="text-right">Price (₹)</TableHead>
              <TableHead className="text-center">Unit</TableHead>
              <TableHead className="text-center">Stock</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <ProductTableRowSkeleton key={i} />)
            ) : filteredProducts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                  No products found
                </TableCell>
              </TableRow>
            ) : (
              filteredProducts.map((product) => (
                <TableRow key={product.id} className={product.is_archived ? "opacity-60" : ""}>
                  <TableCell>
                    <ResolvedImage
                      url={product.image_url}
                      alt={product.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                  </TableCell>
                  <TableCell className="font-medium max-w-[200px] truncate">{product.name}</TableCell>
                  <TableCell>{product.brand}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{product.category}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="capitalize">
                      {product.pet_type.join(", ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">₹{product.price.toLocaleString("en-IN")}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline">{product.unit}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Input
                      type="number"
                      value={product.stock_quantity}
                      onChange={(e) => handleStockChange(product, parseInt(e.target.value) || 0)}
                      className="w-20 text-center mx-auto"
                      min={0}
                    />
                  </TableCell>
                  <TableCell className="text-center">{getStockBadge(product)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleEditProduct(product)} title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleArchiveProduct(product)}
                        title={product.is_archived ? "Restore" : "Archive"}
                      >
                        {product.is_archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeletingProduct(product)}
                        title="Delete"
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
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
        <div className="flex flex-row sm:items-center justify-between gap-4">
          <h1 className="text-2xl md:text-3xl font-bold">Products</h1>
          <div className="flex gap-2">
            <Button variant="outline" onClick={downloadCSVTemplate} className="gap-2">
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">CSV Template</span>
            </Button>
            <Button variant="outline" onClick={() => setBulkImportOpen(true)} className="gap-2">
              <Upload className="h-4 w-4" />
              <span className="hidden sm:inline">Bulk Import</span>
            </Button>
            <Button onClick={handleAddProduct} className="gap-2">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Product</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[140px] sm:w-[180px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {!isMobile && (
            <Select value={petTypeFilter} onValueChange={setPetTypeFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Pet Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Pets</SelectItem>
                {petTypes.map((pet) => (
                  <SelectItem key={pet} value={pet} className="capitalize">
                    {pet}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={stockFilter} onValueChange={setStockFilter}>
            <SelectTrigger className="w-[140px] sm:w-[180px]">
              <SelectValue placeholder="Stock Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stock</SelectItem>
              <SelectItem value="in-stock">In Stock</SelectItem>
              <SelectItem value="low-stock">Low Stock</SelectItem>
              <SelectItem value="out-of-stock">Out of Stock</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isMobile ? renderMobileView() : renderDesktopView()}

        <p className="text-sm text-muted-foreground">
          Showing {filteredProducts.length} of {products.length} products
        </p>
      </div>

      {/* Product Form Modal */}
      <ProductFormModal open={formModalOpen} onOpenChange={setFormModalOpen} product={editingProduct} />

      {/* Bulk Import Modal */}
      <BulkImportModal open={bulkImportOpen} onOpenChange={setBulkImportOpen} />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingProduct} onOpenChange={() => setDeletingProduct(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingProduct?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteProduct}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default Products;