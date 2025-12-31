import { useState, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchSubscriptionPrices } from "@/store/slices/subscribersSlice";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
  DrawerClose,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { X } from "lucide-react";

interface Subscriber {
  id?: number;
  name?: string;
  phone?: string;
  email?: string;
  subscriptionType?: string;
  trainingType?: string;
  status?: string;
  avatar?: string;
  startDate?: string;
  endDate?: string;
  daysRemaining?: number;
}

interface SubscriberDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscriber?: Subscriber | null;
  onSave?: (data: any) => void;
}

export function SubscriberDrawer({
  open,
  onOpenChange,
  subscriber,
  onSave,
}: SubscriberDrawerProps) {
  const { toast } = useToast();
  const dispatch = useAppDispatch();
  const { subscriptionPrices } = useAppSelector((state) => state.subscribers);
  const [agreedToPolicy, setAgreedToPolicy] = useState(false);
  
  // Fetch prices from backend when drawer opens
  useEffect(() => {
    if (open) {
      dispatch(fetchSubscriptionPrices());
    }
  }, [open, dispatch]);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    subscriptionType: "",
    trainingType: "",
    status: "نشط",
    startDate: "",
    endDate: "",
  });

  // Helper function to convert ISO date string to YYYY-MM-DD format for input type="date"
  const formatDateForInput = (dateString: string | undefined): string => {
    if (!dateString) return "";
    
    try {
      // If already in YYYY-MM-DD format, return as is
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return dateString;
      }
      
      // Parse ISO date string and convert to YYYY-MM-DD
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return "";
      }
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      
      return `${year}-${month}-${day}`;
    } catch (error) {
      return "";
    }
  };

  useEffect(() => {
    if (subscriber) {
      const [firstName = "", lastName = ""] = (subscriber.name || "").split(" ");
      setFormData({
        firstName,
        lastName,
        phone: subscriber.phone || "",
        email: subscriber.email || "",
        subscriptionType: subscriber.subscriptionType || "",
        trainingType: subscriber.trainingType || "",
        status: subscriber.status || "نشط",
        startDate: formatDateForInput(subscriber.startDate),
        endDate: formatDateForInput(subscriber.endDate),
      });
      setAgreedToPolicy(false);
    } else {
      setFormData({
        firstName: "",
        lastName: "",
        phone: "",
        email: "",
        subscriptionType: "",
        trainingType: "",
        status: "نشط",
        startDate: "",
        endDate: "",
      });
      setAgreedToPolicy(false);
    }
  }, [subscriber, open]);

  // Calculate end date automatically based on subscription type and start date
  useEffect(() => {
    // Only calculate if both subscription type and start date are provided
    if (formData.subscriptionType && formData.startDate) {
      const startDate = new Date(formData.startDate);
      if (isNaN(startDate.getTime())) return;

      let endDate = new Date(startDate);
      
      // Calculate end date based on subscription type
      switch (formData.subscriptionType) {
        case 'يومي':
          // Daily: add 1 day
          endDate.setDate(endDate.getDate() + 1);
          break;
        case 'شهري':
          // Monthly: add 1 month
          endDate.setMonth(endDate.getMonth() + 1);
          break;
        case '3 أشهر':
          // 3 months: add 3 months
          endDate.setMonth(endDate.getMonth() + 3);
          break;
        case '6 أشهر':
          // 6 months: add 6 months
          endDate.setMonth(endDate.getMonth() + 6);
          break;
        case 'سنة':
          // Yearly: add 1 year
          endDate.setFullYear(endDate.getFullYear() + 1);
          break;
        default:
          return;
      }

      // Format date as YYYY-MM-DD for input type="date"
      const year = endDate.getFullYear();
      const month = String(endDate.getMonth() + 1).padStart(2, '0');
      const day = String(endDate.getDate()).padStart(2, '0');
      const formattedEndDate = `${year}-${month}-${day}`;

      // Always update end date when subscription type or start date changes
      // This ensures the end date is always calculated correctly
      setFormData(prev => ({ ...prev, endDate: formattedEndDate }));
    }
  }, [formData.subscriptionType, formData.startDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!subscriber && !agreedToPolicy) {
      toast({
        title: "خطأ",
        description: "يجب الموافقة على سياسة الخصوصية",
        variant: "destructive",
      });
      return;
    }

    const fullName = `${formData.firstName} ${formData.lastName}`.trim();
    
    if (onSave) {
      onSave({ ...formData, name: fullName });
    }

    toast({
      title: subscriber ? "تم التحديث بنجاح" : "تم الإضافة بنجاح",
      description: subscriber
        ? "تم تحديث بيانات المشترك"
        : "تم إضافة المشترك الجديد إلى النظام",
    });
    
    onOpenChange(false);
  };

  const getInitials = (name?: string) => {
    if (!name) return "مش";
    const parts = name.split(" ");
    return parts.slice(0, 2).map(p => p[0]).join("");
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[90vh] px-4">
        <DrawerHeader className="relative">
          <div className="flex items-center gap-4 mb-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={subscriber?.avatar} />
              <AvatarFallback className="text-lg font-bold bg-primary/10 text-primary">
                {getInitials(subscriber?.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <DrawerTitle className="text-right">
                {subscriber ? "تفاصيل المشترك" : "إضافة مشترك جديد"}
              </DrawerTitle>
              <DrawerDescription className="text-right">
                {subscriber ? "عرض وتعديل معلومات المشترك" : "املأ جميع الحقول لإضافة مشترك جديد"}
              </DrawerDescription>
            </div>
          </div>
          <DrawerClose className="absolute left-4 top-4">
            <X className="h-4 w-4" />
          </DrawerClose>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto px-4 pb-4">
          {/* المعلومات الأساسية */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold">المعلومات الأساسية</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="firstName" className="text-xs">الاسم الأول</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  required
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName" className="text-xs">اللقب</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  required
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-xs">رقم الهاتف</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs">البريد الإلكتروني</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="h-9 text-sm"
                />
              </div>
            </div>
          </div>

          {/* معلومات الاشتراك */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold">معلومات الاشتراك</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">نوع الاشتراك</Label>
                <Select
                  value={formData.subscriptionType}
                  onValueChange={(value) => setFormData({ ...formData, subscriptionType: value })}
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="اختر المدة" />
                  </SelectTrigger>
                  <SelectContent>
                    {(() => {
                      // Get enabled subscription types from prices
                      const enabledTypes = ["يومي", "شهري", "3 أشهر", "6 أشهر", "سنة"].filter(type => {
                        const priceData = subscriptionPrices[type];
                        if (priceData && typeof priceData === 'object' && 'isActive' in priceData) {
                          // New structure: { normal, vip, isActive }
                          return priceData.isActive;
                        } else {
                          // Old structure: number
                          return typeof priceData === 'number' && priceData > 0;
                        }
                      });
                      
                      return enabledTypes.length > 0 ? (
                        enabledTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="" disabled>
                          لا توجد أنواع اشتراك متاحة
                        </SelectItem>
                      );
                    })()}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">نوع التدريب</Label>
                <Select
                  value={formData.trainingType}
                  onValueChange={(value) => setFormData({ ...formData, trainingType: value })}
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="اختر النوع" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="عادي">تدريب عادي</SelectItem>
                    <SelectItem value="VIP">تدريب خاص VIP</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="startDate" className="text-xs">تاريخ البدء</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-xs text-muted-foreground">محسوب تلقائياً</span>
                  <Label htmlFor="endDate" className="text-xs">تاريخ الانتهاء</Label>
                </div>
                <Input
                  id="endDate"
                  type="date"
                  value={formData.endDate}
                  readOnly
                  className="h-9 text-sm bg-muted/50 cursor-not-allowed opacity-70"
                />
                <p className="text-xs text-muted-foreground text-right">يتم حساب تاريخ الانتهاء تلقائياً بناءً على نوع الاشتراك وتاريخ البدء</p>
              </div>
              {subscriber && subscriber.daysRemaining !== undefined && (
                <div className="space-y-1.5 col-span-2">
                  <Label className="text-xs">الأيام المتبقية</Label>
                  <div className={`h-9 px-3 rounded-md border bg-muted/50 flex items-center text-sm font-medium ${
                    subscriber.daysRemaining < 0 ? "text-destructive" : "text-foreground"
                  }`}>
                    {subscriber.daysRemaining} يوم
                  </div>
                </div>
              )}
              <div className="space-y-1.5 col-span-2">
                <Label className="text-xs">الحالة</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="نشط">نشط</SelectItem>
                    <SelectItem value="منتهي">منتهي</SelectItem>
                    <SelectItem value="قيد المراجعة">قيد المراجعة</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {!subscriber && (
            <div className="flex items-start space-x-2 space-x-reverse pt-2">
              <Checkbox
                id="policy"
                checked={agreedToPolicy}
                onCheckedChange={(checked) => setAgreedToPolicy(checked as boolean)}
              />
              <Label htmlFor="policy" className="text-xs font-normal cursor-pointer">
                أوافق على سياسة الخصوصية وشروط الاستخدام
              </Label>
            </div>
          )}
        </form>

        <DrawerFooter className="flex-row gap-2 pt-4">
          <Button type="submit" onClick={handleSubmit} className="flex-1 h-10">
            {subscriber ? "حفظ التغييرات" : "إضافة المشترك"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 h-10"
          >
            إلغاء
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
