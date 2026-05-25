-- Create products table with inventory management
CREATE TABLE public.products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2),
  rating DECIMAL(2,1) DEFAULT 0,
  reviews INTEGER DEFAULT 0,
  image_url TEXT,
  badge TEXT,
  badge_color TEXT DEFAULT 'bg-primary',
  category TEXT NOT NULL CHECK (category IN ('Food', 'Grooming', 'Apparel', 'Accessories', 'Healthcare')),
  pet_type TEXT[] NOT NULL DEFAULT '{}',
  sizes TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  description TEXT,
  unit TEXT DEFAULT 'piece' CHECK (unit IN ('kg', 'g', 'ml', 'L', 'piece', 'pack', 'set', 'count')),
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  in_stock BOOLEAN GENERATED ALWAYS AS (stock_quantity > 0) STORED,
  is_archived BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Public can view non-archived, in-stock products
CREATE POLICY "Anyone can view active products" 
ON public.products 
FOR SELECT 
USING (is_archived = false);

-- Admins can view all products including archived
CREATE POLICY "Admins can view all products" 
ON public.products 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can insert products
CREATE POLICY "Admins can insert products" 
ON public.products 
FOR INSERT 
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Admins can update products
CREATE POLICY "Admins can update products" 
ON public.products 
FOR UPDATE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can delete products
CREATE POLICY "Admins can delete products" 
ON public.products 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create updated_at trigger
CREATE TRIGGER update_products_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION handle_updated_at();

-- Create product-images storage bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('product-images', 'product-images', true);

-- Storage policies for product images
CREATE POLICY "Anyone can view product images"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

