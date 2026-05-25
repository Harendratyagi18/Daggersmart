-- Add shipping/dimension fields to products table
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS weight DECIMAL(10,2), -- Weight in grams
ADD COLUMN IF NOT EXISTS length DECIMAL(10,2), -- Length in cm
ADD COLUMN IF NOT EXISTS width DECIMAL(10,2),  -- Width in cm
ADD COLUMN IF NOT EXISTS height DECIMAL(10,2); -- Height in cm

-- Add ShipRocket fields to orders table
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS shiprocket_order_id TEXT,
ADD COLUMN IF NOT EXISTS shiprocket_shipment_id TEXT,
ADD COLUMN IF NOT EXISTS awb_code TEXT,
ADD COLUMN IF NOT EXISTS courier_company_id INTEGER;

-- Add comment for documentation
COMMENT ON COLUMN products.weight IS 'Product weight in grams';
COMMENT ON COLUMN products.length IS 'Package length in cm';
COMMENT ON COLUMN products.width IS 'Package width in cm';
COMMENT ON COLUMN products.height IS 'Package height in cm';
COMMENT ON COLUMN orders.shiprocket_order_id IS 'ShipRocket order ID';
COMMENT ON COLUMN orders.shiprocket_shipment_id IS 'ShipRocket shipment ID';
COMMENT ON COLUMN orders.awb_code IS 'Airway Bill number from ShipRocket';
COMMENT ON COLUMN orders.courier_company_id IS 'ShipRocket courier company ID';