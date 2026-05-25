import { CategoryPageLayout } from "@/components/CategoryPageLayout";
import { ProductGrid } from "@/components/ProductGrid";
import { useProducts } from "@/hooks/useProducts";
import { FilterState } from "@/components/ProductFilters";
import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Cat, Heart, ShieldCheck, Sparkles } from "lucide-react";
import heroCats from "@/assets/hero-cats.jpg";

export default function Cats() {
  const { data: products = [], isLoading } = useProducts({ petType: 'cat', includeOutOfStock: true });
  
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
      if (product.price < filters.priceRange[0] || product.price > filters.priceRange[1]) return false;
      if (filters.brands.length > 0 && !filters.brands.includes(product.brand)) return false;
      if (product.rating < filters.minRating) return false;
      if (filters.sizes.length > 0 && product.sizes && !product.sizes.some((s) => filters.sizes.includes(s))) return false;
      if (filters.categories.length > 0 && !filters.categories.includes(product.category)) return false;
      return true;
    });
  }, [products, filters]);

  return (
    <CategoryPageLayout
      heroImage={heroCats}
      heroTitle="Perfect Products for Your Cat"
      heroSubtitle="Everything your feline friend needs for a happy, healthy life"
      onFilterChange={setFilters}
      showSizeFilter={true}
      showPetTypeFilter={false}
      categories={["Grooming", "Accessories"]} //, "Food", "Healthcare"]}
    >
      <section className="mb-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-primary/20">
          <CardContent className="p-6 text-center">
            <Cat className="w-10 h-10 mx-auto mb-3 text-primary" />
            <h3 className="font-semibold mb-2">All Life Stages</h3>
            <p className="text-sm text-muted-foreground">Kitten to senior care</p>
          </CardContent>
        </Card>
        <Card className="border-secondary/20">
          <CardContent className="p-6 text-center">
            <ShieldCheck className="w-10 h-10 mx-auto mb-3 text-secondary" />
            <h3 className="font-semibold mb-2">Vet Recommended</h3>
            <p className="text-sm text-muted-foreground">Expert-approved products</p>
          </CardContent>
        </Card>
        <Card className="border-accent/20">
          <CardContent className="p-6 text-center">
            <Heart className="w-10 h-10 mx-auto mb-3 text-primary" />
            <h3 className="font-semibold mb-2">Cat Approved</h3>
            <p className="text-sm text-muted-foreground">Tested by feline experts</p>
          </CardContent>
        </Card>
        <Card className="border-primary/20">
          <CardContent className="p-6 text-center">
            <Sparkles className="w-10 h-10 mx-auto mb-3 text-secondary" />
            <h3 className="font-semibold mb-2">Premium Selection</h3>
            <p className="text-sm text-muted-foreground">Quality guaranteed</p>
          </CardContent>
        </Card>
      </section>

      <ProductGrid products={filteredProducts} showFilters={true} loading={isLoading} />
    </CategoryPageLayout>
  );
}
