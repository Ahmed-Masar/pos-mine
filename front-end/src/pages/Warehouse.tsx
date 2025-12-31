import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Package, AlertTriangle, Loader2, Plus } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { storage, STORAGE_KEYS, generateId } from "@/lib/storage";

export default function Warehouse() {
  const { toast } = useToast();
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>("");
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [warehouseDialogOpen, setWarehouseDialogOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<any>(null);
  const [warehouseForm, setWarehouseForm] = useState({
    name: "",
    nameAr: "",
    address: "",
    phone: "",
    notes: "",
  });

  useEffect(() => {
    loadWarehouses();
  }, []);

  useEffect(() => {
    if (selectedWarehouseId) {
      loadProducts();
    }
  }, [selectedWarehouseId]);

  useEffect(() => {
    if (products.length > 0) {
      const lowStock = products.filter(
        (product: any) =>
          product.stock !== undefined &&
          product.minStockLevel !== undefined &&
          product.stock < product.minStockLevel
      );
      setLowStockProducts(lowStock);
    }
  }, [products]);

  const loadWarehouses = () => {
    try {
      const allWarehouses = storage.getAll(STORAGE_KEYS.WAREHOUSES);
      setWarehouses(allWarehouses);
      
      if (allWarehouses.length > 0 && !selectedWarehouseId) {
        setSelectedWarehouseId((allWarehouses[0] as any).id);
      }
    } catch (error) {
      console.error("Error loading warehouses:", error);
      toast({
        title: "خطأ",
        description: "فشل تحميل قائمة المخازن",
        variant: "destructive",
      });
    }
  };

  const loadProducts = () => {
    setLoading(true);
    try {
      const allProducts = storage.getAll(STORAGE_KEYS.PRODUCTS);
      
      // Filter products by warehouse if needed, or show all products
      // For now, show all products with their stock levels
      setProducts(allProducts);
    } catch (error) {
      console.error("Error loading products:", error);
      toast({
        title: "خطأ",
        description: "فشل تحميل المنتجات",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const selectedWarehouse = warehouses.find((w: any) => w.id === selectedWarehouseId);

  const handleOpenWarehouseDialog = (warehouse?: any) => {
    if (warehouse) {
      setEditingWarehouse(warehouse);
      setWarehouseForm({
        name: warehouse.name || "",
        nameAr: warehouse.nameAr || "",
        address: warehouse.address || "",
        phone: warehouse.phone || "",
        notes: warehouse.notes || "",
      });
    } else {
      setEditingWarehouse(null);
      setWarehouseForm({
        name: "",
        nameAr: "",
        address: "",
        phone: "",
        notes: "",
      });
    }
    setWarehouseDialogOpen(true);
  };

  const handleSaveWarehouse = () => {
    if (!warehouseForm.name && !warehouseForm.nameAr) {
      toast({
        title: "خطأ",
        description: "يرجى إدخال اسم المخزن",
        variant: "destructive",
      });
      return;
    }

    try {
      const warehouseId = editingWarehouse?.id || generateId("warehouse");
      const warehouse = {
        id: warehouseId,
        name: warehouseForm.name || warehouseForm.nameAr,
        nameAr: warehouseForm.nameAr || warehouseForm.name,
        address: warehouseForm.address || "",
        phone: warehouseForm.phone || "",
        notes: warehouseForm.notes || "",
        createdAt: editingWarehouse?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      storage.save(STORAGE_KEYS.WAREHOUSES, warehouseId, warehouse);
      loadWarehouses();
      
      if (!editingWarehouse && warehouses.length === 0) {
        setSelectedWarehouseId(warehouseId);
      }

      toast({
        title: "نجح",
        description: editingWarehouse ? "تم تحديث المخزن بنجاح" : "تم إضافة المخزن بنجاح",
      });

      setWarehouseDialogOpen(false);
      setEditingWarehouse(null);
      setWarehouseForm({
        name: "",
        nameAr: "",
        address: "",
        phone: "",
        notes: "",
      });
    } catch (error) {
      console.error("Error saving warehouse:", error);
      toast({
        title: "خطأ",
        description: "فشل حفظ المخزن",
        variant: "destructive",
      });
    }
  };

  const handleDeleteWarehouse = (warehouseId: string) => {
    if (window.confirm("هل أنت متأكد من حذف هذا المخزن؟")) {
      try {
        storage.delete(STORAGE_KEYS.WAREHOUSES, warehouseId);
        loadWarehouses();
        
        if (selectedWarehouseId === warehouseId) {
          const remainingWarehouses = warehouses.filter((w: any) => w.id !== warehouseId);
          if (remainingWarehouses.length > 0) {
            setSelectedWarehouseId(remainingWarehouses[0].id);
          } else {
            setSelectedWarehouseId("");
          }
        }

        toast({
          title: "نجح",
          description: "تم حذف المخزن بنجاح",
        });
      } catch (error) {
        console.error("Error deleting warehouse:", error);
        toast({
          title: "خطأ",
          description: "فشل حذف المخزن",
          variant: "destructive",
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            إدارة المخزن
          </h1>
          <p className="text-sm text-muted-foreground">عرض وإدارة المخزون</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {warehouses.length > 0 && (
            <div className="w-full sm:w-auto min-w-[200px]">
              <Select
                value={selectedWarehouseId}
                onValueChange={setSelectedWarehouseId}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="اختر المخزن" />
                </SelectTrigger>
                <SelectContent>
                  {warehouses.map((warehouse: any) => (
                    <SelectItem key={warehouse.id} value={warehouse.id}>
                      {warehouse.name || warehouse.nameAr || "مخزن غير محدد"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <Button
            onClick={() => handleOpenWarehouseDialog()}
            className="gradient-primary text-white shadow-glow whitespace-nowrap"
          >
            <Plus className="ml-2 h-4 w-4" />
            إضافة مخزن
          </Button>
        </div>
      </div>

      {warehouses.length === 0 && !loading && (
        <Card className="p-6 gradient-card border-border">
          <div className="text-center py-8 text-muted-foreground">
            لا توجد مخازن
          </div>
        </Card>
      )}

      {products.length > 0 && (
        <>
          {lowStockProducts.length > 0 && (
            <Card className="p-5 gradient-card border-destructive/30">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-6 w-6 text-destructive" />
                <div>
                  <h3 className="font-bold text-destructive">تحذير: مخزون منخفض</h3>
                  <p className="text-sm text-muted-foreground">
                    يوجد {lowStockProducts.length} منتج بمخزون أقل من الحد الأدنى
                  </p>
                </div>
              </div>
            </Card>
          )}

          <Card className="p-6 gradient-card border-border">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">
                المنتجات في المخزن
                {selectedWarehouse && ` - ${selectedWarehouse.name || selectedWarehouse.nameAr}`}
              </h2>
            </div>
            <div className="overflow-x-auto">
              {loading ? (
                <div className="text-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
                </div>
              ) : (
                <>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="p-3 text-right">المنتج</th>
                        <th className="p-3 text-right">الكمية الحالية</th>
                        <th className="p-3 text-right">الحد الأدنى</th>
                        <th className="p-3 text-right">الحالة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((product: any) => {
                        const isLowStock =
                          product.minStockLevel !== undefined &&
                          product.stock !== undefined &&
                          product.stock < product.minStockLevel;
                        return (
                          <tr
                            key={product.id}
                            className={`border-b border-border hover:bg-muted/30 ${
                              isLowStock ? "bg-destructive/10" : ""
                            }`}
                          >
                            <td className="p-3">{product.nameAr || product.nameEn || product.name || "غير محدد"}</td>
                            <td className="p-3">
                              <span
                                className={
                                  isLowStock ? "text-destructive font-bold" : ""
                                }
                              >
                                {product.stock !== undefined ? product.stock : 0}
                              </span>
                            </td>
                            <td className="p-3">{product.minStockLevel || 0}</td>
                            <td className="p-3">
                              {isLowStock ? (
                                <Badge variant="destructive">منخفض</Badge>
                              ) : (
                                <Badge variant="secondary">طبيعي</Badge>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </>
              )}
            </div>
          </Card>
        </>
      )}

      {products.length === 0 && !loading && warehouses.length > 0 && (
        <Card className="p-6 gradient-card border-border">
          <div className="text-center py-8 text-muted-foreground">
            لا توجد منتجات في هذا المخزن
          </div>
        </Card>
      )}

      {/* Warehouse Dialog */}
      <Dialog open={warehouseDialogOpen} onOpenChange={setWarehouseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingWarehouse ? "تعديل المخزن" : "إضافة مخزن جديد"}
            </DialogTitle>
            <DialogDescription>
              {editingWarehouse
                ? "قم بتحديث بيانات المخزن"
                : "أدخل بيانات المخزن الجديد"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="warehouseName">اسم المخزن (عربي)</Label>
              <Input
                id="warehouseName"
                value={warehouseForm.nameAr}
                onChange={(e) =>
                  setWarehouseForm((prev) => ({ ...prev, nameAr: e.target.value }))
                }
                placeholder="اسم المخزن بالعربية"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="warehouseNameEn">اسم المخزن (إنجليزي)</Label>
              <Input
                id="warehouseNameEn"
                value={warehouseForm.name}
                onChange={(e) =>
                  setWarehouseForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="اسم المخزن بالإنجليزية"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="warehouseAddress">العنوان</Label>
              <Input
                id="warehouseAddress"
                value={warehouseForm.address}
                onChange={(e) =>
                  setWarehouseForm((prev) => ({ ...prev, address: e.target.value }))
                }
                placeholder="عنوان المخزن"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="warehousePhone">الهاتف</Label>
              <Input
                id="warehousePhone"
                value={warehouseForm.phone}
                onChange={(e) =>
                  setWarehouseForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="رقم الهاتف"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="warehouseNotes">ملاحظات</Label>
              <Input
                id="warehouseNotes"
                value={warehouseForm.notes}
                onChange={(e) =>
                  setWarehouseForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="ملاحظات إضافية"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setWarehouseDialogOpen(false);
                setEditingWarehouse(null);
                setWarehouseForm({
                  name: "",
                  nameAr: "",
                  address: "",
                  phone: "",
                  notes: "",
                });
              }}
            >
              إلغاء
            </Button>
            <Button onClick={handleSaveWarehouse} className="gradient-primary text-white">
              {editingWarehouse ? "تحديث" : "إضافة"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
