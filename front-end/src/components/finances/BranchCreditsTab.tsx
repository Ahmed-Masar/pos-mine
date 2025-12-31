import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Eye, Edit, Loader2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { TransferDetailsDialog } from "./TransferDetailsDialog";
import { TransferStatusDialog } from "./TransferStatusDialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchBranchCredits, fetchBranchTransfers } from "@/store/slices/branchesSlice";
import { useToast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";

export function BranchCreditsTab() {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedCredit, setSelectedCredit] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  
  const { credits, transfers, loading } = useAppSelector((state) => state.branches);
  const debouncedSearch = useDebounce(searchQuery, 300);

  useEffect(() => {
    const searchParams = debouncedSearch && debouncedSearch.length >= 2 
      ? { search: debouncedSearch } 
      : undefined;
    
    dispatch(fetchBranchCredits(searchParams));
    // Also fetch transfers with search to get credit transfers
    dispatch(fetchBranchTransfers(searchParams));
  }, [dispatch, debouncedSearch]);

  const getStatusBadge = (status: string) => {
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

  // Filter transfers to only show those with paymentMethod = "credit"
  const creditTransfers = transfers.filter((transfer) => transfer.paymentMethod === "credit");

  // Combine credits and credit transfers, prioritizing transfers
  // Note: Backend search already filters, so we just combine the results
  const allCredits = [...creditTransfers, ...credits];


  return (
    <>
      <Card className="p-4 gradient-card border-border">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-bold">المديونيات بالأجل</h2>
          <div className="relative w-full sm:w-auto">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="بحث عن عملية..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-9 h-9 text-sm"
            />
          </div>
        </div>


        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-right text-xs">رقم العملية</TableHead>
                <TableHead className="text-right text-xs">الفرع المدين</TableHead>
                <TableHead className="text-right text-xs">الفرع الدائن</TableHead>
                <TableHead className="text-right text-xs">المبلغ الكلي</TableHead>
                <TableHead className="text-right text-xs">تاريخ الاستحقاق</TableHead>
                <TableHead className="text-right text-xs">حالة الدفع</TableHead>
                <TableHead className="text-right text-xs">الحالة</TableHead>
                <TableHead className="text-right text-xs">التاريخ</TableHead>
                <TableHead className="text-right text-xs">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
                  </TableCell>
                </TableRow>
              ) : allCredits.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    لا توجد مديونيات
                  </TableCell>
                </TableRow>
              ) : (
                allCredits.map((credit) => {
                  // Check if this is a transfer (has fromBranchName) or a credit (has debtorBranchName)
                  const isTransfer = !!(credit as any).fromBranchName;
                  const debtorBranch = isTransfer ? (credit as any).fromBranchName : (credit as any).debtorBranchName;
                  const creditorBranch = isTransfer ? (credit as any).toBranchName : (credit as any).creditorBranchName;
                  const totalAmount = isTransfer ? ((credit as any).totalPrice || 0) : ((credit as any).totalAmount || 0);
                  const dueDate = (credit as any).dueDate || '-';
                  const status = credit.status || 'pending_approval';
                  const isPaid = (credit as any).isPaid || false;
                  
                  return (
                  <TableRow key={credit.id} className="border-border hover:bg-muted/30">
                    <TableCell className="text-sm font-mono font-bold">{credit.id}</TableCell>
                      <TableCell className="text-xs">{debtorBranch || '-'}</TableCell>
                      <TableCell className="text-xs">{creditorBranch || '-'}</TableCell>
                      <TableCell className="text-sm font-bold text-primary">
                        {totalAmount.toLocaleString()} د.ع
                    </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{dueDate}</TableCell>
                    <TableCell>
                        <Badge 
                          variant="outline" 
                          className={`text-xs ${
                            isPaid 
                              ? "bg-success/20 text-success border-success/30" 
                              : "bg-warning/20 text-warning border-warning/30"
                          }`}
                        >
                          {isPaid ? "مدفوع" : "غير مدفوع"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                        <Badge variant="outline" className={`text-xs ${getStatusBadge(status)}`}>
                          {getStatusLabel(status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {(credit as any).createdAt?.split('T')[0] || '-'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                            onClick={() => {
                              setSelectedCredit(credit);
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
                              setSelectedCredit(credit);
                              setStatusDialogOpen(true);
                            }}
                            title="تغيير الحالة"
                        >
                            <Edit className="h-4 w-4" />
                        </Button>
                        </div>
                    </TableCell>
                  </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <TransferDetailsDialog
        open={detailsDialogOpen}
        onOpenChange={(open) => {
          setDetailsDialogOpen(open);
          if (!open) setSelectedCredit(null);
        }}
        transfer={selectedCredit}
      />

      <TransferStatusDialog
        open={statusDialogOpen}
        onOpenChange={(open) => {
          setStatusDialogOpen(open);
          if (!open) setSelectedCredit(null);
        }}
        transfer={selectedCredit}
        onSuccess={async () => {
          try {
            const searchParams = debouncedSearch && debouncedSearch.length >= 2 
              ? { search: debouncedSearch } 
              : undefined;
            await dispatch(fetchBranchCredits(searchParams)).unwrap();
            await dispatch(fetchBranchTransfers(searchParams)).unwrap();
          } catch (error) {
            console.warn('Failed to refresh credits list:', error);
          }
        }}
      />
    </>
  );
}
