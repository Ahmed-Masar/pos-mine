import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { useAppDispatch } from "@/store/hooks";
import { markCreditAsPaid } from "@/store/slices/branchesSlice";
import { Loader2 } from "lucide-react";

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  credit: any;
  onSuccess?: () => void;
}

export function PaymentDialog({ open, onOpenChange, credit, onSuccess }: PaymentDialogProps) {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    paymentAmount: "",
    paymentDate: new Date().toISOString().split('T')[0],
    notes: "",
  });

  useEffect(() => {
    if (open && credit) {
      setFormData({
        paymentAmount: "",
        paymentDate: new Date().toISOString().split('T')[0],
        notes: "",
      });
    }
  }, [open, credit]);

  if (!credit) return null;

  const remainingAmount = (credit as any).remainingAmount || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const paymentAmount = Number(formData.paymentAmount);
      
      if (paymentAmount <= 0 || paymentAmount > remainingAmount) {
        toast({
          title: "خطأ في المبلغ",
          description: `المبلغ يجب أن يكون بين 0 و ${remainingAmount.toLocaleString()} د.ع`,
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      await dispatch(markCreditAsPaid({
        id: credit.id,
        paymentAmount: paymentAmount,
        paymentDate: formData.paymentDate,
        notes: formData.notes || undefined,
      })).unwrap();

      toast({
        title: "تم التسديد بنجاح",
        description: "تم تسجيل دفعة السداد",
      });
      
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast({
        title: "خطأ في التسديد",
        description: error || "فشل في تسجيل الدفعة",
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
          <DialogTitle>تسديد دفعة</DialogTitle>
        </DialogHeader>

        <Card className="p-4 bg-muted/50 border-border space-y-2 mb-4">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">رقم العملية:</span>
            <span className="font-mono font-bold">{credit.id}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">الفرع المدين:</span>
            <span className="font-medium">{(credit as any).debtorBranchName || '-'}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">الفرع الدائن:</span>
            <span className="font-medium">{(credit as any).creditorBranchName || '-'}</span>
          </div>
          <div className="flex justify-between text-sm pt-2 border-t border-border">
            <span className="text-muted-foreground">المبلغ الكلي:</span>
            <span className="font-bold">{((credit as any).totalAmount || 0).toLocaleString()} د.ع</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">المبلغ المتبقي:</span>
            <span className="font-bold text-destructive">
              {remainingAmount.toLocaleString()} د.ع
            </span>
          </div>
        </Card>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="payment-amount">مبلغ الدفع (د.ع)</Label>
            <Input
              id="payment-amount"
              type="number"
              placeholder="أدخل مبلغ الدفعة"
              max={remainingAmount}
              min="0"
              step="0.01"
              required
              value={formData.paymentAmount}
              onChange={(e) => setFormData({ ...formData, paymentAmount: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              الحد الأقصى: {remainingAmount.toLocaleString()} د.ع
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment-date">تاريخ الدفع</Label>
            <Input
              id="payment-date"
              type="date"
              required
              value={formData.paymentDate}
              onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment-notes">ملاحظات</Label>
            <Textarea
              id="payment-notes"
              placeholder="ملاحظات حول الدفعة (اختياري)"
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
                "حفظ الدفعة"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
