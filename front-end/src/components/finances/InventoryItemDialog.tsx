import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAppDispatch } from "@/store/hooks";
import { createInventoryItem, updateInventoryItem } from "@/store/slices/inventorySlice";
import { fetchBranches } from "@/store/slices/branchesSlice";
import { useAppSelector } from "@/store/hooks";
import { Loader2 } from "lucide-react";

interface InventoryItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: any;
  onSuccess?: () => void;
}

export function InventoryItemDialog({ open, onOpenChange, item, onSuccess }: InventoryItemDialogProps) {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const { branches } = useAppSelector((state) => state.branches);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    quantity: "",
    minQuantity: "",
    unitPrice: "",
    branchId: "",
    supplier: "",
    description: "",
  });

  useEffect(() => {
    if (open) {
      dispatch(fetchBranches());
      if (item) {
        setFormData({
          name: item.name || "",
          quantity: item.quantity?.toString() || "",
          minQuantity: (item as any).minQuantity?.toString() || "",
          unitPrice: item.unitPrice?.toString() || "",
          branchId: item.branchId || (item as any).branch?.id || "",
          supplier: item.supplier || (item as any).supplierName || "",
          description: item.description || "",
        });
      } else {
        setFormData({
          name: "",
          quantity: "",
          minQuantity: "",
          unitPrice: "",
          branchId: "",
          supplier: "",
          description: "",
        });
      }
    }
  }, [open, item, dispatch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = {
        name: formData.name,
        quantity: Number(formData.quantity),
        minQuantity: formData.minQuantity ? Number(formData.minQuantity) : undefined,
        unitPrice: Number(formData.unitPrice),
        branchId: formData.branchId,
        supplier: formData.supplier || undefined,
        description: formData.description || undefined,
      };

      if (item) {
        await dispatch(updateInventoryItem({ id: item.id, data })).unwrap();
        toast({
          title: "تم التحديث بنجاح",
          description: "تم تحديث المادة في المخزون",
        });
      } else {
        await dispatch(createInventoryItem(data)).unwrap();
        toast({
          title: "تم الحفظ بنجاح",
          description: "تم إضافة المادة الجديدة للمخزون",
        });
      }

      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast({
        title: "خطأ في الحفظ",
        description: error || "فشل في حفظ المادة",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] animate-scale-in">
        <DialogHeader>
          <DialogTitle>{item ? "تعديل مادة في المخزون" : "إضافة مادة جديدة للمخزون"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">اسم المادة</Label>
            <Input
              id="name"
              placeholder="أدخل اسم المادة"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">الكمية</Label>
              <Input
                id="quantity"
                type="number"
                placeholder="الكمية"
                required
                min="0"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="min-quantity">الحد الأدنى</Label>
              <Input
                id="min-quantity"
                type="number"
                placeholder="الحد الأدنى"
                min="0"
                value={formData.minQuantity}
                onChange={(e) => setFormData({ ...formData, minQuantity: e.target.value })}
              />
            </div>
          </div>

            <div className="space-y-2">
              <Label htmlFor="unitPrice">سعر الوحدة (د.ع)</Label>
              <Input
                id="unitPrice"
                type="number"
                placeholder="سعر الوحدة"
                required
                min="0"
                step="0.01"
                value={formData.unitPrice}
                onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
              />
          </div>

          <div className="space-y-2">
            <Label htmlFor="branchId">الموقع (الفرع)</Label>
            <Select 
              required 
              value={formData.branchId}
              onValueChange={(value) => setFormData({ ...formData, branchId: value })}
            >
              <SelectTrigger id="branchId">
                <SelectValue placeholder="اختر الفرع" />
              </SelectTrigger>
              <SelectContent>
                {branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="supplier">المورد (اختياري)</Label>
            <Input
              id="supplier"
              placeholder="اسم المورد"
              value={formData.supplier}
              onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">الوصف</Label>
            <Textarea
              id="description"
              placeholder="ملاحظات إضافية (اختياري)"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-4 flex-row-reverse">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
              disabled={loading}
            >
              إلغاء
            </Button>
            <Button 
              type="submit" 
              className="flex-1 gradient-primary text-white"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                item ? "تحديث المادة" : "حفظ المادة"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
