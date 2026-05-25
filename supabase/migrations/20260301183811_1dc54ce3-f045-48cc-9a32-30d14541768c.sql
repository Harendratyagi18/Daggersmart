
-- Create product_variants table
CREATE TABLE public.product_variants (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id integer NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku text NOT NULL,
  name text NOT NULL,
  price numeric NOT NULL,
  original_price numeric,
  stock_quantity integer NOT NULL DEFAULT 0,
  low_stock_threshold integer NOT NULL DEFAULT 5,
  image_urls text[] DEFAULT '{}'::text[],
  attributes jsonb DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(sku)
);

-- Add variant_id to cart_items and order_items
ALTER TABLE public.cart_items ADD COLUMN variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL;
ALTER TABLE public.order_items ADD COLUMN variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL;
ALTER TABLE public.order_items ADD COLUMN variant_name text;

-- Updated_at trigger for product_variants
CREATE TRIGGER handle_product_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- RLS
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage variants"
  ON public.product_variants
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view active variants"
  ON public.product_variants
  FOR SELECT
  USING (
    is_active = true 
    AND EXISTS (
      SELECT 1 FROM public.products 
      WHERE products.id = product_variants.product_id 
      AND products.is_archived = false
    )
  );

-- Trigger to sync parent product in_stock based on variant stock
CREATE OR REPLACE FUNCTION public.sync_product_stock()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
AS $$
DECLARE
  _product_id integer;
  _has_variants boolean;
  _any_in_stock boolean;
BEGIN
  -- Determine product_id from the row
  IF TG_OP = 'DELETE' THEN
    _product_id := OLD.product_id;
  ELSE
    _product_id := NEW.product_id;
  END IF;

  -- Check if product has any active variants
  SELECT EXISTS(
    SELECT 1 FROM product_variants WHERE product_id = _product_id AND is_active = true
  ) INTO _has_variants;

  IF _has_variants THEN
    -- in_stock = any active variant has stock > 0
    SELECT EXISTS(
      SELECT 1 FROM product_variants 
      WHERE product_id = _product_id AND is_active = true AND stock_quantity > 0
    ) INTO _any_in_stock;
    
    UPDATE products SET in_stock = _any_in_stock WHERE id = _product_id;
  ELSE
    -- No variants: use the product's own stock_quantity
    UPDATE products SET in_stock = (stock_quantity > 0) WHERE id = _product_id;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER sync_product_stock_on_variant_change
  AFTER INSERT OR UPDATE OR DELETE ON public.product_variants
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_product_stock();
