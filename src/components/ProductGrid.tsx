import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, ShoppingCart, Heart } from "lucide-react";
import { Product } from "@/hooks/useProducts";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useCart } from "@/contexts/CartContext";
import { useFavorites } from "@/contexts/FavoritesContext";
import { ProductGridSkeleton } from "@/components/skeletons/ProductCardSkeleton";
import { ProductImageCarousel } from "@/components/ProductImageCarousel";


interface ProductGridProps {
  products: Product[];
  showFilters?: boolean;
  loading?: boolean;
}

export const ProductGrid = ({ products, showFilters = false, loading = false }: ProductGridProps) => {
  const [sortBy, setSortBy] = useState<"default" | "price-low" | "price-high" | "rating">("default");
  const { formatPrice } = useCurrency();
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();

  const sortedProducts = [...products].sort((a, b) => {
    switch (sortBy) {
      case "price-low":
        return a.price - b.price;
      case "price-high":
        return b.price - a.price;
      case "rating":
        return b.rating - a.rating;
      default:
        return 0;
    }
  });

  return (
    <div className="w-full">
      {showFilters && (
        <div className="flex justify-between items-center mb-6">
          <p className="text-muted-foreground">
            Showing {products.length} product{products.length !== 1 ? "s" : ""}
          </p>
          <div className="flex gap-2 items-center">
            <label htmlFor="sort" className="text-sm text-muted-foreground">
              Sort by:
            </label>
            <select
              id="sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="border border-input rounded-md px-3 py-1.5 text-sm bg-background"
            >
              <option value="default">Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>
      )}
      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {sortedProducts.map((product) => (
            <Link key={product.id} to={`/product/${product.id}`}>
            <Card
            className="group hover:shadow-lg transition-all duration-300 animate-fade-in overflow-hidden"
          >
            <div className="relative overflow-hidden bg-muted h-64">
              <ProductImageCarousel 
                images={product.image_urls?.length ? product.image_urls : [product.image_url]}
                videoUrl={product.video_url}
                alt={product.name}
              />
              {product.badge && (
                <Badge
                  className={`absolute top-3 left-3 ${product.badge_color || 'bg-primary'} text-white`}
                >
                  {product.badge}
                </Badge>
              )}
              {!product.in_stock && (
                <Badge variant="destructive" className="absolute top-3 right-3">
                  Out of Stock
                </Badge>
              )}
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-3 right-3 h-9 w-9 rounded-full bg-background/80 backdrop-blur hover:bg-background hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFavorite(product.id);
                }}
              >
                <Heart className={`h-4 w-4 ${isFavorite(product.id) ? 'fill-primary text-primary' : ''}`} />
              </Button>
            </div>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">{product.brand}</p>
              <h3 className="font-semibold text-base mb-2 line-clamp-2 min-h-[48px]">{product.name}</h3>
              <div className="flex items-center gap-1 mb-3">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.floor(product.rating)
                          ? "fill-primary text-primary"
                          : "fill-muted text-muted"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">({product.reviews})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-primary">{formatPrice(product.price)}</span>
                {product.original_price && (
                  <span className="text-sm text-muted-foreground line-through">
                    {formatPrice(product.original_price)}
                  </span>
                )}
                {product.unit && product.unit !== 'piece' && (
                  <span className="text-xs text-muted-foreground">/ {product.unit}</span>
                )}
              </div>
            </CardContent>
            <CardFooter className="p-4 pt-0">
              <Button 
                className="w-full" 
                disabled={!product.in_stock}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(product.id); }}
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                {product.in_stock ? "Add to Cart" : "Out of Stock"}
              </Button>
            </CardFooter>
          </Card>
          </Link>
        ))}
        </div>
      )}

      {!loading && products.length === 0 && (
        <div className="text-center py-16">
          <p className="text-muted-foreground text-lg">No products found matching your criteria.</p>
        </div>
      )}
    </div>
  );
};
