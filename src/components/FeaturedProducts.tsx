import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Heart, ShoppingCart, Star } from "lucide-react";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useCart } from "@/contexts/CartContext";
import { useFavorites } from "@/contexts/FavoritesContext";
import { useProducts } from "@/hooks/useProducts";
import { Link } from "react-router-dom";
import { ProductCardSkeleton } from "@/components/skeletons/ProductCardSkeleton";
import { ProductImageCarousel } from "@/components/ProductImageCarousel";


const FeaturedProducts = () => {
  const { formatPrice } = useCurrency();
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { data: allProducts = [], isLoading } = useProducts();
  
  // Get featured products sorted by order, fallback to badge-based if none featured
  const featuredProducts = allProducts.filter(p => p.is_featured);
  const products = featuredProducts.length > 0
    ? featuredProducts.sort((a, b) => (a.featured_order || 0) - (b.featured_order || 0)).slice(0, 4)
    : allProducts.filter(p => p.badge).slice(0, 4);

  if (isLoading) {
    return (
      <section className="py-16 md:py-24 bg-accent/20">
        <div className="container">
          <div className="text-center mb-12">
            <div className="h-12 w-64 mx-auto mb-4 bg-muted animate-pulse rounded-lg" />
            <div className="h-6 w-96 mx-auto bg-muted animate-pulse rounded-lg" />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 md:py-24 bg-accent/20">
      <div className="container">
        <div className="text-center mb-12 animate-in fade-in slide-in-from-bottom duration-700">
          <h2 className="text-3xl md:text-5xl font-fredoka font-bold mb-4">Featured Products</h2>
          <p className="text-lg text-muted-foreground font-inter max-w-2xl mx-auto">
            Handpicked favorites loved by pet parents everywhere
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product, index) => (
            <Link key={product.id} to={`/product/${product.id}`}>
            <Card
              className="group cursor-pointer overflow-hidden border-2 border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-xl animate-in fade-in slide-in-from-bottom"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="relative overflow-hidden h-56">
                <ProductImageCarousel 
                  images={product.image_urls?.length ? product.image_urls : [product.image_url]}
                  videoUrl={product.video_url}
                  alt={product.name}
                />
                {product.badge && (
                  <Badge className={`absolute top-3 left-3 ${product.badge_color || 'bg-primary'} text-white border-0`}>
                    {product.badge}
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

              <div className="p-4 space-y-3">
                <div>
                  <p className="text-xs font-inter text-muted-foreground mb-1">{product.brand}</p>
                  <h3 className="font-fredoka font-semibold text-sm line-clamp-2">{product.name}</h3>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="text-sm font-inter font-semibold">{product.rating}</span>
                  </div>
                  <span className="text-xs text-muted-foreground font-inter">({product.reviews})</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-fredoka font-bold text-primary">{formatPrice(product.price)}</span>
                    {product.original_price && (
                      <span className="text-sm font-inter text-muted-foreground line-through">
                        {formatPrice(product.original_price)}
                      </span>
                    )}
                  </div>
                  <Button
                    size="icon"
                    className="h-9 w-9 rounded-full bg-primary hover:bg-primary/90"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(product.id); }}
                  >
                    <ShoppingCart className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
            </Link>
          ))}
        </div>

        <div className="text-center mt-12">
          <Button size="lg" variant="outline" className="font-inter font-medium" asChild>
            <Link to="/dogs">View All Products</Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default FeaturedProducts;