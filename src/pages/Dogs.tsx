import { CategoryPageLayout } from "@/components/CategoryPageLayout";
import { ProductGrid } from "@/components/ProductGrid";
import { useProducts } from "@/hooks/useProducts";
import { FilterState } from "@/components/ProductFilters";
import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Dog, Heart, ShieldCheck, Sparkles } from "lucide-react";
import heroDogs from "@/assets/hero-dogs.jpg";

export default function Dogs() {
  const { data: products = [], isLoading } = useProducts({ petType: 'dog', includeOutOfStock: true });
  
  const [filters, setFilters] = useState<FilterState>({
    priceRange: [0, 10000],
    brands: [],
    minRating: 0,
    sizes: [],
    petTypes: [],
    categories: [],
    inStockOnly: false,
  });

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (product.price < filters.priceRange[0] || product.price > filters.priceRange[1]) {
        return false;
      }
      if (filters.brands.length > 0 && !filters.brands.includes(product.brand)) {
        return false;
      }
      if (product.rating < filters.minRating) {
        return false;
      }
      if (
        filters.sizes.length > 0 &&
        product.sizes &&
        !product.sizes.some((s) => filters.sizes.includes(s))
      ) {
        return false;
      }
      if (filters.categories.length > 0 && !filters.categories.includes(product.category)) {
        return false;
      }
      return true;
    });
  }, [products, filters]);

  return (
    <CategoryPageLayout
      heroImage={heroDogs}
      heroTitle="Everything for Your Dog"
      heroSubtitle="Premium products to keep your furry friend happy and healthy"
      onFilterChange={setFilters}
      showSizeFilter={true}
      showPetTypeFilter={false}
      categories={["Apparel", "Grooming", "Accessories"]} //, "Food", "Healthcare"
    >
      {/* Dog Care Features */}
      <section className="mb-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-primary/20">
          <CardContent className="p-6 text-center">
            <Dog className="w-10 h-10 mx-auto mb-3 text-primary" />
            <h3 className="font-semibold mb-2">All Breeds</h3>
            <p className="text-sm text-muted-foreground">Products for every size and breed</p>
          </CardContent>
        </Card>
        <Card className="border-secondary/20">
          <CardContent className="p-6 text-center">
            <ShieldCheck className="w-10 h-10 mx-auto mb-3 text-secondary" />
            <h3 className="font-semibold mb-2">Vet Approved</h3>
            <p className="text-sm text-muted-foreground">Trusted by veterinarians</p>
          </CardContent>
        </Card>
        <Card className="border-accent/20">
          <CardContent className="p-6 text-center">
            <Heart className="w-10 h-10 mx-auto mb-3 text-accent" />
            <h3 className="font-semibold mb-2">Premium Quality</h3>
            <p className="text-sm text-muted-foreground">Only the best for your pup</p>
          </CardContent>
        </Card>
        <Card className="border-primary/20">
          <CardContent className="p-6 text-center">
            <Sparkles className="w-10 h-10 mx-auto mb-3 text-primary" />
            <h3 className="font-semibold mb-2">Expert Picks</h3>
            <p className="text-sm text-muted-foreground">Curated by pet experts</p>
          </CardContent>
        </Card>
      </section>

      {/* Products Grid */}
      <ProductGrid products={filteredProducts} showFilters={true} loading={isLoading} />

      {/* Dog Size Guide */}
      <section className="mt-16 p-8 bg-accent/10 rounded-lg">
        <h2 className="text-2xl font-bold mb-6 text-center">Dog Size Guide</h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-center">
          {[
            { size: "XS", weight: "Under 5 Kg", breeds: "Chihuahua, Yorkie" },
            { size: "S", weight: "5-15 Kg", breeds: "Pug, Boston Terrier" },
            { size: "M", weight: "15-40 Kg", breeds: "Beagle, Cocker Spaniel" },
            { size: "L", weight: "40-70 Kg", breeds: "Labrador, Golden Retriever" },
            { size: "XL", weight: "Over 70 Kg", breeds: "German Shepherd, Mastiff" },
          ].map((item) => (
            <div key={item.size} className="p-4 bg-background rounded-lg">
              <div className="text-2xl font-bold text-primary mb-2">{item.size}</div>
              <div className="font-medium mb-1">{item.weight}</div>
              <div className="text-sm text-muted-foreground">{item.breeds}</div>
            </div>
          ))}
        </div>
      </section>
    </CategoryPageLayout>
  );
}
