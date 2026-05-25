import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ImageUpload } from "./ImageUpload";
import { Category, CategoryInsert, useCreateCategory, useUpdateCategory, useCategories } from "@/hooks/useCategories";
import { Loader2 } from "lucide-react";

const categorySchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).nullable().optional(),
  image_url: z.string().nullable().optional(),
  icon: z.string().min(1, "Icon is required"),
  color_gradient: z.string().min(1, "Color is required"),
  link_url: z.string().min(1, "Link URL is required"),
  is_active: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

interface CategoryFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null;
}

const ICONS = [
  // { value: "utensils", label: "Food/Utensils" },
  // { value: "heart", label: "Healthcare/Heart" },
  { value: "scissors", label: "Grooming/Scissors" },
  { value: "shirt", label: "Apparel/Shirt" },
  { value: "sparkles", label: "Accessories/Sparkles" },
  { value: "package", label: "Package" },
  { value: "bone", label: "Bone" },
  { value: "paw-print", label: "Paw Print" },
];

const COLOR_GRADIENTS = [
  { value: "from-amber-400 to-orange-500", label: "Orange" },
  { value: "from-teal-400 to-cyan-500", label: "Teal" },
  { value: "from-pink-400 to-rose-500", label: "Pink" },
  { value: "from-purple-400 to-indigo-500", label: "Purple" },
  { value: "from-green-400 to-emerald-500", label: "Green" },
  { value: "from-blue-400 to-indigo-500", label: "Blue" },
  { value: "from-red-400 to-rose-500", label: "Red" },
  { value: "from-yellow-400 to-amber-500", label: "Yellow" },
];

const LINK_OPTIONS = [
  // { value: "/food", label: "Food" },
  { value: "/dogs", label: "Dogs" },
  { value: "/cats", label: "Cats" },
  { value: "/apparel", label: "Apparel" },
  // { value: "/healthcare", label: "Healthcare" },
];

export const CategoryFormModal = ({ open, onOpenChange, category }: CategoryFormModalProps) => {
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const { data: categories = [] } = useCategories();
  const isEditing = !!category;

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
      description: "",
      image_url: null,
      icon: "package",
      color_gradient: "from-amber-400 to-orange-500",
      link_url: "/dogs",
      is_active: true,
    },
  });

  useEffect(() => {
    if (category) {
      form.reset({
        name: category.name,
        description: category.description || "",
        image_url: category.image_url,
        icon: category.icon,
        color_gradient: category.color_gradient,
        link_url: category.link_url,
        is_active: category.is_active,
      });
    } else {
      form.reset({
        name: "",
        description: "",
        image_url: null,
        icon: "package",
        color_gradient: "from-amber-400 to-orange-500",
        link_url: "/dogs",
        is_active: true,
      });
    }
  }, [category, form]);

  const onSubmit = async (values: CategoryFormValues) => {
    const categoryData: CategoryInsert = {
      name: values.name,
      description: values.description || null,
      image_url: values.image_url || null,
      icon: values.icon,
      color_gradient: values.color_gradient,
      link_url: values.link_url,
      display_order: category?.display_order ?? categories.length,
      is_active: values.is_active,
    };

    try {
      if (isEditing && category) {
        await updateCategory.mutateAsync({ id: category.id, updates: categoryData });
      } else {
        await createCategory.mutateAsync(categoryData);
      }
      onOpenChange(false);
    } catch (error) {
      // Error handled by mutation
    }
  };

  const isLoading = createCategory.isPending || updateCategory.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-lg max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Category" : "Add New Category"}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="image_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category Image</FormLabel>
                  <FormControl>
                    <ImageUpload value={field.value || ""} onChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Grooming" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Premium grooming products for healthy pets"
                      rows={2}
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="icon"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Icon</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select icon" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ICONS.map((icon) => (
                          <SelectItem key={icon.value} value={icon.value}>
                            {icon.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="color_gradient"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Color</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select color" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {COLOR_GRADIENTS.map((color) => (
                          <SelectItem key={color.value} value={color.value}>
                            <div className="flex items-center gap-2">
                              <div className={`w-4 h-4 rounded bg-gradient-to-r ${color.value}`} />
                              {color.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="link_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Link URL</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select page" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {LINK_OPTIONS.map((link) => (
                        <SelectItem key={link.value} value={link.value}>
                          {link.label} ({link.value})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditing ? "Update Category" : "Create Category"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
