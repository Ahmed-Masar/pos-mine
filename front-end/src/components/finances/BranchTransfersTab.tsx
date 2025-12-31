import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Eye, Edit, Loader2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { TransferDialog } from "./TransferDialog";
import { TransferDetailsDialog } from "./TransferDetailsDialog";
import { TransferStatusDialog } from "./TransferStatusDialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchBranchTransfers } from "@/store/slices/branchesSlice";
import { useToast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";

export function BranchTransfersTab() {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedTransfer, setSelectedTransfer] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  
  const { transfers, loading } = useAppSelector((state) => state.branches);
  const debouncedSearch = useDebounce(searchQuery, 300);

  useEffect(() => {
    dispatch(fetchBranchTransfers(
      debouncedSearch && debouncedSearch.length >= 2 
        ? { search: debouncedSearch } 
        : undefined
    ));
  }, [dispatch, debouncedSearch]);

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, string> = {
      pending_approval: "قيد المراجعة",
      approved: "موافق",
      rejected: "مرفوض",
    };

    const styles: Record<string, string> = {
      pending_approval: "bg-warning/20 text-warning border-warning/30",
      approved: "bg-primary/20 text-primary border-primary/30",
      rejected: "bg-destructive/20 text-destructive border-destructive/30",
    };
    
    return styles[status] || "bg-muted/50 text-muted-foreground border-muted";
  };

  const getStatusLabel = (status: string) => {
    const statusMap: Record<string, string> = {
      pending_approval: "قيد المراجعة",
      approved: "موافق",
      rejected: "مرفوض",
    };
    return statusMap[status] || status;
  };

  return (
    <>
      <Card className="p-4 gradient-card border-border">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-bold">الطلبات بين الفروع</h2>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="بحث عن طلب..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-9 h-9 text-sm"
              />
            </div>
            <Button
              onClick={() => setDialogOpen(true)}
              className="gradient-primary text-white shadow-glow h-9 text-sm whitespace-nowrap"
            >
              <Plus className="ml-2 h-4 w-4" />
              طلب جديد
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-right text-xs">رقم العملية</TableHead>
                <TableHead className="text-right text-xs">من فرع</TableHead>
                <TableHead className="text-right text-xs">إلى فرع</TableHead>
                <TableHead className="text-right text-xs">المادة</TableHead>
                <TableHead className="text-right text-xs">الكمية</TableHead>
                <TableHead className="text-right text-xs">السعر الإجمالي</TableHead>
                <TableHead className="text-right text-xs">طريقة الدفع</TableHead>
                <TableHead className="text-right text-xs">الحالة</TableHead>
                <TableHead className="text-right text-xs">التاريخ</TableHead>
                <TableHead className="text-right text-xs">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
                  </TableCell>
                </TableRow>
              ) : transfers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                    لا توجد طلبات نقل
                  </TableCell>
                </TableRow>
              ) : (
                transfers.map((transfer) => (
                  <TableRow key={transfer.id} className="border-border hover:bg-muted/30">
                    <TableCell className="text-sm font-mono font-bold">{transfer.id}</TableCell>
                    <TableCell className="text-xs">{(transfer as any).fromBranchName || '-'}</TableCell>
                    <TableCell className="text-xs">{(transfer as any).toBranchName || '-'}</TableCell>
                    <TableCell className="text-sm">{(transfer as any).itemName || '-'}</TableCell>
                    <TableCell className="text-sm font-bold">{transfer.quantity || 0}</TableCell>
                    <TableCell className="text-sm font-bold text-primary">
                      {((transfer as any).totalPrice || 0).toLocaleString()} د.ع
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {transfer.paymentMethod === "cash" ? "نقدي" : transfer.paymentMethod === "credit" ? "أجل" : transfer.paymentMethod}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-xs ${getStatusBadge(transfer.status || '')}`}>
                        {getStatusLabel(transfer.status || '')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{(transfer as any).createdAt?.split('T')[0] || '-'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                          onClick={() => {
                            setSelectedTransfer(transfer);
                            setDetailsDialogOpen(true);
                          }}
                          title="عرض التفاصيل"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                          onClick={() => {
                            setSelectedTransfer(transfer);
                            setEditDialogOpen(true);
                          }}
                          title="تعديل الطلب"
                        >
                          <Edit className="h-4 w-4" />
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

      <TransferDialog 
        open={dialogOpen} 
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setSelectedTransfer(null);
        }}
        onSuccess={async () => {
          try {
            await dispatch(fetchBranchTransfers(
              debouncedSearch && debouncedSearch.length >= 2 
                ? { search: debouncedSearch } 
                : undefined
            )).unwrap();
          } catch (error) {
            console.warn('Failed to refresh transfers list:', error);
          }
        }}
      />

      <TransferDialog 
        open={editDialogOpen} 
        transfer={selectedTransfer}
        onOpenChange={(open) => {
          setEditDialogOpen(open);
          if (!open) setSelectedTransfer(null);
        }}
        onSuccess={async () => {
          try {
            await dispatch(fetchBranchTransfers(
              debouncedSearch && debouncedSearch.length >= 2 
                ? { search: debouncedSearch } 
                : undefined
            )).unwrap();
          } catch (error) {
            console.warn('Failed to refresh transfers list:', error);
          }
        }}
      />

      <TransferDetailsDialog
        open={detailsDialogOpen}
        onOpenChange={(open) => {
          setDetailsDialogOpen(open);
          if (!open) setSelectedTransfer(null);
        }}
        transfer={selectedTransfer}
      />

      <TransferStatusDialog
        open={statusDialogOpen}
        onOpenChange={(open) => {
          setStatusDialogOpen(open);
          if (!open) setSelectedTransfer(null);
        }}
        transfer={selectedTransfer}
        onSuccess={async () => {
          try {
            await dispatch(fetchBranchTransfers(
              debouncedSearch && debouncedSearch.length >= 2 
                ? { search: debouncedSearch } 
                : undefined
            )).unwrap();
          } catch (error) {
            console.warn('Failed to refresh transfers list:', error);
          }
        }}
      />
    </>
  );
}
