import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAppDispatch } from "@/store/hooks";
import { updateTransferStatus } from "@/store/slices/branchesSlice";
import { Loader2 } from "lucide-react";

interface TransferStatusDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transfer: any;
  onSuccess?: () => void;
}

const statusOptions = [
  { value: "pending_approval", label: "قيد المراجعة" },
  { value: "approved", label: "موافق " },
  { value: "rejected", label: "مرفوض " },
];

export function TransferStatusDialog({ open, onOpenChange, transfer, onSuccess }: TransferStatusDialogProps) {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    status: "",
    notes: "",
    isPaid: false,
  });

  useEffect(() => {
    if (open && transfer) {
      setFormData({
        status: transfer.status || "",
        notes: "",
        isPaid: (transfer as any).isPaid || false,
      });
    }
  }, [open, transfer]);

  if (!transfer) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const isPaidValue = transfer.paymentMethod === "credit" ? formData.isPaid : undefined;
      
      await dispatch(updateTransferStatus({
        id: transfer.id,
        status: formData.status,
        notes: formData.notes || undefined,
        isPaid: isPaidValue,
      })).unwrap();

      toast({
        title: "تم التحديث بنجاح",
        description: "تم تحديث حالة الطلب بنجاح",
      });
      
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      let errorMessage = "فشل في تحديث حالة الطلب";
      if (error) {
        if (typeof error === 'string') {
          errorMessage = error;
        } else if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "خطأ في التحديث",
        description: errorMessage,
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
          <DialogTitle>تغيير حالة الطلب</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-3 bg-muted/50 rounded border border-border">
            <div className="text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">رقم العملية:</span>
                <span className="font-mono font-bold">{transfer.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">الحالة الحالية:</span>
                <span className="font-medium">
                  {statusOptions.find(s => s.value === transfer.status)?.label || transfer.status}
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="status">الحالة الجديدة</Label>
              <Select 
                required 
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="اختر الحالة الجديدة" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem 
                      key={option.value} 
                      value={option.value}
                      disabled={option.value === transfer.status}
                    >
                      {option.label} {option.value === transfer.status && "(الحالة الحالية)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formData.status && formData.status !== transfer.status && (
                <div className="text-xs text-muted-foreground mt-2 p-2 bg-muted/50 rounded border border-border">
                  {formData.status === "approved" && (
                    <p>سيتم خصم الكمية من الفرع المصدر وإضافتها للفرع الوجهة تلقائياً</p>
                  )}
                  {formData.status === "rejected" && (transfer as any).inventoryDeducted && (
                    <p>سيتم إرجاع الكمية إلى الفرع المصدر وخصمها من الفرع الوجهة تلقائياً</p>
                  )}
                  {formData.status === "pending_approval" && (transfer as any).inventoryDeducted && (
                    <p>سيتم إرجاع الكمية إلى الفرع المصدر وخصمها من الفرع الوجهة تلقائياً</p>
                  )}
                </div>
              )}
            </div>

            {transfer.paymentMethod === "credit" && (
              <div className="space-y-3 p-4 bg-muted/50 rounded-lg border border-border">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="isPaid" className="text-sm font-medium">
                      حالة الدفع
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {formData.isPaid ? "تم تسجيل الدفع" : "لم يتم الدفع بعد"}
                    </p>
                  </div>
                  <Switch
                    id="isPaid"
                    checked={formData.isPaid}
                    onCheckedChange={(checked) => setFormData({ ...formData, isPaid: checked === true })}
                    dir="rtl"
                  />
                </div>
        
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="notes">ملاحظات (اختياري)</Label>
              <Textarea
                id="notes"
                placeholder="أضف ملاحظات حول تغيير الحالة"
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
                  "تحديث الحالة"
                )}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

