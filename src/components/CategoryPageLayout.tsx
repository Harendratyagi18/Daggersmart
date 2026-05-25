import { ReactNode, useState } from "react";
import Header from "./Header";
import Footer from "./Footer";
import { ProductFilters, FilterState } from "./ProductFilters";
import { Button } from "./ui/button";
import { SlidersHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";

interface CategoryPageLayoutProps {
  heroImage: string;
  heroTitle: string;
  heroSubtitle: string;
  children: ReactNode;
  onFilterChange?: (filters: FilterState) => void;
  showSizeFilter?: boolean;
  showPetTypeFilter?: boolean;
  categories?: string[];
}

export const CategoryPageLayout = ({
  heroImage,
  heroTitle,
  heroSubtitle,
  children,
  onFilterChange,
  showSizeFilter,
  showPetTypeFilter,
  categories,
}: CategoryPageLayoutProps) => {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      {/* Hero Section */}
      <section
        className="relative h-[300px] bg-cover bg-center flex items-center justify-center"
        style={{
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url(${heroImage})`,
        }}
      >
        <div className="text-center text-white animate-fade-in">
          <h1 className="text-5xl font-bold mb-4">{heroTitle}</h1>
          <p className="text-xl">{heroSubtitle}</p>
        </div>
      </section>

      {/* Breadcrumb */}
      <div className="container mx-auto px-4 py-4">
        <nav className="text-sm text-muted-foreground">
          <a href="/" className="hover:text-primary">Home</a>
          <span className="mx-2">/</span>
          <span className="text-foreground">{heroTitle}</span>
        </nav>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 flex-grow">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Desktop Filters Sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-4">
              <ProductFilters
                onFilterChange={onFilterChange}
                showSizeFilter={showSizeFilter}
                showPetTypeFilter={showPetTypeFilter}
                categories={categories}
              />
            </div>
          </aside>

          {/* Mobile Filters Button */}
          <div className="lg:hidden">
            <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="w-full">
                  <SlidersHorizontal className="w-4 h-4 mr-2" />
                  Filters
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] overflow-y-auto">
                <ProductFilters
                  onFilterChange={(filters) => {
                    onFilterChange?.(filters);
                    setMobileFiltersOpen(false);
                  }}
                  showSizeFilter={showSizeFilter}
                  showPetTypeFilter={showPetTypeFilter}
                  categories={categories}
                />
              </SheetContent>
            </Sheet>
          </div>

          {/* Product Grid */}
          <main className="flex-1">{children}</main>
        </div>
      </div>

      <Footer />
    </div>
  );
};
