-- Create warehouses table for multi-warehouse support
CREATE TABLE public.warehouses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  pincode text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  contact_person text NOT NULL DEFAULT '',
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS: admin-only CRUD
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage warehouses"
  ON public.warehouses FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'))
  WITH CHECK (has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER handle_warehouses_updated_at
  BEFORE UPDATE ON public.warehouses
  FOR EACH ROW
  EXECUTE FUNCTION handle_updated_at();

-- Seed a default warehouse from existing shipping_settings
INSERT INTO public.warehouses (name, address, city, state, pincode, phone, contact_person, is_default)
SELECT 
  COALESCE(warehouse_name, 'Primary'),
  COALESCE(seller_address, ''),
  COALESCE(seller_city, ''),
  COALESCE(seller_state, ''),
  COALESCE(seller_pincode, ''),
  COALESCE(seller_phone, ''),
  COALESCE(seller_name, 'PetStore'),
  true
FROM public.shipping_settings
LIMIT 1;

-- If no shipping_settings row exists, insert a default warehouse
INSERT INTO public.warehouses (name, is_default)
SELECT 'Primary', true
WHERE NOT EXISTS (SELECT 1 FROM public.warehouses);