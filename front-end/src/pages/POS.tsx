import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  X,
  ShoppingCart,
  UserPlus,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { storage, STORAGE_KEYS, generateInvoiceNumber } from "@/lib/storage";

interface CartItem {
  productId: string;
  productName: string;
  pricePerM2: number;
  quantityM2: number;
  m2PerCarton: number;
  cartons: number;
  lineTotal: number;
}

export default function POS() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customers, setCustomers] = useState<any[]>([]);
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [notes, setNotes] = useState("");
  const [isNewCustomerDialogOpen, setIsNewCustomerDialogOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProducts();
    loadCustomers();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = products.filter(
        (p) =>
          p.nameAr?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.nameEn?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.barcode?.includes(searchQuery)
      );
      setFilteredProducts(filtered);
    } else {
      setFilteredProducts(products);
    }
  }, [searchQuery, products]);

  const loadProducts = () => {
    const allProducts = storage.getAll(STORAGE_KEYS.PRODUCTS);
    setProducts(allProducts.filter((p: any) => p.status === "active"));
    setFilteredProducts(allProducts.filter((p: any) => p.status === "active"));
  };

  const loadCustomers = () => {
    const allCustomers = storage.getAll(STORAGE_KEYS.CUSTOMERS);
    setCustomers(allCustomers);
  };

  const addToCart = (product: any) => {
    const existingItem = cart.find((item) => item.productId === product.id);
    
    if (existingItem) {
      // Update quantity
      const newQuantity = existingItem.quantityM2 + 1;
      const newCartons = Math.ceil(newQuantity / (product.m2PerCarton || 1));
      setCart(
        cart.map((item) =>
          item.productId === product.id
            ? {
                ...item,
                quantityM2: newQuantity,
                cartons: newCartons,
                lineTotal: newQuantity * item.pricePerM2,
              }
            : item
        )
      );
    } else {
      // Add new item
      const quantityM2 = 1;
      const cartons = Math.ceil(quantityM2 / (product.m2PerCarton || 1));
      const newItem: CartItem = {
        productId: product.id,
        productName: product.nameAr || product.nameEn || product.name,
        pricePerM2: product.pricePerM2 || 0,
        quantityM2,
        m2PerCarton: product.m2PerCarton || 1,
        cartons,
        lineTotal: quantityM2 * (product.pricePerM2 || 0),
      };
      setCart([...cart, newItem]);
    }
  };

  const updateCartQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    setCart(
      cart.map((item) => {
        if (item.productId === productId) {
          const newCartons = Math.ceil(newQuantity / item.m2PerCarton);
          return {
            ...item,
            quantityM2: newQuantity,
            cartons: newCartons,
            lineTotal: newQuantity * item.pricePerM2,
          };
        }
        return item;
      })
    );
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter((item) => item.productId !== productId));
  };

  const calculateSubtotal = () => {
    return cart.reduce((sum, item) => sum + item.lineTotal, 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const taxAmount = (subtotal * tax) / 100;
    return subtotal + taxAmount - discount;
  };

  const calculateChange = () => {
    return paymentAmount - calculateTotal();
  };

  const handleAddNewCustomer = () => {
    if (!newCustomer.name || !newCustomer.phone) {
      toast({
        title: "خطأ",
        description: "يرجى إدخال الاسم ورقم الهاتف",
        variant: "destructive",
      });
      return;
    }

    const customerId = `customer_${Date.now()}`;
    const customer = {
      id: customerId,
      name: newCustomer.name,
      phone: newCustomer.phone,
      address: newCustomer.address,
      createdAt: new Date().toISOString(),
    };

    storage.save(STORAGE_KEYS.CUSTOMERS, customerId, customer);
    loadCustomers();
    setSelectedCustomer(customer);
    setIsNewCustomerDialogOpen(false);
    setNewCustomer({ name: "", phone: "", address: "" });
    
    toast({
      title: "نجح",
      description: "تم إضافة العميل بنجاح",
    });
  };

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      toast({
        title: "خطأ",
        description: "السلة فارغة",
        variant: "destructive",
      });
      return;
    }

    if (paymentAmount < calculateTotal()) {
      toast({
        title: "خطأ",
        description: "المبلغ المدفوع أقل من الإجمالي",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // Create invoice
      const invoiceNumber = generateInvoiceNumber();
      const invoice = {
        id: `invoice_${Date.now()}`,
        invoiceNumber,
        date: new Date().toISOString(),
        customer: selectedCustomer || null,
        items: cart.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          pricePerM2: item.pricePerM2,
          quantityM2: item.quantityM2,
          cartons: item.cartons,
          lineTotal: item.lineTotal,
        })),
        subtotal: calculateSubtotal(),
        tax,
        taxAmount: (calculateSubtotal() * tax) / 100,
        discount,
        total: calculateTotal(),
        paymentMethod,
        paymentAmount,
        change: calculateChange(),
        notes,
      };

      // Save invoice
      storage.save(STORAGE_KEYS.INVOICES, invoice.id, invoice);

      // Update product stock
      cart.forEach((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (product) {
          const cartonsToDeduct = item.cartons;
          const newStock = (product.stock || 0) - cartonsToDeduct;
          storage.save(STORAGE_KEYS.PRODUCTS, product.id, {
            ...product,
            stock: Math.max(0, newStock),
          });
        }
      });

      // Save to sales history
      const salesHistory = storage.getList(STORAGE_KEYS.SALES_HISTORY) || [];
      salesHistory.push(invoice);
      storage.saveList(STORAGE_KEYS.SALES_HISTORY, salesHistory);

      toast({
        title: "نجح",
        description: `تم إتمام البيع بنجاح. رقم الفاتورة: ${invoiceNumber}`,
      });

      // Print receipt
      handlePrintReceipt(invoice);

      // Clear cart
      setCart([]);
      setSelectedCustomer(null);
      setDiscount(0);
      setTax(0);
      setPaymentAmount(0);
      setNotes("");
      setPaymentMethod("cash");

      // Reload products to reflect stock changes
      loadProducts();
    } catch (error) {
      console.error("Error completing sale:", error);
      toast({
        title: "خطأ",
        description: "فشل إتمام البيع",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrintReceipt = (invoice: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const receiptHTML = `
      <!DOCTYPE html>
      <html dir="rtl">
        <head>
          <meta charset="UTF-8">
          <title>فاتورة ${invoice.invoiceNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; direction: rtl; }
            .header { text-align: center; margin-bottom: 20px; }
            .invoice-info { margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
            th { background-color: #f2f2f2; }
            .total { font-size: 18px; font-weight: bold; margin-top: 20px; }
            .footer { margin-top: 30px; text-align: center; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>متجر السيراميك</h1>
            <h2>فاتورة رقم: ${invoice.invoiceNumber}</h2>
            <p>التاريخ: ${new Date(invoice.date).toLocaleDateString('ar')}</p>
          </div>
          ${invoice.customer ? `<div class="invoice-info"><p><strong>العميل:</strong> ${invoice.customer.name}</p><p><strong>الهاتف:</strong> ${invoice.customer.phone}</p></div>` : ''}
          <table>
            <thead>
              <tr>
                <th>المنتج</th>
                <th>السعر/م²</th>
                <th>الكمية (م²)</th>
                <th>الكرتونات</th>
                <th>الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              ${invoice.items.map((item: any) => `
                <tr>
                  <td>${item.productName}</td>
                  <td>${item.pricePerM2.toLocaleString()} د.ع</td>
                  <td>${item.quantityM2}</td>
                  <td>${item.cartons}</td>
                  <td>${item.lineTotal.toLocaleString()} د.ع</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="total">
            <p>المجموع الفرعي: ${invoice.subtotal.toLocaleString()} د.ع</p>
            ${invoice.tax > 0 ? `<p>الضريبة (${invoice.tax}%): ${invoice.taxAmount.toLocaleString()} د.ع</p>` : ''}
            ${invoice.discount > 0 ? `<p>الخصم: ${invoice.discount.toLocaleString()} د.ع</p>` : ''}
            <p><strong>الإجمالي: ${invoice.total.toLocaleString()} د.ع</strong></p>
            <p>طريقة الدفع: ${invoice.paymentMethod === 'cash' ? 'نقدي' : invoice.paymentMethod === 'card' ? 'بطاقة' : 'آخر'}</p>
            <p>المبلغ المدفوع: ${invoice.paymentAmount.toLocaleString()} د.ع</p>
            ${invoice.change > 0 ? `<p>الباقي: ${invoice.change.toLocaleString()} د.ع</p>` : ''}
          </div>
          ${invoice.notes ? `<div class="footer"><p><strong>ملاحظات:</strong> ${invoice.notes}</p></div>` : ''}
          <div class="footer">
            <p>شكراً لزيارتك!</p>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(receiptHTML);
    printWindow.document.close();
    printWindow.print();
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.name?.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.phone?.includes(customerSearch)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          نقطة البيع
        </h1>
        <p className="text-sm text-muted-foreground">إتمام عملية بيع جديدة</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Customer & Products */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Section */}
          <Card className="p-5 gradient-card border-border">
            <h2 className="text-lg font-bold mb-4">العميل</h2>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="ابحث عن عميل..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="pr-10"
                />
              </div>
              {customerSearch && (
                <div className="border border-border rounded-lg max-h-40 overflow-y-auto">
                  {filteredCustomers.slice(0, 5).map((customer) => (
                    <div
                      key={customer.id}
                      onClick={() => {
                        setSelectedCustomer(customer);
                        setCustomerSearch("");
                      }}
                      className="p-3 hover:bg-muted/50 cursor-pointer border-b border-border last:border-b-0"
                    >
                      <p className="font-medium">{customer.name}</p>
                      <p className="text-sm text-muted-foreground">{customer.phone}</p>
                    </div>
                  ))}
                </div>
              )}
              {selectedCustomer && (
                <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{selectedCustomer.name}</p>
                      <p className="text-sm text-muted-foreground">{selectedCustomer.phone}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedCustomer(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
              <Dialog open={isNewCustomerDialogOpen} onOpenChange={setIsNewCustomerDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <UserPlus className="ml-2 h-4 w-4" />
                    إضافة عميل جديد
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>إضافة عميل جديد</DialogTitle>
                    <DialogDescription>أدخل معلومات العميل</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>الاسم *</Label>
                      <Input
                        value={newCustomer.name}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, name: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <Label>رقم الهاتف *</Label>
                      <Input
                        value={newCustomer.phone}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, phone: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <Label>العنوان</Label>
                      <Textarea
                        value={newCustomer.address}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, address: e.target.value })
                        }
                      />
                    </div>
                    <Button onClick={handleAddNewCustomer} className="w-full">
                      إضافة
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </Card>

          {/* Products Section */}
          <Card className="p-5 gradient-card border-border">
            <h2 className="text-lg font-bold mb-4">المنتجات</h2>
            <div className="relative mb-4">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="ابحث عن منتج..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
              />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-h-[400px] overflow-y-auto">
              {filteredProducts.map((product) => (
                <Card
                  key={product.id}
                  className="p-3 cursor-pointer hover:scale-105 transition-transform border-border"
                  onClick={() => addToCart(product)}
                >
                  <div className="text-center">
                    <p className="font-medium text-sm mb-1">
                      {product.nameAr || product.nameEn || product.name}
                    </p>
                    <p className="text-xs text-muted-foreground mb-2">{product.code}</p>
                    <p className="text-primary font-bold">
                      {product.pricePerM2?.toLocaleString()} د.ع/م²
                    </p>
                    <Badge variant="secondary" className="mt-2">
                      المخزون: {product.stock || 0}
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Column - Cart */}
        <div className="space-y-6">
          <Card className="p-6 gradient-card border-border">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              السلة
            </h2>

            {cart.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">السلة فارغة</p>
            ) : (
              <div className="space-y-4">
                {cart.map((item) => (
                  <div
                    key={item.productId}
                    className="p-3 bg-muted/30 rounded-lg border border-border"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium text-sm">{item.productName}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFromCart(item.productId)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">السعر/م²:</span>
                        <span>{item.pricePerM2.toLocaleString()} د.ع</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateCartQuantity(item.productId, item.quantityM2 - 1)}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <Input
                          type="number"
                          value={item.quantityM2}
                          onChange={(e) =>
                            updateCartQuantity(item.productId, parseFloat(e.target.value) || 0)
                          }
                          className="w-20 text-center"
                          min="0"
                          step="0.1"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateCartQuantity(item.productId, item.quantityM2 + 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <span className="text-xs text-muted-foreground">م²</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">الكرتونات:</span>
                        <span>{item.cartons}</span>
                      </div>
                      <div className="flex items-center justify-between font-bold">
                        <span>الإجمالي:</span>
                        <span>{item.lineTotal.toLocaleString()} د.ع</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Cart Summary */}
            {cart.length > 0 && (
              <div className="mt-6 space-y-3 pt-4 border-t border-border">
                <div className="flex justify-between">
                  <span>المجموع الفرعي:</span>
                  <span>{calculateSubtotal().toLocaleString()} د.ع</span>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-sm">الضريبة (%):</Label>
                  <Input
                    type="number"
                    value={tax}
                    onChange={(e) => setTax(parseFloat(e.target.value) || 0)}
                    className="w-20"
                    min="0"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-sm">الخصم:</Label>
                  <Input
                    type="number"
                    value={discount}
                    onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                    className="w-20"
                    min="0"
                  />
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-border">
                  <span>الإجمالي:</span>
                  <span className="text-primary">{calculateTotal().toLocaleString()} د.ع</span>
                </div>
              </div>
            )}
          </Card>

          {/* Payment Section */}
          {cart.length > 0 && (
            <Card className="p-5 gradient-card border-border">
              <h2 className="text-lg font-bold mb-4">الدفع</h2>
              <div className="space-y-4">
                <div>
                  <Label>طريقة الدفع</Label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">نقدي</SelectItem>
                      <SelectItem value="card">بطاقة</SelectItem>
                      <SelectItem value="other">آخر</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>المبلغ المدفوع</Label>
                  <Input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                    min="0"
                  />
                </div>
                {paymentAmount > 0 && calculateChange() > 0 && (
                  <div className="p-3 bg-success/10 rounded-lg border border-success/20">
                    <p className="text-sm text-success font-bold">
                      الباقي: {calculateChange().toLocaleString()} د.ع
                    </p>
                  </div>
                )}
                <div>
                  <Label>ملاحظات</Label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                  />
                </div>
                <Button
                  onClick={handleCompleteSale}
                  className="w-full gradient-primary text-white font-medium shadow-glow"
                  disabled={loading || paymentAmount < calculateTotal()}
                >
                  {loading ? (
                    <>
                      <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                      جاري المعالجة...
                    </>
                  ) : (
                    <>
                      <Printer className="ml-2 h-4 w-4" />
                      إتمام البيع وطباعة الفاتورة
                    </>
                  )}
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

