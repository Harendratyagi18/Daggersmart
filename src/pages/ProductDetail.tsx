import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Heart, ShoppingCart, Star, Minus, Plus, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { useProducts, Product } from '@/hooks/useProducts';
import { useProductVariants, ProductVariant } from '@/hooks/useVariants';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useCart } from '@/contexts/CartContext';
import { useFavorites } from '@/contexts/FavoritesContext';
import { useLogProductView } from '@/hooks/useProductViews';
import { ResolvedImage } from '@/components/ResolvedImage';
import { cn } from '@/lib/utils';

const ProductDetail = () => {
  const { productId } = useParams();
  const { data: products = [], isLoading } = useProducts({ includeOutOfStock: true });
  const numericId = Number(productId);
  const { data: variants = [] } = useProductVariants(numericId || undefined);
  const { formatPrice } = useCurrency();
  const { addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const logView = useLogProductView();
  
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);

  const product = products.find(p => p.id === numericId);

  // "main" means the base product is selected (no variant override)
  const selectedVariant = selectedVariantId === null ? null : variants.find(v => v.id === selectedVariantId) ?? null;
  const isMainSelected = selectedVariantId === null;

  // Log view on mount
  useEffect(() => {
    if (product?.id) {
      logView.mutate(product.id);
    }
  }, [product?.id]);

  // Reset image index when variant changes
  useEffect(() => {
    setSelectedImageIndex(0);
    setIsVideoPlaying(false);
  }, [selectedVariantId]);

  // Determine active display name & price based on variant
  const activeName = selectedVariant?.name ?? product?.name ?? '';
  const activePrice = selectedVariant?.price ?? product?.price ?? 0;
  const activeOriginalPrice = selectedVariant?.original_price ?? product?.original_price ?? null;
  const activeInStock = selectedVariant 
    ? selectedVariant.stock_quantity > 0 
    : product?.in_stock ?? false;

  // Build media array
  const getMediaItems = (): { type: 'image' | 'video'; url: string }[] => {
    if (!product) return [];

    // Use variant images if variant selected and has images
    const imageSource = (selectedVariant?.image_urls?.length)
      ? selectedVariant.image_urls
      : product.image_urls?.length 
        ? product.image_urls.filter(Boolean)
        : product.image_url 
          ? [product.image_url]
          : [];

    const mediaItems: { type: 'image' | 'video'; url: string }[] = imageSource.map(url => ({
      type: 'image',
      url,
    }));
    
    if (product.video_url) {
      const insertIndex = Math.min(1, mediaItems.length);
      mediaItems.splice(insertIndex, 0, { type: 'video', url: product.video_url });
    }
    
    return mediaItems;
  };

  const mediaItems = getMediaItems();
  const currentMedia = mediaItems[selectedImageIndex];

  const relatedProducts = products
    .filter(p => p.id !== product?.id && p.category === product?.category)
    .slice(0, 4);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-8">
          <div className="animate-pulse space-y-8">
            <div className="h-8 w-32 bg-muted rounded" />
            <div className="grid md:grid-cols-2 gap-8">
              <div className="aspect-square bg-muted rounded-lg" />
              <div className="space-y-4">
                <div className="h-8 w-3/4 bg-muted rounded" />
                <div className="h-6 w-1/4 bg-muted rounded" />
                <div className="h-24 w-full bg-muted rounded" />
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Product Not Found</h1>
          <p className="text-muted-foreground mb-8">The product you're looking for doesn't exist.</p>
          <Button asChild>
            <Link to="/dogs">Browse Products</Link>
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  const handleAddToCart = () => {
    addToCart(product.id, quantity, selectedSize || undefined, selectedVariant?.id);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-8">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link
            to="/dogs"
            className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Back to Products
          </Link>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Media Section */}
          <div className="space-y-4">
            <div className="relative aspect-square rounded-lg overflow-hidden bg-muted">
              {currentMedia?.type === 'video' ? (
                <div className="relative w-full h-full">
                  <video
                    src={currentMedia.url}
                    className="w-full h-full object-cover"
                    controls={isVideoPlaying}
                    muted
                    loop
                    autoPlay={isVideoPlaying}
                    onClick={() => setIsVideoPlaying(!isVideoPlaying)}
                  />
                  {!isVideoPlaying && (
                    <button
                      onClick={() => setIsVideoPlaying(true)}
                      className="absolute inset-0 flex items-center justify-center bg-black/30"
                    >
                      <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center">
                        <Play className="h-8 w-8 text-primary ml-1" />
                      </div>
                    </button>
                  )}
                </div>
              ) : currentMedia ? (
                <ResolvedImage
                  url={currentMedia.url}
                  alt={activeName}
                  className="w-full h-full object-cover"
                />
              ) : null}
              
              {product.badge && (
                <Badge className={`absolute top-4 left-4 ${product.badge_color || 'bg-primary'} text-white border-0`}>
                  {product.badge}
                </Badge>
              )}

              {/* Left/Right navigation arrows */}
              {mediaItems.length > 1 && (
                <>
                  <button
                    onClick={() => {
                      setSelectedImageIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
                      setIsVideoPlaying(false);
                    }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/80 hover:bg-background flex items-center justify-center shadow-md transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => {
                      setSelectedImageIndex((prev) => (prev + 1) % mediaItems.length);
                      setIsVideoPlaying(false);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/80 hover:bg-background flex items-center justify-center shadow-md transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {mediaItems.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {mediaItems.map((item, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setSelectedImageIndex(index);
                      setIsVideoPlaying(false);
                    }}
                    className={cn(
                      "relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors",
                      selectedImageIndex === index ? "border-primary" : "border-transparent hover:border-primary/50"
                    )}
                  >
                    {item.type === 'video' ? (
                      <div className="w-full h-full bg-muted flex items-center justify-center">
                        <Play className="h-6 w-6 text-muted-foreground" />
                      </div>
                    ) : (
                      <ResolvedImage
                        url={item.url}
                        alt={`${product.name} thumbnail ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <p className="text-sm text-muted-foreground mb-1">{product.brand}</p>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">{activeName}</h1>
              
              <div className="flex items-center gap-2">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        "w-5 h-5",
                        i < Math.floor(product.rating)
                          ? "fill-amber-400 text-amber-400"
                          : "fill-muted text-muted"
                      )}
                    />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">
                  {product.rating} ({product.reviews} reviews)
                </span>
              </div>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-primary">{formatPrice(activePrice)}</span>
              {activeOriginalPrice && (
                <span className="text-lg text-muted-foreground line-through">
                  {formatPrice(activeOriginalPrice)}
                </span>
              )}
              {activeOriginalPrice && (
                <Badge variant="secondary" className="ml-2">
                  {Math.round((1 - activePrice / activeOriginalPrice) * 100)}% OFF
                </Badge>
              )}
            </div>

            <Separator />

            {product.description && (
              <p className="text-muted-foreground">{product.description}</p>
            )}

            {/* Variant Selection */}
            {variants.length > 0 && (
              <div className="space-y-3">
                <label className="text-sm font-medium">Variant</label>
                <div className="flex flex-wrap gap-2">
                  {/* Main product as default */}
                  <Button
                    variant={isMainSelected ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedVariantId(null)}
                  >
                    {product.name}
                  </Button>
                  {variants.map((v) => (
                    <Button
                      key={v.id}
                      variant={selectedVariant?.id === v.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedVariantId(v.id)}
                      disabled={v.stock_quantity <= 0}
                      className={v.stock_quantity <= 0 ? 'opacity-50' : ''}
                    >
                      {v.name}
                      {v.stock_quantity <= 0 && ' (Out)'}
                    </Button>
                  ))}
                </div>
                {selectedVariant && Object.keys(selectedVariant.attributes || {}).filter(k => k !== 'source_product_id').length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(selectedVariant.attributes)
                      .filter(([key]) => key !== 'source_product_id')
                      .map(([key, value]) => (
                        <Badge key={key} variant="outline" className="text-xs">
                          {key}: {value}
                        </Badge>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* Size Selection (only if no variants) */}
            {variants.length === 0 && product.sizes && product.sizes.length > 0 && (
              <div className="space-y-3">
                <label className="text-sm font-medium">Size</label>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => (
                    <Button
                      key={size}
                      variant={selectedSize === size ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="space-y-3">
              <label className="text-sm font-medium">Quantity</label>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center font-medium">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(quantity + 1)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                size="lg"
                className="flex-1"
                disabled={!activeInStock}
                onClick={handleAddToCart}
              >
                <ShoppingCart className="h-5 w-5 mr-2" />
                {activeInStock ? 'Add to Cart' : 'Out of Stock'}
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => toggleFavorite(product.id)}
              >
                <Heart
                  className={cn(
                    "h-5 w-5",
                    isFavorite(product.id) && "fill-primary text-primary"
                  )}
                />
              </Button>
            </div>

            {!activeInStock && (
              <p className="text-destructive text-sm">This product is currently out of stock.</p>
            )}

            {product.tags && product.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <Badge key={tag} variant="secondary">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16">
            <h2 className="text-2xl font-bold mb-6">You May Also Like</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {relatedProducts.map((relatedProduct) => (
                <Link key={relatedProduct.id} to={`/product/${relatedProduct.id}`}>
                  <Card className="group overflow-hidden hover:shadow-lg transition-shadow">
                    <div className="aspect-square relative overflow-hidden">
                      <ResolvedImage
                        url={relatedProduct.image_urls?.[0] || relatedProduct.image_url}
                        alt={relatedProduct.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3">
                      <p className="text-xs text-muted-foreground">{relatedProduct.brand}</p>
                      <h3 className="font-medium text-sm line-clamp-2">{relatedProduct.name}</h3>
                      <p className="text-primary font-bold mt-1">{formatPrice(relatedProduct.price)}</p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default ProductDetail;