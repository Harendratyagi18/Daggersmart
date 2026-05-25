import { useState, useEffect, useCallback, useRef } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { cn } from '@/lib/utils';
import { ResolvedImage } from '@/components/ResolvedImage';
import { Play } from 'lucide-react';

interface ProductImageCarouselProps {
  images: (string | null | undefined)[];
  videoUrl?: string | null;
  alt: string;
  className?: string;
}

// Helper to convert YouTube/Vimeo URLs to embed URLs
const getEmbedUrl = (url: string): string | null => {
  // YouTube
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) {
    return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&mute=1&loop=1&playlist=${ytMatch[1]}`;
  }
  
  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&muted=1&loop=1`;
  }
  
  // Direct video URL
  if (url.match(/\.(mp4|webm|ogg)$/i)) {
    return url;
  }
  
  return null;
};

const isDirectVideo = (url: string): boolean => {
  return /\.(mp4|webm|ogg)$/i.test(url);
};

export const ProductImageCarousel = ({ images, videoUrl, alt, className }: ProductImageCarouselProps) => {
  const validImages = images.filter((img): img is string => !!img && img.length > 0);
  const [isHovering, setIsHovering] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Build media array: insert video at position 1 (2nd position) if it exists
  const mediaItems: { type: 'image' | 'video'; url: string }[] = [];
  
  validImages.forEach((img, index) => {
    if (index === 1 && videoUrl) {
      // Insert video before second image
      const embedUrl = getEmbedUrl(videoUrl);
      if (embedUrl) {
        mediaItems.push({ type: 'video', url: embedUrl });
      }
    }
    mediaItems.push({ type: 'image', url: img });
  });
  
  // If there's only 1 image or no images, add video at position 1
  if (validImages.length <= 1 && videoUrl) {
    const embedUrl = getEmbedUrl(videoUrl);
    if (embedUrl) {
      mediaItems.push({ type: 'video', url: embedUrl });
    }
  }
  
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: true,
    watchDrag: mediaItems.length > 1,
  });

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', onSelect);
    onSelect();
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  // Auto-slide on hover (skip video slides)
  useEffect(() => {
    if (!isHovering || mediaItems.length <= 1 || !emblaApi) return;
    
    // Don't auto-slide if current slide is video
    const currentItem = mediaItems[selectedIndex];
    if (currentItem?.type === 'video') return;

    const interval = setInterval(() => {
      emblaApi.scrollNext();
    }, 2000);

    return () => clearInterval(interval);
  }, [isHovering, emblaApi, mediaItems.length, selectedIndex, mediaItems]);

  // Handle video autoplay on hover
  useEffect(() => {
    if (videoRef.current) {
      if (isHovering && mediaItems[selectedIndex]?.type === 'video') {
        videoRef.current.play().catch(() => {});
      } else {
        videoRef.current.pause();
      }
    }
  }, [isHovering, selectedIndex, mediaItems]);

  // Single image, no video - no carousel
  if (mediaItems.length <= 1 && !videoUrl) {
    return (
      <div className={cn("relative w-full h-full overflow-hidden", className)}>
        <ResolvedImage
          url={validImages[0]}
          alt={alt}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
        />
      </div>
    );
  }

  // Multiple media - carousel with hover auto-slide
  return (
    <div
      className={cn("relative w-full h-full overflow-hidden", className)}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <div ref={emblaRef} className="overflow-hidden h-full">
        <div className="flex h-full">
          {mediaItems.map((item, index) => (
            <div
              key={index}
              className="flex-[0_0_100%] min-w-0 h-full relative"
            >
              {item.type === 'image' ? (
                <ResolvedImage
                  url={item.url}
                  alt={`${alt} - Image ${index + 1}`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : isDirectVideo(item.url) ? (
                <div className="relative w-full h-full bg-black">
                  <video
                    ref={videoRef}
                    src={item.url}
                    className="w-full h-full object-cover"
                    muted
                    loop
                    playsInline
                  />
                  {!isHovering && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                        <Play className="w-6 h-6 text-foreground ml-1" />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="relative w-full h-full bg-black">
                  <iframe
                    src={isHovering ? item.url : item.url.replace('autoplay=1', 'autoplay=0')}
                    className="w-full h-full"
                    allow="autoplay; encrypted-media"
                    allowFullScreen
                  />
                  {!isHovering && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 pointer-events-none">
                      <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                        <Play className="w-6 h-6 text-foreground ml-1" />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Dot indicators */}
      {mediaItems.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
          {mediaItems.map((item, index) => (
            <button
              key={index}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                emblaApi?.scrollTo(index);
              }}
              className={cn(
                "w-1.5 h-1.5 rounded-full transition-all duration-200",
                selectedIndex === index 
                  ? "bg-white w-3" 
                  : "bg-white/50 hover:bg-white/75",
                item.type === 'video' && "ring-1 ring-white/50"
              )}
              aria-label={item.type === 'video' ? 'Go to video' : `Go to image ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
