import { useState, useEffect, useMemo, useRef } from "react";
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
  TableFooter,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, UserPlus, Edit, Trash2, TrendingUp, TrendingDown, Users, UserCheck, Bell, ArrowUpDown, MessageCircle, CheckCircle, XCircle, Clock, Calendar, Dumbbell, Crown, Send, Settings2, Printer, FileText, AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import { SubscriberDialog } from "@/components/subscribers/SubscriberDialog";

// Component to handle authenticated image loading for subscribers table
function SubscriberAvatarImage({ src, alt }: { src: string; alt: string }) {
  const [imageSrc, setImageSrc] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const previousBlobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    // Cleanup previous blob URL if exists
    if (previousBlobUrlRef.current) {
      URL.revokeObjectURL(previousBlobUrlRef.current);
      previousBlobUrlRef.current = null;
    }

    if (!src) {
      setLoading(false);
      setImageSrc(undefined);
      setError(false);
      return;
    }

    // Get the full backend URL
    const backendUrl = api.getImageUrl(src);
    
    // If it's a backend endpoint (/api/upload/...), fetch with Authorization header
    if (backendUrl && backendUrl.includes('/api/upload/')) {
      // Set a placeholder to prevent AvatarFallback from showing
      setImageSrc('data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="1" height="1"%3E%3C/svg%3E');
      setLoading(true);
      setError(false);
      
      const loadImageWithAuth = async () => {
        try {
          const token = localStorage.getItem('token');
          
          const response = await fetch(backendUrl, {
            headers: token ? {
              'Authorization': `Bearer ${token}`
            } : {}
          });

          if (response.ok) {
            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);
            previousBlobUrlRef.current = blobUrl; // Track for cleanup
            setImageSrc(blobUrl);
            setError(false);
          } else {
            console.error('Failed to load subscriber image:', response.status, response.statusText);
            setError(true);
            setImageSrc(undefined);
          }
        } catch (err) {
          console.error('Error loading subscriber image:', err);
          setError(true);
          setImageSrc(undefined);
        } finally {
          setLoading(false);
        }
      };

      loadImageWithAuth();
    } else {
      // For non-backend URLs, use directly
      setImageSrc(backendUrl || src);
      setLoading(false);
      setError(false);
    }

    // Cleanup on unmount
    return () => {
      if (previousBlobUrlRef.current) {
        URL.revokeObjectURL(previousBlobUrlRef.current);
        previousBlobUrlRef.current = null;
      }
    };
  }, [src]);

  // Always return AvatarImage to prevent AvatarFallback from showing
  if (loading || error || !imageSrc) {
    // Return a transparent placeholder to prevent AvatarFallback from showing
    return (
      <AvatarImage 
        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C/svg%3E" 
        alt={alt}
        className="h-full w-full object-cover opacity-0"
      />
    );
  }

  return (
    <AvatarImage 
      src={imageSrc} 
      alt={alt}
      className="h-full w-full object-cover"
      onError={(e) => {
        console.error('Failed to load image:', imageSrc);
        setError(true);
      }}
    />
  );
}
import { ServiceSettingsDialog } from "@/components/subscribers/ServiceSettingsDialog";
import { RenewalDialog } from "@/components/subscribers/RenewalDialog";
import { StatsCard } from "@/components/dashboard/StatsCard";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchSubscribers,
  createSubscriber,
  updateSubscriber,
  deleteSubscriber,
  updateSubscriberStatus,
  sendSubscriberNotification,
  fetchSubscriptionPrices,
} from "@/store/slices/subscribersSlice";
import { formatPrice } from "@/utils/subscriptionTypes";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

interface Subscriber {
  id: string;
  name: string;
  phone: string;
  email: string;
  subscriptionType: string;
  trainingType: string;
  price: number;
  startDate: string;
  endDate: string;
  daysRemaining: number;
  status: string;
  avatar?: string;
  notes?: string;
  finalPrice?: number;
  discountInfo?: {
    hasDiscount: boolean;
    type: string | null;
    value: number | null;
    amount: number;
    reason: string | null;
  };
}

