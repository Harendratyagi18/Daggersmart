import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { PawPrint, Sparkles } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import heroImage from "@/assets/hero-pets.jpg";
const Hero = () => {
  const [selectedPet, setSelectedPet] = useState<"dog" | "cat" | null>(null);
  const navigate = useNavigate();
  return <section className="relative overflow-hidden bg-gradient-to-b from-accent/30 to-background">
      <div className="container py-4 md:py-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="space-y-8 animate-in fade-in slide-in-from-left duration-700">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-inter font-medium">
              <Sparkles className="h-4 w-4" />
              <span>Personalized Pet Care</span>
            </div>
            
            <h1 className="text-4xl md:text-6xl font-fredoka font-bold leading-tight">
              Everything Your
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                {" "}Furry Friend{" "}
              </span>
              Needs
            </h1>
            
            <p className="text-lg text-muted-foreground font-inter max-w-lg">
              Get personalized product recommendations, expert sizing guidance, and 10/6 support for your dog or cat. Premium quality, vet-approved products delivered to your door.
            </p>

            {/* Pet Selection Wizard */}
            <Card className="p-6 shadow-lg border-2 border-primary/20 bg-card/50 backdrop-blur">
              <h3 className="text-lg font-fredoka font-semibold mb-4 flex items-center gap-2">
                <PawPrint className="h-5 w-5 text-primary" />
                Tell us about your pet
              </h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <Button className="h-16 text-lg font-fredoka" onClick={() => navigate("/dogs")}>🐕 Dog</Button>
                <Button className="h-16 text-lg font-fredoka" onClick={() => navigate("/cats")}>🐱 Cat</Button>
              </div>
              {selectedPet && <Button className="w-full bg-primary hover:bg-primary/90 font-inter font-medium">
                  Get Personalized Recommendations
                </Button>}
            </Card>

            {/* Trust Indicators */}
            <div className="grid grid-cols-3 gap-4 pt-4">
              <div className="text-center">
                <div className="text-2xl font-fredoka font-bold text-primary">10k+</div>
                <div className="text-xs text-muted-foreground font-inter">Happy Pets</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-fredoka font-bold text-primary">10/6</div>
                <div className="text-xs text-muted-foreground font-inter">Support</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-fredoka font-bold text-primary">100%</div>
                <div className="text-xs text-muted-foreground font-inter">Vet Approved</div>
              </div>
            </div>
          </div>

          {/* Right Image */}
          <div className="relative animate-in fade-in slide-in-from-right duration-700 delay-300">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl">
              <img src={heroImage} alt="Happy dog and cat together" className="w-full h-auto object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
            </div>
            
            {/* Floating Badge */}
            <div className="absolute -bottom-6 -left-6 bg-card rounded-2xl shadow-xl p-4 border-2 border-primary/20 backdrop-blur">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-2xl">🎁</span>
                </div>
                <div>
                  <div className="font-fredoka font-semibold text-sm">Use Coupon Code</div>
                  <div className="text-xs text-muted-foreground font-inter">FIRST10 - 10% OFF</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>;
};
export default Hero;