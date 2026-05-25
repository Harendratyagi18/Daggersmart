import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createHmac } from "https://deno.land/std@0.168.0/node/crypto.ts";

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

const RAZORPAY_KEY_SECRET = Deno.env.get('RAZORPAY_KEY_SECRET')!;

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

    // Get the user from the JWT token
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('No authorization header');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

    if (userError || !user) {
      console.error('Invalid user token:', userError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, order_id } = await req.json();

    console.log('Verifying payment for user:', user.id, { razorpay_order_id, razorpay_payment_id, order_id });

    // Verify the order belongs to the authenticated user and get order details
    const { data: order, error: orderError } = await supabaseClient
      .from('orders')
      .select('id, user_id, payment_method, coupon_id, order_number, total_amount, advance_amount, balance_amount, currency')
      .eq('id', order_id)
      .single();

    if (orderError || !order) {
      console.error('Order not found:', orderError);
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (order.user_id !== user.id) {
      console.error('Order does not belong to user:', { orderId: order_id, orderUserId: order.user_id, requestUserId: user.id });
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify Razorpay signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      console.error('Signature verification failed');
      throw new Error('Invalid payment signature');
    }

    console.log('Signature verified successfully');

    // Determine payment status based on payment method
    const paymentStatus = order.payment_method === 'cod' ? 'advance_paid' : 'completed';
    const orderStatus = 'processing';

    // Update order status
    const { error: updateError } = await supabaseClient
      .from('orders')
      .update({
        payment_status: paymentStatus,
        status: orderStatus,
        razorpay_payment_id,
        razorpay_signature,
      })
      .eq('id', order_id);

    if (updateError) {
      console.error('Update error:', updateError);
      throw new Error('Failed to update order');
    }

    // Record transaction in transactions table
    const isCOD = order.payment_method === 'cod';
    const transactionType = isCOD ? 'cod_advance' : 'payment';
    const transactionAmount = isCOD ? Number(order.advance_amount) : Number(order.total_amount);
    const transactionDescription = isCOD 
      ? `COD advance payment for order #${order.order_number}`
      : `Full payment for order #${order.order_number}`;

    console.log('Recording transaction:', { transactionType, transactionAmount, orderId: order_id });

    const { error: txnError } = await supabaseClient
      .from('transactions')
      .insert({
        order_id: order_id,
        user_id: user.id,
        type: transactionType,
        amount: transactionAmount,
        currency: order.currency || 'INR',
        payment_method: 'razorpay',
        razorpay_payment_id: razorpay_payment_id,
        status: 'completed',
        description: transactionDescription,
      });

    if (txnError) {
      console.error('Transaction recording error:', txnError);
      // Don't fail the payment verification if transaction recording fails
    } else {
      console.log('Transaction recorded successfully');
    }

    // Note: Coupon usage is NOT recorded here anymore
    // It will be recorded when the order is confirmed/delivered

    // Auto-create Shiprocket shipment after successful payment
    console.log('Creating Shiprocket shipment for order:', order_id);
    try {
      const shiprocketResponse = await fetch(
        `${Deno.env.get('SUPABASE_URL')}/functions/v1/shiprocket-create-order`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          },
          body: JSON.stringify({ orderId: order_id }),
        }
      );

      const shiprocketData = await shiprocketResponse.json();
      
      if (shiprocketResponse.ok) {
        console.log('Shiprocket shipment created successfully:', shiprocketData);
      } else {
        console.error('Shiprocket shipment creation failed:', shiprocketData);
        // Don't fail the payment verification if Shiprocket fails
      }
    } catch (shiprocketError) {
      console.error('Error calling Shiprocket:', shiprocketError);
      // Don't fail the payment verification if Shiprocket fails
    }

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error in verify-payment function:', error);
    return new Response(
      JSON.stringify({ error: 'Payment verification failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
