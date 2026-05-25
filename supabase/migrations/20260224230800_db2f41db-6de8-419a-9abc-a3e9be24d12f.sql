-- Fix: Replace permissive review insert policy with one that verifies purchase
-- and add unique constraint to prevent duplicate reviews

-- Drop existing insert policy
DROP POLICY IF EXISTS "Users can insert their own reviews" ON public.product_reviews;

-- Create stricter insert policy that verifies:
-- 1. User owns the review
-- 2. The order belongs to the user and contains the product
-- 3. The order is delivered/completed
-- 4. No duplicate review for same user+product+order
CREATE POLICY "Users can insert verified reviews"
ON public.product_reviews
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1 FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE oi.order_id = product_reviews.order_id
    AND oi.product_id = product_reviews.product_id
    AND o.user_id = auth.uid()
    AND o.status IN ('delivered', 'completed')
  )
  AND NOT EXISTS (
    SELECT 1 FROM product_reviews pr
    WHERE pr.user_id = auth.uid()
    AND pr.product_id = product_reviews.product_id
    AND pr.order_id = product_reviews.order_id
  )
);

-- Add unique constraint to enforce at DB level
ALTER TABLE public.product_reviews
ADD CONSTRAINT unique_user_product_order_review UNIQUE (user_id, product_id, order_id);