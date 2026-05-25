import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// CORS with origin validation
function getCorsHeaders(req: Request): Record<string, string> {
  const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') || '').split(',').map(o => o.trim()).filter(Boolean);
  const origin = req.headers.get('origin') || '';
  const isAllowed = allowedOrigins.length === 0 || allowedOrigins.includes(origin);
  
  return {
    'Access-Control-Allow-Origin': isAllowed ? (origin || '*') : '',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };
}

const RAZORPAY_KEY_ID = Deno.env.get('RAZORPAY_KEY_ID')!;
const RAZORPAY_KEY_SECRET = Deno.env.get('RAZORPAY_KEY_SECRET')!;

// COD advance payment settings
const COD_MIN_ADVANCE = 99; // ₹99 minimum
const COD_ADVANCE_PERCENT = 0.10; // 10% of total

const calculateAdvance = (total: number): number => {
  const percentAdvance = total * COD_ADVANCE_PERCENT;
  return Math.max(COD_MIN_ADVANCE, Math.round(percentAdvance));
};

// Input validation schema
const orderItemSchema = z.object({
  product_id: z.number().int().positive(),
  product_name: z.string().min(1).max(500),
  product_image: z.string().max(2000).nullable().optional(),
  quantity: z.number().int().positive().max(100),
  size: z.string().max(50).nullable().optional(),
  price: z.number().positive(),
});

const shippingAddressSchema = z.object({
  full_name: z.string().min(1).max(200),
  phone: z.string().min(10).max(20),
  address_line1: z.string().min(1).max(500),
  address_line2: z.string().max(500).nullable().optional(),
  city: z.string().min(1).max(100),
  state: z.string().min(1).max(100),
  postal_code: z.string().min(5).max(20),
  country: z.string().max(100).nullable().optional(),
});

