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
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { createTransferRequest, updateTransferRequest, fetchBranches } from "@/store/slices/branchesSlice";
import { fetchInventoryItems } from "@/store/slices/inventorySlice";
import { Loader2 } from "lucide-react";

interface TransferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transfer?: any; // للوضع التعديل
  onSuccess?: () => void;
}

export function TransferDialog({ open, onOpenChange, transfer, onSuccess }: TransferDialogProps) {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const { branches } = useAppSelector((state) => state.branches);
  const { items } = useAppSelector((state) => state.inventory);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fromBranchId: "",
    toBranchId: "",
    inventoryItemId: "",
    quantity: "",
    unitPrice: "",
    paymentMethod: "cash",
    dueDate: "",
    notes: "",
    status: "",
  });
  const [availableItems, setAvailableItems] = useState<any[]>([]);

  useEffect(() => {
    if (open) {
      dispatch(fetchBranches(undefined));
      
      if (transfer) {
        // وضع التعديل - تحميل جميع البيانات
        // تحويل dueDate من ISO format إلى YYYY-MM-DD إذا كان موجوداً
        let formattedDueDate = "";
        if (transfer.dueDate) {
          const date = new Date(transfer.dueDate);
          if (!isNaN(date.getTime())) {
            formattedDueDate = date.toISOString().split('T')[0];
          }
        }
        
        setFormData({
          fromBranchId: transfer.fromBranchId || "",
          toBranchId: transfer.toBranchId || "",
          inventoryItemId: transfer.inventoryItemId || "",
          quantity: transfer.quantity?.toString() || "",
          unitPrice: transfer.unitPrice?.toString() || "",
          paymentMethod: transfer.paymentMethod || "cash",
          dueDate: formattedDueDate,
          notes: transfer.notes || "",
          status: transfer.status || "pending_approval",
        });
        
        // إضافة المادة المختارة إلى availableItems مباشرة حتى تظهر في القائمة
        if (transfer.inventoryItemId && transfer.fromBranchId) {
          setAvailableItems([{
            id: transfer.inventoryItemId,
            name: (transfer as any).itemName || "مادة غير معروفة",
            branchId: transfer.fromBranchId,
            quantity: 0,
            unitPrice: transfer.unitPrice || 0,
            category: "",
            totalValue: 0,
            status: "available",
          } as any]);
        }
        
        // تحميل المواد من الفرع المحدد عند التعديل
        if (transfer.fromBranchId) {
          dispatch(fetchInventoryItems({ branchId: transfer.fromBranchId }));
        } else {
          dispatch(fetchInventoryItems(undefined));
        }
      } else {
        // وضع الإنشاء - تحميل جميع المواد
        dispatch(fetchInventoryItems(undefined));
        setFormData({
          fromBranchId: "",
          toBranchId: "",
          inventoryItemId: "",
          quantity: "",
          unitPrice: "",
          paymentMethod: "cash",
          dueDate: "",
          notes: "",
          status: "",
        });
      }
    } else {
      // إعادة تعيين النموذج عند إغلاقه
      setFormData({
        fromBranchId: "",
        toBranchId: "",
        inventoryItemId: "",
        quantity: "",
        unitPrice: "",
        paymentMethod: "cash",
        dueDate: "",
        notes: "",
        status: "",
      });
      setAvailableItems([]);
    }
  }, [open, transfer, dispatch]);

  useEffect(() => {
    if (formData.fromBranchId) {
      if (items.length > 0) {
        const branchItems = items.filter((item) => item.branchId === formData.fromBranchId);
        let finalItems = [...branchItems];
        
        // في وضع التعديل، التأكد من أن المادة المختارة موجودة في finalItems
        if (formData.inventoryItemId && transfer) {
          const selectedItemInBranch = branchItems.find((item) => item.id === formData.inventoryItemId);
          if (!selectedItemInBranch) {
            // البحث عن المادة في جميع items
            const selectedItemInAll = items.find((item) => item.id === formData.inventoryItemId);
            if (selectedItemInAll) {
              // إضافة المادة إلى finalItems حتى لو لم تكن من نفس الفرع (في حالة التعديل)
              if (!finalItems.find((item) => item.id === selectedItemInAll.id)) {
                finalItems.push(selectedItemInAll);
              }
            } else if (transfer.inventoryItemId) {
              // إذا لم نجد المادة في items، نضيفها كعنصر مؤقت من بيانات transfer
              const existingItem = finalItems.find((item) => item.id === transfer.inventoryItemId);
              if (!existingItem) {
                finalItems.push({
                  id: transfer.inventoryItemId,
                  name: (transfer as any).itemName || "مادة غير معروفة",
                  branchId: formData.fromBranchId,
                  quantity: 0,
                  unitPrice: transfer.unitPrice || 0,
                  category: "",
                  totalValue: 0,
                  status: "available",
                } as any);
              }
            }
          }
        }
        
        setAvailableItems(finalItems);
        
        // Auto-fill unit price if item is selected and price is not already set
        if (formData.inventoryItemId) {
          const selectedItem = finalItems.find((item) => item.id === formData.inventoryItemId);
          if (selectedItem && selectedItem.unitPrice && (!formData.unitPrice || formData.unitPrice === "0")) {
            setFormData((prev) => ({
              ...prev,
              unitPrice: selectedItem.unitPrice.toString(),
            }));
          }
        }
      } else {
        // إذا كانت items فارغة، ننتظر تحميلها
        // لكن في وضع التعديل، نضيف المادة المختارة كعنصر مؤقت إذا لم تكن موجودة
        if (formData.inventoryItemId && transfer && open) {
          // التحقق من أن المادة ليست موجودة بالفعل في availableItems
          setAvailableItems((prev) => {
            const exists = prev.find((item) => item.id === formData.inventoryItemId);
            if (!exists) {
              return [{
                id: transfer.inventoryItemId,
                name: (transfer as any).itemName || "مادة غير معروفة",
                branchId: formData.fromBranchId,
                quantity: 0,
                unitPrice: transfer.unitPrice || 0,
                category: "",
                totalValue: 0,
                status: "available",
              } as any];
            }
            return prev;
          });
        } else if (!formData.inventoryItemId) {
          setAvailableItems([]);
        }
      }
    } else {
      setAvailableItems([]);
    }
  }, [formData.fromBranchId, formData.inventoryItemId, items, transfer, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const quantity = Number(formData.quantity);

      // Validation
      if (!formData.fromBranchId || !formData.toBranchId || !formData.inventoryItemId) {
        toast({
          title: "خطأ في البيانات",
          description: "يرجى ملء جميع الحقول المطلوبة",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      if (quantity <= 0) {
        toast({
          title: "خطأ في الكمية",
          description: "الكمية يجب أن تكون أكبر من صفر",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Get unit price automatically from selected item
      const selectedItem = availableItems.find((item) => item.id === formData.inventoryItemId);
      if (!selectedItem || !selectedItem.unitPrice || selectedItem.unitPrice <= 0) {
        toast({
          title: "خطأ في السعر",
          description: "المادة المختارة لا تحتوي على سعر صحيح",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      const finalUnitPrice = selectedItem.unitPrice;

      // Build request data - backend calculates totalPrice automatically from unitPrice * quantity
      const data: any = {
        fromBranchId: formData.fromBranchId,
        toBranchId: formData.toBranchId,
        inventoryItemId: formData.inventoryItemId,
        quantity: quantity,
        paymentMethod: formData.paymentMethod,
      };

      // Add unitPrice (always from selected item, never from user input)
      if (finalUnitPrice > 0) {
        data.unitPrice = finalUnitPrice;
      } else {
        toast({
          title: "خطأ في السعر",
          description: "المادة المختارة لا تحتوي على سعر صحيح",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Add status if updating
      if (transfer && formData.status) {
        data.status = formData.status;
      }

      // Add dueDate if payment method is credit
      if (formData.paymentMethod === "credit" && formData.dueDate) {
        data.dueDate = formData.dueDate;
      }

      // Add notes if provided
      if (formData.notes) {
        data.notes = formData.notes;
      }

      console.log('Sending transfer data:', data); // Debug log

      if (transfer) {
        // تحديث الطلب
        await dispatch(updateTransferRequest({ id: transfer.id, data })).unwrap();
        toast({
          title: "تم التحديث بنجاح",
          description: "تم تحديث طلب النقل بنجاح",
        });
      } else {
        // إنشاء طلب جديد
      await dispatch(createTransferRequest(data)).unwrap();
      toast({
        title: "تم الحفظ بنجاح",
        description: "تم إنشاء طلب النقل بين الفروع",
      });
      }
      
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      console.error('Transfer creation error:', error); // Debug log
      
      // Extract error message from response
      let errorMessage = "فشل في إنشاء طلب النقل";
      if (error) {
        if (typeof error === 'string') {
          errorMessage = error;
        } else if (error.error?.message) {
          errorMessage = error.error.message;
          if (error.error.details) {
            const details = Array.isArray(error.error.details) 
              ? error.error.details.join(', ')
              : typeof error.error.details === 'string'
              ? error.error.details
              : JSON.stringify(error.error.details);
            errorMessage += `: ${details}`;
          }
        } else if (error.message) {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "خطأ في الحفظ",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] animate-scale-in">
        <DialogHeader>
          <DialogTitle>{transfer ? "تعديل طلب النقل" : "إنشاء طلب نقل بين الفروع"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="from-branch">من فرع</Label>
              <Select 
                required 
                value={formData.fromBranchId}
                onValueChange={(value) => {
                  setFormData({ ...formData, fromBranchId: value, inventoryItemId: "" });
                }}
              >
                <SelectTrigger id="from-branch">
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
              <Label htmlFor="to-branch">إلى فرع</Label>
              <Select 
                required 
                value={formData.toBranchId}
                onValueChange={(value) => setFormData({ ...formData, toBranchId: value })}
              >
                <SelectTrigger id="to-branch">
                  <SelectValue placeholder="اختر الفرع" />
                </SelectTrigger>
                <SelectContent>
                  {branches.filter((b) => b.id !== formData.fromBranchId).map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="item">اختيار المادة</Label>
            <Select 
              required 
              value={formData.inventoryItemId}
              onValueChange={(value) => {
                const selectedItem = availableItems.find((item) => item.id === value);
                setFormData({ 
                  ...formData, 
                  inventoryItemId: value,
                  unitPrice: selectedItem?.unitPrice?.toString() || ""
                });
              }}
              disabled={!formData.fromBranchId || availableItems.length === 0}
            >
              <SelectTrigger id="item">
                <SelectValue placeholder={!formData.fromBranchId ? "اختر الفرع المصدر أولاً" : availableItems.length === 0 ? "لا توجد مواد متوفرة" : "اختر المادة من المخزون"} />
              </SelectTrigger>
              <SelectContent>
                {availableItems.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name} ({item.quantity} متوفر)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">الكمية</Label>
              <Input
                id="quantity"
                type="number"
                placeholder="أدخل الكمية"
                required
                min="1"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="unitPrice">سعر الوحدة (د.ع)</Label>
              <Input
                id="unitPrice"
                type="number"
                placeholder="يتم تحديده تلقائياً"
                min="0"
                step="0.01"
                required
                disabled={true} // دائماً معطل - يتم تحديده تلقائياً من المادة
                value={formData.unitPrice}
                readOnly
              />
              <p className="text-xs text-muted-foreground">
                يتم تحديد السعر تلقائياً من سعر المادة المختارة
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment-method">طريقة الدفع</Label>
            <Select 
              required 
              value={formData.paymentMethod}
              onValueChange={(value) => setFormData({ ...formData, paymentMethod: value })}
            >
              <SelectTrigger id="payment-method">
                <SelectValue placeholder="اختر طريقة الدفع" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">نقدي</SelectItem>
                <SelectItem value="credit">أجل</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {formData.paymentMethod === "credit" && (
            <div className="space-y-2">
              <Label htmlFor="due-date">تاريخ الاستحقاق</Label>
              <Input
                id="due-date"
                type="date"
                required
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              />
            </div>
          )}

          {transfer && (
            <div className="space-y-2">
              <Label htmlFor="status">الحالة</Label>
              <Select 
                required 
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="اختر الحالة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending_approval">قيد المراجعة</SelectItem>
                  <SelectItem value="approved">موافق</SelectItem>
                  <SelectItem value="rejected">مرفوض</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes">ملاحظات</Label>
            <Textarea
              id="notes"
              placeholder="ملاحظات إضافية (اختياري)"
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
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
                transfer ? "تحديث الطلب" : "إنشاء الطلب"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
