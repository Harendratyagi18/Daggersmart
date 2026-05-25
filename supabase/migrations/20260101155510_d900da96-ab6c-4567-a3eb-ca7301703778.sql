-- Remove unnecessary admin INSERT and UPDATE policies on transactions table
-- These create security risks if an admin account is compromised
-- Edge functions use service role key which bypasses RLS anyway

DROP POLICY IF EXISTS "Admins can insert transactions" ON public.transactions;
DROP POLICY IF EXISTS "Admins can update transactions" ON public.transactions;

-- Keep the SELECT policy for reporting (already exists):
-- "Admins can view all transactions" - this is safe and necessary for admin dashboard