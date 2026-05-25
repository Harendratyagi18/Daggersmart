import Header from "@/components/Header";
import Hero from "@/components/Hero";
// import Categories from "@/components/Categories";
import FeaturedProducts from "@/components/FeaturedProducts";
import TrustBadges from "@/components/TrustBadges";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";

const Index = () => {
  return (
    <div className="min-h-screen font-inter">
      <Header />
      <main>
        <Hero />
        <TrustBadges />
        {/* <Categories /> */}
        <FeaturedProducts />
        <WhatsAppButton />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
