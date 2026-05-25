import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Truck, RotateCcw, Clock, Shield, Package, CheckCircle } from 'lucide-react';

const ShippingReturns = () => {
  return (
    <div className="min-h-screen font-inter">
      <Header />
      <main className="container mx-auto py-8 px-4">
        <h1 className="text-3xl font-bold mb-8">Shipping & Returns</h1>

        {/* Shipping Information */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
            <Truck className="h-6 w-6 text-primary" />
            Shipping Information
          </h2>
          
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Package className="h-5 w-5 text-primary" />
                  Standard Delivery
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-2">5-7 business days</p>
                <p className="font-semibold">Free on orders above ₹999</p>
                <p className="text-sm text-muted-foreground">₹49 for orders below ₹999</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Clock className="h-5 w-5 text-primary" />
                  Express Delivery
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-2">2-3 business days</p>
                <p className="font-semibold">₹99 flat rate</p>
                <p className="text-sm text-muted-foreground">Available in select cities</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Shield className="h-5 w-5 text-primary" />
                  Cash on Delivery
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-2">Pay when you receive</p>
                <p className="font-semibold">₹29 COD charges</p>
                <p className="text-sm text-muted-foreground">Available on orders up to ₹10,000</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Shipping Policy Details</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li>• Orders placed before 2 PM are shipped the same day</li>
                <li>• We ship to all major cities and towns across India</li>
                <li>• Tracking details are sent via email and SMS once shipped</li>
                <li>• International shipping is available to select countries</li>
                <li>• Perishable items (food) are shipped with cold packaging</li>
              </ul>
            </CardContent>
          </Card>
        </section>

        {/* Returns Policy */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
            <RotateCcw className="h-6 w-6 text-primary" />
            Returns & Refunds
          </h2>

          <Card className="mb-6">
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Return Policy</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li>• <strong>Non-consumable items:</strong> 14-day return window from delivery date</li>
                <li>• <strong>Consumable items (food, treats):</strong> No returns unless defective or expired</li>
                <li>• <strong>Apparel:</strong> Exchange available for wrong size within 7 days</li>
                <li>• Items must be unused, unwashed, and in original packaging</li>
                <li>• Keep original tags attached for apparel returns</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Refund Process</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li>• Refunds are initiated within 48 hours of return approval</li>
                <li>• Bank refunds: 5-7 business days</li>
                <li>• UPI/Wallet refunds: 2-3 business days</li>
                <li>• COD orders: Refunded to bank account or store credit</li>
              </ul>
            </CardContent>
          </Card>

          <h3 className="font-semibold mb-4">How to Request a Return</h3>
          <div className="grid md:grid-cols-4 gap-4">
            {[
              { step: 1, title: 'Go to Orders', desc: 'Navigate to My Orders page' },
              { step: 2, title: 'Select Item', desc: 'Find the item you want to return' },
              { step: 3, title: 'Request Return', desc: 'Click "Request Return" and select reason' },
              { step: 4, title: 'Ship Back', desc: 'Pack and ship using the provided label' },
            ].map((item) => (
              <Card key={item.step}>
                <CardContent className="pt-6 text-center">
                  <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto mb-3 font-bold">
                    {item.step}
                  </div>
                  <h4 className="font-semibold mb-1">{item.title}</h4>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Non-returnable items */}
        <section>
          <h2 className="text-2xl font-semibold mb-6">Non-Returnable Items</h2>
          <Card>
            <CardContent className="pt-6">
              <ul className="grid md:grid-cols-2 gap-2 text-muted-foreground">
                <li>• Opened pet food and treats</li>
                <li>• Used grooming products</li>
                <li>• Personalized/customized items</li>
                <li>• Items marked as "Final Sale"</li>
                <li>• Products without original packaging</li>
                <li>• Items returned after 14 days</li>
              </ul>
            </CardContent>
          </Card>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ShippingReturns;
