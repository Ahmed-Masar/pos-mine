// Example of how to use Redux in Subscribers page
// This shows the pattern to follow for all pages

import { useEffect, useState } from "react";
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
import { useToast } from "@/hooks/use-toast";

export default function Subscribers() {
  const dispatch = useAppDispatch();
  const { subscribers, stats, pagination, loading, error, subscriptionPrices } = useAppSelector(
    (state) => state.subscribers
  );
  const { toast } = useToast();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  // Fetch subscribers on mount and when filters change
  useEffect(() => {
    dispatch(
      fetchSubscribers({
        page,
        limit: 20,
        search: searchTerm || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
      })
    );
  }, [dispatch, page, searchTerm, statusFilter]);

  // Fetch subscription prices on mount
  useEffect(() => {
    dispatch(fetchSubscriptionPrices());
  }, [dispatch]);

  // Handle create
  const handleCreate = async (data: any) => {
    const result = await dispatch(createSubscriber(data));
    if (createSubscriber.fulfilled.match(result)) {
      toast({
        title: "تم الإنشاء بنجاح",
        description: "تم إضافة المشترك بنجاح",
      });
      // Refresh list
      dispatch(fetchSubscribers({ page, limit: 20 }));
    } else {
      toast({
        title: "خطأ",
        description: result.payload as string,
        variant: "destructive",
      });
    }
  };

  // Handle update
  const handleUpdate = async (id: string, data: any) => {
    const result = await dispatch(updateSubscriber({ id, data }));
    if (updateSubscriber.fulfilled.match(result)) {
      toast({
        title: "تم التحديث بنجاح",
        description: "تم تحديث بيانات المشترك بنجاح",
      });
    }
  };

  // Handle delete
  const handleDelete = async (id: string) => {
    const result = await dispatch(deleteSubscriber(id));
    if (deleteSubscriber.fulfilled.match(result)) {
      toast({
        title: "تم الحذف بنجاح",
        description: "تم حذف المشترك بنجاح",
      });
    }
  };

  // Handle status update
  const handleStatusChange = async (id: string, status: string) => {
    const result = await dispatch(updateSubscriberStatus({ id, status }));
    if (updateSubscriberStatus.fulfilled.match(result)) {
      toast({
        title: "تم التحديث",
        description: `تم تغيير حالة الاشتراك إلى ${status}`,
      });
    }
  };

  // Handle send notification
  const handleSendNotification = async (id: string, message: string, method: 'whatsapp' | 'sms' | 'email') => {
    const result = await dispatch(sendSubscriberNotification({ id, message, method }));
    if (sendSubscriberNotification.fulfilled.match(result)) {
      toast({
        title: "تم الإرسال",
        description: "تم إرسال التبليغ بنجاح",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Use subscribers, stats, pagination from Redux */}
      {/* Use loading state */}
      {/* Use error state */}
      {/* Your existing UI code */}
    </div>
  );
}

