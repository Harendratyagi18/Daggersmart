import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { CartProvider } from "@/contexts/CartContext";
import { FavoritesProvider } from "@/contexts/FavoritesContext";
import Index from "./pages/Index";
import Dogs from "./pages/Dogs";
import Cats from "./pages/Cats";
// import Food from "./pages/Food";
import Apparel from "./pages/Apparel";
// import Healthcare from "./pages/Healthcare";
import SearchResults from "./pages/SearchResults";
import Auth from "./pages/Auth";
import Cart from "./pages/Cart";
import Favorites from "./pages/Favorites";
import Checkout from "./pages/Checkout";
import OrderConfirmation from "./pages/OrderConfirmation";
import Orders from "./pages/Orders";
import Account from "./pages/Account";
import ShippingReturns from "./pages/ShippingReturns";
import Contact from "./pages/Contact";
import SizeGuide from "./pages/SizeGuide";
import FAQs from "./pages/FAQs";
import PetCareGuides from "./pages/PetCareGuides";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import VerifyEmail from "./pages/VerifyEmail";
import NotFound from "./pages/NotFound";
import { AdminRoute } from "./components/AdminRoute";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminProducts from "./pages/admin/Products";
import AdminOrders from "./pages/admin/Orders";
import AdminReturnRequests from "./pages/admin/ReturnRequests";
import AdminCoupons from "./pages/admin/Coupons";
import AdminTransactions from "./pages/admin/Transactions";
import AdminCourier from "./pages/admin/Courier";
import AdminFeaturedProducts from "./pages/admin/FeaturedProducts";
import AdminCategories from "./pages/admin/Categories";
import AdminProductViews from "./pages/admin/ProductViews";
import AdminShippingSettings from "./pages/admin/ShippingSettings";
import ProductDetail from "./pages/ProductDetail";
import ScrollToTop from "./components/ScrollToTop";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <CurrencyProvider>
        <CartProvider>
          <FavoritesProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <ScrollToTop />
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/dogs" element={<Dogs />} />
                  <Route path="/cats" element={<Cats />} />
                  {/* <Route path="/food" element={<Food />} /> */}
                  <Route path="/apparel" element={<Apparel />} />
                  {/* <Route path="/healthcare" element={<Healthcare />} /> */}
                  <Route path="/product/:productId" element={<ProductDetail />} />
                  <Route path="/search" element={<SearchResults />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/verify-email" element={<VerifyEmail />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/favorites" element={<Favorites />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/order-confirmation" element={<OrderConfirmation />} />
                  <Route path="/orders" element={<Orders />} />
                  <Route path="/account" element={<Account />} />
                  <Route path="/shipping-returns" element={<ShippingReturns />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/size-guide" element={<SizeGuide />} />
                  <Route path="/faqs" element={<FAQs />} />
                  <Route path="/pet-care-guides" element={<PetCareGuides />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                  <Route path="/terms-of-service" element={<TermsOfService />} />
                  {/* Admin Routes */}
                  <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>}/>
                  <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>}/>
                  <Route path="/admin/products" element={<AdminRoute><AdminProducts /></AdminRoute>}/>
                  <Route path="/admin/featured" element={<AdminRoute><AdminFeaturedProducts /></AdminRoute>}/>
                  <Route path="/admin/orders" element={<AdminRoute><AdminOrders /></AdminRoute>}/>
                  <Route path="/admin/coupons" element={<AdminRoute><AdminCoupons /></AdminRoute>}/>
                  <Route path="/admin/transactions" element={<AdminRoute><AdminTransactions /></AdminRoute>}/>
                  <Route path="/admin/courier" element={<AdminRoute><AdminCourier /></AdminRoute>}/>
                  <Route path="/admin/returns" element={<AdminRoute><AdminReturnRequests /></AdminRoute>}/>
                  <Route path="/admin/categories" element={<AdminRoute><AdminCategories /></AdminRoute>}/>
                  <Route path="/admin/product-views" element={<AdminRoute><AdminProductViews /></AdminRoute>}/>
                  <Route path="/admin/shipping-settings" element={<AdminRoute><AdminShippingSettings /></AdminRoute>}/>
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
            </TooltipProvider>
          </FavoritesProvider>
        </CartProvider>
      </CurrencyProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;