-- Add courier tracking columns to orders table
ALTER TABLE public.orders 
ADD COLUMN courier_name TEXT,
ADD COLUMN tracking_number TEXT,
ADD COLUMN shipped_at TIMESTAMPTZ,
ADD COLUMN delivered_at TIMESTAMPTZ,
ADD COLUMN estimated_delivery DATE;