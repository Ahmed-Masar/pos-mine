import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Settings, Save, Dumbbell, Crown, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchSubscriptionPrices, updateSubscriptionPrices } from "@/store/slices/subscribersSlice";
import { formatPrice } from "@/utils/subscriptionTypes";

interface SubscriptionType {
  name: string;
  enabled: boolean;
  regularPrice: number;
  vipPrice: number;
}

export function ServiceSettingsDialog() {
  const { toast } = useToast();
  const dispatch = useAppDispatch();
  const { subscriptionPrices } = useAppSelector((state) => state.subscribers);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Subscription types with their default enabled state
  const subscriptionTypeNames = ["يومي", "شهري", "3 أشهر", "6 أشهر", "سنة"];
  
  // Initialize subscription types from Redux state or defaults
  const [subscriptionTypes, setSubscriptionTypes] = useState<SubscriptionType[]>(() => {
    return subscriptionTypeNames.map(name => {
      const priceData = subscriptionPrices[name];
      if (priceData && typeof priceData === 'object' && 'normal' in priceData) {
        // New structure: { normal, vip, isActive }
        return {
          name,
          enabled: priceData.isActive,
          regularPrice: priceData.normal || 0,
          vipPrice: priceData.vip || 0,
        };
      } else {
        // Old structure: number
        const price = typeof priceData === 'number' ? priceData : 0;
        return {
          name,
          enabled: price > 0,
          regularPrice: price,
          vipPrice: price > 0 ? Math.round(price * 1.4) : 0,
        };
      }
    });
  });

  // Update subscription types when prices change from backend
  useEffect(() => {
    if (open && subscriptionPrices) {
      setSubscriptionTypes(
        subscriptionTypeNames.map(name => {
          const priceData = subscriptionPrices[name];
          if (priceData && typeof priceData === 'object' && 'normal' in priceData) {
            // New structure: { normal, vip, isActive }
            return {
              name,
              enabled: priceData.isActive,
              regularPrice: priceData.normal || 0,
              vipPrice: priceData.vip || 0,
            };
          } else {
            // Old structure: number
            const price = typeof priceData === 'number' ? priceData : 0;
            return {
              name,
              enabled: price > 0,
              regularPrice: price,
              vipPrice: price > 0 ? Math.round(price * 1.4) : 0,
            };
          }
        })
      );
    }
  }, [open, subscriptionPrices]);

  // Fetch prices when dialog opens
  useEffect(() => {
    if (open) {
      dispatch(fetchSubscriptionPrices());
    }
  }, [open, dispatch]);

  const handleToggle = (index: number) => {
    const newTypes = [...subscriptionTypes];
    newTypes[index].enabled = !newTypes[index].enabled;
    setSubscriptionTypes(newTypes);
  };

  const handlePriceChange = (index: number, field: 'regularPrice' | 'vipPrice', value: string) => {
    const newTypes = [...subscriptionTypes];
    newTypes[index][field] = parseInt(value) || 0;
    setSubscriptionTypes(newTypes);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      // Build prices object with new structure: { normal, vip, isActive }
      const prices: Record<string, { normal: number; vip: number; isActive: boolean }> = {};
      subscriptionTypes.forEach(type => {
        prices[type.name] = {
          normal: type.regularPrice || 0,
          vip: type.vipPrice || 0,
          isActive: type.enabled,
        };
      });

      const result = await dispatch(updateSubscriptionPrices(prices));
      
      if (updateSubscriptionPrices.fulfilled.match(result)) {
        toast({
          title: "تم الحفظ",
          description: "تم حفظ إعدادات الخدمة بنجاح",
        });
        setOpen(false);
      } else {
        toast({
          title: "خطأ",
          description: result.payload as string || "فشل حفظ الإعدادات",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "خطأ",
        description: error.message || "فشل حفظ الإعدادات",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-9 text-sm">
          <Settings className="ml-2 h-4 w-4" />
          إعدادات الخدمة
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[85vh] overflow-y-auto gradient-card" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2">
            <Settings className="h-6 w-6 text-primary" />
            إعدادات الخدمة
          </DialogTitle>
          <DialogDescription>
            قم بتحديد أسعار الاشتراكات وإدارة أنواع التدريب المتاحة
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {subscriptionTypes.map((subscription, index) => (
            <div key={subscription.name}>
              <Card className="p-4 space-y-4 gradient-card border-border">
                {/* Header with toggle */}
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className={`p-2 rounded-lg transition-colors ${
                      subscription.enabled 
                        ? "bg-primary/10 text-primary" 
                        : "bg-muted text-muted-foreground"
                    }`}>
                      <Calendar className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold">{subscription.name}</h3>
                      <p className="text-xs text-muted-foreground">
                        {subscription.enabled ? "متاح للمشتركين" : "غير متاح حالياً"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-muted/50 border border-border transition-colors hover:bg-muted/70">
                    <div className="flex flex-col items-end gap-1">
                      <Label 
                        htmlFor={`toggle-${index}`} 
                        className={`text-sm font-semibold cursor-pointer transition-colors select-none ${
                          subscription.enabled 
                            ? "text-success" 
                            : "text-muted-foreground"
                        }`}
                      >
                        {subscription.enabled ? "مفعّل" : "معطّل"}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {subscription.enabled ? "متاح للمشتركين" : "غير متاح حالياً"}
                      </p>
                    </div>
                    <Switch
                      id={`toggle-${index}`}
                      checked={subscription.enabled}
                      onCheckedChange={() => handleToggle(index)}
                      dir="rtl"
                      className="data-[state=checked]:bg-success data-[state=unchecked]:bg-muted-foreground/30"
                    />
                  </div>
                </div>

                {/* Price inputs */}
                {subscription.enabled && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {/* Regular training price */}
                    <div className="space-y-2">
                      <Label htmlFor={`regular-${index}`} className="flex items-center gap-2 text-sm font-medium">
                        <Dumbbell className="h-4 w-4 text-blue-400" />
                        تدريب عادي
                      </Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id={`regular-${index}`}
                          type="text"
                          value={subscription.regularPrice > 0 ? formatPrice(subscription.regularPrice, false) : ''}
                          onChange={(e) => {
                            // Remove commas and non-numeric characters
                            const numericValue = e.target.value.replace(/[^\d]/g, '');
                            // If empty, allow empty string (don't force 0)
                            if (numericValue === '') {
                              const newTypes = [...subscriptionTypes];
                              newTypes[index].regularPrice = 0;
                              setSubscriptionTypes(newTypes);
                            } else {
                              handlePriceChange(index, 'regularPrice', numericValue);
                            }
                          }}
                          onBlur={(e) => {
                            // If empty on blur, ensure it's 0 (but don't display it)
                            const numericValue = e.target.value.replace(/[^\d]/g, '');
                            if (numericValue === '') {
                              const newTypes = [...subscriptionTypes];
                              newTypes[index].regularPrice = 0;
                              setSubscriptionTypes(newTypes);
                            }
                          }}
                          className="flex-1"
                          dir="ltr"
                          placeholder="أدخل السعر"
                        />
                        <span className="text-sm text-muted-foreground whitespace-nowrap">
                          IQD
                        </span>
                      </div>
                      {subscription.regularPrice > 0 && (
                        <p className="text-xs text-muted-foreground text-right">
                          {formatPrice(subscription.regularPrice)}
                        </p>
                      )}
                    </div>

                    {/* VIP training price */}
                    <div className="space-y-2">
                      <Label htmlFor={`vip-${index}`} className="flex items-center gap-2 text-sm font-medium">
                        <Crown className="h-4 w-4 text-purple-400" />
                        تدريب VIP
                      </Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id={`vip-${index}`}
                          type="text"
                          value={subscription.vipPrice > 0 ? formatPrice(subscription.vipPrice, false) : ''}
                          onChange={(e) => {
                            // Remove commas and non-numeric characters
                            const numericValue = e.target.value.replace(/[^\d]/g, '');
                            // If empty, allow empty string (don't force 0)
                            if (numericValue === '') {
                              const newTypes = [...subscriptionTypes];
                              newTypes[index].vipPrice = 0;
                              setSubscriptionTypes(newTypes);
                            } else {
                              handlePriceChange(index, 'vipPrice', numericValue);
                            }
                          }}
                          onBlur={(e) => {
                            // If empty on blur, ensure it's 0 (but don't display it)
                            const numericValue = e.target.value.replace(/[^\d]/g, '');
                            if (numericValue === '') {
                              const newTypes = [...subscriptionTypes];
                              newTypes[index].vipPrice = 0;
                              setSubscriptionTypes(newTypes);
                            }
                          }}
                          className="flex-1"
                          dir="ltr"
                          placeholder="أدخل السعر"
                        />
                        <span className="text-sm text-muted-foreground whitespace-nowrap">
                          IQD
                        </span>
                      </div>
                      {subscription.vipPrice > 0 && (
                        <p className="text-xs text-muted-foreground text-right">
                          {formatPrice(subscription.vipPrice)}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </Card>

              {/* Separator after every 3 items, but not after the last one */}
              {(index + 1) % 3 === 0 && index !== subscriptionTypes.length - 1 && (
                <Separator className="my-4" />
              )}
            </div>
          ))}
        </div>

        <Separator className="my-4" />

        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => setOpen(false)}>
            إلغاء
          </Button>
          <Button 
            onClick={handleSave} 
            className="gradient-primary text-white shadow-glow"
            disabled={loading}
          >
            <Save className="ml-2 h-4 w-4" />
            {loading ? "جاري الحفظ..." : "حفظ الإعدادات"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
