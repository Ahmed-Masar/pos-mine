'use client';

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Bell, Search, Sun, Moon, LayoutDashboard, Users, ShoppingCart, Package, Loader2, AlertCircle, CheckCircle2, Calendar, DollarSign, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "next-themes";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  Command,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { storage, STORAGE_KEYS } from "@/lib/storage";
import { useDebounce } from "@/hooks/use-debounce";
import { useToast } from "@/hooks/use-toast";


export function DashboardHeader() {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{
    subscribers?: any[];
    inventory?: any[];
  }>({});
  const [isSearching, setIsSearching] = useState(false);
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const loginState = storage.get(STORAGE_KEYS.LOGIN_STATE, "current");
  const userRole = loginState?.user?.role || "admin";
  const debouncedSearch = useDebounce(searchQuery, 300);
  
  // Notifications state
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Removed filteredSearchItems - not needed for ceramic shop

  // Global search effect - search in local storage
  useEffect(() => {
    if (debouncedSearch && debouncedSearch.length >= 2) {
      setIsSearching(true);
      
      // Search in local storage
      const searchLower = debouncedSearch.toLowerCase();
      const results: typeof searchResults = {
        subscribers: [],
        inventory: [],
      };

      // Search products (as inventory)
      const products = storage.getAll(STORAGE_KEYS.PRODUCTS);
      results.inventory = products
        .filter((p: any) => 
          (p.nameAr?.toLowerCase().includes(searchLower) ||
           p.nameEn?.toLowerCase().includes(searchLower) ||
           p.code?.toLowerCase().includes(searchLower) ||
           p.barcode?.toLowerCase().includes(searchLower))
        )
        .slice(0, 5);

      // Search customers
      const customers = storage.getAll(STORAGE_KEYS.CUSTOMERS);
      results.subscribers = customers
        .filter((c: any) =>
          (c.name?.toLowerCase().includes(searchLower) ||
           c.phone?.includes(searchLower) ||
           c.email?.toLowerCase().includes(searchLower))
        )
        .slice(0, 5);

      setSearchResults(results);
      setIsSearching(false);
    } else {
      setSearchResults({});
      setIsSearching(false);
    }
  }, [debouncedSearch]);

  const handleSelect = (url: string) => {
    router.push(url);
    setOpen(false);
    setSearchQuery("");
    setSearchResults({});
  };

  const handleSelectResult = (type: string, id: string) => {
    setOpen(false);
    setSearchQuery("");
    setSearchResults({});
    
    switch (type) {
      case "customer":
        router.push(`/customers?highlight=${id}`);
        break;
      case "product":
        router.push(`/products?highlight=${id}`);
        break;
      default:
        break;
    }
  };

  const hasResults = useMemo(() => {
    return (
      (searchResults.subscribers && searchResults.subscribers.length > 0) ||
      (searchResults.employees && searchResults.employees.length > 0) ||
      (searchResults.inventory && searchResults.inventory.length > 0) ||
      (searchResults.branches && searchResults.branches.length > 0)
    );
  }, [searchResults]);

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    try {
      storage.delete(STORAGE_KEYS.LOGIN_STATE, "current");
      toast({
        title: "تم تسجيل الخروج",
        description: "تم تسجيل الخروج بنجاح",
      });
      router.push("/login");
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Fetch notifications from storage
  useEffect(() => {
    // Check for low stock alerts
    const products = storage.getAll(STORAGE_KEYS.PRODUCTS);
    const lowStockProducts = products.filter((p: any) => 
      p.stock !== undefined && p.minStockLevel !== undefined && p.stock < p.minStockLevel
    );

    const alerts: any[] = [];
    if (lowStockProducts.length > 0) {
      alerts.push({
        id: 'low_stock',
        title: 'تحذير: مخزون منخفض',
        message: `يوجد ${lowStockProducts.length} منتج بمخزون منخفض`,
        type: 'inventory',
        color: 'destructive',
        iconName: 'package',
        date: new Date().toLocaleDateString('ar'),
      });
    }

    setNotifications(alerts);
    setUnreadCount(alerts.length);
  }, []);

  // Handle open notifications dialog
  const handleOpenNotifications = async () => {
    setIsNotificationsOpen(true);
    setLoadingNotifications(true);
    try {
      // Get alerts from storage
      const products = storage.getAll(STORAGE_KEYS.PRODUCTS);
      const lowStockProducts = products.filter((p: any) => 
        p.stock !== undefined && p.minStockLevel !== undefined && p.stock < p.minStockLevel
      );

      const alerts: any[] = [];
      if (lowStockProducts.length > 0) {
        alerts.push({
          id: 'low_stock',
          title: 'تحذير: مخزون منخفض',
          message: `يوجد ${lowStockProducts.length} منتج بمخزون منخفض`,
          type: 'inventory',
          color: 'destructive',
          iconName: 'package',
          date: new Date().toLocaleDateString('ar'),
        });
      }

      setNotifications(alerts);
      setUnreadCount(0); // Mark as read when opened
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  // Handle notification click - navigate to relevant page
  const handleNotificationClick = (alert: any) => {
    if (!alert.type) return;
    
    switch (alert.type) {
      case 'subscription_expiring':
      case 'subscription':
        router.push('/subscribers');
        break;
      case 'low_stock':
      case 'inventory':
        router.push('/warehouse');
        break;
      case 'overdue_invoices':
      case 'invoices':
      case 'financial':
        router.push('/reports');
        break;
      default:
        // If alert has a link property, use it
        if (alert.link) {
          router.push(alert.link);
        }
        break;
    }
  };

  return (
    <>
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center justify-between h-16 px-4 md:px-6">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              لوحة التحكم
            </h1>
            <Button
              variant="outline"
              className="h-9 w-full justify-start text-sm text-muted-foreground md:w-64"
              onClick={() => setOpen(true)}
            >
              <Search className="mr-2 h-4 w-4" />
              <span className="hidden md:inline-flex">بحث...</span>
            </Button>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </Button>

            <Button 
              variant="ghost" 
              size="icon" 
              className="relative"
              onClick={handleOpenNotifications}
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 h-5 w-5 bg-destructive rounded-full flex items-center justify-center text-xs text-white font-bold">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar>
                    <AvatarFallback className="bg-primary/10 text-primary">
                      م
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
             
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  disabled={isLoggingOut}
                  onSelect={(event) => {
                    event.preventDefault();
                    void handleLogout();
                  }}
                >
                  {isLoggingOut ? "جاري تسجيل الخروج..." : "تسجيل الخروج"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <CommandDialog 
        open={open} 
        shouldFilter={false}
        onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) {
            setSearchQuery("");
            setSearchResults({});
          }
        }}
      >
        <CommandInput 
          placeholder="اكتب للبحث في المنتجات والعملاء..." 
          dir="rtl" 
          className="text-right"
          onValueChange={(value) => {
            setSearchQuery(value);
          }}
        />
        <CommandList dir="rtl">
          {isSearching && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="mr-2 text-sm text-muted-foreground">جاري البحث...</span>
            </div>
          )}
          
          {!isSearching && debouncedSearch && debouncedSearch.length >= 2 && !hasResults && (
            <CommandEmpty>لا توجد نتائج.</CommandEmpty>
          )}

          {!isSearching && (!debouncedSearch || debouncedSearch.length < 2) && (
            <>
              <CommandGroup heading="صفحات">
                <CommandItem
                  onSelect={() => handleSelect("/dashboard")}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <LayoutDashboard className="h-4 w-4 ml-2" />
                  <span className="flex-1 text-right">لوحة التحكم</span>
                </CommandItem>
                <CommandItem
                  onSelect={() => handleSelect("/pos")}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <ShoppingCart className="h-4 w-4 ml-2" />
                  <span className="flex-1 text-right">نقطة البيع</span>
                </CommandItem>
                <CommandItem
                  onSelect={() => handleSelect("/products")}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Package className="h-4 w-4 ml-2" />
                  <span className="flex-1 text-right">المنتجات</span>
                </CommandItem>
                <CommandItem
                  onSelect={() => handleSelect("/customers")}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Users className="h-4 w-4 ml-2" />
                  <span className="flex-1 text-right">العملاء</span>
                </CommandItem>
              </CommandGroup>
            </>
          )}

          {!isSearching && debouncedSearch && debouncedSearch.length >= 2 && hasResults && (
            <>
              {searchResults.subscribers && searchResults.subscribers.length > 0 && (
                <CommandGroup heading="العملاء">
                  {searchResults.subscribers.map((customer) => (
                    <CommandItem
                      key={customer.id}
                      onSelect={() => handleSelectResult("customer", customer.id)}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Users className="h-4 w-4 ml-2 text-primary" />
                      <span className="flex-1 text-right">{customer.name}</span>
                      <span className="text-xs text-muted-foreground">{customer.phone}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {searchResults.inventory && searchResults.inventory.length > 0 && (
                <CommandGroup heading="المنتجات">
                  {searchResults.inventory.map((product) => (
                    <CommandItem
                      key={product.id}
                      onSelect={() => handleSelectResult("product", product.id)}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Package className="h-4 w-4 ml-2 text-accent" />
                      <span className="flex-1 text-right">{product.nameAr || product.nameEn}</span>
                      <span className="text-xs text-muted-foreground">{product.category || product.code}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </>
          )}
        </CommandList>
      </CommandDialog>

      {/* Notifications Dialog */}
      <Dialog open={isNotificationsOpen} onOpenChange={setIsNotificationsOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-destructive" />
              الإشعارات والتنبيهات
            </DialogTitle>
            <DialogDescription>
              عرض جميع الإشعارات والتنبيهات في النظام
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-4">
            {loadingNotifications ? (
              <div className="flex items-center justify-center py-8">
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">جاري تحميل الإشعارات...</p>
                </div>
              </div>
            ) : notifications.length > 0 ? (
              notifications.map((alert: any) => {
                const IconComponent = alert.iconName === 'alert-circle' ? AlertCircle :
                                     alert.iconName === 'package' ? Package :
                                     alert.iconName === 'dollar-sign' ? DollarSign :
                                     alert.iconName === 'users' ? Users :
                                     alert.iconName === 'clock' ? Clock : AlertCircle;
                const bgColor = alert.color === 'destructive' ? 'bg-destructive/10' :
                               alert.color === 'warning' ? 'bg-warning/10' :
                               alert.color === 'success' ? 'bg-success/10' :
                               'bg-destructive/10';
                const borderColor = alert.color === 'destructive' ? 'border-destructive/30' :
                                   alert.color === 'warning' ? 'border-warning/30' :
                                   alert.color === 'success' ? 'border-success/30' :
                                   'border-destructive/30';
                const textColor = alert.color === 'destructive' ? 'text-destructive' :
                                 alert.color === 'warning' ? 'text-warning' :
                                 alert.color === 'success' ? 'text-success' :
                                 'text-destructive';
                
                return (
                  <div 
                    key={alert.id} 
                    className={`p-4 ${bgColor} rounded-lg border ${borderColor} hover:shadow-md transition-all cursor-pointer`}
                    onClick={() => {
                      handleNotificationClick(alert);
                      setIsNotificationsOpen(false);
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <IconComponent className={`h-5 w-5 ${textColor} mt-0.5 flex-shrink-0`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-semibold text-sm">{alert.title}</h3>
                          {alert.date && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1 flex-shrink-0">
                              <Calendar className="h-3 w-3" />
                              {alert.date}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">{alert.message}</p>
                        {alert.type && (
                          <Badge variant="outline" className="text-xs">
                            {alert.type}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-12 w-12 text-success mb-3 opacity-50" />
                <p className="text-sm text-muted-foreground">لا توجد إشعارات حالياً</p>
                <p className="text-xs text-muted-foreground mt-1">جميع الإشعارات محدثة</p>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setIsNotificationsOpen(false)}>
              إغلاق
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
