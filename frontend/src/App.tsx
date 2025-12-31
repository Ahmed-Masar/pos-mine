import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import { DeviceRestriction } from "./components/DeviceRestriction";
import { useDeviceCheck } from "./hooks/useDeviceCheck";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { setDeviceCheck } from "@/lib/slices/appSlice";
import { useEffect } from "react";
import Dashboard from "./pages/Dashboard";
import POS from "./pages/POS";
import Products from "./pages/Products";
import Inventory from "./pages/Inventory";
import Returns from "./pages/Returns";
import Customers from "./pages/Customers";
import Placeholder from "./pages/Placeholder";
import NotFound from "./pages/NotFound";
import { Receipt, Settings } from "lucide-react";

const queryClient = new QueryClient();

const App = () => {
  const isTabletOrLarger = useDeviceCheck();
  const dispatch = useAppDispatch();
  const deviceCheck = useAppSelector((state) => state.app.isTabletOrLarger);

  useEffect(() => {
    dispatch(setDeviceCheck(isTabletOrLarger));
  }, [isTabletOrLarger, dispatch]);

  if (!deviceCheck) {
    return <DeviceRestriction />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/pos" element={<POS />} />
              <Route path="/products" element={<Products />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/returns" element={<Returns />} />
              <Route path="/customers" element={<Customers />} />
            <Route
              path="/invoices"
              element={
                <Placeholder
                  title="Invoices"
                  description="View and manage all sales invoices with search and export capabilities."
                  icon={Receipt}
                />
              }
            />
            <Route
              path="/settings"
              element={
                <Placeholder
                  title="Settings"
                  description="Configure system preferences, user permissions, and business settings."
                  icon={Settings}
                />
              }
            />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