export default function Subscribers() {
  const dispatch = useAppDispatch();
  const { subscribers, stats, pagination, loading, error, subscriptionPrices } = useAppSelector(
    (state) => state.subscribers
  );
  const { toast } = useToast();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [page, setPage] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedSubscriber, setSelectedSubscriber] = useState<Subscriber | null>(null);
  const [notificationDialogOpen, setNotificationDialogOpen] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [subscriberToDelete, setSubscriberToDelete] = useState<{ id: string; name: string } | null>(null);
  const [renewalDialogOpen, setRenewalDialogOpen] = useState(false);
  const [subscriberToRenew, setSubscriberToRenew] = useState<Subscriber | null>(null);

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    id: true,
    name: true,
    phone: true,
    subscriptionType: true,
    price: true,
    trainingType: true,
    months: true,
    daysRemaining: true,
    status: true,
    actions: true,
  });

  // Fetch subscribers on mount and when filters change
  useEffect(() => {
    const statusMap: Record<string, string> = {
      "all": "",
      "active": "نشط",
      "expired": "منتهي",
      "pending": "قيد المراجعة",
    };
    
    dispatch(
      fetchSubscribers({
        page,
        limit: 20,
        search: searchTerm || undefined,
        status: statusFilter !== "all" ? statusMap[statusFilter] || statusFilter : undefined,
        sortBy: sortBy === "name" ? "createdAt" : sortBy,
        sortOrder: sortBy.includes("desc") ? "desc" : "asc",
      })
    );
  }, [dispatch, page, searchTerm, statusFilter, sortBy]);

  // Fetch subscription prices on mount
  useEffect(() => {
    dispatch(fetchSubscriptionPrices());
  }, [dispatch]);

  // Show error toast
  useEffect(() => {
    if (error) {
      toast({
        title: "خطأ",
        description: error,
        variant: "destructive",
      });
    }
  }, [error, toast]);

  // Stats cards data
  const statsCards = useMemo(() => [
    {
      title: "إجمالي المشتركين",
      value: stats.total.toString(),
      icon: Users,
      trend: 12,
      description: "مقارنة بالشهر السابق",
      colorClass: "from-primary to-primary/80",
    },
    {
      title: "المشتركين النشطين",
      value: stats.active.toString(),
      icon: UserCheck,
      trend: 8,
      description: "اشتراكات فعالة",
      colorClass: "from-success to-success/80",
    },
    {
      title: "الاشتراكات المنتهية",
      value: stats.expired.toString(),
      icon: TrendingDown,
      trend: -5,
      description: "تحتاج للتجديد",
      colorClass: "from-destructive to-destructive/80",
    },
    {
      title: "قيد المراجعة",
      value: stats.pending.toString(),
      icon: TrendingUp,
      trend: 3,
      description: "في انتظار الموافقة",
      colorClass: "from-warning to-warning/80",
    },
    {
      title: "تنبيهات الانتهاء",
      value: stats.expiringSoon.toString(),
      icon: Bell,
      trend: 0,
      description: "سينتهي خلال 7 أيام",
      colorClass: "from-orange-500 to-orange-600",
    },
    {
      title: "الأرشيف",
      value: subscribers.filter(s => s.status === "منتهي" && (s.daysRemaining || 0) < -30).length.toString(),
      icon: TrendingDown,
      trend: 0,
      description: "منتهي منذ أكثر من شهر",
      colorClass: "from-gray-500 to-gray-600",
    },
  ], [stats, subscribers]);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { icon: any; className: string; label: string }> = {
      "نشط": { icon: CheckCircle, className: "bg-success/20 text-success border-success/30", label: "نشط" },
      "منتهي": { icon: XCircle, className: "bg-destructive/20 text-destructive border-destructive/30", label: "منتهي" },
      "قيد المراجعة": { icon: Clock, className: "bg-warning/20 text-warning border-warning/30", label: "قيد المراجعة" },
    };
    return variants[status] || variants["نشط"];
  };

  const getSubscriptionTypeBadge = (type: string) => {
    const variants: Record<string, { icon: any; className: string }> = {
      "يومي": { icon: Calendar, className: "bg-green-500/20 text-green-400 border-green-500/30" },
      "شهري": { icon: Calendar, className: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
      "3 أشهر": { icon: Calendar, className: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30" },
      "6 أشهر": { icon: Calendar, className: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30" },
      "سنة": { icon: Calendar, className: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
    };
    return variants[type] || variants["شهري"];
  };

  const getTrainingBadge = (type: string) => {
    return type === "VIP"
      ? { icon: Crown, className: "bg-purple-500/20 text-purple-400 border-purple-500/30" }
      : { icon: Dumbbell, className: "bg-blue-500/20 text-blue-400 border-blue-500/30" };
  };

  // Calculate number of months from subscription type or dates
  const calculateMonths = (subscriber: Subscriber): number => {
    // First, try to get months from subscription type
    const subscriptionType = subscriber.subscriptionType;
    
    // Map subscription types to months
    const typeToMonths: Record<string, number> = {
      'يومي': 0, // Daily is less than a month, show as 0 or calculate from dates
      'شهري': 1,
      '3 أشهر': 3,
      '6 أشهر': 6,
      'سنة': 12,
    };
    
    // If we have a direct mapping, use it
    if (typeToMonths[subscriptionType] !== undefined) {
      // For daily subscriptions, calculate from dates
      if (subscriptionType === 'يومي' && subscriber.startDate && subscriber.endDate) {
        const start = new Date(subscriber.startDate);
        const end = new Date(subscriber.endDate);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        // Convert days to approximate months (divide by 30)
        return Math.round((diffDays / 30) * 10) / 10; // Round to 1 decimal place
      }
      return typeToMonths[subscriptionType];
    }
    
    // If no direct mapping, calculate from dates
    if (subscriber.startDate && subscriber.endDate) {
      const start = new Date(subscriber.startDate);
      const end = new Date(subscriber.endDate);
      
      // Calculate months difference
      const yearDiff = end.getFullYear() - start.getFullYear();
      const monthDiff = end.getMonth() - start.getMonth();
      const dayDiff = end.getDate() - start.getDate();
      
      let totalMonths = yearDiff * 12 + monthDiff;
      
      // If day difference is significant (more than 15 days), add 0.5 months
      if (dayDiff > 15) {
        totalMonths += 0.5;
      } else if (dayDiff < -15) {
        totalMonths -= 0.5;
      }
      
      return Math.max(0, Math.round(totalMonths * 10) / 10); // Round to 1 decimal place, minimum 0
    }
    
    // Default fallback
    return 0;
  };

  const handleDeleteClick = (id: string, name: string) => {
    setSubscriberToDelete({ id, name });
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!subscriberToDelete) return;
    
    const { id, name } = subscriberToDelete;
    const result = await dispatch(deleteSubscriber(id));
    
    if (deleteSubscriber.fulfilled.match(result)) {
      toast({
        title: "تم الحذف",
        description: `تم حذف المشترك ${name} بنجاح`,
      });
      
      // Refresh list with current filters
      const statusMap: Record<string, string> = {
        "all": "",
        "active": "نشط",
        "expired": "منتهي",
        "pending": "قيد المراجعة",
      };
      
      dispatch(
        fetchSubscribers({
          page,
          limit: 20,
          search: searchTerm || undefined,
          status: statusFilter !== "all" ? statusMap[statusFilter] || statusFilter : undefined,
          sortBy: sortBy === "name" ? "createdAt" : sortBy,
          sortOrder: sortBy.includes("desc") ? "desc" : "asc",
        })
      );
      
      // Close dialog and reset
      setDeleteDialogOpen(false);
      setSubscriberToDelete(null);
    } else {
      toast({
        title: "خطأ",
        description: result.payload as string,
        variant: "destructive",
      });
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    const result = await dispatch(updateSubscriberStatus({ id, status: newStatus }));
    if (updateSubscriberStatus.fulfilled.match(result)) {
      toast({
        title: "تم التحديث",
        description: `تم تغيير حالة الاشتراك إلى ${newStatus}`,
      });
    } else {
      toast({
        title: "خطأ",
        description: result.payload as string,
        variant: "destructive",
      });
    }
  };

  const handleOpenDrawer = (subscriber?: Subscriber) => {
    setSelectedSubscriber(subscriber || null);
    setDrawerOpen(true);
  };

  const handleCreateOrUpdate = async (formData: any) => {
    // Transform formData to match backend API expectations
    // Use name directly from formData (no need to split)
    const fullName = (formData.name || '').trim();
    
    // Process phone number - remove phoneCode prefix if exists, keep only digits
    let phoneNumber = formData.phone || '';
    if (phoneNumber.startsWith('+964')) {
      phoneNumber = phoneNumber.replace('+964', '0');
    } else if (phoneNumber.startsWith('964')) {
      phoneNumber = '0' + phoneNumber.replace('964', '');
    }
    // Ensure phone starts with 0 and contains only digits
    phoneNumber = phoneNumber.replace(/\D/g, '');
    if (phoneNumber && !phoneNumber.startsWith('0')) {
      phoneNumber = '0' + phoneNumber;
    }

    // Get price from subscriptionPrices based on subscription type and training type
    let price = formData.price;
    if (!price || price === 0) {
      const priceData = subscriptionPrices[formData.subscriptionType];
      
      if (priceData && typeof priceData === 'object' && 'normal' in priceData) {
        // New structure: { normal, vip, isActive }
        price = formData.trainingType === 'VIP' ? (priceData.vip || 0) : (priceData.normal || 0);
      } else if (typeof priceData === 'number') {
        // Old structure: number
        if (formData.trainingType === 'VIP') {
          const vipKey = `${formData.subscriptionType}_VIP`;
          const vipPrice = subscriptionPrices[vipKey];
          price = (typeof vipPrice === 'number' ? vipPrice : 0) || priceData || 0;
        } else {
          price = priceData || 0;
        }
      } else {
        price = 0;
      }
    }
    // Ensure price is a number, not string
    price = typeof price === 'string' ? parseFloat(price) || 0 : Number(price) || 0;

    // Build subscriber data according to API documentation
    // Backend expects subscription type in Arabic
    const subscriberData: any = {
      name: fullName,
      phone: phoneNumber,
      subscriptionType: formData.subscriptionType, // Send Arabic to backend
      trainingType: formData.trainingType,
      price: price, // Must be a number according to docs
      startDate: formData.startDate,
      endDate: formData.endDate,
      status: formData.status || 'نشط',
    };

    // Add optional basic fields
    if (formData.email && formData.email.trim()) {
      subscriberData.email = formData.email.trim();
    }

    // Handle avatar from subscriberData (comes from SubscriberDialog)
    // Priority: subscriberData.avatar (from SubscriberDialog) > formData.avatar (from SubscriberDrawer)
    if (subscriberData.avatar) {
      subscriberData.avatar = subscriberData.avatar.trim();
    } else if (formData.avatar && formData.avatar.trim()) {
      subscriberData.avatar = formData.avatar.trim();
    }

    // Birth and Address Information
    if (formData.birthDate && formData.birthDate.trim()) {
      subscriberData.birthDate = formData.birthDate;
    }
    if (formData.birthPlace && formData.birthPlace.trim()) {
      subscriberData.birthPlace = formData.birthPlace.trim();
    }
    if (formData.province && formData.province.trim()) {
      subscriberData.province = formData.province.trim();
    }
    if (formData.district && formData.district.trim()) {
      subscriberData.district = formData.district.trim();
    }
    if (formData.neighborhood && formData.neighborhood.trim()) {
      subscriberData.neighborhood = formData.neighborhood.trim();
    }
    if (formData.alley && formData.alley.trim()) {
      subscriberData.alley = formData.alley.trim();
    }
    if (formData.house && formData.house.trim()) {
      subscriberData.house = formData.house.trim();
    }

    // Personal Information
    if (formData.occupation && formData.occupation.trim()) {
      subscriberData.occupation = formData.occupation.trim();
    }
    if (formData.maritalStatus && formData.maritalStatus.trim()) {
      subscriberData.maritalStatus = formData.maritalStatus.trim();
    }
    if (formData.weight && formData.weight.trim()) {
      subscriberData.weight = formData.weight.trim();
    }
    if (formData.height && formData.height.trim()) {
      subscriberData.height = formData.height.trim();
    }
    if (formData.skinColor && formData.skinColor.trim()) {
      subscriberData.skinColor = formData.skinColor.trim();
    }
    if (formData.eyeColor && formData.eyeColor.trim()) {
      subscriberData.eyeColor = formData.eyeColor.trim();
    }
    if (formData.hairColor && formData.hairColor.trim()) {
      subscriberData.hairColor = formData.hairColor.trim();
    }

    // Health Information
    if (formData.isSmoker) {
      subscriberData.isSmoker = formData.isSmoker; // 'yes' or 'no'
    }
    if (formData.hasChronicDiseases) {
      subscriberData.hasChronicDiseases = formData.hasChronicDiseases; // 'yes' or 'no'
    }
    if (formData.healthNotes && formData.healthNotes.trim()) {
      subscriberData.healthNotes = formData.healthNotes.trim();
    }

    // General Notes (combine notes and healthNotes if both exist)
    if (formData.notes && formData.notes.trim()) {
      subscriberData.notes = formData.notes.trim();
    } else if (formData.healthNotes && formData.healthNotes.trim()) {
      // If only healthNotes exists, use it for notes
      subscriberData.notes = formData.healthNotes.trim();
    }

    // Clean up: Remove any undefined, null, empty string values, or fields that equal their own key name
    // Also remove fields that are only used in frontend (firstName, lastName, phoneCode)
    const cleanedData: any = {};
    const frontendOnlyFields = ['firstName', 'lastName', 'phoneCode'];
    
    Object.keys(subscriberData).forEach(key => {
      // Skip frontend-only fields
      if (frontendOnlyFields.includes(key)) {
        return;
      }
      
      const value = subscriberData[key];
      
      // Skip if value is undefined, null, empty string, or equals the key name (e.g., "maritalStatus" === "maritalStatus")
      if (value === undefined || value === null || value === '' || value === key) {
        return;
      }
      
      // Include the field if it has a valid value
      cleanedData[key] = value;
    });
    
    // Ensure required fields are always included (even if empty, they'll be validated)
    cleanedData.name = subscriberData.name;
    cleanedData.phone = subscriberData.phone;
    cleanedData.subscriptionType = subscriberData.subscriptionType;
    cleanedData.trainingType = subscriberData.trainingType;
    cleanedData.price = subscriberData.price;
    cleanedData.startDate = subscriberData.startDate;
    cleanedData.endDate = subscriberData.endDate;
    cleanedData.status = subscriberData.status || 'نشط';
    
    // Always include avatar if it exists (even if null/empty to remove it)
    if (subscriberData.hasOwnProperty('avatar')) {
      // Include avatar even if it's null or empty string (to allow removal)
      cleanedData.avatar = subscriberData.avatar || null;
    }
    
    console.log('Cleaned data to send:', cleanedData);

    // Validate required fields
    if (!subscriberData.name || !subscriberData.phone || !subscriberData.subscriptionType || 
        !subscriberData.trainingType || !subscriberData.startDate || !subscriberData.endDate) {
      toast({
        title: "خطأ في البيانات",
        description: "يرجى ملء جميع الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }

    if (selectedSubscriber) {
      // Update
      const result = await dispatch(updateSubscriber({ id: selectedSubscriber.id, data: cleanedData }));
      if (updateSubscriber.fulfilled.match(result)) {
        toast({
          title: "تم التحديث بنجاح",
          description: "تم تحديث بيانات المشترك بنجاح",
        });
        setDrawerOpen(false);
        
        // Refresh the list with current filters
        const statusMap: Record<string, string> = {
          "all": "",
          "active": "نشط",
          "expired": "منتهي",
          "pending": "قيد المراجعة",
        };
        
        dispatch(
          fetchSubscribers({
            page,
            limit: 20,
            search: searchTerm || undefined,
            status: statusFilter !== "all" ? statusMap[statusFilter] || statusFilter : undefined,
            sortBy: sortBy === "name" ? "createdAt" : sortBy,
            sortOrder: sortBy.includes("desc") ? "desc" : "asc",
          })
        );
      } else {
        // Show detailed error message
        const errorMessage = result.payload as string;
        toast({
          title: "خطأ في التحديث",
          description: errorMessage || "حدث خطأ أثناء تحديث بيانات المشترك",
          variant: "destructive",
        });
      }
      } else {
        // Create
        const result = await dispatch(createSubscriber(cleanedData));
        if (createSubscriber.fulfilled.match(result)) {
          toast({
            title: "تم الإنشاء بنجاح",
            description: "تم إضافة المشترك بنجاح",
          });
          setDrawerOpen(false);
          
          // Reset filters to show the new subscriber
          setPage(1);
          setSearchTerm(""); // Clear search to show all subscribers
          setStatusFilter("all"); // Reset status filter
          
          // Refresh the list without filters to show the new subscriber
          dispatch(
            fetchSubscribers({
              page: 1,
              limit: 20,
              sortBy: "createdAt",
              sortOrder: "desc", // Show newest first
            })
          );
        } else {
          // Show detailed error message
          const errorMessage = result.payload as string;
          console.error('Create subscriber error:', result.payload);
          toast({
            title: "خطأ في الإنشاء",
            description: errorMessage || "حدث خطأ أثناء إضافة المشترك. يرجى التحقق من البيانات المدخلة",
            variant: "destructive",
          });
        }
      }
  };

  const getInitials = (name: string) => {
    const parts = name.split(" ");
    return parts.slice(0, 2).map(p => p[0]).join("");
  };

  // Filter subscribers locally (backend already filters by search and status, but we apply additional filters)
  const filteredSubscribers = useMemo(() => {
    let filtered = subscribers;

    // Apply additional filters for special cases
    if (statusFilter === "expiring-soon") {
      filtered = filtered.filter(s => (s.daysRemaining || 0) > 0 && (s.daysRemaining || 0) <= 7);
    } else if (statusFilter === "archive") {
      filtered = filtered.filter(s => s.status === "منتهي" && (s.daysRemaining || 0) < -30);
    }

    return filtered;
  }, [subscribers, statusFilter]);

  // Sort subscribers
  const sortedSubscribers = useMemo(() => {
    const sorted = [...filteredSubscribers];
    switch (sortBy) {
      case "name":
        return sorted.sort((a, b) => a.name.localeCompare(b.name, 'ar-IQ'));
      case "id":
        return sorted.sort((a, b) => a.id.localeCompare(b.id));
      case "days-desc":
        return sorted.sort((a, b) => (b.daysRemaining || 0) - (a.daysRemaining || 0));
      case "days-asc":
        return sorted.sort((a, b) => (a.daysRemaining || 0) - (b.daysRemaining || 0));
      case "subscription-type":
        return sorted.sort((a, b) => a.subscriptionType.localeCompare(b.subscriptionType, 'ar-IQ'));
      default:
        return sorted;
    }
  }, [filteredSubscribers, sortBy]);

  const handleOpenWhatsApp = (phone: string, name: string) => {
    // Format phone number for WhatsApp (remove leading 0 if exists)
    const formattedPhone = phone.startsWith('0') ? '964' + phone.slice(1) : phone;
    const message = encodeURIComponent(`مرحباً ${name}`);
    window.open(`https://wa.me/${formattedPhone}?text=${message}`, '_blank');
  };

  const handleOpenNotificationDialog = (subscriber: Subscriber) => {
    const defaultMessage = `السلام عليكم ورحمة الله وبركاته،

عزيزي المشترك ${subscriber.name}،  
نود إعلامك بأن اشتراكك الحالي من نوع ${subscriber.subscriptionType} سينتهي بتاريخ ${subscriber.endDate}.  
حرصًا منا على استمرار خدماتنا لك دون انقطاع، نرجو منك التكرّم بزيارة الإدارة في أقرب وقت لتجديد اشتراكك.

الرقم التعريفي الخاص بك: ${subscriber.id}

شاكرين تعاونك معنا، ونتمنى لك دوام الصحة والعافية 🌿  
فريق إدارة الاشتراكات.
ادارة اكاديمية عائلة اصف.
للاستفسار اكثر تواصلوا معنا`;

    setSelectedSubscriber(subscriber);
    setNotificationMessage(defaultMessage);
    setNotificationDialogOpen(true);
  };

  const handleSendNotification = async () => {
    if (!selectedSubscriber) return;
    
    const result = await dispatch(
      sendSubscriberNotification({
        id: selectedSubscriber.id,
        message: notificationMessage,
        method: 'whatsapp',
      })
    );
    
    if (sendSubscriberNotification.fulfilled.match(result)) {
      const formattedPhone = selectedSubscriber.phone.startsWith('0') 
        ? '964' + selectedSubscriber.phone.slice(1) 
        : selectedSubscriber.phone;
      const message = encodeURIComponent(notificationMessage);
      window.open(`https://wa.me/${formattedPhone}?text=${message}`, '_blank');
      
      setNotificationDialogOpen(false);
      toast({
        title: "تم إرسال التبليغ",
        description: `تم إرسال التبليغ إلى ${selectedSubscriber.name} بنجاح`,
      });
    } else {
      toast({
        title: "خطأ",
        description: result.payload as string,
        variant: "destructive",
      });
    }
  };

  const handleStatCardClick = (filterType: string) => {
    setStatusFilter(filterType);
  };

  // Export subscribers table to PDF with Arabic support using html2canvas
  const handleExportToPDF = async () => {
    try {
      toast({
        title: "جاري إنشاء PDF...",
        description: "يرجى الانتظار",
      });

      // Get subscribers to export
      const subscribersToExport = sortedSubscribers.length > 0 ? sortedSubscribers : subscribers;

      // Create a temporary container for the table
      const printContainer = document.createElement('div');
      printContainer.style.position = 'absolute';
      printContainer.style.left = '-9999px';
      printContainer.style.top = '0';
      printContainer.style.width = '1400px';
      printContainer.style.backgroundColor = '#ffffff';
      printContainer.style.padding = '30px';
      printContainer.style.direction = 'rtl';
      printContainer.style.fontFamily = 'Arial, "Segoe UI", Tahoma, sans-serif';
      
      // Create title
      const title = document.createElement('h1');
      title.textContent = 'جدول المشتركين';
      title.style.textAlign = 'center';
      title.style.fontSize = '28px';
      title.style.marginBottom = '15px';
      title.style.color = '#000';
      title.style.fontWeight = 'bold';
      printContainer.appendChild(title);

      // Create date
      const dateDiv = document.createElement('div');
      const currentDate = new Date().toLocaleDateString('ar-IQ', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      dateDiv.textContent = `تاريخ التصدير: ${currentDate}`;
      dateDiv.style.textAlign = 'center';
      dateDiv.style.fontSize = '16px';
      dateDiv.style.marginBottom = '25px';
      dateDiv.style.color = '#666';
      printContainer.appendChild(dateDiv);

      // Create table
      const table = document.createElement('table');
      table.style.width = '100%';
      table.style.borderCollapse = 'collapse';
      table.style.fontSize = '13px';
      table.style.direction = 'rtl';
      table.style.marginBottom = '20px';

      // Create header
      const thead = document.createElement('thead');
      const headerRow = document.createElement('tr');
      headerRow.style.backgroundColor = '#4682B4';
      headerRow.style.color = '#fff';
      headerRow.style.fontWeight = 'bold';

      const headers = ['الاسم', 'رقم الهاتف', 'نوع الاشتراك', 'السعر', 'نوع التدريب', 'تاريخ البدء', 'تاريخ الانتهاء', 'الأيام المتبقية', 'الحالة'];
      headers.forEach(headerText => {
        const th = document.createElement('th');
        th.textContent = headerText;
        th.style.padding = '12px 8px';
        th.style.border = '1px solid #ddd';
        th.style.textAlign = 'center';
        th.style.fontSize = '12px';
        th.style.color = '#ffffff'; // لون النص أبيض للرأس
        headerRow.appendChild(th);
      });
      thead.appendChild(headerRow);
      table.appendChild(thead);

      // Create body
      const tbody = document.createElement('tbody');
      subscribersToExport.forEach((subscriber, index) => {
        const row = document.createElement('tr');
        if (index % 2 === 0) {
          row.style.backgroundColor = '#f5f5f5';
        } else {
          row.style.backgroundColor = '#ffffff';
        }

        // Get price
        let price = subscriber.price || 0;
        const priceData = subscriptionPrices[subscriber.subscriptionType];
        if (priceData) {
          if (typeof priceData === 'object' && 'normal' in priceData) {
            price = subscriber.trainingType === 'VIP' ? (priceData.vip || price) : (priceData.normal || price);
          } else if (typeof priceData === 'number') {
            price = priceData;
          }
        }
        const displayPrice = subscriber.finalPrice !== undefined ? subscriber.finalPrice : price;

        // Format date - ميلادي بأرقام
        const formatDate = (dateString: string) => {
          if (!dateString) return '-';
          try {
            const date = new Date(dateString);
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}/${month}/${day}`;
          } catch {
            return dateString;
          }
        };

        const cells = [
          subscriber.name || '-',
          subscriber.phone || '-',
          subscriber.subscriptionType || '-',
          formatPrice(displayPrice, false),
          subscriber.trainingType === 'VIP' ? 'VIP' : 'عادي',
          formatDate(subscriber.startDate),
          formatDate(subscriber.endDate),
          (subscriber.daysRemaining || 0).toString(),
          subscriber.status || '-'
        ];

        cells.forEach(cellText => {
          const td = document.createElement('td');
          td.textContent = cellText;
          td.style.padding = '10px 8px';
          td.style.border = '1px solid #ddd';
          td.style.textAlign = 'center';
          td.style.fontSize = '11px';
          td.style.color = '#000000'; // لون النص أسود
          row.appendChild(td);
        });

        tbody.appendChild(row);
      });
      table.appendChild(tbody);

      // Create summary
      const summary = document.createElement('div');
      summary.style.marginTop = '25px';
      summary.style.padding = '20px';
      summary.style.backgroundColor = '#f0f0f0';
      summary.style.borderRadius = '8px';
      summary.style.fontSize = '16px';
      summary.style.fontWeight = 'bold';
      summary.style.direction = 'rtl';
      summary.style.color = '#000000'; // لون النص أسود
      summary.innerHTML = `
        <div style="margin-bottom: 8px; color: #000000;">إجمالي المشتركين: ${subscribersToExport.length}</div>
        <div style="margin-bottom: 8px; color: #000000;">المشتركين النشطين: ${subscribersToExport.filter(s => s.status === 'نشط').length}</div>
        <div style="color: #000000;">الاشتراكات المنتهية: ${subscribersToExport.filter(s => s.status === 'منتهي').length}</div>
      `;
      
      printContainer.appendChild(table);
      printContainer.appendChild(summary);
      document.body.appendChild(printContainer);

      // Calculate rows per page (approximately 20-25 rows per page in landscape)
      const rowsPerPage = 25;
      const totalPages = Math.ceil(subscribersToExport.length / rowsPerPage);

      // Create PDF
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      // Process each page
      for (let pageIndex = 0; pageIndex < totalPages; pageIndex++) {
        const startIndex = pageIndex * rowsPerPage;
        const endIndex = Math.min(startIndex + rowsPerPage, subscribersToExport.length);
        const pageSubscribers = subscribersToExport.slice(startIndex, endIndex);

        // Create a container for this page
        const pageContainer = document.createElement('div');
        pageContainer.style.position = 'absolute';
        pageContainer.style.left = '-9999px';
        pageContainer.style.top = '0';
        pageContainer.style.width = '1400px';
        pageContainer.style.backgroundColor = '#ffffff';
        pageContainer.style.padding = '30px';
        pageContainer.style.direction = 'rtl';
        pageContainer.style.fontFamily = 'Arial, "Segoe UI", Tahoma, sans-serif';

        // Title (only on first page)
        if (pageIndex === 0) {
          const title = document.createElement('h1');
          title.textContent = 'جدول المشتركين';
          title.style.textAlign = 'center';
          title.style.fontSize = '28px';
          title.style.marginBottom = '15px';
          title.style.color = '#000';
          title.style.fontWeight = 'bold';
          pageContainer.appendChild(title);

          // Date (only on first page)
          const dateDiv = document.createElement('div');
          const currentDate = new Date().toLocaleDateString('ar-IQ', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          });
          dateDiv.textContent = `تاريخ التصدير: ${currentDate}`;
          dateDiv.style.textAlign = 'center';
          dateDiv.style.fontSize = '16px';
          dateDiv.style.marginBottom = '25px';
          dateDiv.style.color = '#666';
          pageContainer.appendChild(dateDiv);
        } else {
          // Page number for subsequent pages
          const pageTitle = document.createElement('div');
          pageTitle.textContent = `جدول المشتركين - صفحة ${pageIndex + 1}`;
          pageTitle.style.textAlign = 'center';
          pageTitle.style.fontSize = '20px';
          pageTitle.style.marginBottom = '20px';
          pageTitle.style.color = '#000';
          pageTitle.style.fontWeight = 'bold';
          pageContainer.appendChild(pageTitle);
        }

        // Create table for this page
        const pageTable = document.createElement('table');
        pageTable.style.width = '100%';
        pageTable.style.borderCollapse = 'collapse';
        pageTable.style.fontSize = '13px';
        pageTable.style.direction = 'rtl';
        pageTable.style.marginBottom = '20px';

        // Header (always include)
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        headerRow.style.backgroundColor = '#4682B4';
        headerRow.style.color = '#fff';
        headerRow.style.fontWeight = 'bold';

        const headers = ['الاسم', 'رقم الهاتف', 'نوع الاشتراك', 'السعر', 'نوع التدريب', 'تاريخ البدء', 'تاريخ الانتهاء', 'الأيام المتبقية', 'الحالة'];
        headers.forEach(headerText => {
          const th = document.createElement('th');
          th.textContent = headerText;
          th.style.padding = '12px 8px';
          th.style.border = '1px solid #ddd';
          th.style.textAlign = 'center';
          th.style.fontSize = '12px';
          th.style.color = '#ffffff';
          headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        pageTable.appendChild(thead);

        // Body for this page
        const tbody = document.createElement('tbody');
        pageSubscribers.forEach((subscriber, index) => {
          const row = document.createElement('tr');
          const actualIndex = startIndex + index;
          if (actualIndex % 2 === 0) {
            row.style.backgroundColor = '#f5f5f5';
          } else {
            row.style.backgroundColor = '#ffffff';
          }

          // Get price
          let price = subscriber.price || 0;
          const priceData = subscriptionPrices[subscriber.subscriptionType];
          if (priceData) {
            if (typeof priceData === 'object' && 'normal' in priceData) {
              price = subscriber.trainingType === 'VIP' ? (priceData.vip || price) : (priceData.normal || price);
            } else if (typeof priceData === 'number') {
              price = priceData;
            }
          }
          const displayPrice = subscriber.finalPrice !== undefined ? subscriber.finalPrice : price;

          // Format date
          const formatDate = (dateString: string) => {
            if (!dateString) return '-';
            try {
              const date = new Date(dateString);
              const year = date.getFullYear();
              const month = String(date.getMonth() + 1).padStart(2, '0');
              const day = String(date.getDate()).padStart(2, '0');
              return `${year}/${month}/${day}`;
            } catch {
              return dateString;
            }
          };

          const cells = [
            subscriber.name || '-',
            subscriber.phone || '-',
            subscriber.subscriptionType || '-',
            formatPrice(displayPrice, false),
            subscriber.trainingType === 'VIP' ? 'VIP' : 'عادي',
            formatDate(subscriber.startDate),
            formatDate(subscriber.endDate),
            (subscriber.daysRemaining || 0).toString(),
            subscriber.status || '-'
          ];

          cells.forEach(cellText => {
            const td = document.createElement('td');
            td.textContent = cellText;
            td.style.padding = '10px 8px';
            td.style.border = '1px solid #ddd';
            td.style.textAlign = 'center';
            td.style.fontSize = '11px';
            td.style.color = '#000000';
            row.appendChild(td);
          });

          tbody.appendChild(row);
        });
        pageTable.appendChild(tbody);
        pageContainer.appendChild(pageTable);

        // Summary only on last page
        if (pageIndex === totalPages - 1) {
          const summary = document.createElement('div');
          summary.style.marginTop = '25px';
          summary.style.padding = '20px';
          summary.style.backgroundColor = '#f0f0f0';
          summary.style.borderRadius = '8px';
          summary.style.fontSize = '16px';
          summary.style.fontWeight = 'bold';
          summary.style.direction = 'rtl';
          summary.style.color = '#000000';
          summary.innerHTML = `
            <div style="margin-bottom: 8px; color: #000000;">إجمالي المشتركين: ${subscribersToExport.length}</div>
            <div style="margin-bottom: 8px; color: #000000;">المشتركين النشطين: ${subscribersToExport.filter(s => s.status === 'نشط').length}</div>
            <div style="color: #000000;">الاشتراكات المنتهية: ${subscribersToExport.filter(s => s.status === 'منتهي').length}</div>
          `;
          pageContainer.appendChild(summary);
        }

        document.body.appendChild(pageContainer);

        // Wait for rendering
        await new Promise(resolve => setTimeout(resolve, 100));

        // Capture as image
        const canvas = await html2canvas(pageContainer, {
          scale: 2,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          windowWidth: pageContainer.scrollWidth,
          windowHeight: pageContainer.scrollHeight,
        });

        // Remove temporary container
        document.body.removeChild(pageContainer);

        // Add image to PDF
        const imgData = canvas.toDataURL('image/png', 1.0);
        const imgWidth = canvas.width;
        const imgHeight = canvas.height;
        const ratio = Math.min((pdfWidth - 20) / imgWidth, (pdfHeight - 20) / imgHeight);
        const imgX = (pdfWidth - imgWidth * ratio) / 2;
        const imgY = 10;

        if (pageIndex > 0) {
          pdf.addPage();
        }

        pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio);
      }

      // Remove original container if still exists
      if (document.body.contains(printContainer)) {
        document.body.removeChild(printContainer);
      }

      // Save PDF
      const fileName = `جدول-المشتركين-${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(fileName);

      toast({
        title: "تم إنشاء PDF بنجاح",
        description: `تم تصدير ${subscribersToExport.length} مشترك`,
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "خطأ",
        description: "فشل إنشاء PDF",
        variant: "destructive",
      });
    }
  };

  // Export subscriber invoice/receipt PDF similar to the form image
  const handleExportSubscriberInvoicePDF = async (subscriber: Subscriber) => {
    try {
      toast({
        title: "جاري إنشاء الفاتورة...",
        description: "يرجى الانتظار",
      });

      // Get price
      let price = subscriber.price || 0;
      const priceData = subscriptionPrices[subscriber.subscriptionType];
      if (priceData) {
        if (typeof priceData === 'object' && 'normal' in priceData) {
          price = subscriber.trainingType === 'VIP' ? (priceData.vip || price) : (priceData.normal || price);
        } else if (typeof priceData === 'number') {
          price = priceData;
        }
      }
      const displayPrice = subscriber.finalPrice !== undefined ? subscriber.finalPrice : price;

      // Format date
      const formatDate = (dateString: string) => {
        if (!dateString) return '-';
        try {
          const date = new Date(dateString);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}/${month}/${day}`;
        } catch {
          return dateString;
        }
      };

      // Create container - بدون أي padding أو margin
      const printContainer = document.createElement('div');
      printContainer.style.position = 'absolute';
      printContainer.style.left = '-9999px';
      printContainer.style.top = '0';
      printContainer.style.width = '210mm'; // A4 width
      printContainer.style.minHeight = '297mm'; // A4 height
      printContainer.style.backgroundColor = '#ffffff';
      printContainer.style.padding = '0'; // بدون أي padding
      printContainer.style.margin = '0';
      printContainer.style.direction = 'rtl';
      printContainer.style.fontFamily = 'Arial, "Segoe UI", Tahoma, sans-serif';
      printContainer.style.boxSizing = 'border-box';
      printContainer.style.overflow = 'visible';

      // Academy title - في أول الصفحة فوق الصور
      const academyTitle = document.createElement('h1');
      academyTitle.textContent = 'أكاديمية عائلة آصف';
      academyTitle.style.textAlign = 'center';
      academyTitle.style.fontSize = '24px';
      academyTitle.style.fontWeight = 'bold';
      academyTitle.style.margin = '5px 0 8px 0'; // تقليل المسافات
      academyTitle.style.padding = '0';
      academyTitle.style.color = '#000';
      academyTitle.style.width = '100%';
      academyTitle.style.boxSizing = 'border-box';
      academyTitle.style.maxWidth = '100%';
      printContainer.appendChild(academyTitle);

      // Header with logos - الصور في الأعلى مع padding جانبي
      const header = document.createElement('div');
      header.style.display = 'flex';
      header.style.justifyContent = 'space-between';
      header.style.alignItems = 'center';
      header.style.gap = '5px';
      header.style.marginBottom = '8px';
      header.style.padding = '0 40px'; // زيادة padding جانبي للصور في الأعلى
      header.style.width = '100%';
      header.style.boxSizing = 'border-box';
      header.style.maxWidth = '100%';

      const leftLogo = document.createElement('img');
      leftLogo.src = '/logo 1.png';
      leftLogo.style.width = '180px';
      leftLogo.style.height = '180px';
      leftLogo.style.objectFit = 'contain';
      leftLogo.onerror = () => { leftLogo.style.display = 'none'; };

      const centerLogo = document.createElement('img');
      centerLogo.src = '/svg636762354_8756.png';
      centerLogo.style.width = '180px';
      centerLogo.style.height = '180px';
      centerLogo.style.objectFit = 'contain';
      centerLogo.onerror = () => { centerLogo.style.display = 'none'; };

      const rightLogo = document.createElement('img');
      rightLogo.src = '/A-2 1.png';
      rightLogo.style.width = '180px';
      rightLogo.style.height = '180px';
      rightLogo.style.objectFit = 'contain';
      rightLogo.onerror = () => { rightLogo.style.display = 'none'; };

      header.appendChild(leftLogo);
      header.appendChild(centerLogo);
      header.appendChild(rightLogo);
      printContainer.appendChild(header);

      // Content wrapper - مع padding جانبي للمحتوى فقط
      const contentWrapper = document.createElement('div');
      contentWrapper.style.padding = '0 40px'; // زيادة padding جانبي
      contentWrapper.style.width = '100%';
      contentWrapper.style.margin = '0';
      contentWrapper.style.boxSizing = 'border-box';
      contentWrapper.style.maxWidth = '100%';

      const formTitle = document.createElement('h2');
      formTitle.textContent = 'أستمارة انتماء اللاعب';
      formTitle.style.textAlign = 'center';
      formTitle.style.fontSize = '22px';
      formTitle.style.fontWeight = 'bold';
      formTitle.style.marginBottom = '8px';
      formTitle.style.padding = '0';
      formTitle.style.color = '#000';
      formTitle.style.width = '100%';
      formTitle.style.boxSizing = 'border-box';
      formTitle.style.maxWidth = '100%';
      contentWrapper.appendChild(formTitle);

      const formContainer = document.createElement('div');
      formContainer.style.display = 'flex';
      formContainer.style.flexDirection = 'column';
      formContainer.style.gap = '0';
      formContainer.style.marginBottom = '5px';
      formContainer.style.padding = '0';
      formContainer.style.width = '100%';
      formContainer.style.boxSizing = 'border-box';
      formContainer.style.maxWidth = '100%';

      const createField = (label: string, value: string) => {
        const fieldDiv = document.createElement('div');
        fieldDiv.style.marginBottom = '4px';
        fieldDiv.style.width = '100%';
        fieldDiv.style.boxSizing = 'border-box';
        
        const labelSpan = document.createElement('span');
        labelSpan.textContent = `${label}:`;
        labelSpan.style.fontWeight = 'bold';
        labelSpan.style.fontSize = '15px';
        labelSpan.style.color = '#000';
        labelSpan.style.display = 'inline';
        labelSpan.style.marginRight = '5px';
        
        const valueSpan = document.createElement('span');
        valueSpan.textContent = value || 'لا يوجد';
        valueSpan.style.fontSize = '15px';
        valueSpan.style.color = '#000';
        valueSpan.style.display = 'inline';
        
        fieldDiv.appendChild(labelSpan);
        fieldDiv.appendChild(valueSpan);
        return fieldDiv;
      };

      const basicInfoSection = document.createElement('div');
      basicInfoSection.style.marginBottom = '0';
      basicInfoSection.style.padding = '0';
      basicInfoSection.style.paddingBottom = '3px';
      basicInfoSection.style.borderBottom = '1px solid #ccc';
      basicInfoSection.style.width = '100%';
      basicInfoSection.style.boxSizing = 'border-box';
      basicInfoSection.style.maxWidth = '100%';
      const basicInfoTitle = document.createElement('h3');
      basicInfoTitle.textContent = 'المعلومات الاساسية';
      basicInfoTitle.style.fontSize = '20px';
      basicInfoTitle.style.fontWeight = 'bold';
      basicInfoTitle.style.marginBottom = '4px';
      basicInfoTitle.style.color = '#000';
      basicInfoSection.appendChild(basicInfoTitle);
      basicInfoSection.appendChild(createField('الاسم الثلاثي', subscriber.name || ''));
      basicInfoSection.appendChild(createField('البريد الاكتروني', subscriber.email || ''));
      basicInfoSection.appendChild(createField('رقم الهاتف', subscriber.phone || ''));

      const birthInfoSection = document.createElement('div');
      birthInfoSection.style.marginTop = '0';
      birthInfoSection.style.marginBottom = '0';
      birthInfoSection.style.padding = '0';
      birthInfoSection.style.paddingBottom = '3px';
      birthInfoSection.style.borderBottom = '1px solid #ccc';
      birthInfoSection.style.width = '100%';
      birthInfoSection.style.boxSizing = 'border-box';
      birthInfoSection.style.maxWidth = '100%';
      const birthInfoTitle = document.createElement('h3');
      birthInfoTitle.textContent = 'معلومات الولادة والسكن';
      birthInfoTitle.style.fontSize = '20px';
      birthInfoTitle.style.fontWeight = 'bold';
      birthInfoTitle.style.marginBottom = '4px';
      birthInfoTitle.style.color = '#000';
      birthInfoSection.appendChild(birthInfoTitle);
      
      // السطر الأول: مكان الولادة : مسافة تاريخ الولادة
      const row1 = document.createElement('div');
      row1.style.marginBottom = '4px';
      row1.style.width = '100%';
      row1.style.boxSizing = 'border-box';
      
      const birthPlaceLabel = document.createElement('span');
      birthPlaceLabel.textContent = 'مكان الولادة:';
      birthPlaceLabel.style.fontWeight = 'bold';
      birthPlaceLabel.style.fontSize = '15px';
      birthPlaceLabel.style.color = '#000';
      birthPlaceLabel.style.display = 'inline';
      birthPlaceLabel.style.marginRight = '2px';
      
      const birthPlaceValue = document.createElement('span');
      birthPlaceValue.textContent = (subscriber as any).birthPlace || 'لا يوجد';
      birthPlaceValue.style.fontSize = '15px';
      birthPlaceValue.style.color = '#000';
      birthPlaceValue.style.display = 'inline';
      birthPlaceValue.style.marginRight = '2px';
      
      const birthDateLabel = document.createElement('span');
      birthDateLabel.textContent = 'تاريخ الولاده:';
      birthDateLabel.style.fontWeight = 'bold';
      birthDateLabel.style.fontSize = '15px';
      birthDateLabel.style.color = '#000';
      birthDateLabel.style.display = 'inline';
      birthDateLabel.style.marginRight = '25px';
      
      const birthDateValue = document.createElement('span');
      birthDateValue.textContent = formatDate((subscriber as any).birthDate || '') || 'لا يوجد';
      birthDateValue.style.fontSize = '15px';
      birthDateValue.style.color = '#000';
      birthDateValue.style.display = 'inline';
      
      row1.appendChild(birthPlaceLabel);
      row1.appendChild(birthPlaceValue);
      row1.appendChild(birthDateLabel);
      row1.appendChild(birthDateValue);
      birthInfoSection.appendChild(row1);
      
      // السطر الثاني: العنوان : مسافة رقم الدار : مسافة رقم الزقاق
      const row2 = document.createElement('div');
      row2.style.marginBottom = '4px';
      row2.style.width = '100%';
      row2.style.boxSizing = 'border-box';
      
      const addressLabel = document.createElement('span');
      addressLabel.textContent = 'العنوان:';
      addressLabel.style.fontWeight = 'bold';
      addressLabel.style.fontSize = '15px';
      addressLabel.style.color = '#000';
      addressLabel.style.display = 'inline';
      addressLabel.style.marginRight = '2px';
      
      
      const addressValue = document.createElement('span');
      addressValue.textContent = 'لا يوجد ';
      addressValue.style.fontSize = '15px';
      addressValue.style.color = '#000';
      addressValue.style.display = 'inline';
      addressValue.style.marginRight = '2px';
      addressValue.style.marginLeft = '2px';

      
      const houseLabel = document.createElement('span');
      houseLabel.textContent = 'رقم الدار:';
      houseLabel.style.fontWeight = 'bold';
      houseLabel.style.fontSize = '15px';
      houseLabel.style.color = '#000';
      houseLabel.style.display = 'inline';
      houseLabel.style.marginRight = '25px';
      
      const houseValue = document.createElement('span');
      houseValue.textContent = (subscriber as any).house || 'لا يوجد';
      houseValue.style.fontSize = '15px';
      houseValue.style.color = '#000';
      houseValue.style.display = 'inline';
      houseValue.style.marginRight = '2px';
      
      const alleyLabel = document.createElement('span');
      alleyLabel.textContent = 'رقم الزقاق:';
      alleyLabel.style.fontWeight = 'bold';
      alleyLabel.style.fontSize = '15px';
      alleyLabel.style.color = '#000';
      alleyLabel.style.display = 'inline';
      alleyLabel.style.marginRight = '25px';
      
      const alleyValue = document.createElement('span');
      alleyValue.textContent = (subscriber as any).alley || 'لا يوجد';
      alleyValue.style.fontSize = '15px';
      alleyValue.style.color = '#000';
      alleyValue.style.display = 'inline';
      
      row2.appendChild(addressLabel);
      row2.appendChild(addressValue);
      row2.appendChild(houseLabel);
      row2.appendChild(houseValue);
      row2.appendChild(alleyLabel);
      row2.appendChild(alleyValue);
      birthInfoSection.appendChild(row2);
      
      // السطر الثالث: المحافظة
      birthInfoSection.appendChild(createField('المحافظة', (subscriber as any).province || ''));

      const personalInfoSection = document.createElement('div');
      personalInfoSection.style.marginBottom = '0';
      personalInfoSection.style.padding = '0';
      personalInfoSection.style.paddingBottom = '3px';
      personalInfoSection.style.borderBottom = '1px solid #ccc';
      personalInfoSection.style.width = '100%';
      personalInfoSection.style.boxSizing = 'border-box';
      personalInfoSection.style.maxWidth = '100%';
      const personalInfoTitle = document.createElement('h3');
      personalInfoTitle.textContent = 'المعلومات الشخصية';
      personalInfoTitle.style.fontSize = '20px';
      personalInfoTitle.style.fontWeight = 'bold';
      personalInfoTitle.style.marginBottom = '4px';
      personalInfoTitle.style.color = '#000';
      personalInfoSection.appendChild(personalInfoTitle);
      
      // السطر الأول: الحالة الزوجية : القيمة وبعدها مسافة المهنة
      const personalRow1 = document.createElement('div');
      personalRow1.style.marginBottom = '4px';
      personalRow1.style.width = '100%';
      personalRow1.style.boxSizing = 'border-box';
      
      const maritalStatusLabel = document.createElement('span');
      maritalStatusLabel.textContent = 'الحالة الزوجية:';
      maritalStatusLabel.style.fontWeight = 'bold';
      maritalStatusLabel.style.fontSize = '15px';
      maritalStatusLabel.style.color = '#000';
      maritalStatusLabel.style.display = 'inline';
      maritalStatusLabel.style.marginRight = '2px';
      
      const maritalStatusValue = document.createElement('span');
      maritalStatusValue.textContent = (subscriber as any).maritalStatus || 'لا يوجد';
      maritalStatusValue.style.fontSize = '15px';
      maritalStatusValue.style.color = '#000';
      maritalStatusValue.style.display = 'inline';
      maritalStatusValue.style.marginRight = '2px';
      
      const occupationLabel = document.createElement('span');
      occupationLabel.textContent = 'المهنة:';
      occupationLabel.style.fontWeight = 'bold';
      occupationLabel.style.fontSize = '15px';
      occupationLabel.style.color = '#000';
      occupationLabel.style.display = 'inline';
      occupationLabel.style.marginRight = '25px';
      
      const occupationValue = document.createElement('span');
      occupationValue.textContent = (subscriber as any).occupation || 'لا يوجد';
      occupationValue.style.fontSize = '15px';
      occupationValue.style.color = '#000';
      occupationValue.style.display = 'inline';
      
      personalRow1.appendChild(maritalStatusLabel);
      personalRow1.appendChild(maritalStatusValue);
      personalRow1.appendChild(occupationLabel);
      personalRow1.appendChild(occupationValue);
      personalInfoSection.appendChild(personalRow1);
      
      // السطر الثاني: الطول (سم) : القيمة وبعدها مسافة الوزن (كغ) : القيمة
      const personalRow2 = document.createElement('div');
      personalRow2.style.marginBottom = '4px';
      personalRow2.style.width = '100%';
      personalRow2.style.boxSizing = 'border-box';
      
      const heightLabel = document.createElement('span');
      heightLabel.textContent = 'الطول (سم):';
      heightLabel.style.fontWeight = 'bold';
      heightLabel.style.fontSize = '15px';
      heightLabel.style.color = '#000';
      heightLabel.style.display = 'inline';
      heightLabel.style.marginRight = '2px';
      
      const heightValue = document.createElement('span');
      heightValue.textContent = (subscriber as any).height || 'لا يوجد';
      heightValue.style.fontSize = '15px';
      heightValue.style.color = '#000';
      heightValue.style.display = 'inline';
      heightValue.style.marginRight = '2px';
      
      const weightLabel = document.createElement('span');
      weightLabel.textContent = 'الوزن (كغ):';
      weightLabel.style.fontWeight = 'bold';
      weightLabel.style.fontSize = '15px';
      weightLabel.style.color = '#000';
      weightLabel.style.display = 'inline';
      weightLabel.style.marginRight = '25px';
      
      const weightValue = document.createElement('span');
      weightValue.textContent = (subscriber as any).weight || 'لا يوجد';
      weightValue.style.fontSize = '15px';
      weightValue.style.color = '#000';
      weightValue.style.display = 'inline';
      
      personalRow2.appendChild(heightLabel);
      personalRow2.appendChild(heightValue);
      personalRow2.appendChild(weightLabel);
      personalRow2.appendChild(weightValue);
      personalInfoSection.appendChild(personalRow2);

      const healthInfoSection = document.createElement('div');
      healthInfoSection.style.marginBottom = '0';
      healthInfoSection.style.padding = '0';
      healthInfoSection.style.paddingBottom = '3px';
      healthInfoSection.style.borderBottom = '1px solid #ccc';
      healthInfoSection.style.width = '100%';
      healthInfoSection.style.boxSizing = 'border-box';
      healthInfoSection.style.maxWidth = '100%';
      const healthInfoTitle = document.createElement('h3');
      healthInfoTitle.textContent = 'المعلومات الصحية';
      healthInfoTitle.style.fontSize = '20px';
      healthInfoTitle.style.fontWeight = 'bold';
      healthInfoTitle.style.marginBottom = '4px';
      healthInfoTitle.style.color = '#000';
      healthInfoSection.appendChild(healthInfoTitle);
      
      const smokerField = document.createElement('div');
      smokerField.style.marginBottom = '4px';
      const smokerLabel = document.createElement('span');
      smokerLabel.textContent = 'هل انت مدخن ؟';
      smokerLabel.style.fontWeight = 'bold';
      smokerLabel.style.fontSize = '15px';
      smokerLabel.style.color = '#000';
      smokerLabel.style.display = 'inline';
      smokerLabel.style.marginRight = '5px';
      
      const smokerValue = document.createElement('span');
      smokerValue.textContent = (subscriber as any).isSmoker === 'yes' ? 'نعم' : (subscriber as any).isSmoker === 'no' ? 'كلا' : 'لا يوجد';
      smokerValue.style.fontSize = '15px';
      smokerValue.style.color = '#000';
      smokerValue.style.display = 'inline';
      
      smokerField.appendChild(smokerLabel);
      smokerField.appendChild(smokerValue);
      
      const chronicField = document.createElement('div');
      chronicField.style.marginBottom = '4px';
      const chronicLabel = document.createElement('span');
      chronicLabel.textContent = 'هل تعاني من امراض مزمنة ؟';
      chronicLabel.style.fontWeight = 'bold';
      chronicLabel.style.fontSize = '15px';
      chronicLabel.style.color = '#000';
      chronicLabel.style.display = 'inline';
      chronicLabel.style.marginRight = '5px';
      
      const chronicValue = document.createElement('span');
      chronicValue.textContent = (subscriber as any).hasChronicDiseases === 'yes' ? 'نعم' : (subscriber as any).hasChronicDiseases === 'no' ? 'كلا' : 'لا يوجد';
      chronicValue.style.fontSize = '15px';
      chronicValue.style.color = '#000';
      chronicValue.style.display = 'inline';
      
      chronicField.appendChild(chronicLabel);
      chronicField.appendChild(chronicValue);
      
      healthInfoSection.appendChild(smokerField);
      healthInfoSection.appendChild(chronicField);

      const subscriptionInfoSection = document.createElement('div');
      subscriptionInfoSection.style.marginBottom = '0';
      subscriptionInfoSection.style.padding = '0';
      subscriptionInfoSection.style.width = '100%';
      subscriptionInfoSection.style.boxSizing = 'border-box';
      subscriptionInfoSection.style.maxWidth = '100%';
      const subscriptionInfoTitle = document.createElement('h3');
      subscriptionInfoTitle.textContent = 'معلومات الاشتراك';
      subscriptionInfoTitle.style.fontSize = '20px';
      subscriptionInfoTitle.style.fontWeight = 'bold';
      subscriptionInfoTitle.style.marginBottom = '4px';
      subscriptionInfoTitle.style.color = '#000';
      subscriptionInfoSection.appendChild(subscriptionInfoTitle);
      
      // نوع التدريب
      subscriptionInfoSection.appendChild(createField('نوع التدريب', subscriber.trainingType === 'VIP' ? 'VIP' : 'عادي'));
      
      // نوع الاشتراك
      subscriptionInfoSection.appendChild(createField('نوع الاشتراك', subscriber.subscriptionType || ''));
      
      // السعر
      subscriptionInfoSection.appendChild(createField('السعر', formatPrice(displayPrice, false)));
      
      // السطر: تاريخ الانتهاء : القيمة ومسافة تاريخ البدء : القيمة
      const datesRow = document.createElement('div');
      datesRow.style.marginBottom = '4px';
      datesRow.style.width = '100%';
      datesRow.style.boxSizing = 'border-box';
      
      const endDateLabel = document.createElement('span');
      endDateLabel.textContent = 'تاريخ الانتهاء:';
      endDateLabel.style.fontWeight = 'bold';
      endDateLabel.style.fontSize = '15px';
      endDateLabel.style.color = '#000';
      endDateLabel.style.display = 'inline';
      endDateLabel.style.marginRight = '2px';
      
      const endDateValue = document.createElement('span');
      endDateValue.textContent = formatDate(subscriber.endDate) || 'لا يوجد';
      endDateValue.style.fontSize = '15px';
      endDateValue.style.color = '#000';
      endDateValue.style.display = 'inline';
      endDateValue.style.marginRight = '2px';
      
      const startDateLabel = document.createElement('span');
      startDateLabel.textContent = 'تاريخ البدء:';
      startDateLabel.style.fontWeight = 'bold';
      startDateLabel.style.fontSize = '15px';
      startDateLabel.style.color = '#000';
      startDateLabel.style.display = 'inline';
      startDateLabel.style.marginRight = '25px';
      
      const startDateValue = document.createElement('span');
      startDateValue.textContent = formatDate(subscriber.startDate) || 'لا يوجد';
      startDateValue.style.fontSize = '15px';
      startDateValue.style.color = '#000';
      startDateValue.style.display = 'inline';
      
      datesRow.appendChild(endDateLabel);
      datesRow.appendChild(endDateValue);
      datesRow.appendChild(startDateLabel);
      datesRow.appendChild(startDateValue);
      subscriptionInfoSection.appendChild(datesRow);
      
      // السطر: الخصم : القيمة ومسافة نوع الخصم : القيمة ومسافة قيمة الخصم : القيمة
      // وفي نهاية السطر: Youtube QR code و Telegram QR code
      // إنشاء QR codes container
      const qrCodesContainer = document.createElement('div');
      qrCodesContainer.style.display = 'flex';
      qrCodesContainer.style.flexDirection = 'row';
      qrCodesContainer.style.alignItems = 'flex-start';
      qrCodesContainer.style.gap = '20px';
      
      // YouTube QR Section
      const youtubeQRSection = document.createElement('div');
      youtubeQRSection.style.display = 'flex';
      youtubeQRSection.style.flexDirection = 'column';
      youtubeQRSection.style.alignItems = 'center';
      youtubeQRSection.style.marginLeft = '15px';
      
      const youtubeQRLabel = document.createElement('span');
      youtubeQRLabel.textContent = 'Youtube QR code';
      youtubeQRLabel.style.fontSize = '15px';
      youtubeQRLabel.style.color = '#000';
      youtubeQRLabel.style.fontWeight = 'bold';
      youtubeQRLabel.style.marginBottom = '10px';
      
      const youtubeQRImage = document.createElement('img');
      youtubeQRImage.src = '/QR Yout.png';
      youtubeQRImage.alt = 'Youtube QR Code';
      youtubeQRImage.style.width = '80px';
      youtubeQRImage.style.height = '80px';
      youtubeQRImage.style.objectFit = 'contain';
      youtubeQRImage.style.border = '1px solid #ccc';
      youtubeQRImage.style.padding = '5px';
      youtubeQRImage.style.display = 'block';
      
      youtubeQRSection.appendChild(youtubeQRLabel);
      youtubeQRSection.appendChild(youtubeQRImage);
      
      // Telegram QR Section
      const telegramQRSection = document.createElement('div');
      telegramQRSection.style.display = 'flex';
      telegramQRSection.style.flexDirection = 'column';
      telegramQRSection.style.alignItems = 'center';
      
      const telegramQRLabel = document.createElement('span');
      telegramQRLabel.textContent = 'Telegram QR code';
      telegramQRLabel.style.fontSize = '15px';
      telegramQRLabel.style.color = '#000';
      telegramQRLabel.style.fontWeight = 'bold';
      telegramQRLabel.style.marginBottom = '10px';
      
      const telegramQRImage = document.createElement('img');
      telegramQRImage.src = '/QR Tele.png';
      telegramQRImage.alt = 'Telegram QR Code';
      telegramQRImage.style.width = '80px';
      telegramQRImage.style.height = '80px';
      telegramQRImage.style.objectFit = 'contain';
      telegramQRImage.style.border = '1px solid #ccc';
      telegramQRImage.style.padding = '5px';
      telegramQRImage.style.display = 'block';
      
      telegramQRSection.appendChild(telegramQRLabel);
      telegramQRSection.appendChild(telegramQRImage);
      
      qrCodesContainer.appendChild(youtubeQRSection);
      qrCodesContainer.appendChild(telegramQRSection);
      
      // إذا كان هناك خصم، نعرض سطر مع الخصم و QR codes
      if (subscriber.discountInfo?.hasDiscount || subscriber.finalPrice !== undefined) {
        const discountRow = document.createElement('div');
        discountRow.style.marginBottom = '4px';
        discountRow.style.width = '100%';
        discountRow.style.boxSizing = 'border-box';
        discountRow.style.display = 'flex';
        discountRow.style.alignItems = 'flex-start';
        discountRow.style.justifyContent = 'space-between';
        
        const discountLeft = document.createElement('div');
        discountLeft.style.display = 'inline-block';
        discountLeft.style.flex = '1';
        
        const discountLabel = document.createElement('span');
        discountLabel.textContent = 'الخصم:';
        discountLabel.style.fontWeight = 'bold';
        discountLabel.style.fontSize = '15px';
        discountLabel.style.color = '#000';
        discountLabel.style.display = 'inline';
        discountLabel.style.marginRight = '2px';
        
        const discountValue = document.createElement('span');
        discountValue.textContent = subscriber.discountInfo?.amount ? formatPrice(subscriber.discountInfo.amount, false) : 'لا يوجد';
        discountValue.style.fontSize = '15px';
        discountValue.style.color = '#000';
        discountValue.style.display = 'inline';
        discountValue.style.marginRight = '2px';
        
        const discountTypeLabel = document.createElement('span');
        discountTypeLabel.textContent = 'نوع الخصم:';
        discountTypeLabel.style.fontWeight = 'bold';
        discountTypeLabel.style.fontSize = '15px';
        discountTypeLabel.style.color = '#000';
        discountTypeLabel.style.display = 'inline';
        discountTypeLabel.style.marginRight = '25px';
        
        const discountTypeValue = document.createElement('span');
        discountTypeValue.textContent = subscriber.discountInfo?.type === 'percentage' ? 'نسبة مئوية' : subscriber.discountInfo?.type === 'amount' ? 'مبلغ ثابت' : 'لا يوجد';
        discountTypeValue.style.fontSize = '15px';
        discountTypeValue.style.color = '#000';
        discountTypeValue.style.display = 'inline';
        discountTypeValue.style.marginRight = '2px';
        
        const discountAmountLabel = document.createElement('span');
        discountAmountLabel.textContent = 'قيمة الخصم:';
        discountAmountLabel.style.fontWeight = 'bold';
        discountAmountLabel.style.fontSize = '15px';
        discountAmountLabel.style.color = '#000';
        discountAmountLabel.style.display = 'inline';
        discountAmountLabel.style.marginRight = '25px';
        
        const discountAmountValue = document.createElement('span');
        discountAmountValue.textContent = subscriber.discountInfo?.value ? (subscriber.discountInfo.type === 'percentage' ? `${subscriber.discountInfo.value}%` : formatPrice(subscriber.discountInfo.value, false)) : 'لا يوجد';
        discountAmountValue.style.fontSize = '15px';
        discountAmountValue.style.color = '#000';
        discountAmountValue.style.display = 'inline';
        
        discountLeft.appendChild(discountLabel);
        discountLeft.appendChild(discountValue);
        discountLeft.appendChild(discountTypeLabel);
        discountLeft.appendChild(discountTypeValue);
        discountLeft.appendChild(discountAmountLabel);
        discountLeft.appendChild(discountAmountValue);
        
        discountRow.appendChild(discountLeft);
        discountRow.appendChild(qrCodesContainer);
        subscriptionInfoSection.appendChild(discountRow);
      } else {
        // إذا لم يكن هناك خصم، نعرض فقط QR codes
        const qrRow = document.createElement('div');
        qrRow.style.marginBottom = '4px';
        qrRow.style.width = '100%';
        qrRow.style.boxSizing = 'border-box';
        qrRow.style.display = 'flex';
        qrRow.style.justifyContent = 'flex-end';
        
        qrRow.appendChild(qrCodesContainer);
        subscriptionInfoSection.appendChild(qrRow);
      }

      // Add sections to form container
      formContainer.appendChild(basicInfoSection);
      formContainer.appendChild(birthInfoSection);
      formContainer.appendChild(personalInfoSection);
      formContainer.appendChild(healthInfoSection);
      formContainer.appendChild(subscriptionInfoSection);

      contentWrapper.appendChild(formContainer);
      printContainer.appendChild(contentWrapper);

      // Bottom image - على عرض الصفحة الكامل في الأسفل بدون padding جانبي
      const bottomImageContainer = document.createElement('div');
      bottomImageContainer.style.width = '100%';
      bottomImageContainer.style.marginTop = '8px';
      bottomImageContainer.style.marginBottom = '0';
      bottomImageContainer.style.padding = '0';
      bottomImageContainer.style.display = 'block';
      
      const bottomImage = document.createElement('img');
      bottomImage.src = '/IMG_2705 2 1.png';
      bottomImage.style.width = '100%';
      bottomImage.style.maxWidth = '100%';
      bottomImage.style.height = 'auto';
      bottomImage.style.maxHeight = '140px'; // زيادة ارتفاع الصورة
      bottomImage.style.objectFit = 'cover';
      bottomImage.style.display = 'block';
      bottomImage.onerror = () => { bottomImage.style.display = 'none'; };
      
      bottomImageContainer.appendChild(bottomImage);
      printContainer.appendChild(bottomImageContainer);

      document.body.appendChild(printContainer);

      // Wait for images to load
      await Promise.all([
        new Promise(resolve => {
          if (leftLogo.complete) resolve(null);
          else leftLogo.onload = () => resolve(null);
        }),
        new Promise(resolve => {
          if (centerLogo.complete) resolve(null);
          else centerLogo.onload = () => resolve(null);
        }),
        new Promise(resolve => {
          if (rightLogo.complete) resolve(null);
          else rightLogo.onload = () => resolve(null);
        }),
        new Promise(resolve => {
          if (bottomImage.complete) resolve(null);
          else bottomImage.onload = () => resolve(null);
        }),
        new Promise(resolve => setTimeout(resolve, 500))
      ]);

      // Capture as image - بدون أي هوامش
      const canvas = await html2canvas(printContainer, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        allowTaint: true,
        width: printContainer.offsetWidth,
        height: printContainer.scrollHeight,
        windowWidth: printContainer.offsetWidth,
        windowHeight: printContainer.scrollHeight,
        x: 0,
        y: 0,
      });

      // Remove temporary container
      document.body.removeChild(printContainer);

      // Create PDF بدون حدود
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      // إزالة الهوامش الافتراضية
      pdf.setPage(1);
      
      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
     
      const widthRatio = pdfWidth / imgWidth;
      const scaledHeight = imgHeight * widthRatio;
      
      let imgX = 0; 
      let imgY = 0; 
      

      pdf.addImage(imgData, 'PNG', imgX, imgY, pdfWidth, scaledHeight);

      const fileName = `فاتورة-${subscriber.name || subscriber.id}-${Date.now()}.pdf`;
      pdf.save(fileName);

      toast({
        title: "تم إنشاء الفاتورة بنجاح",
        description: `تم تصدير فاتورة ${subscriber.name}`,
      });
    } catch (error) {
      console.error('Error generating invoice PDF:', error);
      toast({
        title: "خطأ",
        description: "فشل إنشاء الفاتورة",
        variant: "destructive",
      });
    }
  };

  const handleExportSingleSubscriberPDF = async (subscriber: Subscriber) => {
    try {
      toast({
        title: "جاري إنشاء PDF...",
        description: "يرجى الانتظار",
      });

      let price = subscriber.price || 0;
      const priceData = subscriptionPrices[subscriber.subscriptionType];
      if (priceData) {
        if (typeof priceData === 'object' && 'normal' in priceData) {
          price = subscriber.trainingType === 'VIP' ? (priceData.vip || price) : (priceData.normal || price);
        } else if (typeof priceData === 'number') {
          price = priceData;
        }
      }
      const displayPrice = subscriber.finalPrice !== undefined ? subscriber.finalPrice : price;

      const formatDate = (dateString: string) => {
        if (!dateString) return '-';
        try {
          const date = new Date(dateString);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}/${month}/${day}`;
        } catch {
          return dateString;
        }
      };

      const printContainer = document.createElement('div');
      printContainer.style.position = 'absolute';
      printContainer.style.left = '-9999px';
      printContainer.style.top = '0';
      printContainer.style.width = '800px';
      printContainer.style.backgroundColor = '#ffffff';
      printContainer.style.padding = '40px';
      printContainer.style.direction = 'rtl';
      printContainer.style.fontFamily = 'Arial, "Segoe UI", Tahoma, sans-serif';

      const title = document.createElement('h1');
      title.textContent = 'بيانات المشترك';
      title.style.textAlign = 'center';
      title.style.fontSize = '28px';
      title.style.marginBottom = '30px';
      title.style.color = '#000';
      title.style.fontWeight = 'bold';
      printContainer.appendChild(title);

      const detailsContainer = document.createElement('div');
      detailsContainer.style.fontSize = '16px';
      detailsContainer.style.lineHeight = '2';

      const details = [
        { label: 'الرقم التعريفي:', value: subscriber.id || '-' },
        { label: 'الاسم:', value: subscriber.name || '-' },
        { label: 'رقم الهاتف:', value: subscriber.phone || '-' },
        { label: 'البريد الإلكتروني:', value: subscriber.email || '-' },
        { label: 'نوع الاشتراك:', value: subscriber.subscriptionType || '-' },
        { label: 'نوع التدريب:', value: subscriber.trainingType === 'VIP' ? 'VIP' : 'عادي' },
        { label: 'السعر:', value: formatPrice(displayPrice, false) },
        { label: 'تاريخ البدء:', value: formatDate(subscriber.startDate) },
        { label: 'تاريخ الانتهاء:', value: formatDate(subscriber.endDate) },
        { label: 'الأيام المتبقية:', value: (subscriber.daysRemaining || 0).toString() },
        { label: 'الحالة:', value: subscriber.status || '-' },
      ];

      details.forEach(({ label, value }) => {
        const detailRow = document.createElement('div');
        detailRow.style.marginBottom = '15px';
        detailRow.style.display = 'flex';
        detailRow.style.gap = '15px';
        
        const labelSpan = document.createElement('span');
        labelSpan.textContent = label;
        labelSpan.style.fontWeight = 'bold';
        labelSpan.style.minWidth = '150px';
        labelSpan.style.color = '#000000';
        
        const valueSpan = document.createElement('span');
        valueSpan.textContent = value;
        valueSpan.style.color = '#000000';
        
        detailRow.appendChild(labelSpan);
        detailRow.appendChild(valueSpan);
        detailsContainer.appendChild(detailRow);
      });

      if (subscriber.notes) {
        const notesDiv = document.createElement('div');
        notesDiv.style.marginTop = '25px';
        notesDiv.style.paddingTop = '25px';
        notesDiv.style.borderTop = '2px solid #ddd';
        
        const notesLabel = document.createElement('div');
        notesLabel.textContent = 'ملاحظات:';
        notesLabel.style.fontWeight = 'bold';
        notesLabel.style.marginBottom = '10px';
        notesLabel.style.fontSize = '16px';
        notesLabel.style.color = '#000000'; 
        
        const notesValue = document.createElement('div');
        notesValue.textContent = subscriber.notes;
        notesValue.style.fontSize = '14px';
        notesValue.style.color = '#333333'; 
        notesValue.style.lineHeight = '1.6';
        
        notesDiv.appendChild(notesLabel);
        notesDiv.appendChild(notesValue);
        detailsContainer.appendChild(notesDiv);
      }

      const footer = document.createElement('div');
      footer.style.marginTop = '30px';
      footer.style.paddingTop = '20px';
      footer.style.borderTop = '1px solid #ddd';
      footer.style.fontSize = '12px';
      footer.style.color = '#666';
      footer.textContent = `تم إنشاء التقرير في: ${new Date().toLocaleDateString('ar-IQ')}`;
      
      printContainer.appendChild(detailsContainer);
      printContainer.appendChild(footer);
      document.body.appendChild(printContainer);

      await new Promise(resolve => setTimeout(resolve, 100));

      const canvas = await html2canvas(printContainer, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });

      document.body.removeChild(printContainer);

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min((pdfWidth - 20) / imgWidth, (pdfHeight - 20) / imgHeight);
      const imgX = (pdfWidth - imgWidth * ratio) / 2;
      const imgY = 10;

      pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio);

      const fileName = `مشترك-${subscriber.name || subscriber.id}-${Date.now()}.pdf`;
      pdf.save(fileName);

      toast({
        title: "تم إنشاء PDF بنجاح",
        description: `تم تصدير بيانات ${subscriber.name}`,
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "خطأ",
        description: "فشل إنشاء PDF",
        variant: "destructive",
      });
    }
  };

  const totalAmount = useMemo(() => {
    return sortedSubscribers.reduce((sum, sub) => {
      const priceData = subscriptionPrices[sub.subscriptionType];
      let price = sub.price || 0;
      
      if (priceData) {
        if (typeof priceData === 'object' && 'normal' in priceData) {
          price = priceData.normal || price;
        } else if (typeof priceData === 'number') {
          price = priceData;
        }
      }
      
      return sum + price;
    }, 0);
  }, [sortedSubscribers, subscriptionPrices]);

  const statusCounts = useMemo(() => ({
    total: sortedSubscribers.length,
    active: sortedSubscribers.filter(s => s.status === "نشط").length,
    expired: sortedSubscribers.filter(s => s.status === "منتهي").length,
    pending: sortedSubscribers.filter(s => s.status === "قيد المراجعة").length,
  }), [sortedSubscribers]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-1">إدارة المشتركين</h1>
          <p className="text-sm text-muted-foreground">عرض وإدارة جميع المشتركين</p>
        </div>
        <div className="flex items-center gap-2">
          <ServiceSettingsDialog />
          <Button
            onClick={handleExportToPDF}
            variant="outline"
            className="h-9 text-sm"
          >
            <Printer className="ml-2 h-4 w-4" />
            تصدير PDF
          </Button>
          <Button
            onClick={() => handleOpenDrawer()}
            className="gradient-primary text-white shadow-glow h-9 text-sm"
          >
            <UserPlus className="ml-2 h-4 w-4" />
            إضافة مشترك
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div onClick={() => handleStatCardClick("all")} className="cursor-pointer">
          <StatsCard {...statsCards[0]} />
        </div>
        <div onClick={() => handleStatCardClick("active")} className="cursor-pointer">
          <StatsCard {...statsCards[1]} />
        </div>
        <div onClick={() => handleStatCardClick("expired")} className="cursor-pointer">
          <StatsCard {...statsCards[2]} />
        </div>
        <div onClick={() => handleStatCardClick("pending")} className="cursor-pointer">
          <StatsCard {...statsCards[3]} />
        </div>
        <div onClick={() => handleStatCardClick("expiring-soon")} className="cursor-pointer">
          <StatsCard {...statsCards[4]} />
        </div>
        <div onClick={() => handleStatCardClick("archive")} className="cursor-pointer">
          <StatsCard {...statsCards[5]} />
        </div>
      </div>

      <Card className="p-4 gradient-card border-border">
        <div className="flex flex-col md:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="البحث بالاسم، رقم الهاتف، أو الرقم التعريفي..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pr-10 h-9 text-sm"
              dir="rtl"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-[180px] h-9 text-sm">
              <SelectValue placeholder="حالة الاشتراك" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الحالات</SelectItem>
              <SelectItem value="active">نشط</SelectItem>
              <SelectItem value="expired">منتهي</SelectItem>
              <SelectItem value="pending">قيد المراجعة</SelectItem>
              <SelectItem value="expiring-soon">سينتهي قريباً (7 أيام)</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full md:w-[200px] h-9 text-sm">
              <SelectValue placeholder="ترتيب حسب" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="h-3 w-3" />
                  <span>الاسم (أ-ي)</span>
                </div>
              </SelectItem>
              <SelectItem value="id">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="h-3 w-3" />
                  <span>الرقم التعريفي</span>
                </div>
              </SelectItem>
              <SelectItem value="days-desc">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="h-3 w-3" />
                  <span>الأيام (تنازلي)</span>
                </div>
              </SelectItem>
              <SelectItem value="days-asc">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="h-3 w-3" />
                  <span>الأيام (تصاعدي)</span>
                </div>
              </SelectItem>
              <SelectItem value="subscription-type">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="h-3 w-3" />
                  <span>نوع الاشتراك</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9">
                <Settings2 className="ml-2 h-4 w-4" />
                الأعمدة
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[200px]">
              <DropdownMenuLabel>إظهار/إخفاء الأعمدة</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={visibleColumns.id}
                onCheckedChange={(checked) =>
                  setVisibleColumns({ ...visibleColumns, id: checked })
                }
              >
                الرقم التعريفي
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={visibleColumns.name}
                onCheckedChange={(checked) =>
                  setVisibleColumns({ ...visibleColumns, name: checked })
                }
              >
                المشترك
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={visibleColumns.phone}
                onCheckedChange={(checked) =>
                  setVisibleColumns({ ...visibleColumns, phone: checked })
                }
              >
                رقم الهاتف
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={visibleColumns.subscriptionType}
                onCheckedChange={(checked) =>
                  setVisibleColumns({ ...visibleColumns, subscriptionType: checked })
                }
              >
                نوع الاشتراك
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={visibleColumns.price}
                onCheckedChange={(checked) =>
                  setVisibleColumns({ ...visibleColumns, price: checked })
                }
              >
                السعر
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={visibleColumns.trainingType}
                onCheckedChange={(checked) =>
                  setVisibleColumns({ ...visibleColumns, trainingType: checked })
                }
              >
                نوع التدريب
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={visibleColumns.months}
                onCheckedChange={(checked) =>
                  setVisibleColumns({ ...visibleColumns, months: checked })
                }
              >
                عدد الأشهر
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={visibleColumns.daysRemaining}
                onCheckedChange={(checked) =>
                  setVisibleColumns({ ...visibleColumns, daysRemaining: checked })
                }
              >
                الأيام المتبقية
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={visibleColumns.status}
                onCheckedChange={(checked) =>
                  setVisibleColumns({ ...visibleColumns, status: checked })
                }
              >
                الحالة
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={visibleColumns.actions}
                onCheckedChange={(checked) =>
                  setVisibleColumns({ ...visibleColumns, actions: checked })
                }
              >
                الإجراءات
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="overflow-x-auto">
          {loading && sortedSubscribers.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                {visibleColumns.id && <TableHead className="text-right text-xs">الرقم التعريفي</TableHead>}
                {visibleColumns.name && <TableHead className="text-right text-xs">المشترك</TableHead>}
                {visibleColumns.phone && <TableHead className="text-right text-xs">رقم الهاتف</TableHead>}
                {visibleColumns.subscriptionType && <TableHead className="text-right text-xs">نوع الاشتراك</TableHead>}
                {visibleColumns.price && <TableHead className="text-right text-xs">السعر</TableHead>}
                {visibleColumns.trainingType && <TableHead className="text-right text-xs">نوع التدريب</TableHead>}
                {visibleColumns.months && <TableHead className="text-right text-xs">عدد الأشهر</TableHead>}
                {visibleColumns.daysRemaining && <TableHead className="text-right text-xs">الأيام المتبقية</TableHead>}
                {visibleColumns.status && <TableHead className="text-right text-xs">الحالة</TableHead>}
                {visibleColumns.actions && <TableHead className="text-right text-xs">الإجراءات</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedSubscribers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={Object.values(visibleColumns).filter(Boolean).length} className="text-center py-12">
                    <p className="text-muted-foreground">لا توجد بيانات</p>
                  </TableCell>
                </TableRow>
              ) : (
              sortedSubscribers
                .filter(subscriber => subscriber && subscriber.id) // Filter out invalid subscribers
                .map((subscriber) => {
                const isExpiringSoon = (subscriber.daysRemaining || 0) > 0 && (subscriber.daysRemaining || 0) <= 7;
                const isExpired = subscriber.status === "منتهي";
                return (
                <TableRow 
                  key={subscriber.id || Math.random()} 
                  className={`border-border hover:bg-muted/30 transition-all ${
                    isExpiringSoon ? "bg-destructive/10 animate-pulse" : ""
                  } ${
                    isExpired ? "bg-gray-500/5 opacity-70 animate-pulse" : ""
                  }`}
                >
                  {visibleColumns.id && (
                    <TableCell className="text-sm font-mono text-muted-foreground">
                      #{subscriber.id ? (subscriber.id.length > 8 ? subscriber.id.substring(0, 8) : subscriber.id) : 'N/A'}
                    </TableCell>
                  )}
                  {visibleColumns.name && (
                    <TableCell className="text-sm">
                      <button
                        onClick={() => handleOpenDrawer(subscriber)}
                        className="flex items-center gap-3 hover:opacity-80 transition-opacity"
                      >
                        <Avatar className="h-9 w-9">
                          {subscriber.avatar ? (
                            <SubscriberAvatarImage 
                              src={subscriber.avatar}
                              alt={subscriber.name}
                            />
                          ) : null}
                          <AvatarFallback className="text-xs font-bold bg-primary/10 text-primary">
                            {getInitials(subscriber.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{subscriber.name}</span>
                      </button>
                    </TableCell>
                  )}
                  {visibleColumns.phone && (
                    <TableCell>
                      <div className="relative group">
                        <button
                          onClick={() => handleOpenWhatsApp(subscriber.phone, subscriber.name)}
                          className="text-xs font-medium hover:scale-105 transition-all flex items-center gap-2 cursor-pointer"
                          dir="ltr"
                        >
                          <span className="text-foreground">{subscriber.phone}</span>
                        </button>
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap bg-success text-success-foreground rounded-lg px-3 py-1.5 shadow-lg z-50 pointer-events-none">
                          <div className="flex items-center gap-1.5">
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span className="text-[11px] font-medium">تواصل على واتساب</span>
                          </div>
                          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-success"></div>
                        </div>
                      </div>
                    </TableCell>
                  )}
                  {visibleColumns.subscriptionType && (
                    <TableCell>
                      {(() => {
                        const badge = getSubscriptionTypeBadge(subscriber.subscriptionType);
                        const Icon = badge.icon;
                        return (
                          <Badge variant="outline" className={`text-xs whitespace-nowrap ${badge.className}`}>
                            <Icon className="ml-1 h-3 w-3" />
                            {subscriber.subscriptionType}
                          </Badge>
                        );
                      })()}
                    </TableCell>
                  )}
                  {visibleColumns.price && (
                    <TableCell className="text-xs font-medium" dir="ltr">
                      {(() => {
                        const priceData = subscriptionPrices[subscriber.subscriptionType];
                        let price = subscriber.price || 0;
                        
                        if (priceData) {
                          if (typeof priceData === 'object' && 'normal' in priceData) {
                            // New structure: { normal, vip, isActive }
                            price = priceData.normal || price;
                          } else if (typeof priceData === 'number') {
                            // Old structure: number
                            price = priceData;
                          }
                        }
                        
                        // Use finalPrice if discount exists, otherwise use original price
                        const displayPrice = subscriber.finalPrice !== undefined ? subscriber.finalPrice : price;
                        const hasDiscount = subscriber.discountInfo?.hasDiscount || (subscriber.discount && subscriber.discountAmount && subscriber.discountAmount > 0);
                        
                        return (
                          <div className="flex flex-col gap-1">
                            {hasDiscount ? (
                              <>
                                <span className="text-xs text-muted-foreground line-through">{formatPrice(price)}</span>
                                <span className="text-success font-semibold">{formatPrice(displayPrice)}</span>
                                {subscriber.discountInfo && (
                                  <span className="text-xs text-warning">
                                    خصم: {subscriber.discountInfo.type === 'percentage' 
                                      ? `${subscriber.discountInfo.value}%`
                                      : formatPrice(subscriber.discountInfo.amount, false)}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-success font-semibold">{formatPrice(price)}</span>
                            )}
                          </div>
                        );
                      })()}
                    </TableCell>
                  )}
                  {visibleColumns.trainingType && (
                    <TableCell>
                      {(() => {
                        const badge = getTrainingBadge(subscriber.trainingType);
                        const Icon = badge.icon;
                        return (
                          <Badge variant="outline" className={`text-xs whitespace-nowrap ${badge.className}`}>
                            <Icon className="ml-1 h-3 w-3" />
                            {subscriber.trainingType === "VIP" ? "VIP" : "عادي"}
                          </Badge>
                        );
                      })()}
                    </TableCell>
                  )}
                  {visibleColumns.months && (
                    <TableCell className="text-xs font-medium text-primary">
                      {(() => {
                        const months = calculateMonths(subscriber);
                        if (months === 0) {
                          return "أقل من شهر";
                        } else if (months < 1) {
                          const days = Math.round(months * 30);
                          return `${days} ${days === 1 ? 'يوم' : days === 2 ? 'يومان' : 'أيام'}`;
                        } else if (months === 1) {
                          return "شهر واحد";
                        } else if (months === 2) {
                          return "شهران";
                        } else if (months <= 10) {
                          return `${months} أشهر`;
                        } else {
                          return `${months} شهر`;
                        }
                      })()}
                    </TableCell>
                  )}
                  {visibleColumns.daysRemaining && (
                    <TableCell className="text-xs">
                      {(subscriber.daysRemaining || 0) > 0 && (subscriber.daysRemaining || 0) <= 7 ? (
                        <div className="flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3 text-warning animate-pulse" />
                          <span className="text-warning font-medium">
                            سينتهي قريباً خلال {subscriber.daysRemaining} {subscriber.daysRemaining === 1 ? "يوم" : "أيام"}
                          </span>
                        </div>
                      ) : (subscriber.daysRemaining || 0) <= 0 ? (
                        <span className="text-destructive font-medium">
                          منتهي
                        </span>
                      ) : (
                        <span className="text-foreground">
                          {subscriber.daysRemaining || 0} يوم
                        </span>
                      )}
                    </TableCell>
                  )}
                  {visibleColumns.status && (
                    <TableCell>
                      <Select
                        value={subscriber.status}
                        onValueChange={(value) => subscriber.id && handleStatusChange(subscriber.id, value)}
                      >
                        <SelectTrigger className="h-8 w-fit min-w-[130px] text-xs border-0 bg-transparent">
                          {(() => {
                            const statusBadge = getStatusBadge(subscriber.status);
                            const StatusIcon = statusBadge.icon;
                            return (
                              <Badge variant="outline" className={`text-xs whitespace-nowrap ${statusBadge.className}`}>
                                <StatusIcon className="ml-1 h-3 w-3" />
                                {statusBadge.label}
                              </Badge>
                            );
                          })()}
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="نشط">
                            <div className="flex items-center gap-2">
                              <CheckCircle className="h-4 w-4 text-success" />
                              <span>نشط</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="منتهي">
                            <div className="flex items-center gap-2">
                              <XCircle className="h-4 w-4 text-destructive" />
                              <span>منتهي</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="قيد المراجعة">
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-warning" />
                              <span>قيد المراجعة</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                  )}
                  {visibleColumns.actions && (
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <div className="group relative">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 transition-all"
                            onClick={() => handleOpenNotificationDialog(subscriber)}
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                          <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-popover border border-border text-popover-foreground px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                            إرسال تبليغ
                          </span>
                        </div>
                        
                        <div className="group relative">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 transition-all"
                            onClick={() => {
                              // Export invoice PDF
                              handleExportSubscriberInvoicePDF(subscriber);
                            }}
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                          <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-popover border border-border text-popover-foreground px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                            فاتورة
                          </span>
                        </div>

                        <div className="group relative">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-all"
                            onClick={() => {
                              setSubscriberToRenew(subscriber);
                              setRenewalDialogOpen(true);
                            }}
                          >
                            <RefreshCw className="h-4 w-4" />
                          </Button>
                          <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-popover border border-border text-popover-foreground px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                            تجديد الاشتراك
                          </span>
                        </div>

                        <div className="group relative">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-success hover:text-success hover:bg-success/10 transition-all"
                            onClick={() => handleOpenDrawer(subscriber)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-popover border border-border text-popover-foreground px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                            تعديل
                          </span>
                        </div>

                        <div className="group relative">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 transition-all"
                            onClick={() => subscriber.id && handleDeleteClick(subscriber.id, subscriber.name)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-popover border border-border text-popover-foreground px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                            حذف
                          </span>
                        </div>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              );
              })
              )}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableCell colSpan={visibleColumns.id ? 1 : 0} className="text-sm font-bold">
                  الإجمالي
                </TableCell>
                <TableCell colSpan={Object.values(visibleColumns).filter(Boolean).length - (visibleColumns.id ? 2 : 1)}>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="font-medium">
                      <span className="text-muted-foreground">المشتركين:</span> <span className="text-primary font-bold">{statusCounts.total}</span>
                    </span>
                    <span className="text-muted-foreground">|</span>
                    <span className="font-medium">
                      <span className="text-success">نشط:</span> <span className="font-bold">{statusCounts.active}</span>
                    </span>
                    <span className="font-medium">
                      <span className="text-destructive">منتهي:</span> <span className="font-bold">{statusCounts.expired}</span>
                    </span>
                    <span className="font-medium">
                      <span className="text-warning">قيد المراجعة:</span> <span className="font-bold">{statusCounts.pending}</span>
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-left" dir="ltr">
                  <span className="text-sm font-bold text-success">{formatPrice(totalAmount)}</span>
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          )}
        </div>
      </Card>

      <SubscriberDialog
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        subscriber={selectedSubscriber ? {
          ...selectedSubscriber,
          id: selectedSubscriber.id,
        } : null}
        subscriptionPrices={subscriptionPrices || {}}
        onSave={handleCreateOrUpdate}
      />

      {/* Renewal Dialog */}
      <RenewalDialog
        open={renewalDialogOpen}
        onOpenChange={setRenewalDialogOpen}
        subscriber={subscriberToRenew}
        onSuccess={() => {
          // Refresh subscribers list after renewal
          const statusMap: Record<string, string> = {
            "all": "",
            "active": "نشط",
            "expired": "منتهي",
            "pending": "قيد المراجعة",
          };
          
          dispatch(
            fetchSubscribers({
              page,
              limit: 20,
              search: searchTerm || undefined,
              status: statusFilter !== "all" ? statusMap[statusFilter] || statusFilter : undefined,
              sortBy: sortBy === "name" ? "createdAt" : sortBy,
              sortOrder: sortBy.includes("desc") ? "desc" : "asc",
            })
          );
        }}
      />

      {/* Notification Dialog */}
      <Dialog open={notificationDialogOpen} onOpenChange={setNotificationDialogOpen}>
        <DialogContent className="sm:max-w-[600px] gradient-card" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl">إرسال تبليغ للمشترك</DialogTitle>
            <DialogDescription>
              قم بمراجعة وتعديل الرسالة قبل إرسالها
            </DialogDescription>
          </DialogHeader>
          
          {selectedSubscriber && (
            <div className="space-y-4 mt-4">
              {/* Subscriber Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">اسم المشترك</p>
                  <p className="text-sm font-medium">{selectedSubscriber.name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">رقم الهاتف</p>
                  <p className="text-sm font-medium" dir="ltr">{selectedSubscriber.phone}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">نوع الاشتراك</p>
                  <p className="text-sm font-medium">{selectedSubscriber.subscriptionType}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">تاريخ الانتهاء</p>
                  <p className="text-sm font-medium">{selectedSubscriber.endDate}</p>
                </div>
              </div>

              {/* Message */}
              <div>
                <label className="text-sm font-medium mb-2 block">الرسالة</label>
                <Textarea
                  value={notificationMessage}
                  onChange={(e) => setNotificationMessage(e.target.value)}
                  className="min-h-[300px] text-sm"
                  dir="rtl"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setNotificationDialogOpen(false)}
                >
                  إلغاء
                </Button>
                <Button
                  onClick={handleSendNotification}
                  className="gradient-primary text-white"
                >
                  <Send className="ml-2 h-4 w-4" />
                  إرسال عبر واتساب
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="sm:max-w-[425px] gradient-card text-right" dir="rtl">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle className="text-xl flex items-center gap-2 justify-start text-right">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <span className="text-right">تأكيد الحذف</span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground text-right">
              هل أنت متأكد من حذف المشترك{" "}
              <span className="font-bold text-foreground">
                {subscriberToDelete?.name}
              </span>
              ؟
              <br />
              <span className="text-destructive font-medium">
                هذا الإجراء لا يمكن التراجع عنه.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2 sm:gap-2 justify-start items-center" >
            <AlertDialogCancel 
              onClick={() => {
                setDeleteDialogOpen(false);
                setSubscriberToDelete(null);
              }}
              className="order-2"
            >
              إلغاء
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 order-1 text-right"
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
