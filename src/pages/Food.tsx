import { CategoryPageLayout } from "@/components/CategoryPageLayout";
import { ProductGrid } from "@/components/ProductGrid";
import { useProducts } from "@/hooks/useProducts";
import { FilterState } from "@/components/ProductFilters";
import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Leaf, ShieldCheck, Award, Heart } from "lucide-react";
import heroFood from "@/assets/hero-food.jpg";

export default function Food() {
  const { data: products = [], isLoading } = useProducts({ category: 'Food', includeOutOfStock: true });
  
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
      if (filters.petTypes.length > 0) {
        const selectedTypes = filters.petTypes.map((t) => t.toLowerCase());
        if (!product.pet_type.some(pt => selectedTypes.includes(pt))) return false;
      }
      return true;
    });
  }, [products, filters]);

  return (
    <CategoryPageLayout
      heroImage={heroFood}
      heroTitle="Premium Pet Nutrition"
      heroSubtitle="Wholesome, nutritious meals for healthy, happy pets"
      onFilterChange={setFilters}
      showSizeFilter={false}
      showPetTypeFilter={true}
    >
      <section className="mb-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-primary/20">
          <CardContent className="p-6 text-center">
            <Leaf className="w-10 h-10 mx-auto mb-3 text-primary" />
            <h3 className="font-semibold mb-2">Natural Ingredients</h3>
            <p className="text-sm text-muted-foreground">No artificial preservatives</p>
          </CardContent>
        </Card>
        <Card className="border-secondary/20">
          <CardContent className="p-6 text-center">
            <ShieldCheck className="w-10 h-10 mx-auto mb-3 text-secondary" />
            <h3 className="font-semibold mb-2">Vet Formulated</h3>
            <p className="text-sm text-muted-foreground">Scientifically balanced</p>
          </CardContent>
        </Card>
        <Card className="border-accent/20">
          <CardContent className="p-6 text-center">
            <Award className="w-10 h-10 mx-auto mb-3 text-accent" />
            <h3 className="font-semibold mb-2">Award Winning</h3>
            <p className="text-sm text-muted-foreground">Top-rated formulas</p>
          </CardContent>
        </Card>
        <Card className="border-primary/20">
          <CardContent className="p-6 text-center">
            <Heart className="w-10 h-10 mx-auto mb-3 text-primary" />
            <h3 className="font-semibold mb-2">Made with Love</h3>
            <p className="text-sm text-muted-foreground">Quality you can trust</p>
          </CardContent>
        </Card>
      </section>

      <ProductGrid products={filteredProducts} showFilters={true} loading={isLoading} />
    </CategoryPageLayout>
  );
}
