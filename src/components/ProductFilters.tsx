import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Star, X } from "lucide-react";
import { useState } from "react";

interface ProductFiltersProps {
  onFilterChange?: (filters: FilterState) => void;
  showSizeFilter?: boolean;
  showPetTypeFilter?: boolean;
  categories?: string[];
}

export interface FilterState {
  priceRange: [number, number];
  brands: string[];
  minRating: number;
  sizes: string[];
  petTypes: string[];
  categories: string[];
  inStockOnly: boolean;
}

export const ProductFilters = ({
  onFilterChange,
  showSizeFilter = false,
  showPetTypeFilter = true,
  categories = [],
}: ProductFiltersProps) => {
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [minRating, setMinRating] = useState(0);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedPetTypes, setSelectedPetTypes] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [inStockOnly, setInStockOnly] = useState(false);

  const brands = [
    "PawNutrition",
    "FelineFresh",
    "ArcticPup",
    "VitaPet",
    "CleanPaws",
    "StylePaws",
    "BrainPaws",
  ];

  const sizes = ["XS", "S", "M", "L", "XL"];
  const petTypes = ["Dog", "Cat", "Both"];

  const handleBrandToggle = (brand: string) => {
    const updated = selectedBrands.includes(brand)
      ? selectedBrands.filter((b) => b !== brand)
      : [...selectedBrands, brand];
    setSelectedBrands(updated);
    emitFilterChange({ brands: updated });
  };

  const handleSizeToggle = (size: string) => {
    const updated = selectedSizes.includes(size)
      ? selectedSizes.filter((s) => s !== size)
      : [...selectedSizes, size];
    setSelectedSizes(updated);
    emitFilterChange({ sizes: updated });
  };

  const handlePetTypeToggle = (type: string) => {
    const updated = selectedPetTypes.includes(type)
      ? selectedPetTypes.filter((t) => t !== type)
      : [...selectedPetTypes, type];
    setSelectedPetTypes(updated);
    emitFilterChange({ petTypes: updated });
  };

  const handleCategoryToggle = (category: string) => {
    const updated = selectedCategories.includes(category)
      ? selectedCategories.filter((c) => c !== category)
      : [...selectedCategories, category];
    setSelectedCategories(updated);
    emitFilterChange({ categories: updated });
  };

  const handleClearAll = () => {
    setPriceRange([0, 10000]);
    setSelectedBrands([]);
    setMinRating(0);
    setSelectedSizes([]);
    setSelectedPetTypes([]);
    setSelectedCategories([]);
    setInStockOnly(false);
    onFilterChange?.({
      priceRange: [0, 10000],
      brands: [],
      minRating: 0,
      sizes: [],
      petTypes: [],
      categories: [],
      inStockOnly: false,
    });
  };

  const emitFilterChange = (updates: Partial<FilterState>) => {
    onFilterChange?.({
      priceRange,
      brands: selectedBrands,
      minRating,
      sizes: selectedSizes,
      petTypes: selectedPetTypes,
      categories: selectedCategories,
      inStockOnly,
      ...updates,
    });
  };

  return (
    <div className="space-y-6 p-6 border rounded-lg bg-card">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-lg">Filters</h3>
        <Button variant="ghost" size="sm" onClick={handleClearAll}>
          <X className="w-4 h-4 mr-1" />
          Clear All
        </Button>
      </div>

      {/* Price Range */}
      <div className="space-y-3">
        <Label className="text-base font-medium">Price Range</Label>
        <div className="px-2">
          <Slider
            value={priceRange}
            onValueChange={(value) => {
              setPriceRange(value as [number, number]);
              emitFilterChange({ priceRange: value as [number, number] });
            }}
            max={10000}
            step={100}
            className="w-full"
          />
        </div>
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>₹{priceRange[0]}</span>
          <span>₹{priceRange[1]}+</span>
        </div>
      </div>

      {/* Pet Type Filter */}
      {showPetTypeFilter && (
        <div className="space-y-3">
          <Label className="text-base font-medium">Pet Type</Label>
          <div className="space-y-2">
            {petTypes.map((type) => (
              <div key={type} className="flex items-center space-x-2">
                <Checkbox
                  id={`pet-${type}`}
                  checked={selectedPetTypes.includes(type)}
                  onCheckedChange={() => handlePetTypeToggle(type)}
                />
                <Label htmlFor={`pet-${type}`} className="cursor-pointer font-normal">
                  {type}
                </Label>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <div className="space-y-3">
          <Label className="text-base font-medium">Category</Label>
          <div className="space-y-2">
            {categories.map((category) => (
              <div key={category} className="flex items-center space-x-2">
                <Checkbox
                  id={`cat-${category}`}
                  checked={selectedCategories.includes(category)}
                  onCheckedChange={() => handleCategoryToggle(category)}
                />
                <Label htmlFor={`cat-${category}`} className="cursor-pointer font-normal capitalize">
                  {category}
                </Label>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Brand Filter */}
      <div className="space-y-3">
        <Label className="text-base font-medium">Brand</Label>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {brands.map((brand) => (
            <div key={brand} className="flex items-center space-x-2">
              <Checkbox
                id={`brand-${brand}`}
                checked={selectedBrands.includes(brand)}
                onCheckedChange={() => handleBrandToggle(brand)}
              />
              <Label htmlFor={`brand-${brand}`} className="cursor-pointer font-normal">
                {brand}
              </Label>
            </div>
          ))}
        </div>
      </div>

      {/* Size Filter */}
      {showSizeFilter && (
        <div className="space-y-3">
          <Label className="text-base font-medium">Size</Label>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => (
              <Button
                key={size}
                variant={selectedSizes.includes(size) ? "default" : "outline"}
                size="sm"
                onClick={() => handleSizeToggle(size)}
              >
                {size}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Availability Filter */}
      <div className="space-y-3">
        <Label className="text-base font-medium">Availability</Label>
        <div className="flex items-center space-x-2">
          <Checkbox
            id="in-stock"
            checked={inStockOnly}
            onCheckedChange={(checked) => {
              setInStockOnly(!!checked);
              emitFilterChange({ inStockOnly: !!checked });
            }}
          />
          <Label htmlFor="in-stock" className="cursor-pointer font-normal">
            In Stock Only
          </Label>
        </div>
      </div>

      {/* Rating Filter */}
      <div className="space-y-3">
        <Label className="text-base font-medium">Minimum Rating</Label>
        <div className="space-y-2">
          {[4, 3, 2, 1].map((rating) => (
            <button
              key={rating}
              onClick={() => {
                setMinRating(rating);
                emitFilterChange({ minRating: rating });
              }}
              className={`flex items-center gap-2 w-full p-2 rounded-md transition-colors ${
                minRating === rating ? "bg-accent" : "hover:bg-accent/50"
              }`}
            >
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < rating ? "fill-primary text-primary" : "fill-muted text-muted"
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm">& Up</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
