import { CategoryPageLayout } from "@/components/CategoryPageLayout";
import { ProductGrid } from "@/components/ProductGrid";
import { useProducts } from "@/hooks/useProducts";
import { FilterState } from "@/components/ProductFilters";
import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Ruler, CloudRain, Snowflake, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import heroApparel from "@/assets/hero-apparel.jpg";

export default function Apparel() {
  const { data: products = [], isLoading } = useProducts({ category: 'Apparel', includeOutOfStock: true });
  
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
      if (filters.petTypes.length > 0) {
        const selectedTypes = filters.petTypes.map((t) => t.toLowerCase());
        if (!product.pet_type.some(pt => selectedTypes.includes(pt))) return false;
      }
      return true;
    });
  }, [products, filters]);

  return (
    <CategoryPageLayout
      heroImage={heroApparel}
      heroTitle="Pet Apparel & Style"
      heroSubtitle="Fashion meets function - keep your pet comfortable in any weather"
      onFilterChange={setFilters}
      showSizeFilter={true}
      showPetTypeFilter={true}
    >
      <section className="mb-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-primary/20">
          <CardContent className="p-6 text-center">
            <Snowflake className="w-10 h-10 mx-auto mb-3 text-primary" />
            <h3 className="font-semibold mb-2">Winter Warmth</h3>
            <p className="text-sm text-muted-foreground">Insulated jackets & sweaters</p>
          </CardContent>
        </Card>
        <Card className="border-secondary/20">
          <CardContent className="p-6 text-center">
            <CloudRain className="w-10 h-10 mx-auto mb-3 text-secondary" />
            <h3 className="font-semibold mb-2">Rain Protection</h3>
            <p className="text-sm text-muted-foreground">Waterproof raincoats</p>
          </CardContent>
        </Card>
        <Card className="border-accent/20">
          <CardContent className="p-6 text-center">
            <Sun className="w-10 h-10 mx-auto mb-3 text-accent" />
            <h3 className="font-semibold mb-2">Summer Comfort</h3>
            <p className="text-sm text-muted-foreground">Breathable & cooling</p>
          </CardContent>
        </Card>
        <Card className="border-primary/20">
          <CardContent className="p-6 text-center">
            <Ruler className="w-10 h-10 mx-auto mb-3 text-primary" />
            <h3 className="font-semibold mb-2">Perfect Fit</h3>
            <p className="text-sm text-muted-foreground">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="link" className="p-0 h-auto text-sm">View size guide</Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl">
                  <DialogHeader>
                    <DialogTitle>Pet Apparel Size Guide</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6">
                    <div>
                      <h4 className="font-semibold mb-3">How to Measure Your Pet</h4>
                      <ol className="list-decimal list-inside space-y-2 text-sm">
                        <li><strong>Neck:</strong> Measure around the base of the neck</li>
                        <li><strong>Chest:</strong> Measure the widest part of the chest</li>
                        <li><strong>Back Length:</strong> Measure from neck to tail base</li>
                      </ol>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </p>
          </CardContent>
        </Card>
      </section>

      <ProductGrid products={filteredProducts} showFilters={true} loading={isLoading} />
    </CategoryPageLayout>
  );
}
