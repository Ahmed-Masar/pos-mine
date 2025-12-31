import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface TransferDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transfer: any;
}

const statusOptions = [
  { value: "pending_approval", label: "قيد المراجعة" },
  { value: "approved", label: "موافق" },
  { value: "rejected", label: "مرفوض" },
];

const getStatusBadge = (status: string) => {
  const styles: Record<string, string> = {
    pending_approval: "bg-warning/20 text-warning border-warning/30",
    approved: "bg-primary/20 text-primary border-primary/30",
    rejected: "bg-destructive/20 text-destructive border-destructive/30",
  };
  return styles[status] || "bg-muted/50 text-muted-foreground border-muted";
};

export function TransferDetailsDialog({ open, onOpenChange, transfer }: TransferDetailsDialogProps) {
  if (!transfer) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] animate-scale-in max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>تفاصيل طلب النقل</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Transfer Details Card */}
          <Card className="p-4 bg-muted/50 border-border space-y-3">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">رقم العملية:</span>
                <span className="font-mono font-bold">{transfer.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">التاريخ:</span>
                <span className="font-medium">
                  {(transfer as any).createdAt?.split('T')[0] || '-'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">من فرع:</span>
                <span className="font-medium">{(transfer as any).fromBranchName || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">إلى فرع:</span>
                <span className="font-medium">{(transfer as any).toBranchName || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">المادة:</span>
                <span className="font-medium">{(transfer as any).itemName || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">الكمية:</span>
                <span className="font-bold">{transfer.quantity || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">سعر الوحدة:</span>
                <span className="font-medium">
                  {((transfer as any).unitPrice || 0).toLocaleString()} د.ع
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">السعر الإجمالي:</span>
                <span className="font-bold text-primary">
                  {((transfer as any).totalPrice || 0).toLocaleString()} د.ع
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">طريقة الدفع:</span>
                <Badge variant="outline" className="text-xs">
                  {transfer.paymentMethod === "cash" ? "نقدي" : transfer.paymentMethod === "credit" ? "أجل" : transfer.paymentMethod}
                </Badge>
              </div>
              <div className="flex justify-between col-span-2">
                <span className="text-muted-foreground">الحالة الحالية:</span>
                <Badge variant="outline" className={`text-xs ${getStatusBadge(transfer.status || '')}`}>
                  {statusOptions.find(s => s.value === transfer.status)?.label || transfer.status}
                </Badge>
              </div>
              {(transfer as any).inventoryDeducted !== undefined && (
                <div className="flex justify-between col-span-2">
                  <span className="text-muted-foreground">حالة المخزون:</span>
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${
                      (transfer as any).inventoryDeducted 
                        ? "bg-success/20 text-success border-success/30" 
                        : "bg-muted/50 text-muted-foreground border-muted"
                    }`}
                  >
                    {(transfer as any).inventoryDeducted ? "تم خصم الكمية" : "لم يتم خصم الكمية"}
                  </Badge>
                </div>
              )}
              {transfer.paymentMethod === "credit" && (
                <>
                  <div className="flex justify-between col-span-2 pt-2 border-t border-border">
                    <span className="text-muted-foreground">حالة الدفع:</span>
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${
                          (transfer as any).isPaid 
                            ? "bg-success/20 text-success border-success/30" 
                            : "bg-warning/20 text-warning border-warning/30"
                        }`}
                      >
                        {(transfer as any).isPaid ? "مدفوع" : "غير مدفوع"}
                      </Badge>
                    </div>
                  </div>
                  {(transfer as any).isPaid && (transfer as any).paidAt && (
                    <div className="flex justify-between col-span-2">
                      <span className="text-muted-foreground">تاريخ الدفع:</span>
                      <span className="font-medium">
                        {new Date((transfer as any).paidAt).toLocaleDateString('ar-SA')}
                      </span>
                    </div>
                  )}
                  {!(transfer as any).isPaid && (transfer as any).dueDate && (
                    <div className="flex justify-between col-span-2">
                      <span className="text-muted-foreground">تاريخ الاستحقاق:</span>
                      <span className="font-medium text-warning">
                        {(transfer as any).dueDate}
                        {new Date((transfer as any).dueDate) < new Date() && (
                          <span className="text-destructive text-xs mr-2">(متأخر)</span>
                        )}
                      </span>
                    </div>
                  )}
                </>
              )}
              {(transfer as any).notes && (
                <div className="col-span-2 pt-2 border-t border-border">
                  <span className="text-muted-foreground text-xs">ملاحظات:</span>
                  <p className="text-sm mt-1">{(transfer as any).notes}</p>
                </div>
              )}
            </div>
          </Card>

          <div className="flex justify-end pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              إغلاق
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

