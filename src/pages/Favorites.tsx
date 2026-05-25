import { useEffect, useState } from 'react';
import { useFavorites } from '@/contexts/FavoritesContext';
import { useCart } from '@/contexts/CartContext';
import { products, Product } from '@/data/products';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ShoppingCart, X, Heart } from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';

const FavoritesPage = () => {
  const { favorites, toggleFavorite } = useFavorites();
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();
  const [favoriteProducts, setFavoriteProducts] = useState<Product[]>([]);

  useEffect(() => {
    const favProducts = products.filter(p => favorites.has(p.id));
    setFavoriteProducts(favProducts);
  }, [favorites]);

  const handleMoveToCart = async (productId: number) => {
    await addToCart(productId);
    await toggleFavorite(productId);
  };

  return (
    <div className="min-h-screen font-inter">
      <Header />
      <main className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">My Wishlist</h1>
          <p className="text-muted-foreground">
            {favoriteProducts.length} {favoriteProducts.length === 1 ? 'item' : 'items'} in your wishlist
          </p>
        </div>

        {favoriteProducts.length === 0 ? (
          <Card className="py-16">
            <CardContent className="text-center space-y-4">
              <Heart className="w-16 h-16 mx-auto text-muted-foreground" />
              <h2 className="text-2xl font-semibold">Your wishlist is empty</h2>
              <p className="text-muted-foreground">
                Browse products and add items you love to your wishlist
              </p>
              <Button asChild className="mt-4">
                <a href="/">Start Shopping</a>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {favoriteProducts.map((product) => (
              <Card key={product.id} className="group overflow-hidden">
                <div className="relative">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-64 object-cover"
                  />
                  <Button
                    size="icon"
                    variant="destructive"
                    className="absolute top-3 right-3"
                    onClick={() => toggleFavorite(product.id)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground mb-1">{product.brand}</p>
                  <h3 className="font-semibold text-base mb-2 line-clamp-2 min-h-[48px]">
                    {product.name}
                  </h3>
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-xl font-bold text-primary">
                      {formatPrice(product.price)}
                    </span>
                    {product.originalPrice && (
                      <span className="text-sm text-muted-foreground line-through">
                        {formatPrice(product.originalPrice)}
                      </span>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Button 
                      className="w-full" 
                      onClick={() => handleMoveToCart(product.id)}
                      disabled={!product.inStock}
                    >
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      Move to Cart
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

const Favorites = () => (
  <ProtectedRoute>
    <FavoritesPage />
  </ProtectedRoute>
);

export default Favorites;
