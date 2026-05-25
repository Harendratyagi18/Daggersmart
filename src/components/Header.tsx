import { ShoppingCart, Search, Heart, Menu, User } from "lucide-react";
import { Button } from "./ui/button";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SearchDialog } from "./SearchDialog";
import { CartDrawer } from "./CartDrawer";
import { useAuth } from "@/contexts/AuthContext";
// import { CurrencySelector } from "./CurrencySelector";
// import { useCart } from "@/contexts/CartContext";

const Header = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const links = {
    shop: [
      { name: "Dogs", path: "/dogs" },
      { name: "Cats", path: "/cats" },
      // { name: "Food", path: "/food" },
      { name: "Apparel", path: "/apparel" }
    ]
  };
  const companyName = import.meta.env.VITE_COMPANY_NAME || "Dog Store";

  return (
    <>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <nav className="container flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <span className="text-2xl font-fredoka font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              {companyName}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            {links.shop.map((shop) => (
              <Link
                key={shop.name}
                to={shop.path}
                className="text-sm font-inter font-medium text-foreground/80 hover:text-primary transition-colors"
              >
                {shop.name}
              </Link>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex">{/* <CurrencySelector /> */}</div>
            <Button
              variant="ghost"
              size="icon"
              className="hidden sm:flex hover:bg-accent/50"
              onClick={() => setSearchOpen(true)}
            >
              <Search className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hidden sm:flex hover:bg-accent/50"
              onClick={() => navigate("/favorites")}
            >
              <Heart className="h-5 w-5" />
            </Button>
            <CartDrawer />
            {user ? (
              <Button variant="ghost" size="icon" className="hover:bg-accent/50" onClick={() => navigate("/account")}>
                <User className="h-5 w-5" />
              </Button>
            ) : (
              <Button variant="outline" size="sm" className="hidden sm:flex" onClick={() => navigate("/auth")}>
                Login
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </nav>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border/40 bg-background">
            <div className="container py-4 flex flex-col gap-3">
              {links.shop.map((shop) => (
                <Link
                  key={shop.name}
                  to={shop.path}
                  className="text-sm font-inter font-medium text-foreground/80 hover:text-primary transition-colors py-2"
                >
                  {shop.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>
    </>
  );
};

export default Header;
