import { useState, useEffect, useCallback, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  FileText,
  ChevronDown,
  ChevronUp,
  Settings2,
  HelpCircle,
  Activity,
  Zap,
  HardDrive,
  AlertTriangle,
  Phone,
  Info,
  Calendar,
  ExternalLink,
  Shield,
  Download,
  Upload,
  Trash2,
  Loader2,
  Users,
  UserPlus,
  Edit,
  Search,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { storage, STORAGE_KEYS, generateId } from "@/lib/storage";

const MIN_PASSWORD_LENGTH = 8;
const ASSISTANTS_PAGE_SIZE = 10;

interface Assistant {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: string;
  avatar?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface AssistantFormState {
  name: string;
  email: string;
  password: string;
  avatar: string;
}

export default function Settings() {
  const { toast } = useToast();
  const [docsOpen, setDocsOpen] = useState(false);
  const [performanceOpen, setPerformanceOpen] = useState(false);
  
  // Mock performance data
  const [memoryUsage, setMemoryUsage] = useState(45);
  const [loadTime, setLoadTime] = useState(1.2);
  const [apiResponseTime, setApiResponseTime] = useState(85);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  
  // Assistants management
  const [assistants, setAssistants] = useState<Assistant[]>([]);
  const [assistantsQuery, setAssistantsQuery] = useState({
    page: 1,
    search: "",
  });
  const [assistantPagination, setAssistantPagination] = useState({
    page: 1,
    limit: ASSISTANTS_PAGE_SIZE,
    totalPages: 1,
    total: 0,
  });
  const [assistantSearchInput, setAssistantSearchInput] = useState("");
  const [isAssistantsLoading, setIsAssistantsLoading] = useState(false);
  const [assistantDialogOpen, setAssistantDialogOpen] = useState(false);
  const [assistantForm, setAssistantForm] = useState<AssistantFormState>({
    name: "",
    email: "",
    password: "",
    avatar: "",
  });
  const [editingAssistant, setEditingAssistant] = useState<Assistant | null>(null);
  const [isSavingAssistant, setIsSavingAssistant] = useState(false);
  const [assistantDeleteTarget, setAssistantDeleteTarget] = useState<Assistant | null>(null);
  const [isDeletingAssistant, setIsDeletingAssistant] = useState(false);

  useEffect(() => {
    // Simulate real-time performance monitoring
    const interval = setInterval(() => {
      setMemoryUsage(prev => Math.min(95, prev + Math.random() * 2 - 1));
      setLoadTime(prev => Math.max(0.5, prev + Math.random() * 0.2 - 0.1));
      setApiResponseTime(prev => Math.min(200, Math.max(50, prev + Math.random() * 10 - 5)));
    }, 3000);
    
    return () => clearInterval(interval);
  }, []);

  // Load assistants
  const loadAssistants = useCallback(() => {
    setIsAssistantsLoading(true);
    try {
      const allAssistants = storage.getAll<Assistant>(STORAGE_KEYS.USERS);
      
      // Filter assistants (role === "assistant" or role === "cashier" or role === "manager")
      const filtered = allAssistants.filter(
        (a) => a.role === "assistant" || a.role === "cashier" || a.role === "manager"
      );
      
      // Apply search filter
      const searchLower = assistantsQuery.search.toLowerCase();
      const searched = searchLower
        ? filtered.filter(
            (a) =>
              a.name?.toLowerCase().includes(searchLower) ||
              a.email?.toLowerCase().includes(searchLower)
          )
        : filtered;

      // Pagination
      const page = assistantsQuery.page;
      const limit = ASSISTANTS_PAGE_SIZE;
      const total = searched.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const start = (page - 1) * limit;
      const end = start + limit;
      const paginated = searched.slice(start, end);

      setAssistants(paginated);
      setAssistantPagination({
        page,
        limit,
        total,
        totalPages,
      });
    } catch (error) {
      console.error("Error loading assistants:", error);
      toast({
        title: "فشل جلب المساعدين",
        description: "حدث خطأ أثناء تحميل البيانات.",
        variant: "destructive",
      });
    } finally {
      setIsAssistantsLoading(false);
    }
  }, [assistantsQuery, toast]);

  useEffect(() => {
    loadAssistants();
  }, [loadAssistants]);

  const resetAssistantForm = () => {
    setAssistantForm({
      name: "",
      email: "",
      password: "",
      avatar: "",
    });
    setEditingAssistant(null);
  };

  const handleAssistantDialogOpenChange = (open: boolean) => {
    setAssistantDialogOpen(open);
    if (!open) {
      resetAssistantForm();
    }
  };

  const formatAssistantDate = (value?: string) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleDateString("ar");
  };

  const handleAssistantSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAssistantsQuery((prev) => ({
      ...prev,
      page: 1,
      search: assistantSearchInput.trim(),
    }));
  };

  const handleAssistantPageChange = (direction: "next" | "prev") => {
    setAssistantsQuery((prev) => {
      const maxPages = Math.max(assistantPagination.totalPages, 1);
      const nextPage =
        direction === "next"
          ? Math.min(prev.page + 1, maxPages)
          : Math.max(prev.page - 1, 1);

      if (nextPage === prev.page) {
        return prev;
      }

      return {
        ...prev,
        page: nextPage,
      };
    });
  };

  const openAssistantDialog = (assistant?: Assistant) => {
    if (assistant) {
      setEditingAssistant(assistant);
      setAssistantForm({
        name: assistant.name ?? "",
        email: assistant.email ?? "",
        password: "",
        avatar: assistant.avatar ?? "",
      });
    } else {
      resetAssistantForm();
    }
    setAssistantDialogOpen(true);
  };

  const handleAssistantSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = assistantForm.name.trim();
    const trimmedEmail = assistantForm.email.trim();
    const trimmedPassword = assistantForm.password.trim();
    const trimmedAvatar = assistantForm.avatar.trim();
    const isCreating = !editingAssistant;

    if (!trimmedName || !trimmedEmail) {
      toast({
        title: "بيانات ناقصة",
        description: "يرجى إدخال اسم المساعد والبريد الإلكتروني.",
        variant: "destructive",
      });
      return;
    }

    if (isCreating && trimmedPassword.length < MIN_PASSWORD_LENGTH) {
      toast({
        title: "كلمة المرور قصيرة جداً",
        description: `يجب أن تتكون كلمة المرور من ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`,
        variant: "destructive",
      });
      return;
    }

    if (!isCreating && trimmedPassword && trimmedPassword.length < MIN_PASSWORD_LENGTH) {
      toast({
        title: "كلمة المرور قصيرة جداً",
        description: `في حال تحديث كلمة المرور يجب أن تتكون من ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`,
        variant: "destructive",
      });
      return;
    }

    setIsSavingAssistant(true);
    try {
      const assistantId = editingAssistant?.id || generateId("user");
      const assistant: Assistant = {
        id: assistantId,
        name: trimmedName,
        email: trimmedEmail,
        password: trimmedPassword || editingAssistant?.password || "",
        role: "assistant",
        avatar: trimmedAvatar || undefined,
        createdAt: editingAssistant?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      storage.save(STORAGE_KEYS.USERS, assistantId, assistant);

      toast({
        title: isCreating ? "تم إنشاء المساعد" : "تم تحديث بيانات المساعد",
        description: isCreating
          ? "تمت إضافة حساب المساعد بنجاح."
          : "تم حفظ التعديلات بنجاح.",
      });

      if (isCreating) {
        setAssistantsQuery((prev) => ({
          ...prev,
          page: 1,
        }));
      } else {
        loadAssistants();
      }

      setAssistantDialogOpen(false);
      resetAssistantForm();
    } catch (error) {
      toast({
        title: isCreating ? "فشل إنشاء المساعد" : "فشل تحديث بيانات المساعد",
        description: error instanceof Error ? error.message : "حدث خطأ غير متوقع.",
        variant: "destructive",
      });
    } finally {
      setIsSavingAssistant(false);
    }
  };

  const confirmDeleteAssistant = useCallback(async () => {
    if (!assistantDeleteTarget) {
      return;
    }

    const shouldGoToPreviousPage =
      assistants.length === 1 && assistantPagination.page > 1;

    setIsDeletingAssistant(true);
    try {
      storage.delete(STORAGE_KEYS.USERS, assistantDeleteTarget.id);

      toast({
        title: "تم حذف المساعد",
        description: "تم حذف حساب المساعد بنجاح.",
      });

      if (shouldGoToPreviousPage) {
        setAssistantsQuery((prev) => ({
          ...prev,
          page: Math.max(prev.page - 1, 1),
        }));
      } else {
        loadAssistants();
      }
    } catch (error) {
      toast({
        title: "فشل حذف المساعد",
        description: error instanceof Error ? error.message : "حدث خطأ غير متوقع.",
        variant: "destructive",
      });
    } finally {
      setIsDeletingAssistant(false);
      setAssistantDeleteTarget(null);
    }
  }, [
    assistantDeleteTarget,
    assistants.length,
    assistantPagination.page,
    loadAssistants,
    toast,
  ]);

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      toast({
        title: "يرجى تعبئة جميع الحقول",
        description: "تأكد من إدخال كلمة المرور الحالية والجديدة وتأكيدها.",
        variant: "destructive",
      });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({
        title: "كلمة المرور غير متطابقة",
        description: "تأكد من تطابق كلمة المرور الجديدة مع التأكيد.",
        variant: "destructive",
      });
      return;
    }

    if (passwordForm.newPassword.length < MIN_PASSWORD_LENGTH) {
      toast({
        title: "كلمة المرور قصيرة جداً",
        description: `يجب أن تتكون كلمة المرور من ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`,
        variant: "destructive",
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Save password to storage (in real app, this would be hashed)
      const loginState = storage.get<any>(STORAGE_KEYS.LOGIN_STATE, "current");
      if (loginState && typeof loginState === 'object') {
        storage.save(STORAGE_KEYS.LOGIN_STATE, "current", {
          ...loginState,
          password: passwordForm.newPassword, // In production, this should be hashed
        });
      }

      toast({
        title: "تم تحديث كلمة المرور",
        description: "تم تغيير كلمة المرور بنجاح.",
      });
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      toast({
        title: "فشل تحديث كلمة المرور",
        description: error instanceof Error ? error.message : "حدث خطأ غير متوقع.",
        variant: "destructive",
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSave = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    toast({
      title: "تم الحفظ بنجاح",
      description: "تم تحديث إعدادات الحساب",
    });
  };

  const handleContactSupport = () => {
    toast({
      title: "جاري فتح قناة الدعم",
      description: "سيتم توصيلك بفريق الدعم الفني",
    });
  };

  const handleExport = () => {
    try {
      const data = {
        products: storage.getAll(STORAGE_KEYS.PRODUCTS),
        customers: storage.getAll(STORAGE_KEYS.CUSTOMERS),
        invoices: storage.getAll(STORAGE_KEYS.INVOICES),
        returns: storage.getAll(STORAGE_KEYS.RETURNS),
      };
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `backup-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast({
        title: "نجح",
        description: "تم تصدير البيانات بنجاح",
      });
    } catch (error) {
      toast({
        title: "خطأ",
        description: "فشل تصدير البيانات",
        variant: "destructive",
      });
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        
        if (data.products) {
          data.products.forEach((product: any) => {
            storage.save(STORAGE_KEYS.PRODUCTS, product.id, product);
          });
        }
        
        if (data.customers) {
          data.customers.forEach((customer: any) => {
            storage.save(STORAGE_KEYS.CUSTOMERS, customer.id, customer);
          });
        }

        if (data.invoices) {
          data.invoices.forEach((invoice: any) => {
            storage.save(STORAGE_KEYS.INVOICES, invoice.id, invoice);
          });
        }

        if (data.returns) {
          data.returns.forEach((returnItem: any) => {
            storage.save(STORAGE_KEYS.RETURNS, returnItem.id, returnItem);
          });
        }
        
        toast({
          title: "نجح",
          description: "تم استيراد البيانات بنجاح",
        });
      } catch (error) {
        toast({
          title: "خطأ",
          description: "فشل استيراد البيانات",
          variant: "destructive",
        });
      }
    };
    reader.readAsText(file);
  };

  const handleClearAll = () => {
    if (window.confirm("هل أنت متأكد من حذف جميع البيانات؟ هذا الإجراء لا يمكن التراجع عنه.")) {
      storage.clear();
      toast({
        title: "نجح",
        description: "تم حذف جميع البيانات",
      });
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            الإعدادات
          </h1>
          <p className="text-sm text-muted-foreground">
            إدارة إعدادات الحساب ومعلومات النظام
          </p>
        </div>
        <Settings2 className="h-10 w-10 text-primary animate-pulse" />
      </div>

      {/* System Information */}
      <Card className="p-6 gradient-card border-border">
        <div className="flex items-center gap-3 mb-4">
          <Info className="h-6 w-6 text-primary" />
          <h2 className="text-xl font-bold">معلومات النظام</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-muted/30 p-4 rounded-lg border border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">إصدار النظام</span>
              <Badge variant="secondary">v2.0.0</Badge>
            </div>
            <p className="text-2xl font-bold">2.0.0</p>
          </div>
          
          <div className="bg-muted/30 p-4 rounded-lg border border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">آخر تحديث</span>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-lg font-bold">2025-01-25</p>
            <p className="text-xs text-muted-foreground mt-1">منذ يوم واحد</p>
          </div>
          
          <div className="bg-muted/30 p-4 rounded-lg border border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">حالة النظام</span>
              <div className="h-2 w-2 bg-success rounded-full animate-pulse"></div>
            </div>
            <p className="text-lg font-bold text-success">نشط</p>
            <p className="text-xs text-muted-foreground mt-1">يعمل بشكل طبيعي</p>
          </div>
        </div>
      </Card>

      {/* Performance Monitoring */}
      <Card className="p-6 gradient-card border-border">
        <Collapsible open={performanceOpen} onOpenChange={setPerformanceOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3">
              <Activity className="h-6 w-6 text-primary" />
              <div className="text-right">
                <h2 className="text-xl font-bold">أداء النظام والموارد</h2>
                <p className="text-sm text-muted-foreground">
                  استهلاك الذاكرة وسرعة الموقع
                </p>
              </div>
            </div>
            {performanceOpen ? (
              <ChevronUp className="h-5 w-5" />
            ) : (
              <ChevronDown className="h-5 w-5" />
            )}
          </CollapsibleTrigger>

          <CollapsibleContent className="pt-6">
            <div className="space-y-6">
              {/* Memory Usage */}
              <div className="bg-muted/30 p-5 rounded-lg border border-border">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <HardDrive className="h-5 w-5 text-primary" />
                    <span className="font-semibold">استهلاك الذاكرة</span>
                  </div>
                  <Badge variant={memoryUsage > 80 ? "destructive" : "secondary"}>
                    {memoryUsage.toFixed(1)}%
                  </Badge>
                </div>
                <Progress value={memoryUsage} className="h-2" />
                <p className="text-xs text-muted-foreground mt-2">
                  {memoryUsage < 60 ? "الأداء ممتاز" : memoryUsage < 80 ? "الأداء جيد" : "تحذير: استهلاك مرتفع"}
                </p>
              </div>

              {/* Load Time */}
              <div className="bg-muted/30 p-5 rounded-lg border border-border">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-primary" />
                    <span className="font-semibold">سرعة التحميل</span>
                  </div>
                  <Badge variant={loadTime < 2 ? "secondary" : "destructive"}>
                    {loadTime.toFixed(2)}s
                  </Badge>
                </div>
                <Progress 
                  value={(5 - loadTime) * 20} 
                  className="h-2" 
                />
                <p className="text-xs text-muted-foreground mt-2">
                  {loadTime < 1.5 ? "سرعة ممتازة" : loadTime < 2.5 ? "سرعة جيدة" : "بطيء نسبياً"}
                </p>
              </div>

              {/* Storage Usage */}
              <div className="bg-muted/30 p-5 rounded-lg border border-border">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <HardDrive className="h-5 w-5 text-primary" />
                    <span className="font-semibold">استخدام التخزين المحلي</span>
                  </div>
                  <Badge variant="secondary">
                    {((storage.getSize() / 1024 / 1024) * 100).toFixed(1)}%
                  </Badge>
                </div>
                <Progress 
                  value={Math.min(100, (storage.getSize() / 1024 / 1024) * 100)} 
                  className="h-2" 
                />
                <p className="text-xs text-muted-foreground mt-2">
                  {(storage.getSize() / 1024).toFixed(2)} KB مستخدم
                </p>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {/* Password Management */}
      <Card className="p-6 gradient-card border-border">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="h-6 w-6 text-primary" />
          <div>
            <h2 className="text-xl font-bold">تغيير كلمة المرور</h2>
            <p className="text-sm text-muted-foreground">
              قم بتحديث كلمة مرور حساب المشرف بأمان
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword" className="text-sm">
                كلمة المرور الحالية
              </Label>
              <Input
                id="currentPassword"
                type="password"
                value={passwordForm.currentPassword}
                onChange={event =>
                  setPasswordForm(prev => ({
                    ...prev,
                    currentPassword: event.target.value,
                  }))
                }
                className="bg-muted/50 border-border"
                autoComplete="current-password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword" className="text-sm">
                كلمة المرور الجديدة
              </Label>
              <Input
                id="newPassword"
                type="password"
                value={passwordForm.newPassword}
                onChange={event =>
                  setPasswordForm(prev => ({
                    ...prev,
                    newPassword: event.target.value,
                  }))
                }
                className="bg-muted/50 border-border"
                autoComplete="new-password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-sm">
                تأكيد كلمة المرور
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                value={passwordForm.confirmPassword}
                onChange={event =>
                  setPasswordForm(prev => ({
                    ...prev,
                    confirmPassword: event.target.value,
                  }))
                }
                className="bg-muted/50 border-border"
                autoComplete="new-password"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-4 md:flex-row md:items-center md:justify-between">
            <Button
              type="submit"
              className="gradient-primary text-white shadow-glow md:w-auto"
              disabled={isUpdatingPassword}
            >
              {isUpdatingPassword && <Loader2 className="h-4 w-4 ml-2 animate-spin" />}
              تحديث كلمة المرور
            </Button>
            <p className="text-xs text-muted-foreground">
              يجب أن تتكون كلمة المرور من {MIN_PASSWORD_LENGTH} أحرف على الأقل.
            </p>
          </div>
        </form>
      </Card>

      {/* Assistant Accounts */}
      <Card className="p-6 gradient-card border-border">
        <div className="flex flex-col gap-3 mb-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Users className="h-6 w-6 text-primary" />
            <div>
              <h2 className="text-xl font-bold">إدارة حسابات المساعدين</h2>
              <p className="text-sm text-muted-foreground">
                إنشاء وتحديث حسابات المساعدين بصلاحيات محدودة
              </p>
            </div>
          </div>
          <Button
            type="button"
            className="gradient-primary text-white shadow-glow"
            onClick={() => openAssistantDialog()}
          >
            <UserPlus className="h-4 w-4 ml-2" />
            إضافة مساعد
          </Button>
        </div>

        <form
          onSubmit={handleAssistantSearchSubmit}
          className="flex flex-col gap-3 md:flex-row md:items-center mb-4"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="ابحث باسم أو بريد المساعد"
              value={assistantSearchInput}
              onChange={(event) => setAssistantSearchInput(event.target.value)}
              className="bg-muted/50 border-border pl-9 text-right"
            />
          </div>
          <Button type="submit" variant="outline" disabled={isAssistantsLoading}>
            {isAssistantsLoading && <Loader2 className="h-4 w-4 ml-2 animate-spin" />}
            بحث
          </Button>
        </form>

        <div className="rounded-lg border border-border bg-muted/20">
          {isAssistantsLoading ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 ml-2 animate-spin" />
              جاري تحميل قائمة المساعدين...
            </div>
          ) : assistants.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              لا توجد حسابات مساعدين حالياً. يمكنك إنشاء حساب جديد من خلال زر{" "}
              <span className="font-semibold text-primary">إضافة مساعد</span>.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">الاسم</TableHead>
                  <TableHead className="text-right">البريد الإلكتروني</TableHead>
                  <TableHead className="text-right">الدور</TableHead>
                  <TableHead className="text-right">تاريخ الإنشاء</TableHead>
                  <TableHead className="text-left">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assistants.map((assistant) => (
                  <TableRow key={assistant.id}>
                    <TableCell className="font-medium text-right">
                      {assistant.name || "—"}
                    </TableCell>
                    <TableCell className="text-right">{assistant.email}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant="secondary" className="font-normal">
                        {assistant.role === "assistant"
                          ? "مساعد"
                          : assistant.role === "cashier"
                          ? "كاشير"
                          : assistant.role === "manager"
                          ? "مدير"
                          : assistant.role ?? "مساعد"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatAssistantDate(assistant.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openAssistantDialog(assistant)}
                        >
                          <Edit className="h-4 w-4 ml-2" />
                          تعديل
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => setAssistantDeleteTarget(assistant)}
                        >
                          <Trash2 className="h-4 w-4 ml-2" />
                          حذف
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableCaption>
                المساعدون لديهم صلاحيات محدودة، ولا يمكنهم الوصول إلى الأقسام الحساسة.
              </TableCaption>
            </Table>
          )}
        </div>

        {assistantPagination.total > 0 && (
          <div className="mt-4 flex flex-col gap-3 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
            <span>
              عرض{" "}
              {assistantPagination.total === 0
                ? "0"
                : `${(assistantPagination.page - 1) * assistantPagination.limit + 1}-${Math.min(
                    assistantPagination.page * assistantPagination.limit,
                    assistantPagination.total
                  )}`}{" "}
              من {assistantPagination.total} مساعد
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={
                  assistantPagination.page <= 1 || isAssistantsLoading
                }
                onClick={() => handleAssistantPageChange("prev")}
              >
                السابق
              </Button>
              <Badge variant="outline">
                الصفحة {assistantPagination.page} من{" "}
                {assistantPagination.totalPages}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={
                  assistantPagination.page >= assistantPagination.totalPages ||
                  isAssistantsLoading ||
                  assistants.length === 0
                }
                onClick={() => handleAssistantPageChange("next")}
              >
                التالي
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Assistant Dialog */}
      <Dialog
        open={assistantDialogOpen}
        onOpenChange={handleAssistantDialogOpenChange}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingAssistant
                ? "تعديل بيانات المساعد"
                : "إضافة مساعد جديد"}
            </DialogTitle>
            <DialogDescription>
              {editingAssistant
                ? "قم بتحديث بيانات حساب المساعد أو إعادة تعيين كلمة المرور."
                : "املأ البيانات التالية لإنشاء حساب مساعد بصلاحيات محدودة."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAssistantSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="assistantName" className="text-sm">
                اسم المساعد
              </Label>
              <Input
                id="assistantName"
                value={assistantForm.name}
                onChange={(event) =>
                  setAssistantForm((prev) => ({
                    ...prev,
                    name: event.target.value,
                  }))
                }
                placeholder="اسم المساعد"
                className="bg-muted/50 border-border"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="assistantEmail" className="text-sm">
                البريد الإلكتروني
              </Label>
              <Input
                id="assistantEmail"
                type="email"
                value={assistantForm.email}
                onChange={(event) =>
                  setAssistantForm((prev) => ({
                    ...prev,
                    email: event.target.value,
                  }))
                }
                placeholder="assistant@example.com"
                className="bg-muted/50 border-border"
                required
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="assistantPassword"
                className="text-sm flex items-center justify-between"
              >
                <span>كلمة المرور</span>
                {editingAssistant && (
                  <span className="text-xs text-muted-foreground">
                    اترك الحقل فارغاً للاحتفاظ بنفس الكلمة
                  </span>
                )}
              </Label>
              <Input
                id="assistantPassword"
                type="password"
                value={assistantForm.password}
                onChange={(event) =>
                  setAssistantForm((prev) => ({
                    ...prev,
                    password: event.target.value,
                  }))
                }
                placeholder={
                  editingAssistant
                    ? "أدخل كلمة مرور جديدة (اختياري)"
                    : "كلمة المرور للمساعد"
                }
                className="bg-muted/50 border-border"
                autoComplete="new-password"
                required={!editingAssistant}
              />
            </div>


            <DialogFooter>
              <Button
                type="submit"
                className="gradient-primary text-white shadow-glow"
                disabled={isSavingAssistant}
              >
                {isSavingAssistant && (
                  <Loader2 className="h-4 w-4 ml-2 animate-spin" />
                )}
                {editingAssistant ? "حفظ التعديلات" : "إنشاء المساعد"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Assistant Dialog */}
      <AlertDialog
        open={!!assistantDeleteTarget}
        onOpenChange={(open) => {
          if (!open) {
            setAssistantDeleteTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف حساب المساعد</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من رغبتك في حذف هذا الحساب؟ لن يتمكن المساعد من
              الوصول إلى النظام بعد الآن.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingAssistant}>
              تراجع
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={isDeletingAssistant}
              onClick={(event) => {
                event.preventDefault();
                void confirmDeleteAssistant();
              }}
            >
              {isDeletingAssistant && (
                <Loader2 className="h-4 w-4 ml-2 animate-spin" />
              )}
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Backup & Restore */}
      {/* <Card className="p-6 gradient-card border-border">
        <div className="flex items-center gap-3 mb-4">
          <HardDrive className="h-6 w-6 text-primary" />
          <div>
            <h2 className="text-xl font-bold">النسخ الاحتياطي والاستعادة</h2>
            <p className="text-sm text-muted-foreground">
              تصدير واستيراد بيانات النظام
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <Button onClick={handleExport} className="w-full">
              <Download className="ml-2 h-4 w-4" />
              تصدير البيانات
            </Button>
          </div>
          <div>
            <Label>استيراد البيانات</Label>
            <Input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="cursor-pointer mt-2"
            />
          </div>
          <div>
            <Button
              variant="destructive"
              onClick={handleClearAll}
              className="w-full"
            >
              <Trash2 className="ml-2 h-4 w-4" />
              حذف جميع البيانات
            </Button>
          </div>
        </div>
      </Card> */}

      {/* Documentation */}
      <Card className="p-6 gradient-card border-border">
        <Collapsible open={docsOpen} onOpenChange={setDocsOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-primary" />
              <div className="text-right">
                <h2 className="text-xl font-bold">التوثيق والمساعدة</h2>
                <p className="text-sm text-muted-foreground">
                  دليل استخدام النظام والمعلومات التقنية
                </p>
              </div>
            </div>
            {docsOpen ? (
              <ChevronUp className="h-5 w-5" />
            ) : (
              <ChevronDown className="h-5 w-5" />
            )}
          </CollapsibleTrigger>

          <CollapsibleContent className="pt-6">
            <div className="space-y-6">
              <section className="bg-muted/30 p-5 rounded-lg border border-border">
                <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                  <span className="h-2 w-2 bg-primary rounded-full"></span>
                  نظرة عامة
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  نظام إدارة متجر السيراميك هو تطبيق ويب متكامل وحديث لإدارة المبيعات
                  والمنتجات والعملاء والمخزون بشكل احترافي.
                </p>
              </section>

              <section className="bg-muted/30 p-5 rounded-lg border border-border">
                <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                  <span className="h-2 w-2 bg-primary rounded-full"></span>
                  بنية المجلدات
                </h3>
                <div className="bg-card p-4 rounded-lg font-mono text-sm space-y-2 border border-border">
                  <div className="text-primary">src/</div>
                  <div className="mr-4 text-muted-foreground">├── components/ (المكونات القابلة لإعادة الاستخدام)</div>
                  <div className="mr-4 text-muted-foreground">├── pages/ (صفحات التطبيق)</div>
                  <div className="mr-4 text-muted-foreground">├── hooks/ (React Hooks مخصصة)</div>
                  <div className="mr-4 text-muted-foreground">└── lib/ (دوال مساعدة)</div>
                </div>
              </section>

              <section className="bg-muted/30 p-5 rounded-lg border border-border">
                <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                  <span className="h-2 w-2 bg-primary rounded-full"></span>
                  التقنيات المستخدمة
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { name: "React 18", desc: "مكتبة واجهة المستخدم" },
                    { name: "TypeScript", desc: "لغة البرمجة" },
                    { name: "TailwindCSS", desc: "إطار عمل التصميم" },
                    { name: "React Router", desc: "التنقل بين الصفحات" },
                    { name: "Shadcn/ui", desc: "مكتبة المكونات" },
                    { name: "Lucide React", desc: "مكتبة الأيقونات" },
                  ].map((tech, i) => (
                    <div key={i} className="flex items-start gap-2 bg-card p-3 rounded-lg border border-border">
                      <span className="h-2 w-2 bg-primary rounded-full mt-1.5"></span>
                      <div>
                        <p className="font-semibold text-sm">{tech.name}</p>
                        <p className="text-xs text-muted-foreground">{tech.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-muted/30 p-5 rounded-lg border border-border">
                <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                  <span className="h-2 w-2 bg-primary rounded-full"></span>
                  الدعم والمساعدة
                </h3>
                <div className="space-y-3">
                  <p className="text-muted-foreground">
                    للحصول على المساعدة أو الإبلاغ عن مشكلة، يمكنك التواصل معنا:
                  </p>
                  <div className="flex flex-col md:flex-row gap-3">
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={handleContactSupport}
                    >
                      اتصل بالدعم الفني
                      <Phone className="h-4 w-4 mr-2" />
                    </Button>
                  </div>
                </div>
              </section>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    </div>
  );
}
