import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Wallet, Plus, Calendar, DollarSign, FileText, Loader2 } from "lucide-react";
import type { Employee } from "@/store/slices/employeesSlice";
import type { SalaryRecord, UpdateEmployeeSalaryPayload } from "@/types/employees";

interface SalaryHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: Employee | null;
  salaryHistory: SalaryRecord[];
  onAddRecord?: (payload: UpdateEmployeeSalaryPayload) => Promise<{ success: boolean; error?: string }>;
  isLoading?: boolean;
  isSubmitting?: boolean;
}

interface NewPaymentState {
  month: string;
  amount: string;
  paymentDate: string;
  notes: string;
}

const defaultPaymentState: NewPaymentState = {
  month: "",
  amount: "",
  paymentDate: "",
  notes: "",
};

export function SalaryHistoryDialog({
  open,
  onOpenChange,
  employee,
  salaryHistory,
  onAddRecord,
  isLoading = false,
  isSubmitting = false,
}: SalaryHistoryDialogProps) {
  const { toast } = useToast();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPayment, setNewPayment] = useState<NewPaymentState>(defaultPaymentState);
  const [history, setHistory] = useState<SalaryRecord[]>([]);

  useEffect(() => {
    setHistory(salaryHistory);
    if (!open) {
      setShowAddForm(false);
      setNewPayment(defaultPaymentState);
    }
  }, [salaryHistory, open]);

  const totalPaid = useMemo(() => history.reduce((sum, record) => sum + (record.amount || 0), 0), [history]);

  const handleAddPayment = async () => {
    if (!newPayment.amount || !newPayment.paymentDate) {
      toast({ title: "خطأ", description: "الرجاء ملء المبلغ وتاريخ الدفع", variant: "destructive" });
      return;
    }

    if (!onAddRecord) {
      toast({ title: "تنبيه", description: "لم يتم تفعيل الحفظ" });
      return;
    }

    const payload: UpdateEmployeeSalaryPayload = {
      month: newPayment.month || undefined,
      amount: Number(newPayment.amount || 0),
      paymentDate: newPayment.paymentDate,
      notes: newPayment.notes || undefined,
    };

    const result = await onAddRecord(payload);
    if (result.success) {
      setNewPayment(defaultPaymentState);
      setShowAddForm(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2">
            <Wallet className="h-6 w-6 text-primary" />
            سجل الرواتب - {employee?.name ?? "—"}
            {isLoading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
          </DialogTitle>
          <DialogDescription>عرض وإدارة سجل الرواتب والدفعات</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <Card className="gradient-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <DollarSign className="h-5 w-5 text-success" />
                ملخص الرواتب
              </CardTitle>
              <CardDescription>نظرة سريعة على راتب الموظف والمدفوعات السابقة</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">الراتب الشهري</p>
                  <p className="text-2xl font-bold text-primary">
                    {(employee?.salary ?? 0).toLocaleString()} د.ع
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">إجمالي المدفوع</p>
                  <p className="text-2xl font-bold text-success">{totalPaid.toLocaleString()} د.ع</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">عدد الدفعات</p>
                  <p className="text-2xl font-bold">{history.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {!showAddForm && !isReadOnly(employee) && (
            <Button onClick={() => setShowAddForm(true)} className="w-full gap-2">
              <Plus className="h-5 w-5" />
              إضافة دفعة جديدة
            </Button>
          )}

          {showAddForm && (
            <Card className="gradient-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Plus className="h-5 w-5 text-primary" />
                  إضافة دفعة جديدة
                </CardTitle>
                <CardDescription>أدخل تفاصيل الدفعة الجديدة</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="month">الشهر (اختياري)</Label>
                    <div className="relative">
                      <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="month"
                        placeholder="مثال: يناير 2025"
                        value={newPayment.month}
                        onChange={(event) => setNewPayment({ ...newPayment, month: event.target.value })}
                        className="pr-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="amount">المبلغ المدفوع (د.ع) *</Label>
                    <div className="relative">
                      <DollarSign className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="amount"
                        type="number"
                        min="0"
                        value={newPayment.amount}
                        onChange={(event) => setNewPayment({ ...newPayment, amount: event.target.value })}
                        className="pr-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="paymentDate">تاريخ الدفع *</Label>
                    <div className="relative">
                      <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="paymentDate"
                        type="date"
                        value={newPayment.paymentDate}
                        onChange={(event) => setNewPayment({ ...newPayment, paymentDate: event.target.value })}
                        className="pr-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="notes">ملاحظات</Label>
                    <div className="relative">
                      <FileText className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Textarea
                        id="notes"
                        value={newPayment.notes}
                        onChange={(event) => setNewPayment({ ...newPayment, notes: event.target.value })}
                        className="pr-10"
                        rows={3}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setShowAddForm(false)} disabled={isSubmitting}>
                    إلغاء
                  </Button>
                  <Button onClick={handleAddPayment} disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    حفظ الدفعة
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="gradient-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="h-5 w-5 text-primary" />
                سجل الدفعات
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الشهر</TableHead>
                      <TableHead className="text-right">المبلغ المدفوع</TableHead>
                      <TableHead className="text-right">تاريخ الدفع</TableHead>
                      <TableHead className="text-right">ملاحظات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                          لا توجد دفعات مسجلة حتى الآن
                        </TableCell>
                      </TableRow>
                    ) : (
                      history.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell className="font-medium">{record.month || "—"}</TableCell>
                          <TableCell className="text-success font-semibold">{record.amount.toLocaleString()} د.ع</TableCell>
                          <TableCell>{record.paymentDate ? new Date(record.paymentDate).toLocaleDateString("ar-IQ") : "—"}</TableCell>
                          <TableCell className="text-muted-foreground">{record.notes || "لا توجد ملاحظات"}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const isReadOnly = (employee: Employee | null) => !employee;
