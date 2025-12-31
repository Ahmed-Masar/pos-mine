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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { User, Briefcase, Calendar, FileText, Clock, MapPin, CreditCard, Phone, Mail, Hash, Gift, UserX, Loader2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { AttendanceTab } from "./AttendanceTab";
import type { Employee } from "@/store/slices/employeesSlice";

export interface EmployeeDialogFormState {
  name: string;
  phone: string;
  email: string;
  position: string;
  status: string;
  shiftType: string;
  hireDate: string;
  salary: string;
  supervisor: string;
  remainingLeaves: string;
  nationalId: string;
  birthDate: string;
  address: string;
  notes: string;
  isFreeTraining: boolean;
  absenceDays: string;
  leaveDays: string;
}

interface EmployeeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: Employee | null;
  mode: "add" | "edit" | "view";
  onSave?: (formState: EmployeeDialogFormState, mode: "add" | "edit") => Promise<{ success: boolean; error?: string }>;
  isLoading?: boolean;
}

const defaultFormState: EmployeeDialogFormState = {
  name: "",
  phone: "",
  email: "",
  position: "",
  status: "نشط",
  shiftType: "",
  hireDate: "",
  salary: "",
  supervisor: "",
  remainingLeaves: "",
  nationalId: "",
  birthDate: "",
  address: "",
  notes: "",
  isFreeTraining: false,
  absenceDays: "",
  leaveDays: "",
};

