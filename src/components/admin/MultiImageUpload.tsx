import { useState, useRef } from 'react';
import { Upload, X, Loader2, GripVertical, Link } from 'lucide-react';
import { cn } from '@/lib/utils';
import { uploadProductImage } from '@/hooks/useProducts';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface MultiImageUploadProps {
  value: string[];
  onChange: (urls: string[]) => void;
  maxImages?: number;
  className?: string;
}

export const MultiImageUpload = ({ 
  value = [], 
  onChange, 
  maxImages = 6,
  className 
}: MultiImageUploadProps) => {
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [urlInputIndex, setUrlInputIndex] = useState<number | null>(null);
  const [urlInputValue, setUrlInputValue] = useState('');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleAddUrl = (slotIndex: number) => {
    if (!urlInputValue.trim()) {
      toast.error('Please enter a valid URL');
      return;
    }
    
    // Basic URL validation
    try {
      new URL(urlInputValue);
    } catch {
      toast.error('Please enter a valid URL');
      return;
    }

    const newUrls = [...value];
    if (slotIndex < newUrls.length) {
      newUrls[slotIndex] = urlInputValue.trim();
    } else {
      newUrls.push(urlInputValue.trim());
    }
    onChange(newUrls);
    setUrlInputValue('');
    setUrlInputIndex(null);
    toast.success('Image URL added');
  };

  const handleFile = async (file: File, slotIndex: number) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setUploadingIndex(slotIndex);
    setUploadProgress(0);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => Math.min(prev + 10, 90));
    }, 100);

    try {
      const url = await uploadProductImage(file);
      clearInterval(progressInterval);
      setUploadProgress(100);

      const newUrls = [...value];
      if (slotIndex < newUrls.length) {
        newUrls[slotIndex] = url;
      } else {
        newUrls.push(url);
      }
      onChange(newUrls);
      toast.success('Image uploaded successfully');
    } catch (error) {
      clearInterval(progressInterval);
      toast.error('Failed to upload image');
    } finally {
      setUploadingIndex(null);
      setUploadProgress(0);
    }
  };

  const handleRemove = (index: number) => {
    const newUrls = value.filter((_, i) => i !== index);
    onChange(newUrls);
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== targetIndex) {
      const newUrls = [...value];
      const [removed] = newUrls.splice(draggedIndex, 1);
      newUrls.splice(targetIndex, 0, removed);
      onChange(newUrls);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const renderSlot = (index: number) => {
    const imageUrl = value[index];
    const isUploading = uploadingIndex === index;
    const isDragOver = dragOverIndex === index;
    const isDragging = draggedIndex === index;

    if (imageUrl && !isUploading) {
      return (
        <div
          key={index}
          className={cn(
            "relative aspect-square rounded-lg overflow-hidden border-2 transition-all group",
            isDragOver && "border-primary border-dashed",
            isDragging && "opacity-50",
            "border-border"
          )}
          draggable
          onDragStart={() => handleDragStart(index)}
          onDragOver={(e) => handleDragOver(e, index)}
          onDrop={(e) => handleDrop(e, index)}
          onDragEnd={handleDragEnd}
        >
          <img
            src={imageUrl}
            alt={`Product image ${index + 1}`}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => handleRemove(index)}
              className="p-2 bg-destructive text-destructive-foreground rounded-full hover:bg-destructive/90"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="p-2 bg-muted text-muted-foreground rounded-full cursor-grab">
              <GripVertical className="h-4 w-4" />
            </div>
          </div>
          {index === 0 && (
            <span className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded">
              Primary
            </span>
          )}
        </div>
      );
    }

    // Empty slot or uploading
    return (
      <div
        key={index}
        className={cn(
          "relative aspect-square rounded-lg border-2 border-dashed transition-all",
          "flex flex-col items-center justify-center gap-2",
          isDragOver && "border-primary bg-primary/5",
          !isDragOver && "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50"
        )}
        onDragOver={(e) => handleDragOver(e, index)}
        onDrop={(e) => handleDrop(e, index)}
      >
        <input
          ref={(el) => (inputRefs.current[index] = el)}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file, index);
            e.target.value = '';
          }}
        />
        {isUploading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="text-xs text-muted-foreground">{uploadProgress}%</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 p-2">
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2"
                onClick={() => inputRefs.current[index]?.click()}
              >
                <Upload className="h-4 w-4" />
              </Button>
              <Popover open={urlInputIndex === index} onOpenChange={(open) => {
                setUrlInputIndex(open ? index : null);
                if (!open) setUrlInputValue('');
              }}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="sm" className="h-8 px-2">
                    <Link className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-72 p-3" align="center">
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">Enter image URL</p>
                    <Input
                      placeholder="https://example.com/image.jpg"
                      value={urlInputValue}
                      onChange={(e) => setUrlInputValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddUrl(index);
                        }
                      }}
                    />
                    <Button 
                      type="button" 
                      size="sm" 
                      className="w-full"
                      onClick={() => handleAddUrl(index)}
                    >
                      Add URL
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            <span className="text-xs text-muted-foreground text-center">
              {index === 0 ? 'Primary image' : 'Add image'}
            </span>
          </div>
        )}
      </div>
    );
  };

  // Calculate how many slots to show (existing images + 1 empty slot, up to maxImages)
  const slotsToShow = Math.min(Math.max(value.length + 1, 1), maxImages);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: slotsToShow }).map((_, index) => renderSlot(index))}
      </div>
      <p className="text-xs text-muted-foreground">
        Upload up to {maxImages} images or add via URL. Drag to reorder. First image is primary.
      </p>
    </div>
  );
};
