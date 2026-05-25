import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';

const OrderConfirmationPage = () => {
  const [searchParams] = useSearchParams();
  const orderNumber = searchParams.get('order');

  return (
    <div className="min-h-screen font-inter">
      <Header />
      <main className="container mx-auto py-16 px-4">
        <Card className="max-w-2xl mx-auto">
          <CardContent className="pt-8 text-center space-y-6">
            <CheckCircle className="w-20 h-20 mx-auto text-green-500" />
            <h1 className="text-3xl font-bold">Order Confirmed!</h1>
            <p className="text-xl text-muted-foreground">
              Thank you for your order
            </p>
            {orderNumber && (
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Order Number</p>
                <p className="text-2xl font-bold">{orderNumber}</p>
              </div>
            )}
            <p className="text-muted-foreground">
              We've sent a confirmation email with your order details. Your items will be shipped soon.
            </p>
            <div className="flex gap-4 justify-center pt-4">
              <Button asChild size="lg">
                <Link to="/orders">View Orders</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/">Continue Shopping</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

const OrderConfirmation = () => (
  <ProtectedRoute>
    <OrderConfirmationPage />
  </ProtectedRoute>
);

export default OrderConfirmation;