CREATE POLICY "Admins can upload product images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'product-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update product images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'product-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete product images"
ON storage.objects FOR DELETE
USING (bucket_id = 'product-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Seed existing products data
INSERT INTO public.products (name, brand, price, original_price, rating, reviews, image_url, badge, badge_color, category, pet_type, sizes, tags, description, unit, stock_quantity, low_stock_threshold) VALUES
('Premium Adult Dog Food', 'Royal Canin', 2499, 2999, 4.8, 234, '/src/assets/products/dog-food-premium.jpg', 'Best Seller', 'bg-primary', 'Food', ARRAY['dog'], ARRAY[]::text[], ARRAY['premium', 'adult', 'nutrition']::text[], 'Complete nutrition for adult dogs with high-quality proteins and essential nutrients.', 'kg', 150, 10),
('Puppy Starter Food', 'Pedigree', 1299, 1499, 4.6, 189, '/src/assets/products/dog-food-puppy.jpg', 'Popular', 'bg-secondary', 'Food', ARRAY['dog'], ARRAY[]::text[], ARRAY['puppy', 'starter', 'growth']::text[], 'Specially formulated for puppies with DHA for brain development.', 'kg', 200, 15),
('Senior Dog Food', 'Hills Science', 2799, 3299, 4.7, 156, '/src/assets/products/dog-food-senior.jpg', NULL, NULL, 'Food', ARRAY['dog'], ARRAY[]::text[], ARRAY['senior', 'joint-health', 'digestive']::text[], 'Easy-to-digest formula for senior dogs with joint support.', 'kg', 80, 10),
('Indoor Cat Food', 'Whiskas', 1199, 1399, 4.5, 203, '/src/assets/products/cat-food-indoor.jpg', 'Best Seller', 'bg-primary', 'Food', ARRAY['cat'], ARRAY[]::text[], ARRAY['indoor', 'hairball', 'weight-control']::text[], 'Balanced nutrition for indoor cats with hairball control.', 'kg', 175, 12),
('Kitten Food', 'Me-O', 899, 1099, 4.4, 167, '/src/assets/products/cat-food-kitten.jpg', 'New', 'bg-accent', 'Food', ARRAY['cat'], ARRAY[]::text[], ARRAY['kitten', 'growth', 'immune']::text[], 'Rich in proteins and vitamins for healthy kitten growth.', 'kg', 220, 15),
('Sensitive Stomach Cat Food', 'Royal Canin', 2199, 2499, 4.6, 134, '/src/assets/products/cat-food-sensitive.jpg', NULL, NULL, 'Food', ARRAY['cat'], ARRAY[]::text[], ARRAY['sensitive', 'digestive', 'gentle']::text[], 'Gentle formula for cats with sensitive stomachs.', 'kg', 65, 8),
('Professional Grooming Kit', 'Andis', 3499, 4299, 4.9, 89, '/src/assets/products/dog-grooming-kit.jpg', 'Premium', 'bg-primary', 'Grooming', ARRAY['dog'], ARRAY[]::text[], ARRAY['professional', 'complete-kit', 'cordless']::text[], 'Complete grooming kit with clippers, scissors, and brushes.', 'set', 45, 5),
('Natural Dog Shampoo', 'TropiClean', 599, 749, 4.5, 312, '/src/assets/products/dog-shampoo.jpg', 'Organic', 'bg-green-500', 'Grooming', ARRAY['dog'], ARRAY[]::text[], ARRAY['natural', 'hypoallergenic', 'coconut']::text[], 'Gentle, soap-free shampoo with natural coconut cleanser.', 'ml', 300, 20),
('Cat Grooming Brush', 'Furminator', 1299, 1599, 4.7, 245, '/src/assets/products/cat-grooming-brush.jpg', 'Best Seller', 'bg-primary', 'Grooming', ARRAY['cat'], ARRAY[]::text[], ARRAY['deshedding', 'gentle', 'effective']::text[], 'Reduces shedding by up to 90% with gentle bristles.', 'piece', 120, 10),
('Cat Cleaning Wipes', 'Earthbath', 449, 549, 4.3, 178, '/src/assets/products/cat-wipes.jpg', NULL, NULL, 'Grooming', ARRAY['cat'], ARRAY[]::text[], ARRAY['wipes', 'gentle', 'deodorizing']::text[], 'Hypoallergenic wipes for quick clean-ups between baths.', 'pack', 250, 25),
('Winter Puffer Jacket', 'Canada Pooch', 2999, 3799, 4.8, 156, '/src/assets/products/dog-jacket-winter.jpg', 'Best Seller', 'bg-primary', 'Apparel', ARRAY['dog'], ARRAY['XS', 'S', 'M', 'L', 'XL']::text[], ARRAY['winter', 'waterproof', 'warm']::text[], 'Waterproof puffer jacket with fleece lining for cold weather.', 'piece', 75, 8),
('Knitted Dog Sweater', 'Chilly Dog', 1499, 1899, 4.6, 203, '/src/assets/products/dog-sweater.jpg', 'Cozy', 'bg-secondary', 'Apparel', ARRAY['dog'], ARRAY['XS', 'S', 'M', 'L']::text[], ARRAY['knitted', 'warm', 'stylish']::text[], 'Hand-knitted wool sweater for indoor and outdoor use.', 'piece', 90, 10),
('Waterproof Raincoat', 'Ruffwear', 1999, 2499, 4.5, 134, '/src/assets/products/dog-raincoat.jpg', 'Waterproof', 'bg-blue-500', 'Apparel', ARRAY['dog'], ARRAY['S', 'M', 'L', 'XL']::text[], ARRAY['rain', 'waterproof', 'reflective']::text[], 'Lightweight raincoat with reflective trim for visibility.', 'piece', 60, 8),
('Cat Recovery Suit', 'Suitical', 1299, 1599, 4.4, 89, '/src/assets/products/cat-recovery-suit.jpg', 'Medical', 'bg-accent', 'Apparel', ARRAY['cat'], ARRAY['XS', 'S', 'M']::text[], ARRAY['recovery', 'medical', 'comfortable']::text[], 'Comfortable alternative to cone for post-surgery recovery.', 'piece', 40, 5),
('LED Safety Leash', 'Illumiseen', 999, 1299, 4.6, 267, '/src/assets/products/led-leash.jpg', 'Safety', 'bg-yellow-500', 'Accessories', ARRAY['dog', 'cat'], ARRAY[]::text[], ARRAY['LED', 'night-walking', 'rechargeable']::text[], 'USB rechargeable LED leash for safe night walks.', 'piece', 180, 15),
('Memory Foam Pet Bed', 'PetFusion', 4999, 5999, 4.9, 189, '/src/assets/products/memory-foam-bed.jpg', 'Premium', 'bg-primary', 'Accessories', ARRAY['dog', 'cat'], ARRAY['S', 'M', 'L', 'XL']::text[], ARRAY['orthopedic', 'memory-foam', 'washable']::text[], 'Orthopedic bed with memory foam for joint support.', 'piece', 55, 5),
('Interactive Puzzle Feeder', 'Outward Hound', 799, 999, 4.5, 312, '/src/assets/products/puzzle-feeder.jpg', 'Brain Game', 'bg-secondary', 'Accessories', ARRAY['dog', 'cat'], ARRAY[]::text[], ARRAY['puzzle', 'slow-feeder', 'mental-stimulation']::text[], 'Stimulates mental activity and slows down eating.', 'piece', 200, 20),
('Joint Health Supplement', 'Nutramax', 1899, 2299, 4.7, 178, '/src/assets/products/dog-joint-supplement.jpg', 'Vet Approved', 'bg-green-500', 'Healthcare', ARRAY['dog'], ARRAY[]::text[], ARRAY['glucosamine', 'joint', 'mobility']::text[], 'Glucosamine and chondroitin for healthy joints.', 'count', 95, 10),
('Flea & Tick Collar', 'Seresto', 2499, 2999, 4.8, 423, '/src/assets/products/dog-flea-collar.jpg', 'Best Seller', 'bg-primary', 'Healthcare', ARRAY['dog'], ARRAY['S', 'L']::text[], ARRAY['flea', 'tick', 'long-lasting']::text[], '8-month protection against fleas and ticks.', 'piece', 130, 15),
('Dental Care Kit', 'Virbac', 899, 1099, 4.4, 156, '/src/assets/products/dog-dental-kit.jpg', NULL, NULL, 'Healthcare', ARRAY['dog'], ARRAY[]::text[], ARRAY['dental', 'oral-care', 'fresh-breath']::text[], 'Complete dental kit with toothbrush and enzymatic toothpaste.', 'set', 110, 12),
('Calming Diffuser', 'Feliway', 1599, 1899, 4.6, 234, '/src/assets/products/cat-calming-diffuser.jpg', 'Calming', 'bg-purple-500', 'Healthcare', ARRAY['cat'], ARRAY[]::text[], ARRAY['calming', 'stress-relief', 'pheromone']::text[], 'Pheromone diffuser to reduce stress and anxiety.', 'piece', 85, 8),
('Hairball Control Chews', 'Tomlyn', 699, 849, 4.3, 145, '/src/assets/products/cat-hairball-chews.jpg', NULL, NULL, 'Healthcare', ARRAY['cat'], ARRAY[]::text[], ARRAY['hairball', 'digestive', 'tasty']::text[], 'Tasty chews that help prevent hairballs naturally.', 'count', 165, 15);