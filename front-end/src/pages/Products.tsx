// Products page - Basic implementation
// Full advanced table features will be added in next iteration

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Edit, Trash2, Eye, Loader2 } from "lucide-react";
import { storage, STORAGE_KEYS, generateId } from "@/lib/storage";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export default function Products() {
  const { toast } = useToast();
  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nameAr: "",
    nameEn: "",
    code: "",
    barcode: "",
    category: "",
    size: "",
    pricePerM2: 0,
    piecesPerCarton: 0,
    m2PerCarton: 0,
    stock: 0,
    minStockLevel: 0,
    status: "active",
    description: "",
  });

  useEffect(() => {
    loadProducts();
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
    setProducts(allProducts);
    setFilteredProducts(allProducts);
  };

  const handleOpenDialog = (product?: any) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        nameAr: product.nameAr || "",
        nameEn: product.nameEn || "",
        code: product.code || "",
        barcode: product.barcode || "",
        category: product.category || "",
        size: product.size || "",
        pricePerM2: product.pricePerM2 || 0,
        piecesPerCarton: product.piecesPerCarton || 0,
        m2PerCarton: product.m2PerCarton || 0,
        stock: product.stock || 0,
        minStockLevel: product.minStockLevel || 0,
        status: product.status || "active",
        description: product.description || "",
      });
    } else {
      setEditingProduct(null);
      setFormData({
        nameAr: "",
        nameEn: "",
        code: "",
        barcode: "",
        category: "",
        size: "",
        pricePerM2: 0,
        piecesPerCarton: 0,
        m2PerCarton: 0,
        stock: 0,
        minStockLevel: 0,
        status: "active",
        description: "",
      });
    }
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!formData.nameAr || !formData.nameEn || !formData.code) {
      toast({
        title: "خطأ",
        description: "يرجى إدخال جميع الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const productId = editingProduct?.id || generateId("prod");
      const product = {
        id: productId,
        ...formData,
        updatedAt: new Date().toISOString(),
        createdAt: editingProduct?.createdAt || new Date().toISOString(),
      };

      storage.save(STORAGE_KEYS.PRODUCTS, productId, product);
      loadProducts();
      setIsDialogOpen(false);
      toast({
        title: "نجح",
        description: editingProduct ? "تم تحديث المنتج بنجاح" : "تم إضافة المنتج بنجاح",
      });
    } catch (error) {
      console.error("Error saving product:", error);
      toast({
        title: "خطأ",
        description: "فشل حفظ المنتج",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (productId: string) => {
    if (window.confirm("هل أنت متأكد من حذف هذا المنتج؟")) {
      storage.delete(STORAGE_KEYS.PRODUCTS, productId);
      loadProducts();
      toast({
        title: "نجح",
        description: "تم حذف المنتج بنجاح",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            إدارة المنتجات
          </h1>
          <p className="text-sm text-muted-foreground">إدارة جميع منتجات المتجر</p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="gradient-primary text-white">
          <Plus className="ml-2 h-4 w-4" />
          إضافة منتج
        </Button>
      </div>

      <Card className="p-5 gradient-card border-border">
        <div className="relative mb-4">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="ابحث عن منتج..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-10"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="p-3 text-right">المنتج</th>
                <th className="p-3 text-right">الكود</th>
                <th className="p-3 text-right">الفئة</th>
                <th className="p-3 text-right">السعر/م²</th>
                <th className="p-3 text-right">المخزون</th>
                <th className="p-3 text-right">الحالة</th>
                <th className="p-3 text-right">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id} className="border-b border-border hover:bg-muted/30">
                  <td className="p-3">
                    <div>
                      <p className="font-medium">{product.nameAr || product.nameEn}</p>
                      {product.nameEn && product.nameAr && (
                        <p className="text-xs text-muted-foreground">{product.nameEn}</p>
                      )}
                    </div>
                  </td>
                  <td className="p-3">{product.code}</td>
                  <td className="p-3">
                    <Badge variant="secondary">{product.category || "غير محدد"}</Badge>
                  </td>
                  <td className="p-3">{product.pricePerM2?.toLocaleString()} د.ع</td>
                  <td className="p-3">
                    <span className={product.stock < product.minStockLevel ? "text-destructive font-bold" : ""}>
                      {product.stock || 0}
                    </span>
                  </td>
                  <td className="p-3">
                    <Badge variant={product.status === "active" ? "default" : "secondary"}>
                      {product.status === "active" ? "نشط" : "غير نشط"}
                    </Badge>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDialog(product)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(product.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredProducts.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              لا توجد منتجات
            </div>
          )}
        </div>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? "تعديل منتج" : "إضافة منتج جديد"}
            </DialogTitle>
            <DialogDescription>
              {editingProduct ? "قم بتعديل معلومات المنتج" : "أدخل معلومات المنتج الجديد"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>اسم المنتج (عربي) *</Label>
                <Input
                  value={formData.nameAr}
                  onChange={(e) => setFormData({ ...formData, nameAr: e.target.value })}
                />
              </div>
              <div>
                <Label>اسم المنتج (إنجليزي) *</Label>
                <Input
                  value={formData.nameEn}
                  onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>الكود/SKU *</Label>
                <Input
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                />
              </div>
              <div>
                <Label>الباركود</Label>
                <Input
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>الفئة</Label>
                <Input
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                />
              </div>
              <div>
                <Label>الحجم</Label>
                <Input
                  value={formData.size}
                  onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                  placeholder="مثال: 60×60"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>السعر/م²</Label>
                <Input
                  type="number"
                  value={formData.pricePerM2}
                  onChange={(e) =>
                    setFormData({ ...formData, pricePerM2: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>
              <div>
                <Label>القطع/كرتون</Label>
                <Input
                  type="number"
                  value={formData.piecesPerCarton}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      piecesPerCarton: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div>
                <Label>م²/كرتون</Label>
                <Input
                  type="number"
                  value={formData.m2PerCarton}
                  onChange={(e) =>
                    setFormData({ ...formData, m2PerCarton: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>المخزون الحالي</Label>
                <Input
                  type="number"
                  value={formData.stock}
                  onChange={(e) =>
                    setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })
                  }
                />
              </div>
              <div>
                <Label>الحد الأدنى للمخزون</Label>
                <Input
                  type="number"
                  value={formData.minStockLevel}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      minStockLevel: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>
            <div>
              <Label>الوصف</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={formData.status === "active"}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, status: checked ? "active" : "inactive" })
                }
              />
              <Label>نشط</Label>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSave} disabled={loading} className="flex-1">
                {loading ? (
                  <>
                    <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                    جاري الحفظ...
                  </>
                ) : (
                  "حفظ"
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                className="flex-1"
              >
                إلغاء
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

