import { Shield, Truck, HeadphonesIcon, Award } from "lucide-react";

const badges = [
  {
    icon: Shield,
    title: "100% Vet Approved",
    description: "All products certified by veterinarians",
  },
  {
    icon: Truck,
    title: "Fast & Free Shipping",
    description: "Free delivery on orders over ₹500",
  },
  {
    icon: HeadphonesIcon,
    title: "10/6 Pet Support",
    description: "Expert help whenever you need it",
  },
  {
    icon: Award,
    title: "Quality Guaranteed",
    description: "3-day after delivery service",
  },
];

const TrustBadges = () => {
  return (
    <section className="py-16 bg-background border-y border-border/40">
      <div className="container">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {badges.map((badge, index) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.title}
                className="flex flex-col items-center text-center space-y-3 animate-in fade-in slide-in-from-bottom duration-700"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Icon className="h-8 w-8 text-primary" />
                </div>
                <h3 className="font-fredoka font-semibold text-lg">
                  {badge.title}
                </h3>
                <p className="text-sm text-muted-foreground font-inter">
                  {badge.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default TrustBadges;
