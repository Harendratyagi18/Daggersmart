// Eagerly import all images from src/assets at build time
// This ensures Vite bundles them and we get correct URLs
const assetModules = import.meta.glob<{ default: string }>(
  '../assets/**/*.{png,jpg,jpeg,webp,svg,avif,gif}',
  { eager: true, import: 'default' }
);

// Build a lookup map: normalized path -> bundled URL
const assetMap: Record<string, string> = {};

for (const [path, url] of Object.entries(assetModules)) {
  // path looks like "../assets/products/dog-food.jpg"
  // Normalize to "products/dog-food.jpg"
  const normalized = path.replace('../assets/', '');
  assetMap[normalized] = url as unknown as string;
}

/**
 * Resolves an image URL from database to a usable src.
 * Handles:
 * - Full URLs (https://...) - returned as-is
 * - Legacy paths like /src/assets/products/x.jpg - looked up in asset map
 * - Relative paths like assets/x.jpg - looked up in asset map
 * - Fallback to placeholder if not found
 */
export function resolveAssetUrl(url: string | null | undefined): string {
  if (!url) return '/placeholder.svg';
  
  // Full URLs (Supabase storage, external) - use directly
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // Already a public path like /placeholder.svg
  if (url.startsWith('/') && !url.includes('/assets/')) {
    return url;
  }
  
  // Normalize legacy asset paths
  // Examples: /src/assets/products/x.jpg, src/assets/x.jpg, /assets/x.jpg, assets/x.jpg
  let normalized = url
    .replace(/^\/src\/assets\//, '')
    .replace(/^src\/assets\//, '')
    .replace(/^\/assets\//, '')
    .replace(/^assets\//, '');
  
  // Look up in our asset map
  if (assetMap[normalized]) {
    return assetMap[normalized];
  }
  
  // Try with products/ prefix if not found (common case)
  if (!normalized.includes('/') && assetMap[`products/${normalized}`]) {
    return assetMap[`products/${normalized}`];
  }
  
  // Fallback
  return '/placeholder.svg';
}
