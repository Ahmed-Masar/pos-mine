"use client";

import { useState } from "react";
import { PremiumTable, Column } from "@/components/PremiumTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Users,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Eye,
  Edit,
  Phone,
  Mail,
} from "lucide-react";
import { StatCard } from "@/components/StatCard";

interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  type: "Retail" | "Wholesale" | "VIP";
  totalPurchases: number;
  totalSpent: number;
  outstandingBalance: number;
  lastPurchase: string;
  status: "Active" | "Inactive";
}

const mockCustomers: Customer[] = [
  {
    id: "1",
    name: "Ahmed Hassan",
    phone: "+966 50 123 4567",
    email: "ahmed@email.com",
    type: "VIP",
    totalPurchases: 45,
    totalSpent: 45230,
    outstandingBalance: 0,
    lastPurchase: "2 days ago",
    status: "Active",
  },
  {
    id: "2",
    name: "Sarah Mohamed",
    phone: "+966 50 234 5678",
    email: "sarah@email.com",
    type: "Retail",
    totalPurchases: 12,
    totalSpent: 8920,
    outstandingBalance: 500,
    lastPurchase: "1 week ago",
    status: "Active",
  },
  {
    id: "3",
    name: "Karim Abdullah",
    phone: "+966 50 345 6789",
    email: "karim@email.com",
    type: "Wholesale",
    totalPurchases: 78,
    totalSpent: 125400,
    outstandingBalance: 2500,
    lastPurchase: "Today",
    status: "Active",
  },
  {
    id: "4",
    name: "Layla Ibrahim",
    phone: "+966 50 456 7890",
    email: "layla@email.com",
    type: "Retail",
    totalPurchases: 8,
    totalSpent: 4320,
    outstandingBalance: 0,
    lastPurchase: "3 weeks ago",
    status: "Active",
  },
  {
    id: "5",
    name: "Omar Al-Sayed",
    phone: "+966 50 567 8901",
    email: "omar@email.com",
    type: "VIP",
    totalPurchases: 32,
    totalSpent: 68500,
    outstandingBalance: 1200,
    lastPurchase: "5 days ago",
    status: "Active",
  },
];

const Customers = () => {
  const [customers] = useState<Customer[]>(mockCustomers);

  const columns: Column<Customer>[] = [
    {
      key: "name",
      label: "Customer",
      sortable: true,
      render: (item) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="font-semibold text-primary">
              {item.name.split(" ").map((n) => n[0]).join("")}
            </span>
          </div>
          <div>
            <p className="font-medium">{item.name}</p>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Phone className="w-3 h-3" />
                {item.phone}
              </span>
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "email",
      label: "Email",
      render: (item) => (
        <span className="flex items-center gap-1 text-muted-foreground">
          <Mail className="w-4 h-4" />
          {item.email}
        </span>
      ),
    },
    {
      key: "type",
      label: "Type",
      sortable: true,
      render: (item) => {
        const typeColors = {
          VIP: "bg-purple-100 text-purple-800",
          Wholesale: "bg-blue-100 text-blue-800",
          Retail: "bg-gray-100 text-gray-800",
        };
        return (
          <Badge
            variant="secondary"
            className={`${typeColors[item.type]} hover:${typeColors[item.type]}`}
          >
            {item.type}
          </Badge>
        );
      },
    },
    {
      key: "totalPurchases",
      label: "Purchases",
      sortable: true,
      align: "center",
      render: (item) => (
        <div className="text-center">
          <p className="font-semibold text-lg">{item.totalPurchases}</p>
          <p className="text-xs text-muted-foreground">{item.lastPurchase}</p>
        </div>
      ),
    },
    {
      key: "totalSpent",
      label: "Total Spent",
      sortable: true,
      align: "right",
      render: (item) => (
        <span className="font-semibold text-secondary text-lg">
          ${item.totalSpent.toLocaleString()}
        </span>
      ),
    },
    {
      key: "outstandingBalance",
      label: "Balance",
      sortable: true,
      align: "right",
      render: (item) => (
        <span
          className={`font-semibold ${
            item.outstandingBalance > 0 ? "text-destructive" : "text-green-600"
          }`}
        >
          {item.outstandingBalance > 0
            ? `$${item.outstandingBalance.toLocaleString()}`
            : "Paid"}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (item) => (
        <Badge
          variant={item.status === "Active" ? "default" : "secondary"}
          className={
            item.status === "Active"
              ? "bg-green-100 text-green-800 hover:bg-green-100"
              : ""
          }
        >
          {item.status}
        </Badge>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: () => (
        <div className="flex items-center justify-end gap-2">
          <Button size="sm" variant="ghost" className="hover:bg-primary/10">
            <Eye className="w-4 h-4" />
          </Button>
          <Button size="sm" variant="ghost" className="hover:bg-secondary/10">
            <Edit className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  const totalCustomers = customers.length;
  const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0);
  const totalOutstanding = customers.reduce((sum, c) => sum + c.outstandingBalance, 0);
  const vipCustomers = customers.filter((c) => c.type === "VIP").length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif font-bold text-foreground mb-2">
            Customer Management
          </h1>
          <p className="text-muted-foreground">
            Track customer relationships, purchase history, and outstanding balances
          </p>
        </div>
        <Button className="bg-primary text-primary-foreground shadow-elegant hover:shadow-premium transition-all">
          <Plus className="w-4 h-4 mr-2" />
          Add Customer
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Customers"
          value={totalCustomers.toString()}
          icon={Users}
          trend={{ value: 8, isPositive: true }}
        />
        <StatCard
          title="Total Revenue"
          value={`$${totalRevenue.toLocaleString()}`}
          icon={DollarSign}
          trend={{ value: 15.5, isPositive: true }}
        />
        <StatCard
          title="Outstanding"
          value={`$${totalOutstanding.toLocaleString()}`}
          icon={ShoppingBag}
          trend={{ value: 3.2, isPositive: false }}
        />
        <StatCard
          title="VIP Customers"
          value={vipCustomers.toString()}
          icon={TrendingUp}
          trend={{ value: 2, isPositive: true }}
        />
      </div>

      {/* Customers Table */}
      <PremiumTable
        data={customers}
        columns={columns}
        searchPlaceholder="Search by name, phone, or email..."
        selectable
        actions={
          <>
            <Button variant="outline" size="sm">
              Export
            </Button>
            <Button variant="outline" size="sm">
              Filter
            </Button>
          </>
        }
        emptyState={
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <p className="text-muted-foreground text-lg">No customers found</p>
            <p className="text-muted-foreground text-sm mt-1">
              Add your first customer to get started
            </p>
          </div>
        }
      />
    </div>
  );
};

export default Customers;
