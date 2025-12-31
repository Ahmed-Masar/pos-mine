import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  UserPlus,
  Edit,
  Trash2,
  Users,
  UserCheck,
  Eye,
  Wallet,
  Send,
  DollarSign,
  Calendar,
  UserCog,
  TrendingDown,
  ArrowUpDown,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { EmployeeDialog, type EmployeeDialogFormState } from "@/components/employees/EmployeeDialog";
import { SalaryHistoryDialog } from "@/components/employees/SalaryHistoryDialog";
import { EmployeeNotificationDialog } from "@/components/employees/EmployeeNotificationDialog";
import { StatsCard } from "@/components/dashboard/StatsCard";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  updateEmployeeStatus,
  STATUS_AR_TO_EN,
  mapEmployeeApiRecord,
  type Employee,
} from "@/store/slices/employeesSlice";
import { api } from "@/lib/api";
import type {
  AttendanceSummary,
  EmployeeApiRecord,
  EmployeeDetailResponse,
  EmployeeStatus,
  EmploymentType,
  SalaryRecord,
  UpdateEmployeeSalaryPayload,
} from "@/types/employees";

const STATUS_OPTIONS = ["الكل", "نشط", "غير نشط", "مجاز", "موقوف"] as const;
const DEFAULT_PER_PAGE = 20;

