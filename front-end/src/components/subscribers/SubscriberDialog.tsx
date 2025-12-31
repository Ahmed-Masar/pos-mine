import { useState, useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchSubscriptionPrices, fetchSubscriberHistory } from "@/store/slices/subscribersSlice";
import { formatPrice } from "@/utils/subscriptionTypes";
import { api } from "@/lib/api";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Upload, Trash2, CheckCircle2, XCircle, Printer, FileText, Download, Loader2 } from "lucide-react";

function ImageWithAuth({ src, alt, className, fallback }: { src: string; alt: string; className?: string; fallback: string }) {
  const [imageSrc, setImageSrc] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const previousBlobUrlRef = useRef<string | null>(null);

  useEffect(() => {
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

    if (src.startsWith('blob:') || src.startsWith('data:')) {
      setImageSrc(src);
      setLoading(false);
      setError(false);
      return;
    }

    const backendUrl = api.getImageUrl(src);
    
    if (backendUrl && backendUrl.includes('/api/upload/')) {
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
            previousBlobUrlRef.current = blobUrl; 
            setImageSrc(blobUrl);
            setError(false);
          } else {
            console.error('Failed to load image:', response.status, response.statusText);
            setError(true);
            setImageSrc(undefined);
          }
        } catch (err) {
          console.error('Error loading image:', err);
          setError(true);
          setImageSrc(undefined);
        } finally {
          setLoading(false);
        }
      };

      loadImageWithAuth();
    } else {
      setImageSrc(backendUrl || src);
      setLoading(false);
      setError(false);
    }

    return () => {
      if (previousBlobUrlRef.current) {
        URL.revokeObjectURL(previousBlobUrlRef.current);
        previousBlobUrlRef.current = null;
      }
    };
  }, [src]);


  if (loading || error || !imageSrc) {
    return (
      <AvatarImage 
        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C/svg%3E" 
        alt={alt}
        className={className || "h-full w-full object-cover"}
        style={{ opacity: 0 }}
      />
    );
  }

  return (
    <AvatarImage 
      src={imageSrc} 
      alt={alt}
      className={className || "h-full w-full object-cover"}
      onError={(e) => {
        console.error('Failed to load image:', imageSrc);
        setError(true);
      }}
      onLoad={() => {
        console.log('Image loaded successfully:', imageSrc);
      }}
    />
  );
}

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

interface Discount {
  type: 'amount' | 'percentage';
  value: number;
  reason?: string;
}

interface Subscriber {
  id?: string | number;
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
  birthDate?: string;
  birthPlace?: string;
  province?: string;
  district?: string;
  neighborhood?: string;
  alley?: string;
  house?: string;
  occupation?: string;
  maritalStatus?: string;
  weight?: string;
  height?: string;
  skinColor?: string;
  eyeColor?: string;
  hairColor?: string;
  isSmoker?: string;
  hasChronicDiseases?: string;
  healthNotes?: string;
  discount?: Discount | null;
  discountAmount?: number;
  finalPrice?: number;
  discountInfo?: {
    hasDiscount: boolean;
    type: string | null;
    value: number | null;
    amount: number;
    reason: string | null;
  };
}

interface SubscriberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscriber?: Subscriber | null;
  onSave?: (data: any) => void;
  subscriptionPrices?: Record<string, { normal: number; vip: number; isActive: boolean } | number>;
}

