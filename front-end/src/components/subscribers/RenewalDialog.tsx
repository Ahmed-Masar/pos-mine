import { useState, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { renewSubscription, fetchSubscriptionPrices } from "@/store/slices/subscribersSlice";
import { formatPrice } from "@/utils/subscriptionTypes";
import {
  Dialog,
  DialogContent,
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
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface Discount {
  type: 'amount' | 'percentage';
  value: number;
  reason?: string;
}

interface Subscriber {
  id: string | number;
  name: string;
  phone: string;
  email?: string;
  subscriptionType: string;
  trainingType: string;
  price: number;
  startDate: string;
  endDate: string;
  daysRemaining: number;
  status: string;
  discount?: Discount | null;
}

interface RenewalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscriber: Subscriber | null;
  onSuccess?: () => void;
}

export function RenewalDialog({
  open,
  onOpenChange,
  subscriber,
  onSuccess,
}: RenewalDialogProps) {
  const { toast } = useToast();
  const dispatch = useAppDispatch();
  const { subscriptionPrices, loading } = useAppSelector((state) => state.subscribers);
  const [renewalLoading, setRenewalLoading] = useState(false);

  const [formData, setFormData] = useState({
    subscriptionType: "",
    trainingType: "عادي",
    price: 0,
    startDate: "",
    discountType: "" as 'amount' | 'percentage' | '',
    discountValue: "",
    discountReason: "",
    notes: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fetch prices when dialog opens
  useEffect(() => {
    if (open) {
      dispatch(fetchSubscriptionPrices());
    }
  }, [open, dispatch]);

  // Initialize form data when subscriber changes
  useEffect(() => {
    if (subscriber && open) {
      // Set default start date to today
      const today = new Date().toISOString().split('T')[0];
      
      setFormData({
        subscriptionType: subscriber.subscriptionType || "",
        trainingType: subscriber.trainingType || "عادي",
        price: subscriber.price || 0,
        startDate: today,
        discountType: "",
        discountValue: "",
        discountReason: "",
        notes: "",
      });
    }
  }, [subscriber, open]);

  // Calculate price when subscription type or training type changes
  useEffect(() => {
    if (formData.subscriptionType && subscriptionPrices) {
      const priceData = subscriptionPrices[formData.subscriptionType];
      let basePrice = 0;
      let vipPrice = 0;
      
      if (priceData && typeof priceData === 'object' && 'normal' in priceData) {
        basePrice = priceData.normal || 0;
        vipPrice = priceData.vip || 0;
      } else if (typeof priceData === 'number') {
        basePrice = priceData;
        const vipKey = `${formData.subscriptionType}_VIP`;
        vipPrice = subscriptionPrices[vipKey] && typeof subscriptionPrices[vipKey] === 'number' 
          ? subscriptionPrices[vipKey] as number 
          : 0;
      }
      
      const currentPrice = formData.trainingType === 'VIP' ? vipPrice : basePrice;
      setFormData(prev => ({ ...prev, price: currentPrice }));
    }
  }, [formData.subscriptionType, formData.trainingType, subscriptionPrices]);

  // Calculate end date based on subscription type and start date
  const calculateEndDate = (startDate: string, subscriptionType: string): string => {
    if (!startDate || !subscriptionType) return "";
    
    try {
      const start = new Date(startDate);
      if (isNaN(start.getTime())) return "";
      
      let endDate = new Date(start);
      
      switch (subscriptionType) {
        case 'يومي':
          endDate.setDate(endDate.getDate() + 1);
          break;
        case 'شهري':
          endDate.setMonth(endDate.getMonth() + 1);
          break;
        case '3 أشهر':
          endDate.setMonth(endDate.getMonth() + 3);
          break;
        case '6 أشهر':
          endDate.setMonth(endDate.getMonth() + 6);
          break;
        case 'سنة':
          endDate.setFullYear(endDate.getFullYear() + 1);
          break;
        default:
          return "";
      }
      
      // Format as YYYY-MM-DD
      const year = endDate.getFullYear();
      const month = String(endDate.getMonth() + 1).padStart(2, '0');
      const day = String(endDate.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch {
      return "";
    }
  };

  const endDate = calculateEndDate(formData.startDate, formData.subscriptionType);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const newErrors: Record<string, string> = {};

    // Validate required fields
    if (!formData.subscriptionType) {
      newErrors.subscriptionType = "نوع الاشتراك مطلوب";
    }

    if (!formData.trainingType) {
      newErrors.trainingType = "نوع التدريب مطلوب";
    }

    if (!formData.price || formData.price <= 0) {
      newErrors.price = "السعر يجب أن يكون أكبر من 0";
    }

    if (!formData.startDate) {
      newErrors.startDate = "تاريخ البدء مطلوب";
    }

    // Validate discount
    if (formData.discountType && formData.discountValue) {
      const discountValue = parseFloat(formData.discountValue);
      if (isNaN(discountValue) || discountValue < 0) {
        newErrors.discountValue = "قيمة الخصم يجب أن تكون رقماً أكبر من أو يساوي 0";
      } else if (formData.discountType === 'percentage' && discountValue > 100) {
        newErrors.discountValue = "نسبة الخصم لا يمكن أن تتجاوز 100%";
      } else if (formData.discountType === 'amount' && discountValue > formData.price) {
        newErrors.discountValue = "مبلغ الخصم لا يمكن أن يتجاوز سعر الاشتراك";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast({
        title: "خطأ في البيانات",
        description: "يرجى التحقق من الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }

    if (!subscriber) {
      toast({
        title: "خطأ",
        description: "المشترك غير موجود",
        variant: "destructive",
      });
      return;
    }

    setRenewalLoading(true);
    setErrors({});

    try {
      // Prepare discount object
      let discount: Discount | null = null;
      if (formData.discountType && formData.discountValue && formData.discountValue.trim() !== "") {
        const discountValue = parseFloat(formData.discountValue);
        if (!isNaN(discountValue) && discountValue > 0) {
          discount = {
            type: formData.discountType as 'amount' | 'percentage',
            value: discountValue,
            reason: formData.discountReason.trim() || undefined,
          };
        }
      }

      const renewalData = {
        subscriptionType: formData.subscriptionType,
        trainingType: formData.trainingType,
        price: formData.price,
        discount: discount || null,
        startDate: formData.startDate || undefined,
        notes: formData.notes.trim() || undefined,
      };

      // Ensure ID is a string (MongoDB ObjectId format)
      const subscriberId = typeof subscriber.id === 'string' ? subscriber.id : String(subscriber.id);
      
      const result = await dispatch(renewSubscription({ id: subscriberId, data: renewalData }));

      if (renewSubscription.fulfilled.match(result)) {
        toast({
          title: "تم التجديد بنجاح",
          description: `تم تجديد اشتراك ${subscriber.name} بنجاح`,
        });
        onOpenChange(false);
        if (onSuccess) {
          onSuccess();
        }
      } else {
        toast({
          title: "خطأ في التجديد",
          description: result.payload as string,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "خطأ",
        description: error.message || "حدث خطأ أثناء تجديد الاشتراك",
        variant: "destructive",
      });
    } finally {
      setRenewalLoading(false);
    }
  };

  // Calculate discount amount and final price
  const discountAmount = formData.discountType && formData.discountValue
    ? (() => {
        const discountValue = parseFloat(formData.discountValue);
        if (isNaN(discountValue) || discountValue <= 0) return 0;
        if (formData.discountType === 'amount') {
          return Math.min(discountValue, formData.price);
        } else {
          return Math.floor((formData.price * Math.min(discountValue, 100)) / 100);
        }
      })()
    : 0;

  const finalPrice = formData.price - discountAmount;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] p-0 gap-0 bg-card/95 backdrop-blur-xl border-border">
        <DialogHeader className="p-6 pb-4 border-b border-border">
          <DialogTitle className="text-xl font-bold text-right">
            تجديد اشتراك {subscriber?.name}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {/* Current Subscription Info */}
          {subscriber && (
            <div className="p-4 rounded-lg bg-muted/30 border border-border">
              <h3 className="text-sm font-bold text-right mb-3">الاشتراك الحالي</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">النوع:</span>
                  <span className="mr-2 font-medium">{subscriber.subscriptionType}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">التدريب:</span>
                  <span className="mr-2 font-medium">{subscriber.trainingType}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">السعر:</span>
                  <span className="mr-2 font-medium" dir="ltr">{formatPrice(subscriber.price)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">ينتهي:</span>
                  <span className="mr-2 font-medium">{new Date(subscriber.endDate).toLocaleDateString('ar-IQ')}</span>
                </div>
              </div>
            </div>
          )}

          {/* New Subscription Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-right">تفاصيل الاشتراك الجديد</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-xs text-destructive">* مطلوب</span>
                  <Label className="text-xs text-muted-foreground text-right">نوع الاشتراك</Label>
                </div>
                <Select
                  value={formData.subscriptionType}
                  onValueChange={(value) => {
                    setFormData({ ...formData, subscriptionType: value });
                    if (errors.subscriptionType) {
                      setErrors({ ...errors, subscriptionType: "" });
                    }
                  }}
                >
                  <SelectTrigger className={`h-10 text-sm bg-muted/30 text-right ${errors.subscriptionType ? 'border-destructive' : ''}`} dir="rtl">
                    <SelectValue placeholder="اختر المدة" />
                  </SelectTrigger>
                  <SelectContent>
                    {["يومي", "شهري", "3 أشهر", "6 أشهر", "سنة"].map((type) => {
                      const priceData = subscriptionPrices[type];
                      const isActive = priceData && (
                        (typeof priceData === 'object' && 'isActive' in priceData && priceData.isActive) ||
                        (typeof priceData === 'number' && priceData > 0)
                      );
                      return (
                        <SelectItem key={type} value={type} disabled={!isActive}>
                          {type}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                {errors.subscriptionType && <p className="text-xs text-destructive text-right">{errors.subscriptionType}</p>}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-xs text-destructive">* مطلوب</span>
                  <Label className="text-xs text-muted-foreground text-right">نوع التدريب</Label>
                </div>
                <Select
                  value={formData.trainingType}
                  onValueChange={(value) => {
                    setFormData({ ...formData, trainingType: value });
                    if (errors.trainingType) {
                      setErrors({ ...errors, trainingType: "" });
                    }
                  }}
                >
                  <SelectTrigger className={`h-10 text-sm bg-muted/30 text-right ${errors.trainingType ? 'border-destructive' : ''}`} dir="rtl">
                    <SelectValue placeholder="اختر النوع" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="عادي">تدريب عادي</SelectItem>
                    <SelectItem value="VIP">تدريب خاص VIP</SelectItem>
                  </SelectContent>
                </Select>
                {errors.trainingType && <p className="text-xs text-destructive text-right">{errors.trainingType}</p>}
              </div>
            </div>

            {/* Price Display */}
            {formData.subscriptionType && formData.price > 0 && (
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground text-right">السعر</Label>
                <div className="space-y-2">
                  <div className="h-10 px-3 rounded-md border bg-success/10 border-success/30 flex items-center justify-between text-sm font-bold text-success" dir="ltr">
                    <span className="text-xs text-muted-foreground">السعر الأصلي:</span>
                    <span>{formatPrice(formData.price)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <>
                      <div className="h-10 px-3 rounded-md border bg-warning/10 border-warning/30 flex items-center justify-between text-sm font-bold text-warning" dir="ltr">
                        <span className="text-xs text-muted-foreground">الخصم:</span>
                        <span>-{formatPrice(discountAmount)}</span>
                      </div>
                      <div className="h-10 px-3 rounded-md border bg-primary/10 border-primary/30 flex items-center justify-between text-sm font-bold text-primary" dir="ltr">
                        <span className="text-xs text-muted-foreground">السعر النهائي:</span>
                        <span>{formatPrice(finalPrice)}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Discount Section */}
            <div className="space-y-4 pt-4 border-t border-border">
              <div className="flex items-center justify-end gap-2">
                <span className="text-xs text-muted-foreground">اختياري</span>
                <h3 className="text-sm font-bold text-right">الخصم</h3>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground text-right">نوع الخصم</Label>
                  <Select
                    value={formData.discountType}
                    onValueChange={(value) => {
                      setFormData({ 
                        ...formData, 
                        discountType: value as 'amount' | 'percentage' | '',
                        discountValue: "",
                      });
                    }}
                  >
                    <SelectTrigger className="h-10 text-sm bg-muted/30 text-right" dir="rtl">
                      <SelectValue placeholder="اختر نوع الخصم" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">نسبة مئوية (%)</SelectItem>
                      <SelectItem value="amount">مبلغ ثابت (IQD)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground text-right">
                    قيمة الخصم {formData.discountType === 'percentage' ? '(%)' : '(IQD)'}
                  </Label>
                  <Input
                    type="text"
                    dir="ltr"
                    value={formData.discountValue}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^\d.]/g, '');
                      setFormData({ ...formData, discountValue: value });
                      if (errors.discountValue) {
                        setErrors({ ...errors, discountValue: "" });
                      }
                    }}
                    className={`h-10 text-sm bg-muted/30 text-left ${errors.discountValue ? 'border-destructive' : ''}`}
                    placeholder={formData.discountType === 'percentage' ? '0-100' : '0'}
                    disabled={!formData.discountType}
                  />
                  {errors.discountValue && <p className="text-xs text-destructive text-right">{errors.discountValue}</p>}
                </div>
              </div>

              {formData.discountType && (
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground text-right">سبب الخصم (اختياري)</Label>
                  <Input
                    dir="rtl"
                    value={formData.discountReason}
                    onChange={(e) => setFormData({ ...formData, discountReason: e.target.value })}
                    className="h-10 text-sm bg-muted/30 text-right"
                    placeholder="مثال: خصم تجديد"
                    maxLength={100}
                  />
                </div>
              )}
            </div>

            {/* Start Date */}
            <div className="space-y-2">
              <div className="flex items-center justify-end gap-2">
                <span className="text-xs text-destructive">* مطلوب</span>
                <Label className="text-xs text-muted-foreground text-right">تاريخ البدء</Label>
              </div>
              <Input
                type="date"
                dir="rtl"
                value={formData.startDate}
                onChange={(e) => {
                  setFormData({ ...formData, startDate: e.target.value });
                  if (errors.startDate) {
                    setErrors({ ...errors, startDate: "" });
                  }
                }}
                className={`h-10 text-sm bg-muted/30 text-right ${errors.startDate ? 'border-destructive' : ''}`}
                required
              />
              {errors.startDate && <p className="text-xs text-destructive text-right">{errors.startDate}</p>}
              <p className="text-xs text-muted-foreground text-right">تاريخ بدء الاشتراك الجديد</p>
            </div>

            {/* End Date - Calculated automatically */}
            {formData.startDate && formData.subscriptionType && endDate && (
              <div className="space-y-2">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-xs text-muted-foreground">محسوب تلقائياً</span>
                  <Label className="text-xs text-muted-foreground text-right">تاريخ الانتهاء</Label>
                </div>
                <Input
                  type="date"
                  dir="rtl"
                  value={endDate}
                  readOnly
                  className="h-10 text-sm bg-muted/50 text-right cursor-not-allowed opacity-70"
                />
                <p className="text-xs text-muted-foreground text-right">يتم حساب تاريخ الانتهاء تلقائياً بناءً على نوع الاشتراك وتاريخ البدء</p>
              </div>
            )}

            {/* Notes */}
            <div className="space-y-2">
              <div className="flex items-center justify-end gap-2">
                <span className="text-xs text-muted-foreground">اختياري</span>
                <Label className="text-xs text-muted-foreground text-right">ملاحظات</Label>
              </div>
              <Textarea
                dir="rtl"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="min-h-[80px] text-sm bg-muted/30 resize-none text-right"
                placeholder="ملاحظات إضافية حول التجديد..."
                maxLength={500}
              />
            </div>
          </div>
        </form>

        <DialogFooter className="p-6 pt-4 border-t border-border flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 h-10"
            disabled={renewalLoading}
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            onClick={handleSubmit}
            className="flex-1 h-10 gradient-primary text-white"
            disabled={renewalLoading || loading}
          >
            {renewalLoading ? (
              <>
                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                جاري التجديد...
              </>
            ) : (
              "تجديد الاشتراك"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

