"use client";

import { useState } from "react";
import { PremiumTable, Column } from "@/components/PremiumTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Plus,
  ArrowLeftRight,
  DollarSign,
  CheckCircle,
  Clock,
  XCircle,
  Eye,
  Printer,
} from "lucide-react";
import { StatCard } from "@/components/StatCard";

interface Return {
  id: string;
  returnId: string;
  invoiceId: string;
  customerName: string;
  returnDate: string;
  items: string[];
  reason: string;
  amount: number;
  refundMethod: "Cash" | "Credit Note" | "Exchange";
  status: "Pending" | "Approved" | "Completed" | "Rejected";
}

const mockReturns: Return[] = [
  {
    id: "1",
    returnId: "RET-001",
    invoiceId: "INV-001",
    customerName: "Ahmed Hassan",
    returnDate: "2024-12-01",
    items: ["Porcelain Floor Tiles 60x60 (5 m²)"],
    reason: "Damaged",
    amount: 600,
    refundMethod: "Cash",
    status: "Completed",
  },
  {
    id: "2",
    returnId: "RET-002",
    invoiceId: "INV-015",
    customerName: "Sarah Mohamed",
    returnDate: "2024-11-30",
    items: ["Marble Wall Tiles 30x60 (3 m²)", "Ceramic Kitchen Tiles (2 m²)"],
    reason: "Wrong Item",
    amount: 435,
    refundMethod: "Exchange",
    status: "Pending",
  },
  {
    id: "3",
    returnId: "RET-003",
    invoiceId: "INV-022",
    customerName: "Karim Abdullah",
    returnDate: "2024-11-29",
    items: ["Bathroom Floor Tiles (10 m²)"],
    reason: "Customer Change of Mind",
    amount: 850,
    refundMethod: "Credit Note",
    status: "Approved",
  },
  {
    id: "4",
    returnId: "RET-004",
    invoiceId: "INV-008",
    customerName: "Layla Ibrahim",
    returnDate: "2024-11-28",
    items: ["Porcelain Wall Tiles (4 m²)"],
    reason: "Quality Issue",
    amount: 352,
    refundMethod: "Cash",
    status: "Completed",
  },
];

const Returns = () => {
  const [returns] = useState<Return[]>(mockReturns);

  const columns: Column<Return>[] = [
    {
      key: "returnId",
      label: "Return ID",
      sortable: true,
      render: (item) => (
        <div>
          <p className="font-semibold font-mono">{item.returnId}</p>
          <p className="text-xs text-muted-foreground">Ref: {item.invoiceId}</p>
        </div>
      ),
    },
    {
      key: "customerName",
      label: "Customer",
      sortable: true,
      render: (item) => (
        <div>
          <p className="font-medium">{item.customerName}</p>
          <p className="text-xs text-muted-foreground">{item.returnDate}</p>
        </div>
      ),
    },
    {
      key: "items",
      label: "Items Returned",
      render: (item) => (
        <div className="max-w-xs">
          {item.items.map((itemName, idx) => (
            <div key={idx} className="text-sm text-muted-foreground truncate">
              • {itemName}
            </div>
          ))}
        </div>
      ),
    },
    {
      key: "reason",
      label: "Reason",
      sortable: true,
      render: (item) => (
        <Badge variant="outline" className="font-normal">
          {item.reason}
        </Badge>
      ),
    },
    {
      key: "amount",
      label: "Amount",
      sortable: true,
      align: "right",
      render: (item) => (
        <div className="text-right">
          <p className="font-semibold text-lg text-destructive">${item.amount}</p>
          <p className="text-xs text-muted-foreground">{item.refundMethod}</p>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (item) => {
        const statusConfig = {
          Pending: { icon: Clock, color: "bg-orange-100 text-orange-800" },
          Approved: { icon: CheckCircle, color: "bg-blue-100 text-blue-800" },
          Completed: { icon: CheckCircle, color: "bg-green-100 text-green-800" },
          Rejected: { icon: XCircle, color: "bg-red-100 text-red-800" },
        };
        const config = statusConfig[item.status];
        const Icon = config.icon;
        return (
          <Badge
            variant="secondary"
            className={`${config.color} hover:${config.color} flex items-center gap-1 w-fit`}
          >
            <Icon className="w-3 h-3" />
            {item.status}
          </Badge>
        );
      },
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
            <Printer className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  const totalReturns = returns.length;
  const totalAmount = returns.reduce((sum, ret) => sum + ret.amount, 0);
  const pendingReturns = returns.filter((r) => r.status === "Pending").length;
  const completedReturns = returns.filter((r) => r.status === "Completed").length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif font-bold text-foreground mb-2">
            Returns & Exchanges
          </h1>
          <p className="text-muted-foreground">
            Process product returns and manage refunds with automated inventory adjustments
          </p>
        </div>
        <Button className="bg-accent text-accent-foreground shadow-elegant hover:shadow-premium transition-all">
          <Plus className="w-4 h-4 mr-2" />
          New Return
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Returns"
          value={totalReturns.toString()}
          icon={ArrowLeftRight}
          trend={{ value: 2, isPositive: false }}
        />
        <StatCard
          title="Return Value"
          value={`$${totalAmount.toLocaleString()}`}
          icon={DollarSign}
          trend={{ value: 5.3, isPositive: false }}
        />
        <StatCard
          title="Pending"
          value={pendingReturns.toString()}
          icon={Clock}
        />
        <StatCard
          title="Completed"
          value={completedReturns.toString()}
          icon={CheckCircle}
          trend={{ value: 12, isPositive: true }}
        />
      </div>

      {/* Quick Filters */}
      <Card className="glass-card shadow-elegant">
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" size="sm" className="hover:bg-primary/10">
              All Returns
            </Button>
            <Button variant="outline" size="sm" className="hover:bg-orange-100">
              <Clock className="w-4 h-4 mr-2" />
              Pending
            </Button>
            <Button variant="outline" size="sm" className="hover:bg-green-100">
              <CheckCircle className="w-4 h-4 mr-2" />
              Completed
            </Button>
            <Button variant="outline" size="sm" className="hover:bg-red-100">
              <XCircle className="w-4 h-4 mr-2" />
              Rejected
            </Button>
            <div className="flex-1"></div>
            <Button variant="outline" size="sm">
              Today
            </Button>
            <Button variant="outline" size="sm">
              This Week
            </Button>
            <Button variant="outline" size="sm">
              This Month
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Returns Table */}
      <PremiumTable
        data={returns}
        columns={columns}
        searchPlaceholder="Search by return ID, invoice ID, or customer name..."
        selectable
        actions={
          <>
            <Button variant="outline" size="sm">
              Export PDF
            </Button>
            <Button variant="outline" size="sm">
              Filter
            </Button>
          </>
        }
        emptyState={
          <div className="text-center py-12">
            <ArrowLeftRight className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <p className="text-muted-foreground text-lg">No returns found</p>
            <p className="text-muted-foreground text-sm mt-1">
              Process returns will appear here
            </p>
          </div>
        }
      />
    </div>
  );
};

export default Returns;
