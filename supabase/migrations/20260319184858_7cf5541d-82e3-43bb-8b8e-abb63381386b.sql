
-- Create shipping_settings table (single-row config)
CREATE TABLE public.shipping_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_name text NOT NULL DEFAULT 'PetStore',
  seller_address text NOT NULL DEFAULT '',
  seller_city text NOT NULL DEFAULT '',
  seller_state text NOT NULL DEFAULT '',
  seller_pincode text NOT NULL DEFAULT '',
  seller_phone text NOT NULL DEFAULT '',
  warehouse_name text NOT NULL DEFAULT 'Primary',
  default_email text NOT NULL DEFAULT '',
  default_landmark text NOT NULL DEFAULT 'Near Main Road',
  default_alternative_mobile text NOT NULL DEFAULT '',
  default_length numeric NOT NULL DEFAULT 20,
  default_breadth numeric NOT NULL DEFAULT 15,
  default_height numeric NOT NULL DEFAULT 10,
  default_weight numeric NOT NULL DEFAULT 0.5,
  fragile_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.shipping_settings ENABLE ROW LEVEL SECURITY;

-- Admin-only policies
CREATE POLICY "Admins can manage shipping settings"
  ON public.shipping_settings FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Updated_at trigger
CREATE TRIGGER handle_shipping_settings_updated_at
  BEFORE UPDATE ON public.shipping_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Seed default row
INSERT INTO public.shipping_settings (id) VALUES (gen_random_uuid());