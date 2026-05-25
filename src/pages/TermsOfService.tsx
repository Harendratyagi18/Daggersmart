import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
const TermsOfService = () => {
  const companyName = import.meta.env.VITE_COMPANY_NAME || 'Dog Store';
  const companyAddress = import.meta.env.VITE_COMPANY_ADDRESS || '123 Shastripuram Road, Agra, Uttar Pradesh 282007';

  return <div className="min-h-screen font-inter">
    <Header />
    <main className="container mx-auto py-8 px-4 max-w-4xl">
      <h1 className="text-3xl font-bold mb-2">Terms of Service</h1>
      <p className="text-muted-foreground mb-8">Last updated: December 2024</p>

      <Card>
        <CardContent className="pt-6 prose prose-sm max-w-none">
          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">1. Acceptance of Terms</h2>
            <p className="text-muted-foreground">
              By accessing and using {companyName} ("the Website"), you agree to be bound by these
              Terms of Service. If you do not agree to these terms, please do not use our services.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">2. Account Registration</h2>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>You must be 18 years or older to create an account</li>
              <li>You are responsible for maintaining the confidentiality of your account</li>
              <li>You must provide accurate and complete information</li>
              <li>You are responsible for all activities under your account</li>
              <li>We reserve the right to suspend or terminate accounts for violations</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">3. Products and Pricing</h2>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>All prices are displayed in Indian Rupees (INR) or US Dollars (USD)</li>
              <li>Prices are subject to change without notice</li>
              <li>We reserve the right to correct pricing errors</li>
              <li>Product availability is not guaranteed</li>
              <li>We may limit quantities purchased per person</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">4. Orders and Payment</h2>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>All orders are subject to acceptance and availability</li>
              <li>We reserve the right to refuse or cancel any order</li>
              <li>Payment must be received before order processing</li>
              <li>You agree to pay all charges, including shipping and taxes</li>
              <li>COD orders require verification before dispatch</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">5. Shipping and Delivery</h2>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>Delivery times are estimates and not guaranteed</li>
              <li>Risk of loss transfers upon delivery to carrier</li>
              <li>We are not responsible for delays due to customs or carriers</li>
              <li>Signature may be required for high-value orders</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">6. Returns and Refunds</h2>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>Returns must be initiated within 14 days of delivery</li>
              <li>Items must be unused and in original packaging</li>
              <li>Consumables are non-returnable unless defective</li>
              <li>Refunds are processed within 7-14 business days</li>
              <li>Original shipping charges are non-refundable</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">7. Product Information</h2>
            <p className="text-muted-foreground">
              We strive to provide accurate product descriptions and images. However, we do not
              warrant that descriptions, colors, or other content is accurate, complete, or error-free.
              Product packaging may vary from images shown.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">8. User Conduct</h2>
            <p className="text-muted-foreground mb-4">You agree not to:</p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>Use the website for any unlawful purpose</li>
              <li>Attempt to gain unauthorized access to our systems</li>
              <li>Interfere with or disrupt the website's functionality</li>
              <li>Post false or misleading reviews</li>
              <li>Use automated tools to access the website</li>
              <li>Resell products without authorization</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">9. Intellectual Property</h2>
            <p className="text-muted-foreground">
              All content on this website, including text, graphics, logos, and images, is the
              property of {companyName} and protected by intellectual property laws. You may not
              reproduce, distribute, or create derivative works without our written consent.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">10. Limitation of Liability</h2>
            <p className="text-muted-foreground">
              {companyName} shall not be liable for any indirect, incidental, special, or consequential
              damages arising from your use of our services. Our total liability shall not exceed
              the amount paid by you for the specific product or service in question.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">11. Indemnification</h2>
            <p className="text-muted-foreground">
              You agree to indemnify and hold {companyName} harmless from any claims, damages, or
              expenses arising from your violation of these terms or your use of our services.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">12. Governing Law</h2>
            <p className="text-muted-foreground">
              These terms shall be governed by the laws of India. Any disputes shall be subject
              to the exclusive jurisdiction of courts in Bangalore, Karnataka.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-4">13. Contact Information</h2>
            <p className="text-muted-foreground">
              For questions about these Terms of Service, contact us at:<br />
              Email: <a href="mailto:legal@{companyName}.com" className="text-primary hover:underline">legal@{companyName}.com</a><br />
              Address: {companyName} Pvt. Ltd., {companyAddress}
            </p>
          </section>
        </CardContent>
      </Card>
    </main>
    <Footer />
  </div>;
};
export default TermsOfService;