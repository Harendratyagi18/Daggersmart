import { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ProductGrid } from "@/components/ProductGrid";
import { useProducts } from "@/hooks/useProducts";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ProductCardSkeleton } from "@/components/skeletons/ProductCardSkeleton";
import { ProductFilters, FilterState } from "@/components/ProductFilters";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Filter, ArrowUpDown } from "lucide-react";

const CATEGORIES = ['Grooming', 'Apparel', 'Accessories']; //, 'Food', 'Healthcare'];

type SortOption = 'relevance' | 'price-low' | 'price-high' | 'rating' | 'newest';

export default function SearchResults() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const { data: products = [], isLoading } = useProducts({ includeOutOfStock: true });
  const [filters, setFilters] = useState<FilterState>({
    priceRange: [0, 100],
    brands: [],
    minRating: 0,
    sizes: [],
    petTypes: [],
    categories: [],
    inStockOnly: false,
  });
  const [sortBy, setSortBy] = useState<SortOption>('relevance');

  // First filter by search query
  const searchResults = useMemo(() => {
    return products.filter((product) => {
      const searchLower = query.toLowerCase();
      return (
        product.name.toLowerCase().includes(searchLower) ||
        product.brand.toLowerCase().includes(searchLower) ||
        product.category.toLowerCase().includes(searchLower) ||
        (product.tags?.some((tag) => tag.toLowerCase().includes(searchLower)) ?? false) ||
        (product.description?.toLowerCase().includes(searchLower) ?? false)
      );
    });
  }, [products, query]);

  // Then apply additional filters
  const filteredResults = useMemo(() => {
    return searchResults.filter((product) => {
      // Price filter (convert percentage to actual price range)
      const maxPrice = Math.max(...products.map(p => p.price), 10000);
      const minPrice = (filters.priceRange[0] / 100) * maxPrice;
      const maxPriceFilter = (filters.priceRange[1] / 100) * maxPrice;
      if (product.price < minPrice || product.price > maxPriceFilter) return false;

      // Brand filter
      if (filters.brands.length > 0 && !filters.brands.includes(product.brand)) return false;

      // Rating filter
      if (filters.minRating > 0 && product.rating < filters.minRating) return false;

      // Category filter
      if (filters.categories.length > 0 && !filters.categories.includes(product.category)) return false;

      // Pet type filter
      if (filters.petTypes.length > 0) {
        const petTypesLower = filters.petTypes.map(p => p.toLowerCase());
        const hasMatch = product.pet_type.some(pt => 
          petTypesLower.includes(pt.toLowerCase()) || 
          petTypesLower.includes('both')
        );
        if (!hasMatch) return false;
      }

      // In stock filter
      if (filters.inStockOnly && !product.in_stock) return false;

      return true;
    });
  }, [searchResults, filters, products]);

  // Apply sorting
  const sortedResults = useMemo(() => {
    const results = [...filteredResults];
    
    switch (sortBy) {
      case 'price-low':
        return results.sort((a, b) => a.price - b.price);
      case 'price-high':
        return results.sort((a, b) => b.price - a.price);
      case 'rating':
        return results.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      case 'newest':
        return results.sort((a, b) => 
          new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        );
      case 'relevance':
      default:
        return results;
    }
  }, [filteredResults, sortBy]);

  const handleFilterChange = (newFilters: FilterState) => {
    setFilters(newFilters);
  };

  const FiltersContent = (
    <ProductFilters
      onFilterChange={handleFilterChange}
      showPetTypeFilter={true}
      showSizeFilter={false}
      categories={CATEGORIES}
    />
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <div className="container mx-auto px-4 py-8 flex-grow">
        {/* Search Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            Search Results for "{query}"
          </h1>
          <p className="text-muted-foreground">
            {isLoading ? "Searching..." : `Found ${sortedResults.length} product${sortedResults.length !== 1 ? "s" : ""}`}
          </p>
        </div>

        {/* Results with Filters */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : searchResults.length > 0 ? (
          <div className="flex gap-8">
            {/* Desktop Filters Sidebar */}
            <aside className="hidden lg:block w-64 flex-shrink-0">
              {FiltersContent}
            </aside>

            {/* Main Content */}
            <div className="flex-1">
              {/* Mobile Filter Button & Sort */}
              <div className="flex gap-2 mb-4">
                <div className="lg:hidden flex-1">
                  <Sheet>
                    <SheetTrigger asChild>
                      <Button variant="outline" className="w-full">
                        <Filter className="mr-2 h-4 w-4" />
                        Filters
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-80 overflow-y-auto">
                      {FiltersContent}
                    </SheetContent>
                  </Sheet>
                </div>
                
                {/* Sort Dropdown */}
                <Select value={sortBy} onValueChange={(value: SortOption) => setSortBy(value)}>
                  <SelectTrigger className="w-full lg:w-48">
                    <ArrowUpDown className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="relevance">Relevance</SelectItem>
                    <SelectItem value="price-low">Price: Low to High</SelectItem>
                    <SelectItem value="price-high">Price: High to Low</SelectItem>
                    <SelectItem value="rating">Highest Rated</SelectItem>
                    <SelectItem value="newest">Newest First</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {sortedResults.length > 0 ? (
                <ProductGrid products={sortedResults} showFilters={false} />
              ) : (
                <div className="text-center py-16">
                  <h2 className="text-xl font-semibold mb-4">No products match your filters</h2>
                  <p className="text-muted-foreground mb-4">
                    Try adjusting your filters or clearing them to see more results.
                  </p>
                  <Button variant="outline" onClick={() => setFilters({
                    priceRange: [0, 100],
                    brands: [],
                    minRating: 0,
                    sizes: [],
                    petTypes: [],
                    categories: [],
                    inStockOnly: false,
                  })}>
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-16">
            <h2 className="text-2xl font-semibold mb-4">No products found</h2>
            <p className="text-muted-foreground mb-8">
              We couldn't find any products matching "{query}". Try different keywords or browse our categories.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <Button asChild>
                <Link to="/dogs">Shop Dogs</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/cats">Shop Cats</Link>
              </Button>
              {/* <Button asChild variant="outline">
                <Link to="/food">Shop Food</Link>
              </Button> */}
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}