import { Facebook, Instagram, Twitter, Mail } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Link } from "react-router-dom";

const Footer = () => {

  const companyName = import.meta.env.VITE_COMPANY_NAME || "Dog Store";
  const facebookUrl = import.meta.env.VITE_FACEBOOK_URL || `https://www.facebook.com/${companyName.toLowerCase().replace(/\s+/g, '')}`;
  const twitterUrl = import.meta.env.VITE_TWITTER_URL || `https://twitter.com/${companyName.toLowerCase().replace(/\s+/g, '')}`;
  const instagramUrl = import.meta.env.VITE_INSTAGRAM_URL || `https://www.instagram.com/${companyName.toLowerCase().replace(/\s+/g, '')}`;
  const links = {
    shop: [
      { name: "Dogs", path: "/dogs" },
      { name: "Cats", path: "/cats" },
      // { name: "Food", path: "/food" },
      { name: "Apparel", path: "/apparel" }
    ],
    support: [
      { name: "Contact Us", path: "/contact" },
      { name: "Shipping & Returns", path: "/shipping-returns" },
      { name: "Size Guide", path: "/size-guide" },
      { name: "FAQs", path: "/faqs" },
      { name: "Pet Care Guides", path: "/pet-care-guides" }
    ],
    social: [
      { name: "Facebook", icon: <Facebook className="h-5 w-5" />, path: facebookUrl },
      { name: "Instagram", icon: <Instagram className="h-5 w-5" />, path: instagramUrl },
      { name: "Twitter", icon: <Twitter className="h-5 w-5" />, path: twitterUrl }
    ]
  };

  return (
    <footer className="bg-muted/30 border-t border-border/40">
      <div className="container py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-12">
          {/* Brand */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-2xl font-fredoka font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              {companyName}
            </h3>
            <p className="text-sm text-muted-foreground font-inter max-w-sm">
              Your trusted partner for premium pet products. Personalized recommendations, expert guidance, and 10/6 support for your furry friends.
            </p>
            <div className="flex gap-3">
              {links.social.map((social) => (
                <Button key={social.name} variant="ghost" size="icon" className="rounded-full hover:bg-primary/10" asChild >
                  <a href={social.path} target="_blank" rel="noopener noreferrer">{social.icon}</a>
                </Button>
              ))}
            </div>
          </div>

          {/* Shop */}
          <div>
            <h4 className="font-fredoka font-semibold mb-4">Shop</h4>
            <ul className="space-y-3 text-sm font-inter">
              {links.shop.map((shop) => (
                <li key={shop.name}>
                  <Link to={shop.path} className="text-muted-foreground hover:text-primary transition-colors">
                    {shop.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-fredoka font-semibold mb-4">Support</h4>
            <ul className="space-y-3 text-sm font-inter">
              {links.support.map((support) => (
                <li key={support.name}>
                  <Link to={support.path} className="text-muted-foreground hover:text-primary transition-colors">
                    {support.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="font-fredoka font-semibold mb-4">Stay Updated</h4>
            <p className="text-sm text-muted-foreground font-inter mb-4">
              Get pet care tips and exclusive offers
            </p>
            <div className="flex gap-2">
              <Input
                type="email"
                placeholder="Your email"
                className="h-10 text-sm font-inter"
              />
              <Button size="icon" className="h-10 w-10 shrink-0">
                <Mail className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border/40 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-muted-foreground font-inter">
          <p>© 2024 {companyName}. All rights reserved.</p>
          <p>Made with ❤️ by <span className="font-semibold"><a href="https://harendratyagi.netlify.app" target="_blank" rel="noopener noreferrer">Harendra Tyagi</a></span></p>
          <div className="flex gap-6">
            <Link to="/privacy-policy" className="hover:text-primary transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-of-service" className="hover:text-primary transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
