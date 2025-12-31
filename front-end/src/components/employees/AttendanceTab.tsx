import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { UserX, Calendar, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface AttendanceTabProps {
  absenceDays: string;
  leaveDays: string;
  salary: string;
  isFreeTraining: boolean;
  onAbsenceDaysChange: (value: string) => void;
  onLeaveDaysChange: (value: string) => void;
  isReadOnly: boolean;
}

export function AttendanceTab({
  absenceDays,
  leaveDays,
  salary,
  isFreeTraining,
  onAbsenceDaysChange,
  onLeaveDaysChange,
  isReadOnly,
}: AttendanceTabProps) {
  const calculateSalaryDeduction = () => {
    const baseSalary = parseFloat(salary) || 0;
    const absence = parseInt(absenceDays) || 0;
    const leave = parseInt(leaveDays) || 0;
    
    // حساب الخصم: كل يوم = راتب اليوم الواحد (الراتب / 30)
    const dailySalary = baseSalary / 30;
    const totalDeduction = (absence + leave) * dailySalary;
    const finalSalary = baseSalary - totalDeduction;
    
    return {
      baseSalary,
      dailySalary,
      totalDeduction,
      finalSalary,
      totalDays: absence + leave,
    };
  };

  const salaryInfo = calculateSalaryDeduction();

  return (
    <div className="space-y-4 mt-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-right justify-end">
            سجل الحضور والغياب
            <UserX className="h-5 w-5 text-primary" />
          </CardTitle>
          <CardDescription className="text-right">إدارة الغيابات والإجازات وحساب الراتب</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="absenceDays" className="text-right block">عدد أيام الغياب</Label>
              <div className="relative">
                <UserX className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-destructive" />
                <Input
                  id="absenceDays"
                  type="number"
                  min="0"
                  dir="rtl"
                  value={absenceDays}
                  onChange={(e) => onAbsenceDaysChange(e.target.value)}
                  className="pr-10 text-right"
                  disabled={isReadOnly}
                  placeholder="0"
                />
              </div>
              <p className="text-xs text-muted-foreground text-right">الأيام التي لم يحضر فيها الموظف بدون إذن</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="leaveDays" className="text-right block">عدد أيام الإجازة</Label>
              <div className="relative">
                <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-warning" />
                <Input
                  id="leaveDays"
                  type="number"
                  min="0"
                  dir="rtl"
                  value={leaveDays}
                  onChange={(e) => onLeaveDaysChange(e.target.value)}
                  className="pr-10 text-right"
                  disabled={isReadOnly}
                  placeholder="0"
                />
              </div>
              <p className="text-xs text-muted-foreground text-right">الإجازات الرسمية والمرضية المأخوذة</p>
            </div>
          </div>

          {/* Salary Calculation Summary */}
          {!isFreeTraining && salaryInfo.baseSalary > 0 && (
            <Card className="bg-muted/30 border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-right">ملخص حساب الراتب</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground text-right">الراتب الأساسي:</span>
                  <span className="font-semibold">{salaryInfo.baseSalary.toLocaleString()} د.ع</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground text-right">قيمة اليوم الواحد:</span>
                  <span className="font-medium">{salaryInfo.dailySalary.toLocaleString()} د.ع</span>
                </div>

                {salaryInfo.totalDays > 0 && (
                  <>
                    <div className="flex justify-between items-center text-destructive">
                      <span className="text-sm text-right">إجمالي الأيام المخصومة:</span>
                      <span className="font-medium">{salaryInfo.totalDays} يوم</span>
                    </div>

                    <div className="flex justify-between items-center text-destructive">
                      <span className="text-sm text-right">إجمالي الخصم:</span>
                      <span className="font-semibold">- {salaryInfo.totalDeduction.toLocaleString()} د.ع</span>
                    </div>

                    <div className="border-t border-border pt-3 mt-3">
                      <div className="flex justify-between items-center">
                        <span className="text-base font-medium text-right">الراتب النهائي:</span>
                        <span className="text-lg font-bold text-primary">
                          {salaryInfo.finalSalary.toLocaleString()} د.ع
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {isFreeTraining && (
            <Alert className="bg-green-500/10 border-green-500/20">
              <AlertCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-600 text-right">
                هذا الموظف يعمل بشكل مجاني، لا يوجد راتب للخصم
              </AlertDescription>
            </Alert>
          )}

          {/* Info Alert */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-right">
              يتم حساب الخصم على أساس قيمة اليوم الواحد (الراتب الشهري ÷ 30 يوم).
              الغيابات والإجازات يتم خصمها من الراتب الشهري.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}
