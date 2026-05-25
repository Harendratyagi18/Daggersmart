import { CategoryPageLayout } from "@/components/CategoryPageLayout";
import { ProductGrid } from "@/components/ProductGrid";
import { useProducts } from "@/hooks/useProducts";
import { FilterState } from "@/components/ProductFilters";
import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Activity, ShieldCheck, Heart, Stethoscope } from "lucide-react";
import heroHealthcare from "@/assets/hero-healthcare.jpg";

export default function Healthcare() {
  const { data: products = [], isLoading } = useProducts({ category: 'Healthcare', includeOutOfStock: true });
  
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
      heroImage={heroHealthcare}
      heroTitle="Pet Healthcare & Wellness"
      heroSubtitle="Vet-approved products for your pet's health and wellbeing"
      onFilterChange={setFilters}
      showSizeFilter={false}
      showPetTypeFilter={true}
    >
      <section className="mb-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-primary/20">
          <CardContent className="p-6 text-center">
            <Stethoscope className="w-10 h-10 mx-auto mb-3 text-primary" />
            <h3 className="font-semibold mb-2">Vet Approved</h3>
            <p className="text-sm text-muted-foreground">Trusted by professionals</p>
          </CardContent>
        </Card>
        <Card className="border-secondary/20">
          <CardContent className="p-6 text-center">
            <ShieldCheck className="w-10 h-10 mx-auto mb-3 text-secondary" />
            <h3 className="font-semibold mb-2">Safe & Effective</h3>
            <p className="text-sm text-muted-foreground">Clinically tested formulas</p>
          </CardContent>
        </Card>
        <Card className="border-accent/20">
          <CardContent className="p-6 text-center">
            <Heart className="w-10 h-10 mx-auto mb-3 text-accent" />
            <h3 className="font-semibold mb-2">Preventive Care</h3>
            <p className="text-sm text-muted-foreground">Keep problems at bay</p>
          </CardContent>
        </Card>
        <Card className="border-primary/20">
          <CardContent className="p-6 text-center">
            <Activity className="w-10 h-10 mx-auto mb-3 text-primary" />
            <h3 className="font-semibold mb-2">Active Health</h3>
            <p className="text-sm text-muted-foreground">Support vitality</p>
          </CardContent>
        </Card>
      </section>

      <ProductGrid products={filteredProducts} showFilters={true} loading={isLoading} />
    </CategoryPageLayout>
  );
}
