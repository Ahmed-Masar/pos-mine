import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { RotateCcw, Search, Printer } from "lucide-react";
import { storage, STORAGE_KEYS, generateReturnNumber } from "@/lib/storage";

export default function Returns() {
  const { toast } = useToast();
  const [returns, setReturns] = useState<any[]>([]);

  useEffect(() => {
    loadReturns();
  }, []);

  const loadReturns = () => {
    const allReturns = storage.getAll(STORAGE_KEYS.RETURNS);
    setReturns(allReturns);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          المرتجعات والاستبدالات
        </h1>
        <p className="text-sm text-muted-foreground">إدارة المرتجعات والاستبدالات</p>
      </div>

      <Card className="p-6 gradient-card border-border">
        <h2 className="text-lg font-bold mb-4">قائمة المرتجعات</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="p-3 text-right">رقم الإرجاع</th>
                <th className="p-3 text-right">تاريخ الإرجاع</th>
                <th className="p-3 text-right">رقم الفاتورة الأصلية</th>
                <th className="p-3 text-right">العميل</th>
                <th className="p-3 text-right">المبلغ</th>
                <th className="p-3 text-right">الحالة</th>
                <th className="p-3 text-right">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {returns.map((returnItem) => (
                <tr key={returnItem.id} className="border-b border-border hover:bg-muted/30">
                  <td className="p-3">{returnItem.returnNumber}</td>
                  <td className="p-3">
                    {new Date(returnItem.date).toLocaleDateString("ar")}
                  </td>
                  <td className="p-3">{returnItem.originalInvoiceNumber}</td>
                  <td className="p-3">{returnItem.customer?.name || "غير معروف"}</td>
                  <td className="p-3">{returnItem.amount?.toLocaleString()} د.ع</td>
                  <td className="p-3">
                    <Badge
                      variant={
                        returnItem.status === "completed"
                          ? "default"
                          : returnItem.status === "pending"
                          ? "secondary"
                          : "destructive"
                      }
                    >
                      {returnItem.status === "completed"
                        ? "مكتمل"
                        : returnItem.status === "pending"
                        ? "قيد المعالجة"
                        : "ملغي"}
                    </Badge>
                  </td>
                  <td className="p-3">
                    <Button variant="ghost" size="sm">
                      <Printer className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {returns.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              لا توجد مرتجعات
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