export function EmployeeDialog({ open, onOpenChange, employee, mode, onSave, isLoading = false }: EmployeeDialogProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState<EmployeeDialogFormState>(defaultFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");

  useEffect(() => {
    if (employee) {
      setFormData({
        name: employee.name || "",
        phone: employee.phone || "",
        email: employee.email || "",
        position: employee.position || "",
        status: employee.status || "نشط",
        shiftType: employee.shiftType || "",
        hireDate: employee.hireDate || "",
        salary: employee.salary != null ? employee.salary.toString() : "",
        supervisor: employee.supervisor || "",
        remainingLeaves: employee.remainingLeaves != null ? employee.remainingLeaves.toString() : "",
        nationalId: employee.nationalId || "",
        birthDate: employee.birthDate || "",
        address: employee.address || "",
        notes: employee.notes || "",
        isFreeTraining: Boolean(employee.isFreeTraining),
        absenceDays: employee.absenceDays != null ? employee.absenceDays.toString() : "",
        leaveDays: employee.leaveDays != null ? employee.leaveDays.toString() : "",
      });
    } else {
      setFormData(defaultFormState);
    }
    // Reset to first tab when dialog opens
    if (open) {
      setActiveTab("basic");
    }
  }, [employee, open]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (mode === "view") {
      onOpenChange(false);
      return;
    }

    if (!onSave) {
      toast({
        title: "تنبيه",
        description: "لم يتم توفير معالج للحفظ",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    const result = await onSave(formData, mode);
    setIsSubmitting(false);

    if (result.success) {
      toast({
        title: mode === "add" ? "تمت الإضافة" : "تم التحديث",
        description: mode === "add" ? `تم إضافة ${formData.name} بنجاح` : `تم تحديث بيانات ${formData.name} بنجاح`,
      });
      onOpenChange(false);
    } else if (result.error) {
      toast({ title: "خطأ", description: result.error, variant: "destructive" });
    }
  };

  const isReadOnly = mode === "view";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2 text-right">
            <span className="ml-auto flex items-center gap-2">
              <User className="h-6 w-6 text-primary" />
              {isLoading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
              {mode === "add" && "إضافة موظف جديد"}
              {mode === "edit" && "تعديل بيانات الموظف"}
              {mode === "view" && "عرض بيانات الموظف"}
            </span>
          </DialogTitle>
          <DialogDescription className="text-right">
            {mode === "add" && "أدخل معلومات الموظف الجديد بشكل كامل"}
            {mode === "edit" && "قم بتعديل المعلومات المطلوبة"}
            {mode === "view" && "معلومات الموظف الكاملة"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4" dir="rtl">
              <TabsTrigger value="basic" className="text-right">الأساسيات</TabsTrigger>
              <TabsTrigger value="work" className="text-right">العمل</TabsTrigger>
              <TabsTrigger value="attendance" className="text-right">الحضور</TabsTrigger>
              <TabsTrigger value="additional" className="text-right">إضافات</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg text-right justify-end">
                    البيانات الشخصية
                    <User className="h-5 w-5 text-primary" />
                  </CardTitle>
                  <CardDescription className="text-right">المعلومات الأساسية للموظف</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-right block">الاسم الكامل *</Label>
                      <div className="relative">
                        <User className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="name"
                          dir="rtl"
                          value={formData.name}
                          onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                          className="pr-10 text-right"
                          required
                          disabled={isReadOnly}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-right block">رقم الهاتف *</Label>
                      <div className="relative">
                        <Phone className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="phone"
                          dir="rtl"
                          value={formData.phone}
                          onChange={(event) => setFormData({ ...formData, phone: event.target.value })}
                          className="pr-10 text-right"
                          required
                          disabled={isReadOnly}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-right block">البريد الإلكتروني</Label>
                      <div className="relative">
                        <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="email"
                          type="email"
                          dir="rtl"
                          value={formData.email}
                          onChange={(event) => setFormData({ ...formData, email: event.target.value })}
                          className="pr-10 text-right"
                          disabled={isReadOnly}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="position" className="text-right block">الوظيفة *</Label>
                      <Select
                        value={formData.position || undefined}
                        onValueChange={(value) =>
                          setFormData({ ...formData, position: value === "other" ? "" : value })
                        }
                        disabled={isReadOnly}
                      >
                        <SelectTrigger className="text-right" dir="rtl">
                          <SelectValue placeholder="اختر الوظيفة" />
                        </SelectTrigger>
                        <SelectContent dir="rtl">
                          <SelectItem value="مدرب">مدرب</SelectItem>
                          <SelectItem value="استقبال">استقبال</SelectItem>
                          <SelectItem value="محاسب">محاسب</SelectItem>
                          <SelectItem value="إداري">إداري</SelectItem>
                          <SelectItem value="other">أخرى</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="status" className="text-right block">الحالة</Label>
                      <Select
                        value={formData.status}
                        onValueChange={(value) => setFormData({ ...formData, status: value })}
                        disabled={isReadOnly}
                      >
                        <SelectTrigger className="text-right" dir="rtl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent dir="rtl">
                          <SelectItem value="نشط">نشط</SelectItem>
                          <SelectItem value="غير نشط">غير نشط</SelectItem>
                          <SelectItem value="مجاز">مجاز</SelectItem>
                          <SelectItem value="موقوف">موقوف</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="work" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg text-right justify-end">
                    بيانات العمل
                    <Briefcase className="h-5 w-5 text-primary" />
                  </CardTitle>
                  <CardDescription className="text-right">معلومات الوظيفة والراتب</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border border-border">
                    <div className="flex items-center gap-3">
                      <Gift className="h-5 w-5 text-green-600" />
                      <div className="text-right">
                        <Label htmlFor="isFreeTraining" className="text-base font-medium cursor-pointer text-right block">
                          موظف تدريب مجاني
                        </Label>
                        <p className="text-sm text-muted-foreground text-right">
                          {formData.isFreeTraining ? "الموظف يعمل بدون راتب" : "الموظف براتب شهري"}
                        </p>
                      </div>
                    </div>
                    <Switch
                      id="isFreeTraining"
                      checked={formData.isFreeTraining}
                      onCheckedChange={(checked) =>
                        setFormData({
                          ...formData,
                          isFreeTraining: checked,
                          salary: checked ? "0" : formData.salary,
                        })
                      }
                      disabled={isReadOnly}
                      className="data-[state=checked]:bg-green-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="shiftType" className="text-right block">نوع الدوام *</Label>
                      <Select
                        value={formData.shiftType || undefined}
                        onValueChange={(value) =>
                          setFormData({ ...formData, shiftType: value === "other" ? "" : value })
                        }
                        disabled={isReadOnly}
                      >
                        <SelectTrigger className="text-right" dir="rtl">
                          <SelectValue placeholder="اختر نوع الدوام" />
                        </SelectTrigger>
                        <SelectContent dir="rtl">
                          <SelectItem value="صباحي">صباحي</SelectItem>
                          <SelectItem value="مسائي">مسائي</SelectItem>
                          <SelectItem value="مرن">مرن</SelectItem>
                          <SelectItem value="other">أخرى</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="hireDate" className="text-right block">تاريخ التعيين *</Label>
                      <div className="relative">
                        <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="hireDate"
                          type="date"
                          dir="rtl"
                          value={formData.hireDate}
                          onChange={(event) => setFormData({ ...formData, hireDate: event.target.value })}
                          className="pr-10 text-right"
                          required
                          disabled={isReadOnly}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="salary" className="text-right block">الراتب الشهري (د.ع) *</Label>
                      <div className="relative">
                        <CreditCard className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="salary"
                          type="number"
                          dir="rtl"
                          value={formData.salary}
                          onChange={(event) => setFormData({ ...formData, salary: event.target.value })}
                          className="pr-10 text-right"
                          required={!formData.isFreeTraining}
                          disabled={isReadOnly || formData.isFreeTraining}
                          placeholder={formData.isFreeTraining ? "مجاني" : ""}
                        />
                      </div>
                      {formData.isFreeTraining && (
                        <p className="text-xs text-green-600 text-right">✓ هذا الموظف يعمل بشكل مجاني</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="supervisor" className="text-right block">المدير المباشر</Label>
                      <Input
                        id="supervisor"
                        dir="rtl"
                        value={formData.supervisor}
                        onChange={(event) => setFormData({ ...formData, supervisor: event.target.value })}
                        className="text-right"
                        disabled={isReadOnly}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="remainingLeaves" className="text-right block">عدد الإجازات المتبقية</Label>
                      <div className="relative">
                        <Clock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="remainingLeaves"
                          type="number"
                          dir="rtl"
                          value={formData.remainingLeaves}
                          onChange={(event) => setFormData({ ...formData, remainingLeaves: event.target.value })}
                          className="pr-10 text-right"
                          disabled={isReadOnly}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="attendance">
              <AttendanceTab
                absenceDays={formData.absenceDays}
                leaveDays={formData.leaveDays}
                salary={formData.salary}
                isFreeTraining={formData.isFreeTraining}
                onAbsenceDaysChange={(value) => setFormData({ ...formData, absenceDays: value })}
                onLeaveDaysChange={(value) => setFormData({ ...formData, leaveDays: value })}
                isReadOnly={isReadOnly}
              />
            </TabsContent>

            <TabsContent value="additional" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg text-right justify-end">
                    معلومات إضافية
                    <FileText className="h-5 w-5 text-primary" />
                  </CardTitle>
                  <CardDescription className="text-right">بيانات تكميلية اختيارية</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="nationalId" className="text-right block">رقم الهوية / البطاقة الوطنية</Label>
                      <div className="relative">
                        <Hash className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="nationalId"
                          dir="rtl"
                          value={formData.nationalId}
                          onChange={(event) => setFormData({ ...formData, nationalId: event.target.value })}
                          className="pr-10 text-right"
                          disabled={isReadOnly}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="birthDate" className="text-right block">تاريخ الميلاد</Label>
                      <div className="relative">
                        <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="birthDate"
                          type="date"
                          dir="rtl"
                          value={formData.birthDate}
                          onChange={(event) => setFormData({ ...formData, birthDate: event.target.value })}
                          className="pr-10 text-right"
                          disabled={isReadOnly}
                        />
                      </div>
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="address" className="text-right block">العنوان</Label>
                      <div className="relative">
                        <MapPin className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="address"
                          dir="rtl"
                          value={formData.address}
                          onChange={(event) => setFormData({ ...formData, address: event.target.value })}
                          className="pr-10 text-right"
                          disabled={isReadOnly}
                        />
                      </div>
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="notes" className="text-right block">ملاحظات إدارية</Label>
                      <Textarea
                        id="notes"
                        dir="rtl"
                        value={formData.notes}
                        onChange={(event) => setFormData({ ...formData, notes: event.target.value })}
                        rows={4}
                        className="text-right"
                        disabled={isReadOnly}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <DialogFooter className="mt-6 gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              {mode === "view" ? "إغلاق" : "إلغاء"}
            </Button>
            {mode !== "view" && (
              <Button
                type={activeTab === "additional" ? "submit" : "button"}
                className="gap-2"
                disabled={isSubmitting}
                onClick={(e) => {
                  if (activeTab !== "additional") {
                    e.preventDefault();
                    const tabs = ["basic", "work", "attendance", "additional"];
                    const currentIndex = tabs.indexOf(activeTab);
                    if (currentIndex < tabs.length - 1) {
                      setActiveTab(tabs[currentIndex + 1]);
                    }
                  }
                }}
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {activeTab === "additional" ? (mode === "add" ? "حفظ" : "تحديث") : "التالي"}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
