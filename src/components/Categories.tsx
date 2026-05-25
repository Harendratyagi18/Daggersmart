import { Card } from "./ui/card";
import { Link } from "react-router-dom";
import * as LucideIcons from "lucide-react";
import { useActiveCategories } from "@/hooks/useCategories";
import { Skeleton } from "./ui/skeleton";

const Categories = () => {
  const { data: categories = [], isLoading } = useActiveCategories();

  const getIcon = (iconName: string) => {
    const formattedName = iconName.split('-').map(part => 
      part.charAt(0).toUpperCase() + part.slice(1)
    ).join('');
    const IconComponent = (LucideIcons as any)[formattedName] || LucideIcons.Package;
    return IconComponent;
  };

  if (isLoading) {
    return (
      <section className="py-16 md:py-24 bg-background">
        <div className="container">
          <div className="text-center mb-12">
            <Skeleton className="h-12 w-64 mx-auto mb-4" />
            <Skeleton className="h-6 w-96 mx-auto" />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-72 rounded-xl" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 md:py-24 bg-background">
      <div className="container">
        <div className="text-center mb-12 animate-in fade-in slide-in-from-bottom duration-700">
          <h2 className="text-3xl md:text-5xl font-fredoka font-bold mb-4">Shop by Category</h2>
          <p className="text-lg text-muted-foreground font-inter max-w-2xl mx-auto">
            Browse our carefully curated collection of pet products
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((category, index) => {
            const Icon = getIcon(category.icon);
            return (
              <Link key={category.id} to={category.link_url}>
                <Card
                  className="group cursor-pointer overflow-hidden border-2 border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 animate-in fade-in slide-in-from-bottom"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="relative h-48 overflow-hidden">
                    {category.image_url ? (
                      <img
                        src={category.image_url}
                        alt={category.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    ) : (
                      <div className={`w-full h-full bg-gradient-to-br ${category.color_gradient} opacity-20`} />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent opacity-60" />
                    <div
                      className={`absolute top-4 right-4 h-12 w-12 rounded-full bg-gradient-to-br ${category.color_gradient} flex items-center justify-center shadow-lg`}
                    >
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-fredoka font-semibold mb-2">{category.name}</h3>
                    <p className="text-sm text-muted-foreground font-inter">{category.description}</p>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Categories;
