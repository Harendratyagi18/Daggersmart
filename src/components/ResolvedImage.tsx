import { useState, useEffect } from 'react';
import { resolveAssetUrl } from '@/lib/resolveAssetUrl';
import { cn } from '@/lib/utils';

interface ResolvedImageProps {
  url: string | null | undefined;
  alt: string;
  className?: string;
  fallback?: string;
}

/**
 * Image component that handles all URL formats:
 * - Full URLs (Supabase storage, external)
 * - Legacy /src/assets paths from database
 * - Public paths
 * 
 * Includes onError fallback to placeholder.
 */
export const ResolvedImage = ({ 
  url, 
  alt, 
  className,
  fallback = '/placeholder.svg'
}: ResolvedImageProps) => {
  const [imgSrc, setImgSrc] = useState(() => resolveAssetUrl(url));
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setImgSrc(resolveAssetUrl(url));
    setHasError(false);
  }, [url]);
  
  const handleError = () => {
    if (!hasError) {
      setHasError(true);
      setImgSrc(fallback);
    }
  };
  
  return (
    <img
      src={imgSrc}
      alt={alt}
      className={cn(className)}
      onError={handleError}
    />
  );
};