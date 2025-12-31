import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Send, User, Phone, Briefcase, Calendar, MessageCircle } from "lucide-react";
import type { Employee } from "@/store/slices/employeesSlice";

interface EmployeeNotificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: Employee | null;
}

export function EmployeeNotificationDialog({
  open,
  onOpenChange,
  employee,
}: EmployeeNotificationDialogProps) {
  const { toast } = useToast();
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (employee && open) {
      const defaultMessage = `السلام عليكم ورحمة الله وبركاته،

عزيزي الموظف ${employee.name || ""},
نود تذكيرك بضرورة مراجعة الإدارة بخصوص العمل في الأكاديمية.

الوظيفة: ${employee.position || "غير محدد"}
تاريخ التعيين: ${employee.hireDate || "غير محدد"}

شاكرين تعاونك معنا 🌿
إدارة الموارد البشرية.`;

      setMessage(defaultMessage);
    }
  }, [employee, open]);

  const handleSend = () => {
    if (!message.trim() || !employee?.phone) {
      toast({
        title: "خطأ",
        description: "الرجاء التأكد من نص الرسالة ورقم الهاتف",
        variant: "destructive",
      });
      return;
    }

    const whatsappMessage = encodeURIComponent(message);
    const normalizedPhone = employee.phone.startsWith("0")
      ? `964${employee.phone.substring(1)}`
      : employee.phone.replace(/^\+/, "");

    window.open(`https://wa.me/${normalizedPhone}?text=${whatsappMessage}`, "_blank");

    toast({
      title: "تم الإرسال",
      description: `تم فتح واتساب لإرسال التبليغ إلى ${employee.name}`,
    });

    onOpenChange(false);
  };

  if (!employee) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2">
            <MessageCircle className="h-6 w-6 text-primary" />
            إرسال تبليغ للموظف
          </DialogTitle>
          <DialogDescription>إرسال رسالة تبليغ عبر واتساب</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Card className="gradient-card border-border">
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">الموظف</p>
                    <p className="font-semibold">{employee.name || "غير متوفر"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-success/10">
                    <Phone className="h-5 w-5 text-success" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">رقم الهاتف</p>
                    <p className="font-semibold" dir="ltr">{employee.phone || "غير متوفر"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-secondary/10">
                    <Briefcase className="h-5 w-5 text-secondary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">الوظيفة</p>
                    <p className="font-semibold">{employee.position || "غير محدد"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-warning/10">
                    <Calendar className="h-5 w-5 text-warning" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">تاريخ التعيين</p>
                    <p className="font-semibold">{employee.hireDate || "غير محدد"}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Send className="h-4 w-4 text-primary" />
              نص الرسالة
            </label>
            <Textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={12}
              className="resize-none font-arabic leading-relaxed"
              placeholder="اكتب رسالتك هنا..."
            />
            <p className="text-xs text-muted-foreground">يمكنك تعديل الرسالة حسب الحاجة قبل الإرسال</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button onClick={handleSend} className="gap-2 bg-success hover:bg-success/90">
            <Send className="h-4 w-4" />
            إرسال التبليغ عبر واتساب
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
