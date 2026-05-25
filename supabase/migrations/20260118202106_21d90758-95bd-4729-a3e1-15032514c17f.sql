-- Drop the overly permissive product_views insert policy
DROP POLICY IF EXISTS "Anyone can log product views" ON public.product_views;

-- Create a more restrictive policy that validates product exists
CREATE POLICY "Anyone can log valid product views"
ON public.product_views
FOR INSERT
WITH CHECK (
  product_id IS NOT NULL
  AND EXISTS (SELECT 1 FROM products WHERE id = product_id AND is_archived = false)
  AND session_id IS NOT NULL
  AND LENGTH(session_id) BETWEEN 10 AND 100
  AND LENGTH(COALESCE(user_agent, '')) <= 500
  AND LENGTH(COALESCE(referrer, '')) <= 500
);