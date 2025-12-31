import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { createBranch, updateBranch } from "@/store/slices/branchesSlice";
import { Loader2, Star, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";

interface BranchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branch?: any;
  onSuccess?: () => void;
}

export function BranchDialog({ open, onOpenChange, branch, onSuccess }: BranchDialogProps) {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const { branches } = useAppSelector((state) => state.branches);
  const [loading, setLoading] = useState(false);
  const [showMainBranchDialog, setShowMainBranchDialog] = useState(false);
  const [pendingIsMain, setPendingIsMain] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    city: "",
    phone: "",
    email: "",
    status: "active",
    notes: "",
  });

  useEffect(() => {
    if (open) {
      if (branch) {
        setFormData({
          name: branch.name || "",
          address: branch.address || "",
          city: branch.city || "",
          phone: branch.phone || "",
          email: branch.email || "",
          status: branch.status || "active",
          notes: branch.notes || "",
        });
      } else {
        setFormData({
          name: "",
          address: "",
          city: "",
          phone: "",
          email: "",
          status: "active",
          notes: "",
        });
      }
      setPendingIsMain(false);
      setShowMainBranchDialog(false);
    }
  }, [open, branch]);

  const handleSetAsMainClick = () => {
    // Check if there's a current main branch
    const currentMainBranch = branches.find((b: any) => b.isMain && (!branch || b.id !== branch.id));
    
    if (currentMainBranch) {
      // Show confirmation dialog
      setPendingIsMain(true);
      setShowMainBranchDialog(true);
    } else {
      // No main branch exists, proceed directly
      handleConfirmSetAsMain();
    }
  };

  const handleConfirmSetAsMain = async () => {
    setShowMainBranchDialog(false);
    setLoading(true);

    try {
      const currentMainBranch = branches.find((b: any) => b.isMain && (!branch || b.id !== branch.id));
      
      if (currentMainBranch) {
        // Unset current main branch
        await api.updateBranch(currentMainBranch.id, { isMain: false });
      }
      
      // Set new branch as main
      if (branch) {
        await api.updateBranch(branch.id, { isMain: true });
        toast({
          title: "تم التعيين بنجاح",
          description: `تم تعيين "${branch.name}" كفرع أساسي`,
        });
      }
      
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast({
        title: "خطأ في التعيين",
        description: error?.error?.message || "فشل في تعيين الفرع الأساسي",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setPendingIsMain(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = {
        name: formData.name,
        address: formData.address,
        city: formData.city || undefined,
        phone: formData.phone,
        email: formData.email || undefined,
        status: formData.status,
        notes: formData.notes || undefined,
      };

      if (branch) {
        await dispatch(updateBranch({ id: branch.id, data })).unwrap();
        toast({
          title: "تم التحديث بنجاح",
          description: "تم تحديث الفرع",
        });
      } else {
        await dispatch(createBranch(data)).unwrap();
        toast({
          title: "تم الحفظ بنجاح",
          description: "تم إضافة الفرع الجديد",
        });
      }

      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast({
        title: "خطأ في الحفظ",
        description: error?.error?.message || error || "فشل في حفظ الفرع",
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
          <DialogTitle>{branch ? "تعديل الفرع" : "إضافة فرع جديد"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="branch-name">اسم الفرع</Label>
            <Input
              id="branch-name"
              placeholder="أدخل اسم الفرع"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">العنوان</Label>
            <Input
              id="address"
              placeholder="أدخل العنوان"
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="city">المدينة</Label>
            <Input
              id="city"
              placeholder="أدخل المدينة"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">رقم الهاتف</Label>
            <Input
              id="phone"
              placeholder="07XXXXXXXXX"
              dir="ltr"
              required
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">البريد الإلكتروني (اختياري)</Label>
            <Input
              id="email"
              type="email"
              placeholder="email@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">الحالة</Label>
            <Select 
              required 
              value={formData.status}
              onValueChange={(value) => setFormData({ ...formData, status: value })}
            >
              <SelectTrigger id="status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">نشط</SelectItem>
                <SelectItem value="inactive">متوقف</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {branch && !branch.isMain && (
            <div className="rounded-lg border p-4 bg-muted/30">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <Label className="text-base flex items-center gap-2">
                    <Star className="h-4 w-4 text-primary" />
                    تعيين كفرع أساسي
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    الفرع الأساسي لديه صلاحية البيع المباشر من المخزون
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSetAsMainClick}
                  className="whitespace-nowrap"
                  disabled={loading}
                >
                  <Star className="ml-2 h-4 w-4" />
                  تعيين كفرع أساسي
                </Button>
              </div>
            </div>
          )}

          {branch && branch.isMain && (
            <div className="rounded-lg border p-4 bg-primary/5 border-primary/20">
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-primary fill-primary" />
                <div>
                  <p className="text-sm font-medium text-primary">هذا الفرع هو الفرع الأساسي</p>
                  <p className="text-xs text-muted-foreground">لديه صلاحية البيع المباشر من المخزون</p>
                </div>
              </div>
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
                branch ? "تحديث الفرع" : "حفظ الفرع"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>

      <AlertDialog open={showMainBranchDialog} onOpenChange={setShowMainBranchDialog}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              تأكيد تغيير الفرع الأساسي
            </AlertDialogTitle>
            <AlertDialogDescription className="text-right">
              <p className="mb-2">
                سيتم تعيين <strong>{branch?.name}</strong> كفرع أساسي جديد.
              </p>
              <p className="text-sm text-muted-foreground">
                سيتم إلغاء تعيين الفرع الأساسي الحالي تلقائياً.
              </p>
              <p className="mt-3 text-sm font-medium text-warning">
                هل أنت متأكد من رغبتك في المتابعة؟
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogCancel onClick={() => {
              setShowMainBranchDialog(false);
              setPendingIsMain(false);
            }}>
              إلغاء
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmSetAsMain}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              تأكيد التعيين
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
