import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download } from "lucide-react";
import { storage, STORAGE_KEYS } from "@/lib/storage";

export default function Reports() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [totalSales, setTotalSales] = useState(0);
  const [totalInvoices, setTotalInvoices] = useState(0);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = () => {
    const allInvoices = storage.getAll(STORAGE_KEYS.INVOICES);
    setInvoices(allInvoices);
    setTotalInvoices(allInvoices.length);
    
    const total = allInvoices.reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);
    setTotalSales(total);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          التقارير
        </h1>
        <p className="text-sm text-muted-foreground">عرض وتحليل تقارير المبيعات</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 gradient-card border-border">
          <h3 className="text-sm text-muted-foreground mb-2">إجمالي المبيعات</h3>
          <p className="text-2xl font-bold">{totalSales.toLocaleString()} د.ع</p>
        </Card>
        <Card className="p-5 gradient-card border-border">
          <h3 className="text-sm text-muted-foreground mb-2">إجمالي الفواتير</h3>
          <p className="text-2xl font-bold">{totalInvoices}</p>
        </Card>
      </div>

      <Card className="p-6 gradient-card border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">سجل المبيعات</h2>
          <Button variant="outline" size="sm">
            <Download className="ml-2 h-4 w-4" />
            تصدير
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="p-3 text-right">رقم الفاتورة</th>
                <th className="p-3 text-right">التاريخ</th>
                <th className="p-3 text-right">العميل</th>
                <th className="p-3 text-right">المبلغ</th>
              </tr>
            </thead>
            <tbody>
              {invoices.slice(0, 20).map((invoice) => (
                <tr key={invoice.id} className="border-b border-border hover:bg-muted/30">
                  <td className="p-3">{invoice.invoiceNumber}</td>
                  <td className="p-3">
                    {new Date(invoice.date).toLocaleDateString("ar")}
                  </td>
                  <td className="p-3">{invoice.customer?.name || "غير معروف"}</td>
                  <td className="p-3">{invoice.total?.toLocaleString()} د.ع</td>
                </tr>
              ))}
            </tbody>
          </table>
          {invoices.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              لا توجد فواتير
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