export default function Employees() {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const { employees, stats, pagination, loading, error } = useAppSelector((state) => state.employees);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_OPTIONS)[number]>("الكل");
  const [positionFilter, setPositionFilter] = useState("الكل");
  const [page, setPage] = useState(1);

  const buildFetchParams = useCallback(() => ({
    page,
    perPage: DEFAULT_PER_PAGE,
    search: searchQuery || undefined,
    status: statusFilter !== "الكل" ? STATUS_AR_TO_EN[statusFilter] ?? statusFilter : undefined,
    position: positionFilter !== "الكل" ? positionFilter : undefined,
  }), [page, searchQuery, statusFilter, positionFilter]);

  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | "view">("add");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSalaryDialogOpen, setIsSalaryDialogOpen] = useState(false);
  const [isNotificationDialogOpen, setIsNotificationDialogOpen] = useState(false);

  const [detailLoading, setDetailLoading] = useState(false);
  const [salaryHistory, setSalaryHistory] = useState<SalaryRecord[]>([]);
  const [isSavingSalary, setIsSavingSalary] = useState(false);

  const [columnVisibility, setColumnVisibility] = useState({
    name: true,
    phone: true,
    email: false,
    position: true,
    hireDate: true,
    salary: true,
    status: true,
  });

  useEffect(() => {
    dispatch(fetchEmployees(buildFetchParams()));
  }, [dispatch, buildFetchParams]);

  useEffect(() => {
    if (error) {
      toast({ title: "خطأ", description: error, variant: "destructive" });
    }
  }, [error, toast]);

  const derivedPositions = useMemo(() => {
    const unique = new Set<string>();
    employees.forEach((employee) => {
      if (employee.position) {
        unique.add(employee.position);
      }
    });
    return Array.from(unique);
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    if (positionFilter === "الكل") {
      return employees;
    }
    return employees.filter((employee) => employee.position === positionFilter);
  }, [employees, positionFilter]);

  const freeTrainingEmployees = useMemo(() => filteredEmployees.filter((employee) => employee.isFreeTraining), [filteredEmployees]);

  const totalEmployees = stats.total;
  const trainersCount = stats.trainers;
  const receptionCount = stats.reception;
  const adminsCount = stats.admins;
  const freeTrainingCount = stats.freeTraining;
  const totalSavings = stats.totalSavings || freeTrainingCount * 800000;

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, string> = {
      نشط: "bg-success/10 text-success border-success/20",
      "غير نشط": "bg-muted text-muted-foreground border-border",
      مجاز: "bg-warning/10 text-warning border-warning/20",
      موقوف: "bg-destructive/10 text-destructive border-destructive/20",
    };
    return statusConfig[status] ?? statusConfig["غير نشط"];
  };


  const handleAddEmployee = () => {
    setSelectedEmployee(null);
    setDialogMode("add");
    setIsDialogOpen(true);
  };

  const loadEmployeeDetail = useCallback(async (employeeId: string) => {
    setDetailLoading(true);
    try {
      const detailResponse = await api.getEmployee(employeeId);
      if (detailResponse.success && detailResponse.data) {
        const detail = detailResponse.data as EmployeeDetailResponse;
        if (detail.employee) {
          const mapped = mapEmployeeApiRecord(detail.employee as EmployeeApiRecord);
          setSelectedEmployee(mapped);
        }
        setSalaryHistory(detail.salaryHistory ?? []);
      }
      const attendanceResponse = await api.getEmployeeAttendance(employeeId);
      if (attendanceResponse.success && attendanceResponse.data) {
        const summary = attendanceResponse.data as AttendanceSummary;
        setSelectedEmployee((prev) =>
          prev
            ? {
                ...prev,
                absenceDays: summary.absenceDays ?? prev.absenceDays,
                leaveDays: summary.leaveDays ?? prev.leaveDays,
              }
            : prev
        );
      } else {
        setSelectedEmployee((prev) =>
          prev ? { ...prev, absenceDays: 0, leaveDays: 0 } : prev
        );
      }
    } catch (err) {
      toast({ title: "خطأ", description: "تعذر تحميل بيانات الموظف", variant: "destructive" });
    } finally {
      setDetailLoading(false);
    }
  }, [toast]);

  const handleViewEmployee = (employee: Employee) => {
    setDialogMode("view");
    setSelectedEmployee(employee);
    setIsDialogOpen(true);
    loadEmployeeDetail(employee.id);
  };

  const handleEditEmployee = (employee: Employee) => {
    setDialogMode("edit");
    setSelectedEmployee(employee);
    setIsDialogOpen(true);
    loadEmployeeDetail(employee.id);
  };

  const handleOpenSalaryHistory = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsSalaryDialogOpen(true);
    loadEmployeeDetail(employee.id);
  };

  const handleOpenNotification = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsNotificationDialogOpen(true);
  };

  const handleDeleteEmployee = async (employee: Employee) => {
    const result = await dispatch(deleteEmployee(employee.id));
    if (deleteEmployee.fulfilled.match(result)) {
      toast({ title: "تم الحذف", description: `تم حذف ${employee.name} بنجاح` });
      dispatch(fetchEmployees(buildFetchParams()));
    } else {
      toast({
        title: "خطأ",
        description: (result.payload as string) || "تعذر حذف الموظف",
        variant: "destructive",
      });
    }
  };

  const handleStatusChange = async (employee: Employee, newStatus: string) => {
    const statusCode = (STATUS_AR_TO_EN[newStatus] ?? newStatus) as EmployeeStatus;
    const result = await dispatch(updateEmployeeStatus({ id: employee.id, payload: { status: statusCode } }));
    if (updateEmployeeStatus.fulfilled.match(result)) {
      toast({ title: "تم التحديث", description: `تم تغيير حالة ${employee.name} إلى ${newStatus}` });
    } else {
      toast({
        title: "خطأ",
        description: (result.payload as string) || "تعذر تحديث الحالة",
        variant: "destructive",
      });
    }
  };

  const preparePayload = (data: EmployeeDialogFormState): Partial<EmployeeApiRecord> => {
    const statusCode = (STATUS_AR_TO_EN[data.status] ?? data.status) as EmployeeStatus;
    const salaryValue = data.isFreeTraining ? 0 : Number(data.salary || 0);
    const hireDateIso = data.hireDate ? new Date(data.hireDate).toISOString() : undefined;
    const birthDateIso = data.birthDate ? new Date(data.birthDate).toISOString() : undefined;

    return {
      // employeeId تم إزالته - يتم استخدام id من الباك اند تلقائياً
      fullName: data.name.trim(),
      name: data.name.trim(),
      phone: data.phone.trim(),
      email: data.email.trim() || undefined,
      department: data.position.trim() || selectedEmployee?.department || "عام",
      position: data.position.trim(),
      status: statusCode,
      shiftType: data.shiftType,
      hireDate: hireDateIso,
      terminationDate: undefined,
      salary: salaryValue,
      supervisor: data.supervisor.trim() || undefined,
      remainingLeaves: Number(data.remainingLeaves || 0),
      nationalId: data.nationalId.trim() || undefined,
      birthDate: birthDateIso,
      address: data.address.trim() || undefined,
      notes: data.notes.trim() || undefined,
      isFreeTraining: data.isFreeTraining,
      absenceDays: Number(data.absenceDays || 0),
      leaveDays: Number(data.leaveDays || 0),
      employmentType: (selectedEmployee?.employmentType as EmploymentType) ?? ("full_time" as EmploymentType),
    };
  };

  const handleSaveEmployee = async (formState: EmployeeDialogFormState, mode: "add" | "edit") => {
    const payload = preparePayload(formState);

    try {
      if (mode === "add") {
        const result = await dispatch(createEmployee(payload)).unwrap();
        if (result?.employee) {
          setSelectedEmployee(mapEmployeeApiRecord(result.employee));
        }
        toast({ title: "تمت الإضافة", description: "تم إضافة الموظف بنجاح" });
      } else if (mode === "edit" && selectedEmployee) {
        const result = await dispatch(updateEmployee({ id: selectedEmployee.id, data: payload })).unwrap();
        if (result?.employee) {
          setSelectedEmployee(mapEmployeeApiRecord(result.employee));
        }
        toast({ title: "تم التحديث", description: "تم تحديث بيانات الموظف بنجاح" });
      }
      dispatch(fetchEmployees(buildFetchParams()));
      setIsDialogOpen(false);
      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : "تعذر حفظ البيانات";
      toast({ title: "خطأ", description: message, variant: "destructive" });
      return { success: false, error: message };
    }
  };

  const handleAddSalaryRecord = async (record: UpdateEmployeeSalaryPayload) => {
    if (!selectedEmployee) {
      return { success: false, error: "لا يوجد موظف محدد" };
    }
    setIsSavingSalary(true);
    try {
      const response = await api.addSalaryPayment(selectedEmployee.id, record);
      if (response.success && response.data) {
        const { salaryHistory: updatedHistory } = response.data;
        if (updatedHistory) {
          setSalaryHistory(updatedHistory);
        }
        toast({ title: "تم الحفظ", description: "تمت إضافة الدفعة بنجاح" });
        return { success: true };
      }
      throw new Error(response.error?.message || "تعذر إضافة الدفعة");
    } catch (err) {
      const message = err instanceof Error ? err.message : "تعذر إضافة الدفعة";
      toast({ title: "خطأ", description: message, variant: "destructive" });
      return { success: false, error: message };
    } finally {
      setIsSavingSalary(false);
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6 animate-fade-in" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            إدارة الموظفين
          </h1>
          <p className="text-muted-foreground mt-1">إدارة شاملة لجميع موظفي الأكاديمية</p>
        </div>
        <Button onClick={handleAddEmployee} className="gap-2">
          <UserPlus className="h-5 w-5" />
          إضافة موظف جديد
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard title="إجمالي الموظفين" value={totalEmployees} icon={Users} colorClass="from-primary to-primary/80" />
        <StatsCard title="المدربين" value={trainersCount} icon={UserCheck} colorClass="from-success to-success/80" />
        <StatsCard title="موظفي الاستقبال" value={receptionCount} icon={UserCog} colorClass="from-secondary to-secondary/80" />
        <StatsCard title="الإداريين والمحاسبين" value={adminsCount} icon={DollarSign} colorClass="from-warning to-warning/80" />
        <StatsCard
          title="التدريب المجاني"
          value={`${freeTrainingCount} موظف`}
          description={`وفّرت ${totalSavings.toLocaleString()} د.ع`}
          icon={TrendingDown}
          colorClass="from-green-500 to-green-600"
        />
      </div>

      <Card className="p-4 gradient-card border-border">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="البحث بالاسم أو رقم الهاتف..."
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setPage(1);
              }}
              className="pr-10"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(value: (typeof STATUS_OPTIONS)[number]) => {
              setStatusFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="الحالة" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={positionFilter}
            onValueChange={(value) => {
              setPositionFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="القسم" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="الكل">جميع الأقسام</SelectItem>
              {derivedPositions.map((position) => (
                <SelectItem key={position} value={position}>
                  {position}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <ArrowUpDown className="h-4 w-4" />
                إظهار/إخفاء الأعمدة
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>الأعمدة المرئية</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {Object.entries(columnVisibility).map(([key, visible]) => (
                <DropdownMenuCheckboxItem
                  key={key}
                  checked={visible}
                  onCheckedChange={(checked) =>
                    setColumnVisibility((prev) => ({
                      ...prev,
                      [key]: checked,
                    }))
                  }
                >
                  {key === "name"
                    ? "الاسم"
                    : key === "phone"
                    ? "رقم الهاتف"
                    : key === "email"
                    ? "البريد الإلكتروني"
                    : key === "position"
                    ? "الوظيفة"
                    : key === "hireDate"
                    ? "تاريخ التعيين"
                    : key === "salary"
                    ? "الراتب"
                    : "الحالة"}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </Card>

      <Card className="gradient-card border-border overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {columnVisibility.name && <TableHead className="text-right">الاسم الكامل</TableHead>}
                {columnVisibility.phone && <TableHead className="text-right">رقم الهاتف</TableHead>}
                {columnVisibility.email && <TableHead className="text-right">البريد</TableHead>}
                {columnVisibility.position && <TableHead className="text-right">الوظيفة</TableHead>}
                {columnVisibility.hireDate && <TableHead className="text-right">تاريخ التعيين</TableHead>}
                {columnVisibility.salary && <TableHead className="text-right">الراتب الشهري</TableHead>}
                {columnVisibility.status && <TableHead className="text-right">الحالة</TableHead>}
                <TableHead className="text-right">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && filteredEmployees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={Object.values(columnVisibility).filter(Boolean).length + 1} className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
                  </TableCell>
                </TableRow>
              ) : filteredEmployees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={Object.values(columnVisibility).filter(Boolean).length + 1} className="text-center py-12">
                    <p className="text-muted-foreground">لا توجد بيانات</p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredEmployees.map((employee) => (
                  <TableRow key={employee.id} className="hover:bg-muted/50 transition-smooth">
                    {columnVisibility.name && (
                      <TableCell>
                        <button onClick={() => handleViewEmployee(employee)} className="font-medium hover:text-primary transition-smooth text-right">
                          {employee.name || "بدون اسم"}
                          {employee.isFreeTraining && (
                            <Badge variant="outline" className="mr-2 text-xs bg-green-500/10 text-green-600 border-green-500/20">
                              مجاني
                            </Badge>
                          )}
                        </button>
                      </TableCell>
                    )}
                    {columnVisibility.phone && (
                      <TableCell className="text-right" dir="ltr">
                        <a
                          href={`https://wa.me/${employee.phone.startsWith("0") ? `964${employee.phone.substring(1)}` : employee.phone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-primary transition-smooth"
                        >
                          {employee.phone}
                        </a>
                      </TableCell>
                    )}
                    {columnVisibility.email && <TableCell className="text-right text-sm text-muted-foreground">{employee.email || "—"}</TableCell>}
                    {columnVisibility.position && (
                      <TableCell className="text-right">
                        <Badge variant="outline" className="font-medium">
                          {employee.position || "—"}
                        </Badge>
                      </TableCell>
                    )}
                    {columnVisibility.hireDate && <TableCell className="text-right">{employee.hireDate || "—"}</TableCell>}
                    {columnVisibility.salary && (
                      <TableCell className="text-right font-semibold">
                        {employee.isFreeTraining ? <span className="text-green-600">مجاني</span> : `${employee.salary.toLocaleString()} د.ع`}
                      </TableCell>
                    )}
                    {columnVisibility.status && (
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button>
                              <Badge className={`${getStatusBadge(employee.status)} cursor-pointer`}>{employee.status}</Badge>
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {STATUS_OPTIONS.filter((status) => status !== "الكل").map((status) => (
                              <DropdownMenuItem key={status} onClick={() => handleStatusChange(employee, status)}>
                                {status}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    )}
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleViewEmployee(employee)} className="h-8 w-8">
                          <Eye className="h-4 w-4" />
                          <span className="sr-only">عرض</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleEditEmployee(employee)} className="h-8 w-8">
                          <Edit className="h-4 w-4" />
                          <span className="sr-only">تعديل</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleOpenSalaryHistory(employee)} className="h-8 w-8">
                          <Wallet className="h-4 w-4" />
                          <span className="sr-only">سجل الرواتب</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleOpenNotification(employee)} className="h-8 w-8">
                          <Send className="h-4 w-4" />
                          <span className="sr-only">إرسال تبليغ</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteEmployee(employee)}
                          className="h-8 w-8 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">حذف</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <EmployeeDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        employee={selectedEmployee}
        mode={dialogMode}
        onSave={handleSaveEmployee}
        isLoading={detailLoading}
      />

      <SalaryHistoryDialog
        open={isSalaryDialogOpen}
        onOpenChange={setIsSalaryDialogOpen}
        employee={selectedEmployee}
        salaryHistory={salaryHistory}
        onAddRecord={handleAddSalaryRecord}
        isLoading={detailLoading}
        isSubmitting={isSavingSalary}
      />

      <EmployeeNotificationDialog open={isNotificationDialogOpen} onOpenChange={setIsNotificationDialogOpen} employee={selectedEmployee} />
    </div>
  );
}
