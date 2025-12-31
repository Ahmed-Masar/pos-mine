import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ShoppingCart, Building2, Star, Loader2, MapPin, Phone, Package, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchBranches } from "@/store/slices/branchesSlice";
import { fetchInventoryItems } from "@/store/slices/inventorySlice";
import { api } from "@/lib/api";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";

interface DirectSaleRecord {
  id: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  date: string;
  time: string;
}

export function DirectSalesTab() {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const [selectedItem, setSelectedItem] = useState("");
  const [quantity, setQuantity] = useState("");
  const [loading, setLoading] = useState(false);
  const [salesRecords, setSalesRecords] = useState<DirectSaleRecord[]>([]);
  const [loadingSales, setLoadingSales] = useState(false);
  
  const { branches, loading: branchesLoading } = useAppSelector((state) => state.branches);
  const { items: allInventoryItems } = useAppSelector((state) => state.inventory);

  useEffect(() => {
    dispatch(fetchBranches(undefined));
  }, [dispatch]);

  // Find main branch (assuming first branch or one marked as main)
  const mainBranch = branches.find((branch: any) => branch.isMain) || branches[0];

  // Fetch inventory items for main branch only
  useEffect(() => {
    if (mainBranch?.id) {
      dispatch(fetchInventoryItems({ branchId: mainBranch.id }));
    }
  }, [dispatch, mainBranch?.id]);

  // Fetch direct sales log
  useEffect(() => {
    const fetchSalesLog = async () => {
      if (!mainBranch?.id) return;
      
      setLoadingSales(true);
      try {
        const response = await api.getDirectSales({ 
          branchId: mainBranch.id,
          page: 1,
          limit: 50
        });
        
        if (response.success && response.data?.sales) {
          const formattedSales = response.data.sales.map((sale: any) => ({
            id: sale.id,
            itemName: sale.itemName,
            quantity: sale.quantity,
            unitPrice: sale.unitPrice,
            totalPrice: sale.totalPrice,
            date: sale.date,
            time: sale.time,
          }));
          setSalesRecords(formattedSales);
        }
      } catch (error) {
        console.error('Failed to fetch sales log:', error);
      } finally {
        setLoadingSales(false);
      }
    };

    fetchSalesLog();
  }, [mainBranch?.id]);

  // Filter inventory items to show only main branch items
  const inventoryItems = mainBranch?.id 
    ? allInventoryItems.filter((item: any) => item.branchId === mainBranch.id)
    : [];

  const handleSubmitSale = async () => {
    if (!selectedItem || !quantity || parseInt(quantity) <= 0) {
      toast({
        title: "خطأ في البيانات",
        description: "يرجى إدخال مادة وكمية صحيحة",
        variant: "destructive",
      });
      return;
    }

    const selectedInventoryItem = inventoryItems.find((item) => item.id === selectedItem);
    if (!selectedInventoryItem) {
      toast({
        title: "خطأ",
        description: "المادة المحددة غير موجودة",
        variant: "destructive",
      });
      return;
    }

    if (parseInt(quantity) > selectedInventoryItem.quantity) {
      toast({
        title: "خطأ في الكمية",
        description: `الكمية المتاحة: ${selectedInventoryItem.quantity}`,
        variant: "destructive",
      });
      return;
    }

    if (!mainBranch?.id) {
      toast({
        title: "خطأ",
        description: "لا يوجد فرع أساسي",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const qty = parseInt(quantity);
      const unitPrice = selectedInventoryItem.unitPrice || 0;
      const totalPrice = unitPrice * qty;
      
      const saleData = {
        branchId: mainBranch.id,
        itemId: selectedItem,
        quantity: qty,
        unitPrice: unitPrice,
        totalPrice: totalPrice,
      };

      const response = await api.createDirectSale(saleData);

      if (response.success && response.data) {
        const newSale: DirectSaleRecord = {
          id: response.data.id,
          itemName: response.data.itemName,
          quantity: response.data.quantity,
          unitPrice: response.data.unitPrice,
          totalPrice: response.data.totalPrice,
          date: response.data.date,
          time: response.data.time,
        };

        setSalesRecords((prev) => [newSale, ...prev]);
        
        // Refresh inventory to show updated quantities
        dispatch(fetchInventoryItems({ branchId: mainBranch.id }));
        
        toast({
          title: "تم البيع بنجاح",
          description: `تم بيع ${quantity} من ${selectedInventoryItem.name}`,
        });
        setSelectedItem("");
        setQuantity("");
      } else {
        throw new Error(response.error?.message || "فشل في إتمام عملية البيع");
      }
    } catch (error: any) {
      const errorMessage = error.message || "حدث خطأ أثناء إتمام عملية البيع";
      
      // Handle specific error codes
      if (errorMessage.includes('NOT_MAIN_BRANCH')) {
        toast({
          title: "غير مسموح",
          description: "البيع المباشر متاح فقط للفرع الأساسي",
          variant: "destructive",
        });
      } else if (errorMessage.includes('INSUFFICIENT_QUANTITY')) {
        const availableQty = errorMessage.match(/\d+/)?.[0];
        toast({
          title: "خطأ في الكمية",
          description: `الكمية المتاحة: ${availableQty || selectedInventoryItem.quantity}`,
          variant: "destructive",
        });
      } else if (errorMessage.includes('ITEM_NOT_FOUND')) {
        toast({
          title: "خطأ",
          description: "المادة المحددة غير موجودة في مخزون الفرع",
          variant: "destructive",
        });
      } else {
        toast({
          title: "خطأ",
          description: errorMessage,
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {branchesLoading ? (
        <Card className="p-8 gradient-card border-border">
          <div className="flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </Card>
      ) : !mainBranch ? (
        <Card className="p-8 gradient-card border-border">
          <div className="text-center text-muted-foreground">
            <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">لا يوجد فرع أساسي</p>
            <p className="text-sm mt-2">يرجى إضافة فرع أساسي أولاً</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card className="p-6 gradient-card border-border">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-start gap-4 flex-1">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-lg bg-primary/10 text-primary">
                    <Building2 className="h-8 w-8" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h2 className="text-xl font-bold">{mainBranch.name}</h2>
                    <Star className="h-5 w-5 text-primary fill-primary" />
                    <Badge
                      variant="outline"
                      className="text-xs bg-primary/20 text-primary border-primary/30"
                    >
                      فرع أساسي
                    </Badge>
                  </div>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    {mainBranch.address && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        <span>{mainBranch.address}</span>
                      </div>
                    )}
                    {mainBranch.phone && (
                      <div className="flex items-center gap-2" dir="ltr">
                        <Phone className="h-4 w-4" />
                        <span>{mainBranch.phone}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <Badge
                variant="outline"
                className="text-sm bg-success/20 text-success border-success/30 flex items-center gap-2 w-fit px-3 py-1.5"
              >
                <ShoppingCart className="h-4 w-4" />
                صلاحية البيع المباشر متاحة
              </Badge>
            </div>
          </Card>

          <Card className="p-6 gradient-card border-border">
            <div className="mb-6">
              <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-primary" />
                البيع المباشر من المخزون
              </h3>
              <p className="text-xs text-muted-foreground">
                الفرع الأساسي لديه صلاحية البيع المباشر من المخزون دون الحاجة لطلب نقل من فروع أخرى
              </p>
            </div>

            <Separator className="mb-6" />

            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="item">اختر المادة</Label>
                  <Select value={selectedItem} onValueChange={setSelectedItem}>
                    <SelectTrigger id="item" className="h-11">
                      <SelectValue placeholder="اختر مادة من المخزون" />
                    </SelectTrigger>
                    <SelectContent>
                      {inventoryItems.length === 0 ? (
                        <SelectItem value="no-items" disabled>
                          لا توجد مواد في المخزون
                        </SelectItem>
                      ) : (
                        inventoryItems.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name} (المتاح: {item.quantity})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">الكمية</Label>
                  <Input
                    id="quantity"
                    type="number"
                    placeholder="أدخل الكمية"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    min="1"
                    className="h-11"
                  />
                </div>
              </div>

              {selectedItem && quantity && (
                <div className="p-4 bg-muted/50 rounded-lg border border-border">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">المادة المحددة:</span>
                      <span className="text-sm font-medium">
                        {inventoryItems.find((item) => item.id === selectedItem)?.name}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">الكمية:</span>
                      <span className="text-sm font-bold text-primary">{quantity}</span>
                    </div>
                    {inventoryItems.find((item) => item.id === selectedItem)?.unitPrice && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">السعر الإجمالي:</span>
                        <span className="text-sm font-bold text-success">
                          {((inventoryItems.find((item) => item.id === selectedItem)?.unitPrice || 0) * parseInt(quantity || '0')).toLocaleString()} د.ع
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  onClick={handleSubmitSale}
                  disabled={loading || !selectedItem || !quantity}
                  className="gradient-primary text-white shadow-glow h-11 px-8"
                  size="lg"
                >
                  {loading ? (
                    <>
                      <Loader2 className="ml-2 h-5 w-5 animate-spin" />
                      جاري المعالجة...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="ml-2 h-5 w-5" />
                      تأكيد البيع
                    </>
                  )}
                </Button>
              </div>
            </div>
          </Card>

          <Card className="p-6 gradient-card border-border">
            <div className="mb-4">
              <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                سجل البيع المباشر
              </h3>
              <p className="text-xs text-muted-foreground">
                قائمة بجميع عمليات البيع المباشر من الفرع الأساسي
              </p>
            </div>

            <Separator className="mb-4" />

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-right text-xs">رقم العملية</TableHead>
                    <TableHead className="text-right text-xs">اسم المادة</TableHead>
                    <TableHead className="text-right text-xs">الكمية</TableHead>
                    <TableHead className="text-right text-xs">سعر الوحدة</TableHead>
                    <TableHead className="text-right text-xs">السعر الإجمالي</TableHead>
                    <TableHead className="text-right text-xs">التاريخ</TableHead>
                    <TableHead className="text-right text-xs">الوقت</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingSales ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
                      </TableCell>
                    </TableRow>
                  ) : salesRecords.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        <div className="flex flex-col items-center gap-2">
                          <Package className="h-8 w-8 opacity-50" />
                          <p>لا توجد عمليات بيع مباشر</p>
                          <p className="text-xs">سيتم عرض عمليات البيع هنا بعد إتمامها</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    salesRecords.map((sale) => (
                      <TableRow key={sale.id} className="border-border hover:bg-muted/30">
                        <TableCell className="text-sm font-mono font-bold">{sale.id}</TableCell>
                        <TableCell className="text-sm font-medium">{sale.itemName}</TableCell>
                        <TableCell className="text-sm font-bold">{sale.quantity}</TableCell>
                        <TableCell className="text-sm">
                          {sale.unitPrice.toLocaleString()} د.ع
                        </TableCell>
                        <TableCell className="text-sm font-bold text-primary">
                          {sale.totalPrice.toLocaleString()} د.ع
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {sale.date}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{sale.time}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

