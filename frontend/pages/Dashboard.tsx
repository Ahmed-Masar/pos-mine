"use client";

import { StatCard } from "@/components/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DollarSign,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Users,
  ArrowRight,
} from "lucide-react";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

const salesData = [
  { name: "Jan", sales: 4000, revenue: 2400 },
  { name: "Feb", sales: 3000, revenue: 1398 },
  { name: "Mar", sales: 2000, revenue: 9800 },
  { name: "Apr", sales: 2780, revenue: 3908 },
  { name: "May", sales: 1890, revenue: 4800 },
  { name: "Jun", sales: 2390, revenue: 3800 },
];

const topProducts = [
  { name: "Porcelain Floor Tiles 60x60", sales: 145, revenue: "$14,500" },
  { name: "Marble Wall Tiles 30x60", sales: 132, revenue: "$11,880" },
  { name: "Ceramic Kitchen Tiles", sales: 98, revenue: "$8,820" },
  { name: "Bathroom Floor Tiles", sales: 87, revenue: "$7,830" },
];

const recentSales = [
  { id: "INV-001", customer: "Ahmed Hassan", amount: "$1,250", date: "Today, 2:30 PM" },
  { id: "INV-002", customer: "Sarah Mohamed", amount: "$890", date: "Today, 11:15 AM" },
  { id: "INV-003", customer: "Karim Abdullah", amount: "$2,100", date: "Yesterday, 4:45 PM" },
  { id: "INV-004", customer: "Layla Ibrahim", amount: "$650", date: "Yesterday, 10:20 AM" },
];

const Dashboard = () => {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-5xl font-serif font-bold text-foreground mb-3 tracking-tight">
            Dashboard
          </h1>
          <p className="text-lg text-muted-foreground">
            Welcome back! Here&apos;s what&apos;s happening with your store today.
          </p>
        </div>
        <div className="flex gap-3">
          <Button className="bg-primary text-primary-foreground shadow-elegant hover:shadow-premium transition-all hover:scale-105">
            <ShoppingCart className="w-4 h-4 mr-2" />
            New Sale
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 animate-slide-up">
        <StatCard
          title="Total Revenue"
          value="$45,231"
          icon={DollarSign}
          trend={{ value: 12.5, isPositive: true }}
        />
        <StatCard
          title="Total Sales"
          value="324"
          icon={ShoppingCart}
          trend={{ value: 8.2, isPositive: true }}
        />
        <StatCard
          title="Products"
          value="156"
          icon={ShoppingBag}
          trend={{ value: 3.1, isPositive: true }}
        />
        <StatCard
          title="Customers"
          value="89"
          icon={Users}
          trend={{ value: 5.4, isPositive: true }}
        />
      </div>

      {/* Quick Actions */}
      <Card className="glass-card shadow-elegant overflow-hidden">
        <CardContent className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button
              variant="outline"
              className="h-24 flex-col gap-2 hover:bg-primary/10 hover:border-primary transition-all group"
            >
              <ShoppingCart className="w-8 h-8 text-primary group-hover:scale-110 transition-transform" />
              <span className="font-semibold">New Sale</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 flex-col gap-2 hover:bg-accent/10 hover:border-accent transition-all group"
            >
              <ArrowRight className="w-8 h-8 text-accent group-hover:scale-110 transition-transform rotate-180" />
              <span className="font-semibold">Process Return</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 flex-col gap-2 hover:bg-secondary/10 hover:border-secondary transition-all group"
            >
              <ShoppingBag className="w-8 h-8 text-secondary group-hover:scale-110 transition-transform" />
              <span className="font-semibold">Add Product</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 flex-col gap-2 hover:bg-primary/10 hover:border-primary transition-all group"
            >
              <Users className="w-8 h-8 text-primary group-hover:scale-110 transition-transform" />
              <span className="font-semibold">New Customer</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Revenue Chart */}
        <Card className="glass-card shadow-elegant hover-lift">
          <CardHeader className="border-b border-border/50">
            <CardTitle className="font-serif text-xl flex items-center justify-between">
              <span className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary"></div>
                Revenue Overview
              </span>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
                View All
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={salesData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(73 29% 31%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(73 29% 31%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  tick={{ fontSize: 12 }}
                />
                <YAxis stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "12px",
                    padding: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="hsl(73 29% 31%)"
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                  strokeWidth={3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Sales Chart */}
        <Card className="glass-card shadow-elegant hover-lift">
          <CardHeader className="border-b border-border/50">
            <CardTitle className="font-serif text-xl flex items-center justify-between">
              <span className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-secondary"></div>
                Sales Analysis
              </span>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-secondary">
                View All
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  tick={{ fontSize: 12 }}
                />
                <YAxis stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "12px",
                    padding: "12px",
                  }}
                />
                <Bar dataKey="sales" fill="hsl(36 62% 61%)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Products */}
        <Card className="glass-card shadow-elegant hover-lift">
          <CardHeader className="border-b border-border/50">
            <CardTitle className="font-serif text-xl flex items-center justify-between">
              <span className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-secondary" />
                Top Products
              </span>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-secondary">
                View All
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-3">
              {topProducts.map((product, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 p-4 rounded-xl bg-muted/20 hover:bg-muted/40 transition-all hover:shadow-subtle group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center font-serif font-bold text-secondary group-hover:bg-secondary/20 transition-colors">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-foreground group-hover:text-secondary transition-colors">
                      {product.name}
                    </p>
                    <p className="text-sm text-muted-foreground">{product.sales} sales this month</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg text-secondary">{product.revenue}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Sales */}
        <Card className="glass-card shadow-elegant hover-lift">
          <CardHeader className="border-b border-border/50">
            <CardTitle className="font-serif text-xl flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-accent" />
                Recent Sales
              </span>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-accent">
                View All
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-3">
              {recentSales.map((sale) => (
                <div
                  key={sale.id}
                  className="flex items-center gap-4 p-4 rounded-xl bg-muted/20 hover:bg-muted/40 transition-all hover:shadow-subtle group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-semibold text-primary group-hover:bg-primary/20 transition-colors">
                    {sale.customer.split(" ").map((n) => n[0]).join("")}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-foreground group-hover:text-primary transition-colors">
                      {sale.customer}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {sale.id} • {sale.date}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg text-primary">{sale.amount}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
