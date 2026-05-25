-- Drop the trigger first
DROP TRIGGER IF EXISTS trg_sync_product_stock ON product_variants;

-- Convert in_stock from generated column to regular column
ALTER TABLE products DROP COLUMN in_stock;
ALTER TABLE products ADD COLUMN in_stock boolean DEFAULT true;

-- Update existing products based on stock_quantity
UPDATE products SET in_stock = (stock_quantity > 0);

-- Recreate the trigger
CREATE TRIGGER trg_sync_product_stock
  AFTER INSERT OR UPDATE OR DELETE ON product_variants
  FOR EACH ROW EXECUTE FUNCTION sync_product_stock();