const requestSchema = z.object({
  amount: z.number().int().positive(),
  currency: z.string().length(3),
  receipt: z.string().min(1).max(100),
  items: z.array(orderItemSchema).min(1).max(50),
  shipping_address: shippingAddressSchema,
  original_currency: z.string().length(3),
  original_amount: z.number().positive(),
  payment_method: z.enum(['online', 'cod']).default('online'),
  coupon_code: z.string().max(50).nullable().optional(),
  coupon_id: z.string().uuid().nullable().optional(),
  discount_amount: z.number().min(0).default(0),
  subtotal_amount: z.number().positive(),
  shipping_amount: z.number().min(0),
  tax_amount: z.number().min(0),
});

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization header required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

    if (userError || !user) {
      console.error('Auth error:', userError?.message || 'No user found');
      return new Response(
        JSON.stringify({ error: 'Session expired. Please log in again.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse and validate input
    const rawBody = await req.json();
    const parseResult = requestSchema.safeParse(rawBody);
    
    if (!parseResult.success) {
      console.error('Validation error:', parseResult.error.errors);
      return new Response(
        JSON.stringify({ error: 'Invalid request data', details: parseResult.error.errors }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { 
      currency, 
      receipt, 
      items, 
      shipping_address, 
      original_currency,
      payment_method,
      coupon_code,
      coupon_id,
    } = parseResult.data;

    // SERVER-SIDE RECALCULATION: Don't trust client-provided totals
    // Fetch product prices from database and recalculate
    const productIds = items.map(item => item.product_id);
    const { data: products, error: productsError } = await supabaseClient
      .from('products')
      .select('id, price, name, image_url, image_urls')
      .in('id', productIds)
      .eq('is_archived', false);

    if (productsError || !products || products.length !== items.length) {
      console.error('Product validation error:', productsError?.message || 'Missing products');
      return new Response(
        JSON.stringify({ error: 'Some products are unavailable' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create a map of product prices from database
    const productPriceMap = new Map(products.map(p => [p.id, { price: p.price, name: p.name, image_url: p.image_url, image_urls: p.image_urls }]));

    // Recalculate subtotal from database prices
    let calculatedSubtotal = 0;
    for (const item of items) {
      const dbProduct = productPriceMap.get(item.product_id);
      if (!dbProduct) {
        return new Response(
          JSON.stringify({ error: `Product ${item.product_id} not found` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      // Verify the price matches what client sent
      if (Math.abs(dbProduct.price - item.price) > 0.01) {
        console.warn(`Price mismatch for product ${item.product_id}: client=${item.price}, db=${dbProduct.price}`);
        // Use database price, not client price
      }
      calculatedSubtotal += dbProduct.price * item.quantity;
    }

    // Recalculate shipping based on business rules
    const shippingThreshold = 999;
    const calculatedShipping = calculatedSubtotal >= shippingThreshold ? 0 : 99;

    // Validate and recalculate discount if coupon provided
    let calculatedDiscount = 0;
    if (coupon_id && coupon_code) {
      const { data: coupon, error: couponError } = await supabaseClient
        .from('coupons')
        .select('*')
        .eq('id', coupon_id)
        .eq('code', coupon_code)
        .eq('is_active', true)
        .maybeSingle();

      if (coupon && !couponError) {
        // Check expiry
        if (!coupon.expires_at || new Date(coupon.expires_at) > new Date()) {
          // Check minimum order amount
          if (!coupon.min_order_amount || calculatedSubtotal >= coupon.min_order_amount) {
            if (coupon.discount_type === 'percentage') {
              calculatedDiscount = (calculatedSubtotal * coupon.discount_value) / 100;
              if (coupon.max_discount_amount) {
                calculatedDiscount = Math.min(calculatedDiscount, coupon.max_discount_amount);
              }
            } else {
              calculatedDiscount = coupon.discount_value;
            }
          }
        }
      }
    }

    // Recalculate tax (18% GST on taxable amount)
    const taxRate = 0.18;
    const taxableAmount = calculatedSubtotal - calculatedDiscount + calculatedShipping;
    const calculatedTax = Math.round(taxableAmount * taxRate * 100) / 100;

    // Calculate final total
    const calculatedTotal = calculatedSubtotal - calculatedDiscount + calculatedShipping + calculatedTax;

    // Log any discrepancies
    const clientTotal = parseResult.data.original_amount;
    if (Math.abs(calculatedTotal - clientTotal) > 1) {
      console.warn('Price discrepancy detected:', {
        client_total: clientTotal,
        server_total: calculatedTotal,
        user_id: user.id,
        subtotal: calculatedSubtotal,
        shipping: calculatedShipping,
        discount: calculatedDiscount,
        tax: calculatedTax
      });
    }

    // Use server-calculated values
    const original_amount = calculatedTotal;
    const subtotal_amount = calculatedSubtotal;
    const shipping_amount = calculatedShipping;
    const tax_amount = calculatedTax;
    const discount_amount = calculatedDiscount;
    const amount = Math.round(original_amount * 100); // Convert to paise for Razorpay

    console.log('Creating order (server-calculated):', { 
      amount, 
      currency, 
      receipt, 
      payment_method,
      coupon_code,
      discount_amount,
      subtotal_amount,
      shipping_amount,
      tax_amount,
      total: original_amount
    });

    // Calculate payment amounts
    let razorpayAmount = amount;
    let advanceAmount = 0;
    let balanceAmount = 0;

    if (payment_method === 'cod') {
      // For COD, only charge advance amount via Razorpay
      advanceAmount = calculateAdvance(original_amount);
      balanceAmount = original_amount - advanceAmount;
      razorpayAmount = Math.round(advanceAmount * 100); // Convert to paise
      console.log('COD order: advance =', advanceAmount, ', balance =', balanceAmount);
    }

    // Create Razorpay order
    const razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + btoa(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: razorpayAmount,
        currency,
        receipt,
      }),
    });

    const razorpayOrder = await razorpayResponse.json();

    if (razorpayOrder.error) {
      // Log detailed error server-side, return generic message to client
      console.error('Razorpay error:', JSON.stringify(razorpayOrder.error, null, 2));
      return new Response(
        JSON.stringify({ error: 'Payment service error. Please try again.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Razorpay order created:', razorpayOrder.id);

    // Create order in database
    const { data: dbOrder, error: dbError } = await supabaseClient
      .from('orders')
      .insert({
        user_id: user.id,
        order_number: receipt,
        total_amount: original_amount,
        subtotal_amount: subtotal_amount,
        shipping_amount: shipping_amount,
        tax_amount: tax_amount,
        discount_amount: discount_amount,
        currency: original_currency,
        shipping_address,
        razorpay_order_id: razorpayOrder.id,
        status: 'pending',
        payment_status: 'pending',
        payment_method: payment_method,
        coupon_code: coupon_code || null,
        coupon_id: coupon_id || null,
        advance_amount: advanceAmount,
        balance_amount: balanceAmount,
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database error:', dbError);
      return new Response(
        JSON.stringify({ error: 'Failed to create order' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create order items
    const orderItems = items.map((item) => {
      const dbProduct = productPriceMap.get(item.product_id);
      return {
        order_id: dbOrder.id,
        product_id: item.product_id,
        product_name: dbProduct?.name || item.product_name,
        product_image: dbProduct?.image_urls?.[0] || dbProduct?.image_url || item.product_image,
        quantity: item.quantity,
        size: item.size,
        price: dbProduct?.price || item.price,
      };
    });

    const { error: itemsError } = await supabaseClient
      .from('order_items')
      .insert(orderItems);

    if (itemsError) {
      console.error('Order items error:', itemsError);
    }

    return new Response(
      JSON.stringify({
        order: razorpayOrder,
        key_id: RAZORPAY_KEY_ID,
        db_order_id: dbOrder.id,
        payment_method,
        advance_amount: advanceAmount,
        balance_amount: balanceAmount,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error in razorpay-order function:', error);
    return new Response(
      JSON.stringify({ error: 'Order processing failed. Please try again.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
