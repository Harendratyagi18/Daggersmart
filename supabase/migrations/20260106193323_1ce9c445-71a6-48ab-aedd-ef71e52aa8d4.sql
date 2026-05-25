-- Create categories table for admin-editable shop categories
CREATE TABLE public.categories (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  description text,
  image_url text,
  icon text NOT NULL DEFAULT 'package',
  color_gradient text NOT NULL DEFAULT 'from-primary to-primary/80',
  link_url text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Anyone can view active categories
CREATE POLICY "Anyone can view active categories"
ON public.categories
FOR SELECT
USING (is_active = true);

-- Admins can view all categories
CREATE POLICY "Admins can view all categories"
ON public.categories
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- Admins can manage categories
CREATE POLICY "Admins can manage categories"
ON public.categories
FOR ALL
USING (has_role(auth.uid(), 'admin'));

-- Create updated_at trigger for categories
CREATE TRIGGER update_categories_updated_at
BEFORE UPDATE ON public.categories
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- Create product_views table for analytics
CREATE TABLE public.product_views (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id integer NOT NULL,
  user_id uuid,
  session_id text NOT NULL,
  viewed_at timestamp with time zone NOT NULL DEFAULT now(),
  referrer text,
  device_type text,
  user_agent text
);

-- Enable RLS
ALTER TABLE public.product_views ENABLE ROW LEVEL SECURITY;

-- Anyone can insert views (for logging)
CREATE POLICY "Anyone can log product views"
ON public.product_views
FOR INSERT
WITH CHECK (true);

-- Admins can view all product views
CREATE POLICY "Admins can view all product views"
ON public.product_views
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- Add video_url column to products table
ALTER TABLE public.products ADD COLUMN video_url text;

-- Insert default categories based on existing hardcoded data
INSERT INTO public.categories (name, description, icon, color_gradient, link_url, display_order, image_url) VALUES
('Food & Treats', 'Premium nutrition for healthy pets', 'utensils', 'from-amber-400 to-orange-500', '/food', 1, NULL),
('Grooming', 'Keep your pets clean and beautiful', 'scissors', 'from-pink-400 to-rose-500', '/dogs', 2, NULL),
('Apparel', 'Stylish and comfortable pet clothing', 'shirt', 'from-blue-400 to-indigo-500', '/apparel', 3, NULL),
('Healthcare', 'Essential health products for pets', 'heart', 'from-green-400 to-emerald-500', '/healthcare', 4, NULL);