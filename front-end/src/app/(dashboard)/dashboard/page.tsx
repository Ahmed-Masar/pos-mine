'use client';

import { useState, useEffect } from "react";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Users,
  Package,
  Bell,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  Activity,
  ShoppingCart,
  Loader2,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { storage, STORAGE_KEYS } from "@/lib/storage";

const recentActivities = [
  { date: "2025-01-25", type: "مبيعات", desc: "تم إتمام عملية بيع بقيمة 150,000 د.ع", icon: DollarSign, color: "text-success" },
  { date: "2025-01-25", type: "عميل", desc: 'تم إضافة عميل جديد "أحمد محمد"', icon: Users, color: "text-primary" },
  { date: "2025-01-24", type: "مخزون", desc: "تم تحديث مخزون منتج سيراميك أرضيات", icon: Package, color: "text-secondary" },
  { date: "2025-01-23", type: "منتج", desc: 'تم إضافة منتج جديد "سيراميك جدران"', icon: Package, color: "text-accent" },
];

export default function Dashboard() {
  const router = useRouter();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState<any>(null);
  const [dashboardActivities, setDashboardActivities] = useState<any[]>([]);
  const [dashboardAlerts, setDashboardAlerts] = useState<any[]>([]);
  
  // Stats state
  const [stats, setStats] = useState({
    totalSales: 0,
    totalProducts: 0,
    totalCustomers: 0,
    revenueGrowth: 0,
    expensesGrowth: 0,
    profitGrowth: 0,
    subscribersGrowth: 0,
  });

  // Chart data
  const [salesTrendData, setSalesTrendData] = useState<any[]>([]);
  const [topProductsData, setTopProductsData] = useState<any[]>([]);
  const [revenueExpenseData, setRevenueExpenseData] = useState<any[]>([]);
  const [revenueExpensePieData, setRevenueExpensePieData] = useState<any[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = () => {
    setLoading(true);
    try {
      // Get all invoices
      const invoices = storage.getAll(STORAGE_KEYS.INVOICES);
      
      // Calculate total sales
      const totalSales = invoices.reduce((sum: number, inv: any) => {
        return sum + (inv.total || 0);
      }, 0);

      // Get all products
      const products = storage.getAll(STORAGE_KEYS.PRODUCTS);
      const totalProducts = products.length;

      // Get all customers
      const customers = storage.getAll(STORAGE_KEYS.CUSTOMERS);
      const totalCustomers = customers.length;

      // Calculate revenue growth (mock for now)
      const revenueGrowth = 12.5;
      const expensesGrowth = -8.0;
      const profitGrowth = 15.2;
      const subscribersGrowth = 5.0;

      setStats({
        totalSales,
        totalProducts,
        totalCustomers,
        revenueGrowth,
        expensesGrowth,
        profitGrowth,
        subscribersGrowth,
      });

      // Generate sales trend data (last 7 days)
      const salesTrend = generateSalesTrendData(invoices);
      setSalesTrendData(salesTrend);

      // Generate top products data
      const topProducts = generateTopProductsData(invoices);
      setTopProductsData(topProducts);

      // Generate revenue/expense data (last 6 months)
      const revenueExpense = generateRevenueExpenseData(invoices);
      setRevenueExpenseData(revenueExpense);

      // Generate pie chart data (total revenue vs expenses)
      const totalRevenue = invoices.reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);
      const totalExpenses = totalRevenue * 0.3; // Mock expenses (30% of revenue)
      const pieData = [
        { name: "الإيرادات", value: totalRevenue, color: "hsl(var(--success))" },
        { name: "المصروفات", value: totalExpenses, color: "hsl(var(--destructive))" },
      ];
      setRevenueExpensePieData(pieData);

      // Get recent activities from invoices
      const activities = invoices
        .slice(-10)
        .reverse()
        .map((inv: any) => ({
          date: new Date(inv.date || inv.createdAt).toLocaleDateString("ar"),
          type: "مبيعات",
          desc: `فاتورة ${inv.invoiceNumber} - ${inv.total?.toLocaleString()} د.ع`,
          icon: DollarSign,
          color: "text-success",
        }));
      setDashboardActivities(activities.length > 0 ? activities : recentActivities);

      // Get alerts (low stock products)
      const lowStockProducts = products.filter(
        (p: any) =>
          p.stock !== undefined &&
          p.minStockLevel !== undefined &&
          p.stock < p.minStockLevel
      );
      const alerts = lowStockProducts.map((p: any) => ({
        id: p.id,
        title: "مخزون منخفض",
        message: `المنتج ${p.nameAr || p.nameEn} - المخزون: ${p.stock}`,
        type: "inventory",
        color: "destructive",
        iconName: "package",
        date: new Date().toLocaleDateString("ar"),
      }));
      setDashboardAlerts(alerts);

    } catch (error) {
      console.error("Error loading dashboard data:", error);
      toast({
        title: "خطأ",
        description: "فشل تحميل بيانات لوحة التحكم",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateSalesTrendData = (invoices: any[]) => {
    const days = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString('ar', { weekday: 'short' });
      
      // Filter invoices for this date
      const dayInvoices = invoices.filter((inv: any) => {
        const invDate = new Date(inv.date || inv.createdAt);
        return invDate.toDateString() === date.toDateString();
      });
      
      const dayTotal = dayInvoices.reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);
      
      days.push({
        day: dateStr,
        sales: dayTotal,
      });
    }
    
    return days;
  };

  const generateTopProductsData = (invoices: any[]) => {
    const productSales: Record<string, number> = {};
    
    invoices.forEach((inv: any) => {
      if (inv.items && Array.isArray(inv.items)) {
        inv.items.forEach((item: any) => {
          const productName = item.productName || item.name || 'غير معروف';
          productSales[productName] = (productSales[productName] || 0) + (item.quantityM2 || item.quantity || 0);
        });
      }
    });
    
    const sorted = Object.entries(productSales)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name, quantity]) => ({ name, quantity }));
    
    return sorted;
  };

  const generateRevenueExpenseData = (invoices: any[]) => {
    const months = [];
    const today = new Date();
    
    for (let i = 5; i >= 0; i--) {
      const date = new Date(today);
      date.setMonth(date.getMonth() - i);
      const monthStr = date.toLocaleDateString('ar', { month: 'long' });
      
      // Filter invoices for this month
      const monthInvoices = invoices.filter((inv: any) => {
        const invDate = new Date(inv.date || inv.createdAt);
        return invDate.getMonth() === date.getMonth() && invDate.getFullYear() === date.getFullYear();
      });
      
      const monthRevenue = monthInvoices.reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);
      // Mock expenses (30% of revenue)
      const monthExpenses = monthRevenue * 0.3;
      
      months.push({
        month: monthStr,
        إيرادات: monthRevenue,
        مصروفات: monthExpenses,
      });
    }
    
    return months;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            لوحة التحكم الرئيسية
          </h1>
          <p className="text-sm text-muted-foreground">
            نظرة شاملة على أداء المتجر
          </p>
        </div>
        <Button
          onClick={() => router.push("/pos")}
          className="gradient-primary text-white font-medium shadow-glow"
        >
          <ShoppingCart className="ml-2 h-4 w-4" />
          نقطة بيع جديدة
        </Button>
      </div>

      {/* Overview Cards - 2x4 Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Sales */}
        <Card className="p-5 gradient-card border-border hover:scale-105 transition-transform">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-success/20 rounded-lg">
              <DollarSign className="h-6 w-6 text-success" />
            </div>
            <Badge variant="secondary" className="bg-success/20 text-success">
              {stats.revenueGrowth > 0 ? `+${stats.revenueGrowth}%` : `${stats.revenueGrowth}%`}
            </Badge>
          </div>
          <h3 className="text-sm text-muted-foreground mb-1">إجمالي المبيعات</h3>
          <p className="text-2xl font-bold text-success">
            {stats.totalSales > 0 ? stats.totalSales.toLocaleString() : '---'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">د.ع</p>
        </Card>

        {/* Total Products */}
        <Card className="p-5 gradient-card border-border hover:scale-105 transition-transform">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-primary/20 rounded-lg">
              <Package className="h-6 w-6 text-primary" />
            </div>
            <Badge variant="secondary">نشط</Badge>
          </div>
          <h3 className="text-sm text-muted-foreground mb-1">إجمالي المنتجات</h3>
          <p className="text-2xl font-bold text-primary">{stats.totalProducts > 0 ? stats.totalProducts : '---'}</p>
          <p className="text-xs text-muted-foreground mt-1">منتج</p>
        </Card>

        {/* Total Customers */}
        <Card className="p-5 gradient-card border-border hover:scale-105 transition-transform">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-secondary/20 rounded-lg">
              <Users className="h-6 w-6 text-secondary" />
            </div>
            <Badge variant="secondary" className="bg-secondary/20 text-secondary">
              {stats.subscribersGrowth > 0 ? `+${stats.subscribersGrowth}%` : `${stats.subscribersGrowth}%`}
            </Badge>
          </div>
          <h3 className="text-sm text-muted-foreground mb-1">إجمالي العملاء</h3>
          <p className="text-2xl font-bold text-secondary">{stats.totalCustomers > 0 ? stats.totalCustomers : '---'}</p>
          <p className="text-xs text-muted-foreground mt-1">عميل</p>
        </Card>

        {/* Revenue Growth */}
        <Card className="p-5 gradient-card border-border hover:scale-105 transition-transform">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-accent/20 rounded-lg">
              <TrendingUp className="h-6 w-6 text-accent" />
            </div>
            <Badge variant="secondary" className="bg-accent/20 text-accent">
              {stats.profitGrowth > 0 ? `+${stats.profitGrowth}%` : `${stats.profitGrowth}%`}
            </Badge>
          </div>
          <h3 className="text-sm text-muted-foreground mb-1">نمو الإيرادات</h3>
          <p className="text-2xl font-bold text-accent">{stats.revenueGrowth > 0 ? stats.revenueGrowth : '---'}%</p>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue vs Expenses Pie Chart */}
        <Card className="p-6 gradient-card border-border">
          <div className="mb-4">
            <h2 className="text-lg font-bold mb-1">الإيرادات مقابل المصروفات</h2>
            <p className="text-xs text-muted-foreground">تحليل مالي شامل</p>
          </div>
          <div className="h-[300px]">
            {revenueExpensePieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={revenueExpensePieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {revenueExpensePieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--background))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    formatter={(value: any) => value.toLocaleString() + " د.ع"}
                  />
                  <Legend 
                    wrapperStyle={{ fontSize: "12px" }}
                    formatter={(value) => value}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <p>لا توجد بيانات متاحة</p>
              </div>
            )}
          </div>
          {/* Summary Stats */}
          {revenueExpensePieData.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-4 pt-4 border-t border-border">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1">إجمالي الإيرادات</p>
                <p className="text-lg font-bold text-success">
                  {revenueExpensePieData[0]?.value.toLocaleString() || "0"} د.ع
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1">إجمالي المصروفات</p>
                <p className="text-lg font-bold text-destructive">
                  {revenueExpensePieData[1]?.value.toLocaleString() || "0"} د.ع
                </p>
              </div>
            </div>
          )}
        </Card>

        {/* Sales Trend Chart */}
        <Card className="p-6 gradient-card border-border">
          <div className="mb-4">
            <h2 className="text-lg font-bold mb-1">اتجاه المبيعات</h2>
            <p className="text-xs text-muted-foreground">آخر 7 أيام</p>
          </div>
          <div className="h-[300px]">
            {salesTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salesTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="day" 
                    stroke="hsl(var(--muted-foreground))"
                    style={{ fontSize: "11px" }}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))"
                    style={{ fontSize: "11px" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--background))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    formatter={(value: any) => value.toLocaleString() + " د.ع"}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="sales" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    dot={{ fill: "hsl(var(--primary))", r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <p>لا توجد بيانات متاحة</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Top Products Chart */}
      <Card className="p-6 gradient-card border-border">
        <div className="mb-4">
          <h2 className="text-lg font-bold mb-1">أفضل المنتجات مبيعاً</h2>
          <p className="text-xs text-muted-foreground">أفضل 5 منتجات</p>
        </div>
        <div className="h-[300px]">
          {topProductsData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProductsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="name" 
                  stroke="hsl(var(--muted-foreground))"
                  style={{ fontSize: "11px" }}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  style={{ fontSize: "11px" }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--background))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="quantity" fill="hsl(var(--secondary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <p>لا توجد بيانات متاحة</p>
            </div>
          )}
        </div>
      </Card>

      {/* Recent Activities & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activities */}
        <Card className="p-6 gradient-card border-border">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold">الأنشطة الحديثة</h2>
          </div>
          <div className="space-y-4">
            {(dashboardActivities.length > 0 ? dashboardActivities : recentActivities).map((activity: any, i: number) => {
              const IconComponent = activity.icon || DollarSign;
              return (
                <div key={activity.id || i} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                  <div className={`p-2 rounded-lg ${activity.color || 'text-primary'} bg-current/10`}>
                    <IconComponent className={`h-4 w-4 ${activity.color || 'text-primary'}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <Badge variant="outline" className="text-xs">{activity.type}</Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {activity.date}
                      </span>
                    </div>
                    <p className="text-sm">{activity.description || activity.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Alerts */}
        <Card className="p-6 gradient-card border-border border-destructive/50">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="h-5 w-5 text-destructive animate-pulse" />
            <h2 className="text-lg font-bold text-destructive">التنبيهات</h2>
            {dashboardAlerts.length > 0 && (
              <Badge variant="destructive" className="mr-auto">{dashboardAlerts.length} جديد</Badge>
            )}
          </div>
          <div className="space-y-3">
            {dashboardAlerts.length > 0 ? (
              dashboardAlerts.map((alert: any) => {
                const IconComponent = Package;
                return (
                  <div 
                    key={alert.id} 
                    className="p-4 bg-destructive/10 rounded-lg border border-destructive/30 hover:shadow-md transition-all cursor-pointer"
                  >
                    <div className="flex items-start gap-3">
                      <IconComponent className="h-5 w-5 text-destructive mt-0.5" />
                      <div className="flex-1">
                        <h3 className="font-semibold text-sm mb-1">{alert.title}</h3>
                        <p className="text-xs text-muted-foreground">{alert.message}</p>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-12 w-12 text-success mb-3 opacity-50" />
                <p className="text-sm text-muted-foreground">لا توجد تنبيهات حالياً</p>
                <p className="text-xs text-muted-foreground mt-1">جميع التنبيهات محدثة</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="p-6 gradient-card border-border">
        <h2 className="text-lg font-bold mb-4">إجراءات سريعة</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Button
            variant="outline"
            className="h-20 flex-col"
            onClick={() => router.push("/pos")}
          >
            <ShoppingCart className="h-6 w-6 mb-2" />
            نقطة البيع
          </Button>
          <Button
            variant="outline"
            className="h-20 flex-col"
            onClick={() => router.push("/products")}
          >
            <Package className="h-6 w-6 mb-2" />
            المنتجات
          </Button>
          <Button
            variant="outline"
            className="h-20 flex-col"
            onClick={() => router.push("/customers")}
          >
            <Users className="h-6 w-6 mb-2" />
            العملاء
          </Button>
          <Button
            variant="outline"
            className="h-20 flex-col"
            onClick={() => router.push("/reports")}
          >
            <TrendingUp className="h-6 w-6 mb-2" />
            التقارير
          </Button>
        </div>
      </Card>
    </div>
  );
}

