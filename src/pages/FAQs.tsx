import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShoppingCart, Truck, RotateCcw, Package, User, CreditCard } from 'lucide-react';

const FAQs = () => {
  const companyName = import.meta.env.VITE_COMPANY_NAME || 'Dog Store';
  const companyAddress = import.meta.env.VITE_COMPANY_ADDRESS || '123 Shastripuram Road, Agra, Uttar Pradesh 282007';
  const companyPhone = import.meta.env.VITE_COMPANY_PHONE || '+911800123456';

  const faqCategories = [
    {
      title: 'Ordering',
      icon: ShoppingCart,
      faqs: [
        { q: 'How do I place an order?', a: 'Browse our products, add items to your cart, and proceed to checkout. You can pay using credit/debit cards, UPI, net banking, or cash on delivery.' },
        { q: 'Can I modify my order after placing it?', a: 'Orders can be modified within 1 hour of placement. Contact our support team immediately if you need to make changes.' },
        { q: 'How do I apply a coupon code?', a: 'Enter your coupon code in the "Promo Code" field during checkout and click "Apply". The discount will be reflected in your order total.' },
        { q: 'Is there a minimum order value?', a: 'No minimum order value is required. However, orders below ₹999 will have a delivery charge of ₹49.' },
      ],
    },
    {
      title: 'Shipping',
      icon: Truck,
      faqs: [
        { q: 'How long will delivery take?', a: 'Standard delivery takes 5-7 business days. Express delivery (available in select cities) takes 2-3 business days.' },
        { q: 'Do you deliver to my location?', a: 'We deliver to all major cities and towns across India. Enter your pincode at checkout to check delivery availability.' },
        { q: 'How can I track my order?', a: 'Once your order is shipped, you\'ll receive tracking details via email and SMS. You can also track from the "My Orders" page.' },
        { q: 'Do you offer international shipping?', a: 'Yes, we ship to select countries. International shipping rates and delivery times vary by destination.' },
      ],
    },
    {
      title: 'Returns & Refunds',
      icon: RotateCcw,
      faqs: [
        { q: 'What is your return policy?', a: 'Non-consumable items can be returned within 14 days of delivery. Items must be unused, unwashed, and in original packaging.' },
        { q: 'How do I initiate a return?', a: 'Go to "My Orders", select the order, and click "Request Return". Choose the reason and our team will process it within 48 hours.' },
        { q: 'When will I receive my refund?', a: 'Refunds are initiated within 48 hours of return approval. Bank refunds take 5-7 business days; UPI/wallet refunds take 2-3 days.' },
        { q: 'Can I exchange an item?', a: 'Yes, exchanges are available for apparel items (wrong size) within 7 days. The exchange is subject to stock availability.' },
      ],
    },
    {
      title: 'Products',
      icon: Package,
      faqs: [
        { q: 'Are your products authentic?', a: 'Yes, we only sell 100% authentic products sourced directly from manufacturers and authorized distributors.' },
        { q: 'How do I choose the right size?', a: 'Check our Size Guide page for detailed measurement instructions and size charts for dogs and cats.' },
        // { q: 'Are food products fresh?', a: 'Yes, all food products are stored in climate-controlled warehouses and shipped with adequate shelf life remaining.' },
        // { q: 'Do you have vet-approved products?', a: 'Many of our healthcare products are vet-recommended. Look for the "Vet Approved" badge on product pages.' },
      ],
    },
    {
      title: 'Account',
      icon: User,
      faqs: [
        { q: 'How do I create an account?', a: 'Click "Sign In" in the header, then "Create Account". You can sign up with your email or use Google sign-in.' },
        { q: 'I forgot my password. What should I do?', a: 'Click "Sign In", then "Forgot Password". Enter your email and we\'ll send you a password reset link.' },
        { q: 'How do I update my profile information?', a: 'Go to "My Account" from the user menu. You can update your name, phone, and manage saved addresses.' },
        { q: 'How do I delete my account?', a: `Contact our support team at support@${companyName.toLowerCase().replace(/\s+/g, '')}.com with your account deletion request.` },
      ],
    },
    {
      title: 'Payment',
      icon: CreditCard,
      faqs: [
        { q: 'What payment methods do you accept?', a: 'We accept credit/debit cards (Visa, Mastercard, Rupay), UPI, net banking, wallets, and cash on delivery.' },
        { q: 'Is my payment information secure?', a: 'Yes, all payments are processed through Razorpay, a PCI-DSS compliant payment gateway. We never store your card details.' },
        { q: 'Why was my payment declined?', a: 'Common reasons include incorrect card details, insufficient funds, or bank restrictions. Try another payment method or contact your bank.' },
        { q: 'Can I pay using EMI?', a: 'EMI options are available on select banks for orders above ₹3,000. Check available options at checkout.' },
      ],
    },
  ];

  return (
    <div className="min-h-screen font-inter">
      <Header />
      <main className="container mx-auto py-8 px-4">
        <h1 className="text-3xl font-bold mb-2">Frequently Asked Questions</h1>
        <p className="text-muted-foreground mb-8">Find answers to common questions about {companyName}</p>

        <div className="grid lg:grid-cols-2 gap-6">
          {faqCategories.map((category) => (
            <Card key={category.title}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <category.icon className="h-5 w-5 text-primary" />
                  {category.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {category.faqs.map((faq, idx) => (
                    <AccordionItem key={idx} value={`${category.title}-${idx}`}>
                      <AccordionTrigger className="text-left text-sm">
                        {faq.q}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground text-sm">
                        {faq.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mt-8">
          <CardContent className="pt-6 text-center">
            <h3 className="font-semibold mb-2">Still have questions?</h3>
            <p className="text-muted-foreground mb-4">Our support team is here to help!</p>
            <p className="text-sm">
              Email: <a href={`mailto:support@${companyName.toLowerCase().replace(/\s+/g, '')}.com`} className="text-primary hover:underline">support@{companyName.toLowerCase().replace(/\s+/g, '')}.com</a>
              {' '} | Phone: <a href={`tel:+911800123456`} className="text-primary hover:underline">{companyPhone}</a>
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default FAQs;
