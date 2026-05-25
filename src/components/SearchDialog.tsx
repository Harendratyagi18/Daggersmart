import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";
import { Search, Clock, TrendingUp, X } from "lucide-react";
import { Button } from "./ui/button";
import { useNavigate } from "react-router-dom";

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SearchDialog = ({ open, onOpenChange }: SearchDialogProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const saved = localStorage.getItem("recentSearches");
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  const popularSearches = [
    // "Dog Food",
    "Cat Toys",
    "Winter Jackets",
    "Joint Supplements",
    "Grooming Kit",
    "Pet Beds",
  ];

  const handleSearch = (query: string) => {
    if (!query.trim()) return;

    // Save to recent searches
    const updated = [query, ...recentSearches.filter((s) => s !== query)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem("recentSearches", JSON.stringify(updated));

    // Navigate to search results
    navigate(`/search?q=${encodeURIComponent(query)}`);
    onOpenChange(false);
    setSearchQuery("");
  };

  const handleClearRecent = () => {
    setRecentSearches([]);
    localStorage.removeItem("recentSearches");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch(searchQuery);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="sr-only">Search Products</DialogTitle>
        </DialogHeader>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search for products, brands, categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="pl-10 pr-4 h-12 text-lg"
            autoFocus
          />
        </div>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <h3 className="font-medium text-sm">Recent Searches</h3>
              </div>
              <Button variant="ghost" size="sm" onClick={handleClearRecent}>
                Clear
              </Button>
            </div>
            <div className="space-y-1">
              {recentSearches.map((search, index) => (
                <button
                  key={index}
                  onClick={() => handleSearch(search)}
                  className="w-full text-left px-3 py-2 rounded-md hover:bg-accent transition-colors flex items-center justify-between group"
                >
                  <span>{search}</span>
                  <X
                    className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation();
                      const updated = recentSearches.filter((s) => s !== search);
                      setRecentSearches(updated);
                      localStorage.setItem("recentSearches", JSON.stringify(updated));
                    }}
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Popular Searches */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
            <h3 className="font-medium text-sm">Popular Searches</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {popularSearches.map((search, index) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                onClick={() => handleSearch(search)}
                className="rounded-full"
              >
                {search}
              </Button>
            ))}
          </div>
        </div>

        {/* Quick Category Links */}
        <div className="space-y-3">
          <h3 className="font-medium text-sm">Browse by Category</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { name: "Dogs", path: "/dogs" },
              { name: "Cats", path: "/cats" },
              // { name: "Food", path: "/food" },
              { name: "Apparel", path: "/apparel" },
              // { name: "Healthcare", path: "/healthcare" },
            ].map((category) => (
              <Button
                key={category.path}
                variant="ghost"
                className="justify-start"
                onClick={() => {
                  navigate(category.path);
                  onOpenChange(false);
                }}
              >
                {category.name}
              </Button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
