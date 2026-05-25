import { useState, useCallback } from 'react';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, FileSpreadsheet, CheckCircle2, XCircle, Loader2, Download } from 'lucide-react';
import { ProductInsert, useBulkCreateProducts } from '@/hooks/useProducts';
import { cn } from '@/lib/utils';

interface BulkImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ParsedProduct {
  data: Partial<ProductInsert>;
  errors: string[];
  isValid: boolean;
}

const REQUIRED_COLUMNS = ['name', 'brand', 'price', 'category', 'pet_type', 'stock_quantity'];
const VALID_CATEGORIES = ['Grooming', 'Apparel', 'Accessories']; //, 'Food', 'Healthcare'];
const VALID_UNITS = ['kg', 'g', 'ml', 'L', 'piece', 'pack', 'set', 'count'];
const VALID_PET_TYPES = ['dog', 'cat'];

export const BulkImportModal = ({ open, onOpenChange }: BulkImportModalProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [parsedProducts, setParsedProducts] = useState<ParsedProduct[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const bulkCreate = useBulkCreateProducts();

  const validateProduct = (row: Record<string, any>, index: number): ParsedProduct => {
    const errors: string[] = [];
    
    // Check required fields
    REQUIRED_COLUMNS.forEach(col => {
      if (!row[col] && row[col] !== 0) {
        errors.push(`Missing ${col}`);
      }
    });

    // Validate category
    if (row.category && !VALID_CATEGORIES.includes(row.category)) {
      errors.push(`Invalid category: ${row.category}`);
    }

    // Validate unit
    const unit = row.unit || 'piece';
    if (!VALID_UNITS.includes(unit)) {
      errors.push(`Invalid unit: ${unit}`);
    }

    // Validate pet_type
    let petTypes: string[] = [];
    if (row.pet_type) {
      petTypes = typeof row.pet_type === 'string' 
        ? row.pet_type.split(',').map((p: string) => p.trim().toLowerCase())
        : [row.pet_type];
      
      const invalidPets = petTypes.filter(p => !VALID_PET_TYPES.includes(p));
      if (invalidPets.length > 0) {
        errors.push(`Invalid pet types: ${invalidPets.join(', ')}`);
      }
    }

    // Validate price
    const price = parseFloat(row.price);
    if (isNaN(price) || price < 0) {
      errors.push('Invalid price');
    }

    // Validate stock
    const stock = parseInt(row.stock_quantity);
    if (isNaN(stock) || stock < 0) {
      errors.push('Invalid stock quantity');
    }

    // Parse sizes and tags
    const sizes = row.sizes 
      ? (typeof row.sizes === 'string' ? row.sizes.split(',').map((s: string) => s.trim()) : [])
      : [];
    
    const tags = row.tags 
      ? (typeof row.tags === 'string' ? row.tags.split(',').map((t: string) => t.trim()) : [])
      : [];

    const data: Partial<ProductInsert> = {
      name: row.name?.toString() || '',
      brand: row.brand?.toString() || '',
      price: price || 0,
      original_price: row.original_price ? parseFloat(row.original_price) : null,
      category: row.category || 'Grooming',
      pet_type: petTypes.length > 0 ? petTypes : ['dog'],
      unit: unit,
      stock_quantity: stock || 0,
      low_stock_threshold: parseInt(row.low_stock_threshold) || 5,
      description: row.description?.toString() || null,
      image_url: row.image_url?.toString() || null,
      badge: row.badge?.toString() || null,
      badge_color: row.badge_color?.toString() || 'bg-primary',
      sizes,
      tags,
      is_archived: false,
      rating: 0,
      reviews: 0,
      weight: row.weight ? parseFloat(row.weight) : null,
      length: row.length ? parseFloat(row.length) : null,
      width: row.width ? parseFloat(row.width) : null,
      height: row.height ? parseFloat(row.height) : null,
    };

    return {
      data,
      errors,
      isValid: errors.length === 0,
    };
  };

  const parseFile = useCallback(async (file: File) => {
    setParseError(null);
    setParsedProducts([]);

    try {
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      const buffer = await file.arrayBuffer();
      const ext = file.name.toLowerCase();
      if (ext.endsWith('.csv')) {
        const text = new TextDecoder().decode(buffer);
        const lines = text.split('\n').filter(l => l.trim());
        if (lines.length <= 1) { setParseError('No data found in file'); return; }
        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        const jsonData = lines.slice(1).map(line => {
          const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
          const obj: Record<string, any> = {};
          headers.forEach((h, i) => { obj[h] = values[i] || ''; });
          return obj;
        });
        const parsed = jsonData.map((row, index) => validateProduct(row, index));
        setParsedProducts(parsed);
        return;
      } else {
        await workbook.xlsx.load(buffer);
      }
      const worksheet = workbook.worksheets[0];
      if (!worksheet || worksheet.rowCount <= 1) {
        setParseError('No data found in file');
        return;
      }
      const headers: string[] = [];
      worksheet.getRow(1).eachCell((cell, colNumber) => {
        headers[colNumber - 1] = String(cell.value || '').trim();
      });
      const jsonData: Record<string, any>[] = [];
      for (let i = 2; i <= worksheet.rowCount; i++) {
        const row = worksheet.getRow(i);
        const obj: Record<string, any> = {};
        let hasData = false;
        row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
          obj[headers[colNumber - 1]] = cell.value;
          hasData = true;
        });
        if (hasData) jsonData.push(obj);
      }
      if (jsonData.length === 0) {
        setParseError('No data found in file');
        return;
      }
      const parsed = jsonData.map((row, index) => validateProduct(row as Record<string, any>, index));
      setParsedProducts(parsed);
    } catch (error) {
      setParseError('Failed to parse file. Please ensure it is a valid CSV or Excel file.');
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) parseFile(file);
  }, [parseFile]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
  }, [parseFile]);

  const handleImport = async () => {
    const validProducts = parsedProducts
      .filter(p => p.isValid)
      .map(p => p.data as ProductInsert);

    if (validProducts.length === 0) {
      return;
    }

    try {
      await bulkCreate.mutateAsync(validProducts);
      onOpenChange(false);
      setParsedProducts([]);
    } catch (error) {
      // Error handled by mutation
    }
  };

  const downloadTemplate = async (fmt: 'xlsx' | 'csv' = 'xlsx') => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Products');
    const headers = ['name','brand','price','original_price','category','pet_type','unit','stock_quantity','low_stock_threshold','description','image_url','video_url','badge','badge_color','sizes','tags','weight','length','width','height'];
    ws.addRow(headers);
    ws.addRow(['Example Product','Brand Name',999,1299,'Food','dog,cat','kg',100,10,'Product description here','https://example.com/image.jpg','https://youtube.com/watch?v=example','New','bg-primary','S,M,L','premium,organic',500,20,15,10]);

    let blob: Blob;
    let filename: string;
    if (fmt === 'csv') {
      const buffer = await workbook.csv.writeBuffer();
      blob = new Blob([buffer], { type: 'text/csv' });
      filename = 'product-import-template.csv';
    } else {
      const buffer = await workbook.xlsx.writeBuffer();
      blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      filename = 'product-import-template.xlsx';
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const validCount = parsedProducts.filter(p => p.isValid).length;
  const invalidCount = parsedProducts.filter(p => !p.isValid).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Bulk Import Products</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Upload Area */}
          {parsedProducts.length === 0 && (
            <>
              <div
                onDrop={handleDrop}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
                className={cn(
                  'relative border-2 border-dashed rounded-lg p-12 text-center transition-colors cursor-pointer',
                  isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'
                )}
              >
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <FileSpreadsheet className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="font-medium">Drag & drop CSV or Excel file</p>
                <p className="text-sm text-muted-foreground mt-1">or click to browse</p>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => downloadTemplate('csv')} className="flex-1">
                  <Download className="mr-2 h-4 w-4" />
                  CSV Template
                </Button>
                <Button variant="outline" onClick={() => downloadTemplate('xlsx')} className="flex-1">
                  <Download className="mr-2 h-4 w-4" />
                  Excel Template
                </Button>
              </div>
            </>
          )}

          {parseError && (
            <Alert variant="destructive">
              <AlertDescription>{parseError}</AlertDescription>
            </Alert>
          )}

          {/* Preview Table */}
          {parsedProducts.length > 0 && (
            <>
              <div className="flex items-center gap-4">
                <Badge variant="outline" className="gap-1">
                  <CheckCircle2 className="h-3 w-3 text-green-500" />
                  {validCount} valid
                </Badge>
                {invalidCount > 0 && (
                  <Badge variant="outline" className="gap-1">
                    <XCircle className="h-3 w-3 text-destructive" />
                    {invalidCount} invalid
                  </Badge>
                )}
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setParsedProducts([])}
                  className="ml-auto"
                >
                  Clear
                </Button>
              </div>

              <ScrollArea className="h-[400px] border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">Status</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Brand</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Errors</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedProducts.map((product, index) => (
                      <TableRow key={index} className={!product.isValid ? 'bg-destructive/5' : ''}>
                        <TableCell>
                          {product.isValid ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-destructive" />
                          )}
                        </TableCell>
                        <TableCell className="font-medium">{product.data.name}</TableCell>
                        <TableCell>{product.data.brand}</TableCell>
                        <TableCell>{product.data.category}</TableCell>
                        <TableCell>₹{product.data.price}</TableCell>
                        <TableCell>{product.data.stock_quantity}</TableCell>
                        <TableCell>
                          {product.errors.length > 0 && (
                            <span className="text-destructive text-sm">
                              {product.errors.join(', ')}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleImport} 
                  disabled={validCount === 0 || bulkCreate.isPending}
                >
                  {bulkCreate.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Import {validCount} Products
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};