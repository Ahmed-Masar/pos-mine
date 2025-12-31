import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Edit, Trash2, Users, Building2, Loader2, Star } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { BranchDialog } from "./BranchDialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchBranches, deleteBranch, updateBranch } from "@/store/slices/branchesSlice";
import { useToast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";

export function BranchesTab() {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingBranch, setEditingBranch] = useState<any>(null);
  
  const { branches, loading, error } = useAppSelector((state) => state.branches);
  const debouncedSearch = useDebounce(searchQuery, 300);

  useEffect(() => {
    dispatch(fetchBranches(
      debouncedSearch && debouncedSearch.length >= 2 
        ? { search: debouncedSearch } 
        : undefined
    ));
  }, [dispatch, debouncedSearch]);

  const handleDelete = async (id: string) => {
    if (confirm("هل أنت متأكد من حذف هذا الفرع؟")) {
      try {
        await dispatch(deleteBranch(id)).unwrap();
        toast({
          title: "تم الحذف بنجاح",
          description: "تم حذف الفرع",
        });
        // Refresh branches after delete
        dispatch(fetchBranches(
          debouncedSearch && debouncedSearch.length >= 2 
            ? { search: debouncedSearch } 
            : undefined
        ));
      } catch (error: any) {
        toast({
          title: "خطأ في الحذف",
          description: error || "فشل في حذف الفرع",
          variant: "destructive",
        });
      }
    }
  };

  const handleEdit = (branch: any) => {
    setEditingBranch(branch);
    setDialogOpen(true);
  };

  const handleSetAsMain = async (branch: any) => {
    if (branch.isMain) {
      toast({
        title: "معلومات",
        description: "هذا الفرع هو الفرع الأساسي بالفعل",
      });
      return;
    }

    if (confirm(`هل تريد تعيين "${branch.name}" كفرع أساسي؟\nسيتم إلغاء تعيين الفرع الأساسي الحالي تلقائياً.`)) {
      try {
        // Find current main branch and unset it first
        const currentMainBranch = branches.find((b: any) => b.isMain && b.id !== branch.id);
        
        if (currentMainBranch) {
          // Unset current main branch
          await api.updateBranch(currentMainBranch.id, { isMain: false });
        }
        
        // Set new branch as main
        await api.updateBranch(branch.id, { isMain: true });
        
        toast({
          title: "تم التعيين بنجاح",
          description: `تم تعيين "${branch.name}" كفرع أساسي`,
        });
        
        // Refresh branches
        dispatch(fetchBranches(
          debouncedSearch && debouncedSearch.length >= 2 
            ? { search: debouncedSearch } 
            : undefined
        ));
      } catch (error: any) {
        toast({
          title: "خطأ في التعيين",
          description: error?.error?.message || "فشل في تعيين الفرع الأساسي",
          variant: "destructive",
        });
      }
    }
  };

  const formatStatus = (status: string) => {
    return status === "active" ? "نشط" : "متوقف";
  };

  return (
    <>
      <Card className="p-4 gradient-card border-border">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-bold">إدارة الفروع</h2>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="بحث عن فرع..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-9 h-9 text-sm"
              />
            </div>
            <Button
              onClick={() => {
                setEditingBranch(null);
                setDialogOpen(true);
              }}
              className="gradient-primary text-white shadow-glow h-9 text-sm whitespace-nowrap"
            >
              <Plus className="ml-2 h-4 w-4" />
              إضافة فرع
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-right text-xs">الشعار</TableHead>
                <TableHead className="text-right text-xs">اسم الفرع</TableHead>
                <TableHead className="text-right text-xs">المدينة</TableHead>
                <TableHead className="text-right text-xs">رقم الهاتف</TableHead>
                <TableHead className="text-right text-xs">النوع</TableHead>
                <TableHead className="text-right text-xs">الحالة</TableHead>
                <TableHead className="text-right text-xs">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
                  </TableCell>
                </TableRow>
              ) : branches.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    لا توجد فروع
                  </TableCell>
                </TableRow>
              ) : (
                branches.map((branch) => (
                  <TableRow key={branch.id} className="border-border hover:bg-muted/30">
                    <TableCell>
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="text-xs bg-primary/10 text-primary">
                          <Building2 className="h-5 w-5" />
                        </AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      <div className="flex items-center gap-2">
                        {branch.name}
                        {(branch as any).isMain && (
                          <Star className="h-4 w-4 text-primary fill-primary" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">{(branch as any).city || branch.address}</TableCell>
                    <TableCell className="text-xs text-muted-foreground text-right" dir="ltr">
                      {branch.phone}
                    </TableCell>
                    <TableCell>
                      {(branch as any).isMain ? (
                        <Badge
                          variant="outline"
                          className="text-xs bg-primary/20 text-primary border-primary/30 flex items-center gap-1 w-fit"
                        >
                          <Star className="h-3 w-3" />
                          أساسي
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-xs bg-muted/50 text-muted-foreground border-muted"
                        >
                          فرعي
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          branch.status === "active"
                            ? "bg-success/20 text-success border-success/30"
                            : "bg-muted/50 text-muted-foreground border-muted"
                        }`}
                      >
                        {formatStatus(branch.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                          onClick={() => handleEdit(branch)}
                          title="تعديل"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => handleDelete(branch.id)}
                          title="حذف"
                        >
                          <Trash2 className="h-4 w-4" />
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

      <BranchDialog 
        open={dialogOpen} 
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingBranch(null);
        }}
        branch={editingBranch}
        onSuccess={() => {
          dispatch(fetchBranches(
            debouncedSearch && debouncedSearch.length >= 2 
              ? { search: debouncedSearch } 
              : undefined
          ));
        }}
      />
    </>
  );
}
