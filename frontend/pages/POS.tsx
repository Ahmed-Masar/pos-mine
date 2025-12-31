"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Search,
  Plus,
  Trash2,
  ShoppingCart,
  User,
  CreditCard,
  Printer,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CartItem {
  id: string;
  name: string;
  sqm: number;
  pricePerSqm: number;
  total: number;
}

const mockProducts = [
  { id: "1", name: "Porcelain Floor Tiles 60x60", pricePerSqm: 120, category: "Floor" },
  { id: "2", name: "Marble Wall Tiles 30x60", pricePerSqm: 95, category: "Wall" },
  { id: "3", name: "Ceramic Kitchen Tiles", pricePerSqm: 75, category: "Kitchen" },
  { id: "4", name: "Bathroom Floor Tiles", pricePerSqm: 85, category: "Bathroom" },
];

const POS = () => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const { toast } = useToast();

  const addToCart = (product: typeof mockProducts[0]) => {
    const sqm = 10; // Default square meters, in real app this would be input
    const newItem: CartItem = {
      id: `${product.id}-${Date.now()}`,
      name: product.name,
      sqm,
      pricePerSqm: product.pricePerSqm,
      total: sqm * product.pricePerSqm,
    };
    setCart([...cart, newItem]);
    toast({
      title: "Added to cart",
      description: `${product.name} added successfully`,
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter((item) => item.id !== itemId));
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.total, 0);
  const tax = cartTotal * 0.15; // 15% tax
  const grandTotal = cartTotal + tax;

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast({
        title: "Cart is empty",
        description: "Please add items to cart before checkout",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Sale completed",
      description: `Invoice generated for $${grandTotal.toFixed(2)}`,
    });

    // Reset form
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
  };

  const filteredProducts = mockProducts.filter((product) =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-serif font-bold text-foreground">Point of Sale</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Products and Search */}
        <div className="lg:col-span-2 space-y-6">
          {/* Search */}
          <Card className="glass-card shadow-elegant">
            <CardContent className="pt-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  placeholder="Search products by name, code, or category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-12 text-base"
                />
              </div>
            </CardContent>
          </Card>

          {/* Products Grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredProducts.map((product) => (
              <Card
                key={product.id}
                className="glass-card hover-lift cursor-pointer group"
                onClick={() => addToCart(product)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <ShoppingCart className="w-6 h-6 text-primary" />
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product);
                      }}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  <h3 className="font-semibold text-foreground mb-1">{product.name}</h3>
                  <p className="text-sm text-muted-foreground mb-2">{product.category}</p>
                  <p className="text-lg font-bold text-secondary">
                    ${product.pricePerSqm}/m²
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Right Column - Cart and Checkout */}
        <div className="space-y-6">
          {/* Customer Info */}
          <Card className="glass-card shadow-elegant">
            <CardHeader>
              <CardTitle className="font-serif flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customerName">Name</Label>
                <Input
                  id="customerName"
                  placeholder="Customer name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customerPhone">Phone</Label>
                <Input
                  id="customerPhone"
                  placeholder="Phone number"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Cart */}
          <Card className="glass-card shadow-elegant">
            <CardHeader>
              <CardTitle className="font-serif flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-accent" />
                Cart ({cart.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {cart.length === 0 ? (
                <div className="text-center py-8">
                  <ShoppingCart className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                  <p className="text-muted-foreground">Cart is empty</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between p-3 rounded-lg bg-muted/30"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.sqm}m² × ${item.pricePerSqm}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">${item.total}</p>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeFromCart(item.id)}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {cart.length > 0 && (
                <div className="mt-6 space-y-3 pt-6 border-t border-border">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">${cartTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax (15%)</span>
                    <span className="font-medium">${tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold pt-3 border-t border-border">
                    <span>Total</span>
                    <span className="text-secondary">${grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              )}

              <div className="mt-6 space-y-3">
                <Button
                  className="w-full gradient-primary text-primary-foreground shadow-elegant h-12"
                  onClick={handleCheckout}
                  disabled={cart.length === 0}
                >
                  <CreditCard className="w-5 h-5 mr-2" />
                  Complete Sale
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={cart.length === 0}
                >
                  <Printer className="w-5 h-5 mr-2" />
                  Print Receipt
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default POS;