export function SubscriberDialog({
  open,
  onOpenChange,
  subscriber,
  onSave,
  subscriptionPrices: propPrices = {},
}: SubscriberDialogProps) {
  const { toast } = useToast();
  const dispatch = useAppDispatch();
  const { subscriptionPrices: reduxPrices } = useAppSelector((state) => state.subscribers);
  const subscriptionPrices = Object.keys(reduxPrices).length > 0 ? reduxPrices : propPrices;
  const printRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(subscriber?.avatar);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [hasNewAvatar, setHasNewAvatar] = useState(false); 
  const [selectedFile, setSelectedFile] = useState<File | null>(null); 
  
  const [subscriptionHistory, setSubscriptionHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyPagination, setHistoryPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  
  useEffect(() => {
    if (open) {
      dispatch(fetchSubscriptionPrices());
    }
  }, [open, dispatch]);

  useEffect(() => {
    if (open && subscriber && subscriber.id) {
      const initialPagination = { page: 1, limit: 20, total: 0, totalPages: 0 };
      setHistoryPagination(initialPagination);
      loadSubscriptionHistoryWithPagination(initialPagination);
    } else {
      setSubscriptionHistory([]);
    }
  }, [open, subscriber?.id]);

  useEffect(() => {
    if (open && subscriber && subscriber.id && historyPagination.page > 1) {
      loadSubscriptionHistoryWithPagination(historyPagination);
    }
  }, [historyPagination.page]);

  const loadSubscriptionHistoryWithPagination = async (pagination: { page: number; limit: number; total: number; totalPages: number }) => {
    if (!subscriber?.id) return;
    
    setHistoryLoading(true);
    try {
      const subscriberId = typeof subscriber.id === 'string' ? subscriber.id : String(subscriber.id);
      
      const result = await dispatch(fetchSubscriberHistory({ 
        id: subscriberId, 
        page: pagination.page, 
        limit: pagination.limit 
      }));
      
      if (fetchSubscriberHistory.fulfilled.match(result)) {
        setSubscriptionHistory(result.payload.history || []);
        setHistoryPagination(result.payload.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 });
      } else {
        toast({
          title: "خطأ",
          description: "فشل تحميل سجل الاشتراكات",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء تحميل سجل الاشتراكات",
        variant: "destructive",
      });
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadSubscriptionHistory = () => {
    loadSubscriptionHistoryWithPagination(historyPagination);
  };
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    phoneCode: "+964",
    email: "",
    
    birthDate: "",
    birthPlace: "",
    province: "",
    district: "",
    neighborhood: "",
    alley: "",
    house: "",
    
    occupation: "",
    maritalStatus: "",
    weight: "",
    height: "",
    skinColor: "",
    eyeColor: "",
    hairColor: "",
    
    isSmoker: "no",
    hasChronicDiseases: "no",
    healthNotes: "",
    
    subscriptionType: "",
    trainingType: "",
    status: "نشط",
    startDate: "",
    endDate: "",
    
    discountType: "" as 'amount' | 'percentage' | '',
    discountValue: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const formatDateForInput = (dateString: string | undefined): string => {
    if (!dateString) return "";
    
    try {
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return dateString;
      }
      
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
      let normalizedAvatar = subscriber.avatar;
      if (subscriber.avatar) {
        if (subscriber.avatar.includes('r2.cloudflarestorage.com') || subscriber.avatar.includes('cloudflare')) {
          try {
            const urlObj = new URL(subscriber.avatar);
            const pathParts = urlObj.pathname.split('/').filter(Boolean);
            const folderIndex = pathParts.findIndex(part => 
              ['subscribers', 'employees', 'inventory', 'avatars', 'documents'].includes(part)
            );
            if (folderIndex !== -1 && folderIndex < pathParts.length - 1) {
              const folder = pathParts[folderIndex];
              const filename = pathParts.slice(folderIndex + 1).join('/');
              normalizedAvatar = `/api/upload/${folder}/${filename}`;
            }
          } catch (error) {
            console.error('Error normalizing avatar URL:', error);
          }
        }
        else if (subscriber.avatar.startsWith('/api/upload/')) {
          normalizedAvatar = subscriber.avatar;
        }
      }
      // Only set avatarUrl if user hasn't selected a new image
      // This preserves newly selected images
      if (!hasNewAvatar && !selectedFile) {
        setAvatarUrl(normalizedAvatar);
      }
      // Reset selected file when opening existing subscriber
      setSelectedFile(null);
      setFormData({
        name: subscriber.name || "",
        phone: subscriber.phone || "",
        phoneCode: "+964",
        email: subscriber.email || "",
        birthDate: formatDateForInput(subscriber.birthDate),
        birthPlace: subscriber.birthPlace || "",
        province: subscriber.province || "",
        district: subscriber.district || "",
        neighborhood: subscriber.neighborhood || "",
        alley: subscriber.alley || "",
        house: subscriber.house || "",
        occupation: subscriber.occupation || "",
        maritalStatus: subscriber.maritalStatus || "",
        weight: subscriber.weight || "",
        height: subscriber.height || "",
        skinColor: subscriber.skinColor || "",
        eyeColor: subscriber.eyeColor || "",
        hairColor: subscriber.hairColor || "",
        isSmoker: subscriber.isSmoker || "no",
        hasChronicDiseases: subscriber.hasChronicDiseases || "no",
        healthNotes: subscriber.healthNotes || "",
        subscriptionType: subscriber.subscriptionType || "",
        trainingType: subscriber.trainingType || "",
        status: subscriber.status || "نشط",
        startDate: formatDateForInput(subscriber.startDate),
        endDate: formatDateForInput(subscriber.endDate),
        discountType: subscriber.discount?.type || "",
        discountValue: subscriber.discount?.value ? String(subscriber.discount.value) : "",
      });
    } else {
      // Only reset if dialog is opening for new subscriber (not editing)
      setAvatarUrl(undefined);
      setHasNewAvatar(false);
      setSelectedFile(null);
      setFormData({
        name: "",
        phone: "",
        phoneCode: "+964",
        email: "",
        birthDate: "",
        birthPlace: "",
        province: "",
        district: "",
        neighborhood: "",
        alley: "",
        house: "",
        occupation: "",
        maritalStatus: "",
        weight: "",
        height: "",
        skinColor: "",
        eyeColor: "",
        hairColor: "",
        isSmoker: "no",
        hasChronicDiseases: "no",
        healthNotes: "",
        subscriptionType: "",
        trainingType: "",
        status: "نشط",
        startDate: "",
        endDate: "",
        discountType: "",
        discountValue: "",
      });
    }
    // Reset hasNewAvatar when dialog closes or subscriber changes
    if (!open) {
      setHasNewAvatar(false);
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

  const validateAge = (birthDate: string): boolean => {
    if (!birthDate) return true; // optional field
    const today = new Date();
    const birth = new Date(birthDate);
    const age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    const actualAge = monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate()) 
      ? age - 1 
      : age;
    
    return actualAge >= 6 && actualAge <= 60;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const newErrors: Record<string, string> = {};

    // Validate required fields
    if (!formData.name || !formData.name.trim()) {
      newErrors.name = "الاسم الكامل مطلوب";
    }

    if (!formData.phone.trim() || !/^\d+$/.test(formData.phone)) {
      newErrors.phone = "رقم الهاتف مطلوب ويجب أن يحتوي على أرقام فقط";
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "البريد الإلكتروني غير صحيح";
    }

    if (!formData.subscriptionType) {
      newErrors.subscriptionType = "نوع الاشتراك مطلوب";
    }

    if (!formData.trainingType) {
      newErrors.trainingType = "نوع التدريب مطلوب";
    }

    if (!formData.startDate) {
      newErrors.startDate = "تاريخ البدء مطلوب";
    }

    if (!formData.endDate) {
      newErrors.endDate = "تاريخ الانتهاء مطلوب";
    }

    // Validate age
    if (formData.birthDate && !validateAge(formData.birthDate)) {
      newErrors.birthDate = "يجب أن يكون العمر بين 6 و 60 سنة";
    }

    // Validate numbers
    if (formData.weight && !/^\d+\.?\d*$/.test(formData.weight)) {
      newErrors.weight = "الوزن يجب أن يحتوي على أرقام فقط";
    }

    if (formData.height && !/^\d+\.?\d*$/.test(formData.height)) {
      newErrors.height = "الطول يجب أن يحتوي على أرقام فقط";
    }

    if (formData.house && !/^\d+$/.test(formData.house)) {
      newErrors.house = "رقم الدار يجب أن يحتوي على أرقام فقط";
    }

    // Validate discount
    if (formData.discountType && formData.discountValue) {
      const discountValue = parseFloat(formData.discountValue);
      if (isNaN(discountValue) || discountValue < 0) {
        newErrors.discountValue = "قيمة الخصم يجب أن تكون رقماً أكبر من أو يساوي 0";
      } else if (formData.discountType === 'percentage' && discountValue > 100) {
        newErrors.discountValue = "نسبة الخصم لا يمكن أن تتجاوز 100%";
      } else if (formData.discountType === 'amount') {
        // Get current price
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
        if (discountValue > currentPrice) {
          newErrors.discountValue = "مبلغ الخصم لا يمكن أن يتجاوز سعر الاشتراك";
        }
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


    // Prepare discount object
    // Only create discount if both type and value are provided and value is greater than 0
    let discount: Discount | null = null;
    if (formData.discountType && formData.discountValue && formData.discountValue.trim() !== "") {
      const discountValue = parseFloat(formData.discountValue);
      if (!isNaN(discountValue) && discountValue > 0) {
        discount = {
          type: formData.discountType as 'amount' | 'percentage',
          value: discountValue,
        };
      }
    }
    // If discount is null or invalid, ensure it's null (no discount)

    if (onSave) {
      // Prepare data without discount fields (they're sent separately)
      const { discountType, discountValue, ...dataToSend } = formData;
      
      // Upload image first if a new file was selected
      let avatarToSave: string | null = null;
      
      if (selectedFile) {
        // Upload the selected file
        setUploadingAvatar(true);
        try {
          const uploadResult = await api.uploadFile(
            selectedFile,
            'subscriber_photo',
            'subscribers'
          );

          if (uploadResult.success && uploadResult.data) {
            // Backend returns: { url: "/api/upload/subscribers/123.jpg", r2Url: "...", key: "..." }
            avatarToSave = uploadResult.data.url; // e.g., "/api/upload/subscribers/123.jpg"
            console.log('Image uploaded successfully:', avatarToSave);
          } else {
            console.error('Upload failed:', uploadResult.error);
            toast({
              title: "خطأ",
              description: uploadResult.error?.message || "فشل رفع الصورة",
              variant: "destructive",
            });
            setUploadingAvatar(false);
            return; // Don't save if upload failed
          }
        } catch (error: any) {
          console.error('Error uploading image:', error);
          toast({
            title: "خطأ",
            description: error.message || "فشل رفع الصورة",
            variant: "destructive",
          });
          setUploadingAvatar(false);
          return; // Don't save if upload failed
        } finally {
          setUploadingAvatar(false);
        }
      } else if (avatarUrl) {
        // No new file selected, but there's an existing avatar URL
        // Ensure avatar is a relative path (not R2 URL or blob URL)
        console.log('handleSubmit - Current avatarUrl:', avatarUrl);
        
        // If it's a blob URL (preview), it means user selected but didn't save - keep existing
        if (avatarUrl.startsWith('blob:') || avatarUrl.startsWith('data:')) {
          console.warn('Avatar is a preview URL, keeping existing avatar.');
          avatarToSave = subscriber?.avatar || null;
        }
        // If it's an R2 URL, extract the relative path
        else if (avatarUrl.includes('r2.cloudflarestorage.com') || avatarUrl.includes('cloudflare')) {
          try {
            const urlObj = new URL(avatarUrl);
            const pathParts = urlObj.pathname.split('/').filter(Boolean);
            const folderIndex = pathParts.findIndex(part => 
              ['subscribers', 'employees', 'inventory', 'avatars', 'documents'].includes(part)
            );
            if (folderIndex !== -1 && folderIndex < pathParts.length - 1) {
              const folder = pathParts[folderIndex];
              const filename = pathParts.slice(folderIndex + 1).join('/');
              avatarToSave = `/api/upload/${folder}/${filename}`;
            }
          } catch (error) {
            console.error('Error extracting avatar path from R2 URL:', error);
            avatarToSave = subscriber?.avatar || null;
          }
        }
        // If it's already a relative path, use it as is
        else if (avatarUrl.startsWith('/api/upload/')) {
          avatarToSave = avatarUrl;
        } else {
          // Keep existing avatar if URL format is unknown
          avatarToSave = subscriber?.avatar || null;
        }
      } else {
        // No avatar selected and no existing avatar - send null to remove avatar
        avatarToSave = null;
      }
      
      const dataToSave = { 
        ...dataToSend, 
        name: formData.name.trim(),
        avatar: avatarToSave, // Send null if no avatar, relative path if exists
        discount: discount || null,
      };
      
      console.log('Saving subscriber data:', {
        ...dataToSave,
        avatar: avatarToSave || 'no avatar',
        hadSelectedFile: !!selectedFile
      });
      
      onSave(dataToSave);
      
      // Clear selected file after successful save
      setSelectedFile(null);
      setHasNewAvatar(false);
    }

    toast({
      title: subscriber ? "تم التحديث بنجاح" : "تم الإضافة بنجاح",
      description: subscriber
        ? "تم تحديث بيانات المشترك"
        : "تم إضافة المشترك الجديد إلى النظام",
    });
    
    setErrors({});
    onOpenChange(false);
  };

  const getInitials = (name?: string) => {
    if (!name) return "مش";
    const parts = name.split(" ");
    return parts.slice(0, 2).map(p => p[0]).join("");
  };

  // Handle image selection (preview only, upload happens on save)
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast({
        title: "خطأ",
        description: "يرجى اختيار صورة بصيغة JPG, PNG أو WebP",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB max)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast({
        title: "خطأ",
        description: "حجم الصورة يجب أن يكون أقل من 5 ميجابايت",
        variant: "destructive",
      });
      return;
    }

    // Store file for upload on save
    setSelectedFile(file);
    setHasNewAvatar(true);

    // Show preview immediately
    const reader = new FileReader();
    reader.onload = (e) => {
      const previewUrl = e.target?.result as string;
      setAvatarUrl(previewUrl);
    };
    reader.readAsDataURL(file);

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handle image delete
  const handleImageDelete = async () => {
    if (!avatarUrl) return;

    // Clear selected file and avatar
    setSelectedFile(null);
    setAvatarUrl(undefined);
    setHasNewAvatar(false);
    
    toast({
      title: "نجح",
      description: "تم حذف الصورة",
    });
  };

  // Trigger file input click
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handlePrintPDF = async () => {
    if (!subscriber || !printRef.current) return;

    try {
      toast({
        title: "جاري إنشاء PDF...",
        description: "يرجى الانتظار",
      });

      const canvas = await html2canvas(printRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
      const imgX = (pdfWidth - imgWidth * ratio) / 2;
      const imgY = 10;

      pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio);
      pdf.save(`subscriber-${subscriber.name}-${Date.now()}.pdf`);

      toast({
        title: "تم إنشاء PDF بنجاح",
        description: "تم حفظ الملف",
      });
    } catch (error) {
      toast({
        title: "خطأ",
        description: "فشل إنشاء PDF",
        variant: "destructive",
      });
    }
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('ar-IQ', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    } catch {
      return dateString;
    }
  };

  // Format month from date
  const formatMonth = (dateString: string) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 
                          'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
      return `${date.getFullYear()} ${monthNames[date.getMonth()]}`;
    } catch {
      return dateString;
    }
  };

  const handleGenerateSubscriptionReport = async () => {
    if (!subscriber) return;

    try {
      toast({
        title: "جاري إنشاء التقرير...",
        description: "يرجى الانتظار",
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const history = subscriptionHistory;
      const pageWidth = pdf.internal.pageSize.getWidth();
      
      // Title
      pdf.setFontSize(16);
      pdf.text(`تقرير المشترك: ${subscriber.name}`, pageWidth / 2, 20, { align: 'center' });
      
      // Table headers
      pdf.setFontSize(10);
      let yPos = 40;
      const colWidths = [30, 40, 30, 35, 35];
      const headers = ['الشهر', 'النوع', 'السعر (دينار)', 'تاريخ البدء', 'تاريخ التجديد'];
      let xPos = 20;
      
      headers.forEach((header, i) => {
        pdf.text(header, xPos, yPos);
        xPos += colWidths[i];
      });
      
      yPos += 10;
      
      // Table data
      history.forEach((row) => {
        xPos = 20;
        pdf.text(formatMonth(row.startDate || row.createdAt), xPos, yPos);
        xPos += colWidths[0];
        pdf.text(row.subscriptionType || '', xPos, yPos);
        xPos += colWidths[1];
        pdf.text((row.finalPrice || row.price || 0).toLocaleString('en-US'), xPos, yPos);
        xPos += colWidths[2];
        pdf.text(formatDate(row.startDate || row.createdAt), xPos, yPos);
        xPos += colWidths[3];
        pdf.text(formatDate(row.renewedAt || row.createdAt), xPos, yPos);
        yPos += 10;
      });

      pdf.save(`subscription-report-${subscriber.name}-${Date.now()}.pdf`);

      toast({
        title: "تم إنشاء التقرير بنجاح",
        description: "تم حفظ الملف",
      });
    } catch (error) {
      toast({
        title: "خطأ",
        description: "فشل إنشاء التقرير",
        variant: "destructive",
      });
    }
  };


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] p-0 gap-0 bg-card/95 backdrop-blur-xl border-border animate-slide-up">
        <DialogHeader className="p-6 pb-4 border-b border-border">
          <DialogTitle className="text-xl font-bold text-right">
            {subscriber ? "تعديل بيانات المشترك" : "إضافة مشترك جديد"}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-140px)]">
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div ref={printRef} className="space-y-6">
            {/* Avatar Section */}
            <div className="flex flex-col items-center gap-4 pb-6 border-b border-border">
              <Label className="text-sm text-muted-foreground self-start">الصورة الشخصية</Label>
              <Avatar className="h-24 w-24">
                {avatarUrl ? (
                  <ImageWithAuth 
                    src={avatarUrl}
                    alt={subscriber?.name || formData.name || "صورة المشترك"}
                    className="h-full w-full object-cover rounded-full"
                    fallback={getInitials(subscriber?.name || formData.name)}
                  />
                ) : (
                  <AvatarImage 
                    src={api.getImageUrl(avatarUrl)} 
                    alt={subscriber?.name || formData.name || "صورة المشترك"}
                    className="object-cover"
                    onError={(e) => {
                      console.error('Failed to load image:', avatarUrl);
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                )}
                <AvatarFallback className="text-2xl font-bold bg-primary/10 text-primary">
                  {getInitials(subscriber?.name || formData.name)}
                </AvatarFallback>
              </Avatar>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
              <div className="flex gap-2">
                <Button 
                  type="button" 
                  variant="default" 
                  size="sm" 
                  className="text-xs"
                  onClick={handleUploadClick}
                  disabled={uploadingAvatar}
                >
                  {uploadingAvatar ? (
                    <>
                      <Loader2 className="ml-2 h-3 w-3 animate-spin" />
                      جاري الرفع...
                    </>
                  ) : (
                    <>
                      <Upload className="ml-2 h-3 w-3" />
                      رفع صورة
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* المعلومات الأساسية */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-right">المعلومات الأساسية</h3>
              
              <div className="space-y-2">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-xs text-destructive">* مطلوب</span>
                  <Label htmlFor="name" className="text-xs text-muted-foreground text-right">الاسم الكامل</Label>
                </div>
                <Input
                  id="name"
                  dir="rtl"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (errors.name) {
                      setErrors({ ...errors, name: "" });
                    }
                  }}
                  required
                  className={`h-10 text-sm bg-muted/30 text-right ${errors.name ? 'border-destructive' : ''}`}
                  placeholder="أدخل الاسم الكامل"
                />
                {errors.name && <p className="text-xs text-destructive text-right">{errors.name}</p>}
                <p className="text-xs text-muted-foreground text-right">الاسم الكامل مطلوب</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-xs text-muted-foreground">اختياري</span>
                  <Label htmlFor="email" className="text-xs text-muted-foreground text-right">البريد الإلكتروني</Label>
                </div>
                <Input
                  id="email"
                  type="email"
                  dir="ltr"
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value });
                    if (errors.email) {
                      setErrors({ ...errors, email: "" });
                    }
                  }}
                  className={`h-10 text-sm bg-muted/30 text-left ${errors.email ? 'border-destructive' : ''}`}
                  placeholder="example@domain.com"
                />
                {errors.email && <p className="text-xs text-destructive text-right">{errors.email}</p>}
                <p className="text-xs text-muted-foreground text-right">أدخل بريد إلكتروني صحيح للتواصل</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-xs text-destructive">* مطلوب</span>
                  <Label className="text-xs text-muted-foreground text-right">رقم الهاتف</Label>
                </div>
                <div className="flex gap-2" dir="rtl">
                  <Input
                    type="tel"
                    dir="ltr"
                    value={formData.phone}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '');
                      setFormData({ ...formData, phone: value });
                      if (errors.phone) {
                        setErrors({ ...errors, phone: "" });
                      }
                    }}
                    required
                    className={`flex-1 h-10 text-sm bg-muted/30 text-left ${errors.phone ? 'border-destructive' : ''}`}
                    placeholder="7XX XXX XXXX"
                    maxLength={10}
                  />
                  <Select
                    value={formData.phoneCode}
                    onValueChange={(value) => setFormData({ ...formData, phoneCode: value })}
                  >
                    <SelectTrigger className="w-[120px] h-10 text-sm bg-muted/30">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="+964">+964 🇮🇶</SelectItem>
                      <SelectItem value="+965">+965 🇰🇼</SelectItem>
                      <SelectItem value="+966">+966 🇸🇦</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {errors.phone && <p className="text-xs text-destructive text-right">{errors.phone}</p>}
                <div className="flex justify-between items-center">
                  <span className={`text-xs ${formData.phone.length > 10 ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {formData.phone.length}/10
                  </span>
                  <p className="text-xs text-muted-foreground text-right">أرقام فقط، 10 أرقام</p>
                </div>
              </div>
            </div>

            {/* معلومات الولادة والسكن */}
            <div className="space-y-4 pt-4 border-t border-border">
              <h3 className="text-sm font-bold text-right">معلومات الولادة والسكن</h3>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">اختياري</span>
                    <Label htmlFor="birthDate" className="text-xs text-muted-foreground text-right">تاريخ الولادة</Label>
                  </div>
                  <Input
                    id="birthDate"
                    type="date"
                    dir="rtl"
                    value={formData.birthDate}
                    max={new Date(new Date().setFullYear(new Date().getFullYear() - 6)).toISOString().split('T')[0]}
                    min={new Date(new Date().setFullYear(new Date().getFullYear() - 60)).toISOString().split('T')[0]}
                    onChange={(e) => {
                      setFormData({ ...formData, birthDate: e.target.value });
                      if (errors.birthDate) {
                        setErrors({ ...errors, birthDate: "" });
                      }
                    }}
                    className={`h-10 text-sm bg-muted/30 text-right ${errors.birthDate ? 'border-destructive' : ''}`}
                  />
                  {errors.birthDate && <p className="text-xs text-destructive text-right">{errors.birthDate}</p>}
                  <p className="text-xs text-muted-foreground text-right">يجب أن يكون العمر بين 6 و 60 سنة</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">اختياري</span>
                    <Label htmlFor="birthPlace" className="text-xs text-muted-foreground text-right">مكان الولادة</Label>
                  </div>
                  <Input
                    id="birthPlace"
                    dir="rtl"
                    value={formData.birthPlace}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^ء-ي\s]/g, '');
                      setFormData({ ...formData, birthPlace: value });
                    }}
                    className="h-10 text-sm bg-muted/30 text-right"
                    placeholder="المدينة"
                    maxLength={50}
                  />
                  <div className="flex justify-between items-center">
                    <span className={`text-xs ${formData.birthPlace.length > 50 ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {formData.birthPlace.length}/50
                    </span>
                    <p className="text-xs text-muted-foreground text-right">حروف عربية فقط</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-xs text-muted-foreground">اختياري</span>
                  <Label className="text-xs text-muted-foreground text-right">العنوان</Label>
                </div>
                <Input
                  dir="rtl"
                  value={formData.neighborhood}
                  onChange={(e) => setFormData({ ...formData, neighborhood: e.target.value })}
                  className="h-10 text-sm bg-muted/30 text-right"
                  placeholder="الشارع والمحلة"
                  maxLength={100}
                />
                <div className="flex justify-between items-center">
                  <span className={`text-xs ${formData.neighborhood.length > 100 ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {formData.neighborhood.length}/100
                  </span>
                  <p className="text-xs text-muted-foreground text-right">عنوان السكن الحالي</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-xs text-muted-foreground">اختياري</span>
                  <Label className="text-xs text-muted-foreground text-right">رقم الزقاق</Label>
                </div>
                <Input
                  dir="rtl"
                  value={formData.alley}
                  onChange={(e) => setFormData({ ...formData, alley: e.target.value })}
                  className="h-10 text-sm bg-muted/30 text-right"
                  placeholder="رقم الزقاق"
                  maxLength={20}
                />
                <div className="flex justify-between items-center">
                  <span className={`text-xs ${formData.alley.length > 20 ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {formData.alley.length}/20
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">اختياري</span>
                    <Label className="text-xs text-muted-foreground text-right">المحافظة</Label>
                  </div>
                  <Select
                    value={formData.province}
                    onValueChange={(value) => setFormData({ ...formData, province: value })}
                  >
                    <SelectTrigger className="h-10 text-sm bg-muted/30 text-right" dir="rtl">
                      <SelectValue placeholder="المحافظة" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="baghdad">بغداد</SelectItem>
                      <SelectItem value="basra">البصرة</SelectItem>
                      <SelectItem value="mosul">الموصل</SelectItem>
                      <SelectItem value="erbil">أربيل</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground text-right">اختر المحافظة</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">اختياري</span>
                    <Label className="text-xs text-muted-foreground text-right">رقم الدار</Label>
                  </div>
                  <Input
                    dir="rtl"
                    value={formData.house}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '');
                      setFormData({ ...formData, house: value });
                      if (errors.house) {
                        setErrors({ ...errors, house: "" });
                      }
                    }}
                    className={`h-10 text-sm bg-muted/30 text-right ${errors.house ? 'border-destructive' : ''}`}
                    placeholder="رقم الدار"
                    maxLength={10}
                  />
                  {errors.house && <p className="text-xs text-destructive text-right">{errors.house}</p>}
                  <div className="flex justify-between items-center">
                    <span className={`text-xs ${formData.house.length > 10 ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {formData.house.length}/10
                    </span>
                    <p className="text-xs text-muted-foreground text-right">أرقام فقط</p>
                  </div>
                </div>
              </div>
            </div>

            {/* المعلومات الشخصية */}
            <div className="space-y-4 pt-4 border-t border-border">
              <h3 className="text-sm font-bold text-right">المعلومات الشخصية</h3>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">اختياري</span>
                    <Label className="text-xs text-muted-foreground text-right">المهنة</Label>
                  </div>
                  <Input
                    dir="rtl"
                    value={formData.occupation}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^ء-ي\s]/g, '');
                      setFormData({ ...formData, occupation: value });
                    }}
                    className="h-10 text-sm bg-muted/30 text-right"
                    placeholder="المهنة"
                    maxLength={50}
                  />
                  <div className="flex justify-between items-center">
                    <span className={`text-xs ${formData.occupation.length > 50 ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {formData.occupation.length}/50
                    </span>
                    <p className="text-xs text-muted-foreground text-right">حروف عربية فقط</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">اختياري</span>
                    <Label className="text-xs text-muted-foreground text-right">الحالة الزوجية</Label>
                  </div>
                  <Select
                    value={formData.maritalStatus}
                    onValueChange={(value) => setFormData({ ...formData, maritalStatus: value })}
                  >
                    <SelectTrigger className="h-10 text-sm bg-muted/30 text-right" dir="rtl">
                      <SelectValue placeholder="اختر الحالة" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="أعزب">أعزب</SelectItem>
                      <SelectItem value="متزوج">متزوج</SelectItem>
                      <SelectItem value="مطلق">مطلق</SelectItem>
                      <SelectItem value="أرمل">أرمل</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground text-right">اختر حالة الزواج</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">اختياري</span>
                    <Label className="text-xs text-muted-foreground text-right">الوزن (كغ)</Label>
                  </div>
                  <Input
                    dir="rtl"
                    value={formData.weight}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^\d.]/g, '');
                      setFormData({ ...formData, weight: value });
                      if (errors.weight) {
                        setErrors({ ...errors, weight: "" });
                      }
                    }}
                    className={`h-10 text-sm bg-muted/30 text-right ${errors.weight ? 'border-destructive' : ''}`}
                    placeholder="الوزن"
                    maxLength={5}
                  />
                  {errors.weight && <p className="text-xs text-destructive text-right">{errors.weight}</p>}
                  <div className="flex justify-between items-center">
                    <span className={`text-xs ${formData.weight.length > 5 ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {formData.weight.length}/5
                    </span>
                    <p className="text-xs text-muted-foreground text-right">أرقام فقط (مثال: 75.5)</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">اختياري</span>
                    <Label className="text-xs text-muted-foreground text-right">الطول (سم)</Label>
                  </div>
                  <Input
                    dir="rtl"
                    value={formData.height}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^\d.]/g, '');
                      setFormData({ ...formData, height: value });
                      if (errors.height) {
                        setErrors({ ...errors, height: "" });
                      }
                    }}
                    className={`h-10 text-sm bg-muted/30 text-right ${errors.height ? 'border-destructive' : ''}`}
                    placeholder="الطول"
                    maxLength={5}
                  />
                  {errors.height && <p className="text-xs text-destructive text-right">{errors.height}</p>}
                  <div className="flex justify-between items-center">
                    <span className={`text-xs ${formData.height.length > 5 ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {formData.height.length}/5
                    </span>
                    <p className="text-xs text-muted-foreground text-right">أرقام فقط (مثال: 175)</p>
                  </div>
                </div>
              </div>
            </div>

            {/* المعلومات الصحية */}
            <div className="space-y-4 pt-4 border-t border-border">
              <h3 className="text-sm font-bold text-right">المعلومات الصحية</h3>
              
              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">اختياري</span>
                    <Label className="text-xs text-muted-foreground text-right">هل أنت مدخن؟</Label>
                  </div>
                  <div className="flex gap-3" dir="rtl">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, isSmoker: "yes" })}
                      className={`flex-1 h-10 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${
                        formData.isSmoker === "yes"
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-muted/30 hover:border-primary/50"
                      }`}
                    >
                      <CheckCircle2 className={`h-4 w-4 ${formData.isSmoker === "yes" ? "opacity-100" : "opacity-0"}`} />
                      <span className="text-sm font-medium">نعم</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, isSmoker: "no" })}
                      className={`flex-1 h-10 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${
                        formData.isSmoker === "no"
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-muted/30 hover:border-primary/50"
                      }`}
                    >
                      <XCircle className={`h-4 w-4 ${formData.isSmoker === "no" ? "opacity-100" : "opacity-0"}`} />
                      <span className="text-sm font-medium">لا</span>
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground text-right">اختر نعم إذا كنت مدخناً</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">اختياري</span>
                    <Label className="text-xs text-muted-foreground text-right">هل تعاني من أمراض مزمنة؟</Label>
                  </div>
                  <div className="flex gap-3" dir="rtl">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, hasChronicDiseases: "yes" })}
                      className={`flex-1 h-10 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${
                        formData.hasChronicDiseases === "yes"
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-muted/30 hover:border-primary/50"
                      }`}
                    >
                      <CheckCircle2 className={`h-4 w-4 ${formData.hasChronicDiseases === "yes" ? "opacity-100" : "opacity-0"}`} />
                      <span className="text-sm font-medium">نعم</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, hasChronicDiseases: "no" })}
                      className={`flex-1 h-10 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${
                        formData.hasChronicDiseases === "no"
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-muted/30 hover:border-primary/50"
                      }`}
                    >
                      <XCircle className={`h-4 w-4 ${formData.hasChronicDiseases === "no" ? "opacity-100" : "opacity-0"}`} />
                      <span className="text-sm font-medium">لا</span>
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground text-right">اختر نعم إذا كنت تعاني من أمراض مزمنة</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">اختياري</span>
                    <Label className="text-xs text-muted-foreground text-right">ملاحظات صحية إضافية</Label>
                  </div>
                  <Textarea
                    dir="rtl"
                    value={formData.healthNotes}
                    onChange={(e) => setFormData({ ...formData, healthNotes: e.target.value })}
                    className="min-h-[80px] text-sm bg-muted/30 resize-none text-right"
                    placeholder="أي ملاحظات صحية مهمة..."
                    maxLength={500}
                  />
                  <div className="flex justify-between items-center">
                    <span className={`text-xs ${formData.healthNotes.length > 500 ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {formData.healthNotes.length}/500
                    </span>
                    <p className="text-xs text-muted-foreground text-right">أي معلومات صحية مهمة (حد أقصى 500 حرف)</p>
                  </div>
                </div>
              </div>
            </div>

            {/* معلومات الاشتراك */}
            <div className="space-y-4 pt-4 border-t border-border">
              <h3 className="text-sm font-bold text-right">معلومات الاشتراك</h3>
              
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
                  {errors.subscriptionType && <p className="text-xs text-destructive text-right">{errors.subscriptionType}</p>}
                  <p className="text-xs text-muted-foreground text-right">اختر مدة الاشتراك</p>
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
                   <p className="text-xs text-muted-foreground text-right">اختر نوع التدريب المطلوب</p>
                 </div>
                 
                 {/* Price Display */}
                 {formData.subscriptionType && (() => {
                   // Get price based on subscription type and training type
                   const priceData = subscriptionPrices[formData.subscriptionType];
                   let basePrice = 0;
                   let vipPrice = 0;
                   
                   if (priceData && typeof priceData === 'object' && 'normal' in priceData) {
                     // New structure: { normal, vip, isActive }
                     basePrice = priceData.normal || 0;
                     vipPrice = priceData.vip || 0;
                   } else if (typeof priceData === 'number') {
                     // Old structure: number
                     basePrice = priceData;
                     const vipKey = `${formData.subscriptionType}_VIP`;
                     vipPrice = subscriptionPrices[vipKey] && typeof subscriptionPrices[vipKey] === 'number' 
                       ? subscriptionPrices[vipKey] as number 
                       : 0;
                   }
                   
                  const currentPrice = formData.trainingType === 'VIP' ? vipPrice : basePrice;
                  
                  // Calculate discount
                  let discountAmount = 0;
                  let finalPrice = currentPrice;
                  if (formData.discountType && formData.discountValue && formData.discountValue.trim() !== "") {
                    const discountValue = parseFloat(formData.discountValue);
                    if (!isNaN(discountValue) && discountValue > 0) {
                      if (formData.discountType === 'amount') {
                        discountAmount = Math.min(discountValue, currentPrice);
                      } else if (formData.discountType === 'percentage') {
                        discountAmount = Math.floor((currentPrice * Math.min(discountValue, 100)) / 100);
                      }
                      finalPrice = currentPrice - discountAmount;
                    }
                  }
                  
                  return currentPrice > 0 ? (
                    <div className="space-y-2 col-span-2">
                      <Label className="text-xs text-muted-foreground text-right">السعر</Label>
                      <div className="space-y-2">
                        <div className="h-10 px-3 rounded-md border bg-success/10 border-success/30 flex items-center justify-between text-sm font-bold text-success" dir="ltr">
                          <span className="text-xs text-muted-foreground">السعر الأصلي:</span>
                          <span>{formatPrice(currentPrice)}</span>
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
                      <p className="text-xs text-muted-foreground text-right">
                        {formData.trainingType === 'VIP' ? 'سعر VIP' : 'سعر عادي'} - {formData.subscriptionType}
                      </p>
                    </div>
                  ) : null;
                 })()}
                 
                 {/* Discount Section */}
                 {formData.subscriptionType && formData.trainingType && (
                   <div className="space-y-4 col-span-2 pt-4 border-t border-border">
                     <div className="flex items-center justify-end gap-2">
                       <span className="text-xs text-muted-foreground">اختياري</span>
                       <h3 className="text-sm font-bold text-right">الخصم</h3>
                     </div>
                     
                     <div className="p-3 rounded-lg bg-muted/30 border border-border">
                       <p className="text-xs text-muted-foreground text-right">
                         <span className="font-semibold text-foreground">ملاحظة:</span> إذا لم يتم إدخال أي قيمة في حقول الخصم، فلن يتم تطبيق أي خصم على السعر.
                       </p>
                     </div>
                     
                     <div className="grid grid-cols-2 gap-3">

                      <div className="space-y-2">
                          <div className="flex items-center justify-end gap-2">
                            <span className="text-xs text-muted-foreground">اختياري</span>
                            <Label className="text-xs text-muted-foreground text-right">
                              قيمة الخصم {formData.discountType === 'percentage' ? '(%)' : '(IQD)'}
                            </Label>
                          </div>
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
                         {formData.discountType && (
                           <p className="text-xs text-muted-foreground text-right">
                             {formData.discountType === 'percentage' 
                               ? 'أدخل النسبة (0-100%)'
                               : 'أدخل المبلغ بالدينار العراقي'}
                           </p>
                         )}
                       </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-end gap-2">
                            <span className="text-xs text-muted-foreground">اختياري</span>
                            <Label className="text-xs text-muted-foreground text-right">نوع الخصم</Label>
                          </div>
                         <Select
                           value={formData.discountType}
                           onValueChange={(value) => {
                             setFormData({ 
                               ...formData, 
                               discountType: value as 'amount' | 'percentage' | '',
                               discountValue: "",
                             });
                             if (errors.discountType) {
                               setErrors({ ...errors, discountType: "" });
                             }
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
                         {errors.discountType && <p className="text-xs text-destructive text-right">{errors.discountType}</p>}
                       </div>
                       
              
                     </div>
                     
                     {formData.discountType && (
                       <Button
                         type="button"
                         variant="outline"
                         size="sm"
                          onClick={() => {
                            setFormData({ 
                              ...formData, 
                              discountType: "",
                              discountValue: "",
                            });
                            setErrors({ ...errors, discountType: "", discountValue: "" });
                          }}
                         className="w-full text-xs"
                       >
                         إزالة الخصم
                       </Button>
                     )}
                   </div>
                 )}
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
                  />
                  {errors.startDate && <p className="text-xs text-destructive text-right">{errors.startDate}</p>}
                  <p className="text-xs text-muted-foreground text-right">تاريخ بدء الاشتراك</p>
                </div>
                        <div className="space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-muted-foreground">محسوب تلقائياً</span>
                    <Label className="text-xs text-muted-foreground text-right">تاريخ الانتهاء</Label>
                  </div>
                  <Input
                    type="date"
                    dir="rtl"
                    value={formData.endDate}
                    readOnly
                    className="h-10 text-sm bg-muted/50 text-right cursor-not-allowed opacity-70"
                  />
                  {errors.endDate && <p className="text-xs text-destructive text-right">{errors.endDate}</p>}
                  <p className="text-xs text-muted-foreground text-right">يتم حساب تاريخ الانتهاء تلقائياً بناءً على نوع الاشتراك وتاريخ البدء</p>
                </div>
         
                {subscriber && subscriber.daysRemaining !== undefined && (
                  <div className="space-y-2 col-span-2">
                    <Label className="text-xs text-muted-foreground text-right">الأيام المتبقية</Label>
                    <div className={`h-10 px-3 rounded-md border bg-muted/30 flex items-center text-sm font-medium text-right ${
                      subscriber.daysRemaining < 0 ? "text-destructive" : "text-foreground"
                    }`} dir="rtl">
                      {subscriber.daysRemaining} يوم
                    </div>
                    <p className="text-xs text-muted-foreground text-right">الأيام المتبقية على انتهاء الاشتراك</p>
                  </div>
                )}
                <div className="space-y-2 col-span-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs text-destructive">* مطلوب</span>
                    <Label className="text-xs text-muted-foreground text-right">الحالة</Label>
                  </div>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger className="h-10 text-sm bg-muted/30 text-right" dir="rtl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="نشط">نشط</SelectItem>
                      <SelectItem value="منتهي">منتهي</SelectItem>
                      <SelectItem value="قيد المراجعة">قيد المراجعة</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground text-right">حالة الاشتراك الحالية</p>
                 </div>
               </div>
             </div>

             {/* Subscription History - Only show for existing subscribers */}
             {subscriber && (
               <div className="space-y-4 pt-4 border-t border-border">
                 <div className="flex items-center justify-between">
                   <h3 className="text-sm font-bold text-right">سجل الاشتراكات</h3>
                   <Button
                     type="button"
                     variant="outline"
                     size="sm"
                     onClick={handleGenerateSubscriptionReport}
                     className="h-8 text-xs"
                   >
                     <Download className="ml-2 h-3 w-3" />
                     تقرير عن المشترك
                   </Button>
                 </div>
                 
                <Card className="p-4 bg-primary/5 border-primary/20">
                  <p className="text-xs text-muted-foreground text-center mb-1">إجمالي الاشتراكات</p>
                  <p className="text-3xl font-bold text-primary text-center">
                    {historyLoading ? (
                      <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                    ) : (
                      historyPagination.total || subscriptionHistory.length
                    )}
                  </p>
                </Card>

                {historyLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : subscriptionHistory.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <p className="text-sm">لا يوجد سجل اشتراكات</p>
                  </div>
                ) : (
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="text-right text-xs font-bold">الشهر</TableHead>
                          <TableHead className="text-right text-xs font-bold">نوع الاشتراك</TableHead>
                          <TableHead className="text-right text-xs font-bold">نوع التدريب</TableHead>
                          <TableHead className="text-right text-xs font-bold" dir="ltr">السعر</TableHead>
                          <TableHead className="text-right text-xs font-bold">تاريخ البدء</TableHead>
                          <TableHead className="text-right text-xs font-bold">تاريخ الانتهاء</TableHead>
                          <TableHead className="text-right text-xs font-bold">تاريخ التجديد</TableHead>
                          <TableHead className="text-right text-xs font-bold">الحالة</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {subscriptionHistory.map((row, index) => (
                          <TableRow key={row._id || index} className="hover:bg-muted/30">
                            <TableCell className="text-xs font-medium" dir="ltr">
                              {formatMonth(row.startDate || row.createdAt)}
                            </TableCell>
                            <TableCell className="text-xs">{row.subscriptionType || '-'}</TableCell>
                            <TableCell className="text-xs">
                              <Badge variant="outline" className="text-xs">
                                {row.trainingType === 'VIP' ? 'VIP' : 'عادي'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs font-medium text-success" dir="ltr">
                              {formatPrice(row.finalPrice || row.price || 0)}
                              {row.discountAmount > 0 && (
                                <span className="block text-xs text-muted-foreground line-through">
                                  {formatPrice(row.price || 0)}
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-xs" dir="ltr">
                              {formatDate(row.startDate || row.createdAt)}
                            </TableCell>
                            <TableCell className="text-xs" dir="ltr">
                              {formatDate(row.endDate)}
                            </TableCell>
                            <TableCell className="text-xs" dir="ltr">
                              {formatDate(row.renewedAt || row.createdAt)}
                            </TableCell>
                            <TableCell className="text-xs">
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${
                                  row.statusAtEnd === 'نشط' 
                                    ? 'bg-success/20 text-success border-success/30' 
                                    : 'bg-destructive/20 text-destructive border-destructive/30'
                                }`}
                              >
                                {row.statusAtEnd || 'منتهي'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {historyPagination.totalPages > 1 && (
                      <div className="flex items-center justify-between p-4 border-t">
                        <p className="text-xs text-muted-foreground">
                          صفحة {historyPagination.page} من {historyPagination.totalPages}
                        </p>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const newPage = historyPagination.page - 1;
                              setHistoryPagination(prev => ({ ...prev, page: newPage }));
                            }}
                            disabled={historyPagination.page <= 1 || historyLoading}
                            className="h-8 text-xs"
                          >
                            السابق
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const newPage = historyPagination.page + 1;
                              setHistoryPagination(prev => ({ ...prev, page: newPage }));
                            }}
                            disabled={historyPagination.page >= historyPagination.totalPages || historyLoading}
                            className="h-8 text-xs"
                          >
                            التالي
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
               </div>
             )}

            </div>
           </form>
        </ScrollArea>

        <DialogFooter className="p-6 pt-4 border-t border-border flex-row gap-2">
   
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 h-10"
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            onClick={handleSubmit}
            className="flex-1 h-10 gradient-primary text-white"
          >
            {subscriber ? "حفظ التغييرات" : "إضافة المشترك"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
