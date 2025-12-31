import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Edit, Trash2, AlertTriangle, Loader2 } from "lucide-react";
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
import { InventoryItemDialog } from "./InventoryItemDialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchInventoryItems, deleteInventoryItem } from "@/store/slices/inventorySlice";
import { useToast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";

export function InventoryTab() {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingItem, setEditingItem] = useState<any>(null);
  
  const { items, loading, error } = useAppSelector((state) => state.inventory);
  const debouncedSearch = useDebounce(searchQuery, 300);

  useEffect(() => {
    dispatch(fetchInventoryItems({ search: debouncedSearch || undefined }));
  }, [dispatch, debouncedSearch]);

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, string> = {
      available: "متوفرة",
      low_stock: "منخفضة",
      out_of_stock: "غير متوفرة",
    };
    
    const styles: Record<string, string> = {
      available: "bg-success/20 text-success border-success/30",
      low_stock: "bg-warning/20 text-warning border-warning/30",
      out_of_stock: "bg-destructive/20 text-destructive border-destructive/30",
    };
    
    return styles[status] || styles.available;
  };

  const getStatusLabel = (status: string) => {
    const statusMap: Record<string, string> = {
      available: "متوفرة",
      low_stock: "منخفضة",
      out_of_stock: "غير متوفرة",
    };
    return statusMap[status] || status;
  };

  const handleDelete = async (id: string) => {
    if (confirm("هل أنت متأكد من حذف هذه المادة؟")) {
      try {
        await dispatch(deleteInventoryItem(id)).unwrap();
        toast({
          title: "تم الحذف بنجاح",
          description: "تم حذف المادة من المخزون",
        });
      } catch (error: any) {
        toast({
          title: "خطأ في الحذف",
          description: error || "فشل في حذف المادة",
          variant: "destructive",
        });
      }
    }
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setDialogOpen(true);
  };

  const lowStockItems = items.filter(
    (item) => item.status === "low_stock" || item.status === "out_of_stock"
  );

  return (
    <>
      <Card className="p-4 gradient-card border-border">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-bold">إدارة المخزون</h2>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="بحث عن مادة..."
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
              إضافة مادة
            </Button>
          </div>
        </div>

        {lowStockItems.length > 0 && (
          <div className="mb-4 p-3 bg-warning/10 border border-warning/30 rounded-lg flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 text-warning mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <p className="font-bold text-warning">تنبيه المخزون</p>
              <p className="text-xs text-muted-foreground">
                لديك {lowStockItems.length} مواد تحتاج إلى إعادة تعبئة
              </p>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-right text-xs">الصورة</TableHead>
                <TableHead className="text-right text-xs">اسم المادة</TableHead>
                <TableHead className="text-right text-xs">الكمية الحالية</TableHead>
                <TableHead className="text-right text-xs">الحد الأدنى</TableHead>
                <TableHead className="text-right text-xs">الموقع</TableHead>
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
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    لا توجد مواد في المخزون
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow key={item.id} className="border-border hover:bg-muted/30">
                    <TableCell>
                      <Avatar className="h-10 w-10">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                        ) : (
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {item.name.slice(0, 2)}
                          </AvatarFallback>
                        )}
                      </Avatar>
                    </TableCell>
                    <TableCell className="text-sm font-medium">{item.name}</TableCell>
                    <TableCell className="text-sm font-bold">{item.quantity}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{(item as any).minQuantity || '-'}</TableCell>
                    <TableCell className="text-xs">{(item as any).branchName || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-xs ${getStatusBadge((item as any).status || 'available')}`}>
                        {getStatusLabel((item as any).status || 'available')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                          onClick={() => handleEdit(item)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => handleDelete(item.id)}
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

      <InventoryItemDialog 
        open={dialogOpen} 
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingItem(null);
        }}
        item={editingItem}
        onSuccess={() => {
          dispatch(fetchInventoryItems({ search: debouncedSearch || undefined }));
        }}
      />
    </>
  );
}
