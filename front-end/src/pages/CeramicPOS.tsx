import React, { useState } from 'react';
import { Search, X, Home, ChevronRight, User, ShoppingCart, DollarSign, RotateCcw, Info, Delete, ArrowLeft } from 'lucide-react';

const CeramicPOS = () => {
  const [cart, setCart] = useState([]);
  const [activeTab, setActiveTab] = useState('customer');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [quantity, setQuantity] = useState('');
  const [discount, setDiscount] = useState('');

  const categories = [
    { id: 'all', name: 'الكل', icon: '🏠' },
    { id: 'floor', name: 'أرضيات', icon: '📦' },
    { id: 'wall', name: 'جدران', icon: '🎨' },
    { id: 'outdoor', name: 'خارجي', icon: '🌳' },
    { id: 'premium', name: 'بريميوم', icon: '💎' }
  ];

  const products = [
    { 
      id: 1, 
      name: 'سيراميك إيطالي', 
      category: 'floor', 
      price: 39.40, 
      image: '🪑',
      stock: { wh1: 100, wh4: 0, wh5: 0 }
    },
    { 
      id: 2, 
      name: 'بورسلان إسباني', 
      category: 'floor', 
      price: 33.00, 
      image: '🪑',
      stock: { wh1: 100, wh4: 0, wh5: 0 }
    },
    { 
      id: 3, 
      name: 'سيراميك جداري', 
      category: 'wall', 
      price: 70.00, 
      image: '🪑',
      stock: { wh1: 200, wh4: 0, wh5: 0 }
    },
    { 
      id: 4, 
      name: 'بورسلان فاخر', 
      category: 'premium', 
      price: 120.50, 
      image: '🪑',
      stock: { wh1: 37, wh4: 36, wh5: 10 }
    },
    { 
      id: 5, 
      name: 'رخام سيراميك', 
      category: 'premium', 
      price: 89.99, 
      image: '💎',
      stock: { wh1: 150, wh4: 0, wh5: 0 }
    },
    { 
      id: 6, 
      name: 'موزاييك فني', 
      category: 'wall', 
      price: 65.00, 
      image: '🎨',
      stock: { wh1: 80, wh4: 20, wh5: 0 }
    },
    { 
      id: 7, 
      name: 'سيراميك خارجي', 
      category: 'outdoor', 
      price: 45.00, 
      image: '🌳',
      stock: { wh1: 200, wh4: 0, wh5: 0 }
    },
    { 
      id: 8, 
      name: 'بورسلان أبيض', 
      category: 'floor', 
      price: 55.00, 
      image: '⚪',
      stock: { wh1: 300, wh4: 50, wh5: 0 }
    }
  ];

  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
      setCart(cart.map(item =>
        item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
      ));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const handleNumberClick = (num) => {
    if (activeTab === 'customer') {
      setQuantity(quantity + num);
    } else if (activeTab === 'discount') {
      setDiscount(discount + num);
    }
  };

  const handleClear = () => {
    if (activeTab === 'customer') {
      setQuantity('');
    } else if (activeTab === 'discount') {
      setDiscount('');
    }
  };

  const getTotal = () => {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discountAmount = discount ? (subtotal * parseFloat(discount)) / 100 : 0;
    return (subtotal - discountAmount).toFixed(2);
  };

  return (
    <div className="h-full w-full flex flex-col bg-background">
      {/* Header */}
      <header className="gradient-primary text-primary-foreground px-6 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="text-3xl font-bold">odoo</div>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors">
            <DollarSign className="w-5 h-5" />
            <span className="font-medium">Cash In/Out</span>
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors relative">
            <ShoppingCart className="w-5 h-5" />
            <span className="font-medium">Orders</span>
            <span className="absolute -top-1 -right-1 bg-success text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">1</span>
          </button>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-lg">
            <User className="w-5 h-5" />
            <span>Mitchell Admin</span>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors">
            <X className="w-5 h-5" />
            <span>Close</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Side - Cart */}
        <div className="w-96 bg-card border-r border-border flex flex-col">
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center">
              <ShoppingCart className="w-32 h-32 mx-auto text-muted mb-4" />
              <p className="text-muted-foreground text-xl">This order is empty</p>
            </div>
          </div>

          {/* Bottom Tabs */}
          <div className="border-t border-border">
            <div className="flex">
              <button
                onClick={() => setActiveTab('customer')}
                className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 font-medium transition-colors ${
                  activeTab === 'customer'
                    ? 'bg-card text-primary border-b-2 border-primary'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                <User className="w-5 h-5" />
                Customer Note
              </button>
              <button
                onClick={() => setActiveTab('refund')}
                className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 font-medium transition-colors ${
                  activeTab === 'refund'
                    ? 'bg-card text-primary border-b-2 border-primary'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                <RotateCcw className="w-5 h-5" />
                Refund
              </button>
              <button
                onClick={() => setActiveTab('info')}
                className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 font-medium transition-colors ${
                  activeTab === 'info'
                    ? 'bg-card text-primary border-b-2 border-primary'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                <Info className="w-5 h-5" />
                Info
              </button>
            </div>

            {/* Tab Content */}
            <div className="p-4 bg-card">
              <div className="flex items-center justify-between mb-4">
                <button className="flex items-center gap-2 px-4 py-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors">
                  <User className="w-5 h-5" />
                  <span>Customer</span>
                </button>
                <div className="flex gap-2">
                  {['1', '2', '3'].map(num => (
                    <button
                      key={num}
                      onClick={() => handleNumberClick(num)}
                      className="w-12 h-12 bg-muted hover:bg-muted/80 rounded-lg font-medium transition-colors"
                    >
                      {num}
                    </button>
                  ))}
                  <button className="px-4 h-12 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-medium transition-colors">
                    Qty
                  </button>
                </div>
              </div>

              {/* Numpad */}
              <div className="grid grid-cols-4 gap-2">
                {['4', '5', '6'].map(num => (
                  <button
                    key={num}
                    onClick={() => handleNumberClick(num)}
                    className="h-14 bg-muted hover:bg-muted/80 rounded-lg text-lg font-medium transition-colors"
                  >
                    {num}
                  </button>
                ))}
                <button className="h-14 bg-secondary/20 hover:bg-secondary/30 text-secondary rounded-lg font-medium transition-colors">
                  % Disc
                </button>
                {['7', '8', '9'].map(num => (
                  <button
                    key={num}
                    onClick={() => handleNumberClick(num)}
                    className="h-14 bg-muted hover:bg-muted/80 rounded-lg text-lg font-medium transition-colors"
                  >
                    {num}
                  </button>
                ))}
                <button className="h-14 bg-secondary/20 hover:bg-secondary/30 text-secondary rounded-lg font-medium transition-colors">
                  Price
                </button>
                <button className="h-14 bg-muted hover:bg-muted/80 rounded-lg text-lg font-medium transition-colors">
                  +/-
                </button>
                <button
                  onClick={() => handleNumberClick('0')}
                  className="h-14 bg-muted hover:bg-muted/80 rounded-lg text-lg font-medium transition-colors"
                >
                  0
                </button>
                <button className="h-14 bg-muted hover:bg-muted/80 rounded-lg text-lg font-medium transition-colors">
                  .
                </button>
                <button
                  onClick={handleClear}
                  className="h-14 bg-muted hover:bg-muted/80 rounded-lg transition-colors flex items-center justify-center"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>

              {/* Payment Button */}
              <button className="w-full mt-4 h-24 gradient-accent hover:opacity-90 text-accent-foreground rounded-lg flex items-center justify-center gap-3 transition-all shadow-lg">
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                  <ArrowLeft className="w-6 h-6" />
                </div>
                <span className="text-xl font-bold">Payment</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Side - Products */}
        <div className="flex-1 flex flex-col bg-muted/30">
          {/* Breadcrumb & Search */}
          <div className="bg-card border-b border-border px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Home className="w-5 h-5" />
                <ChevronRight className="w-4 h-4" />
                <span className="font-medium">Chairs</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search Products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-96 pl-4 pr-12 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background text-foreground"
                  />
                </div>
                <button className="p-2 hover:bg-muted rounded-lg transition-colors">
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
            </div>
          </div>

          {/* Products Grid */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-4 gap-6">
              {filteredProducts.map(product => (
                <div
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="bg-card rounded-xl border border-border overflow-hidden cursor-pointer hover:shadow-xl hover:border-primary transition-all group"
                >
                  <div className="h-48 bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center text-6xl group-hover:scale-110 transition-transform">
                    {product.image}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-card-foreground mb-2">{product.name}</h3>
                    <div className="text-lg font-bold text-card-foreground mb-3">$ {product.price.toFixed(2)}</div>
                    
                    {/* Stock Info */}
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className={product.stock.wh1 > 0 ? 'text-success' : 'text-muted-foreground'}>
                          💚 {product.stock.wh1.toFixed(2)}
                        </span>
                        <span className="text-muted-foreground">WH 1</span>
                        <span className={product.stock.wh1 > 0 ? 'text-success' : 'text-destructive'}>
                          {product.stock.wh1 > 0 ? '0.00' : '0.00'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">WH 4</span>
                        <span className="text-destructive">0.00</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">WH 5</span>
                        <span className="text-destructive">0.00</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CeramicPOS;

