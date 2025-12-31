"use client";

import { useState } from "react";
import { PremiumTable, Column } from "@/components/PremiumTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Plus,
  Warehouse,
  ShoppingBag,
  AlertTriangle,
  TrendingUp,
  ArrowUpDown,
  Edit,
  Eye,
} from "lucide-react";
import { StatCard } from "@/components/StatCard";

interface InventoryItem {
  id: string;
  productName: string;
  sku: string;
  warehouse: string;
  quantity: number;
  minStock: number;
  maxStock: number;
  status: "In Stock" | "Low Stock" | "Out of Stock";
  lastMovement: string;
  value: number;
}

const mockInventory: InventoryItem[] = [
  {
    id: "1",
    productName: "Porcelain Floor Tiles 60x60",
    sku: "PFT-6060",
    warehouse: "Main Warehouse",
    quantity: 150,
    minStock: 50,
    maxStock: 300,
    status: "In Stock",
    lastMovement: "2 days ago",
    value: 18000,
  },
  {
    id: "2",
    productName: "Marble Wall Tiles 30x60",
    sku: "MWT-3060",
    warehouse: "Main Warehouse",
    quantity: 25,
    minStock: 40,
    maxStock: 200,
    status: "Low Stock",
    lastMovement: "1 day ago",
    value: 2375,
  },
  {
    id: "3",
    productName: "Ceramic Kitchen Tiles",
    sku: "CKT-2525",
    warehouse: "Storage B",
    quantity: 0,
    minStock: 30,
    maxStock: 150,
    status: "Out of Stock",
    lastMovement: "5 days ago",
    value: 0,
  },
  {
    id: "4",
    productName: "Bathroom Floor Tiles",
    sku: "BFT-3030",
    warehouse: "Main Warehouse",
    quantity: 112,
    minStock: 60,
    maxStock: 250,
    status: "In Stock",
    lastMovement: "Today",
    value: 9520,
  },
];

const Inventory = () => {
  const [inventory] = useState<InventoryItem[]>(mockInventory);

  const columns: Column<InventoryItem>[] = [
    {
      key: "productName",
      label: "Product",
      sortable: true,
      render: (item) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="font-medium">{item.productName}</p>
            <p className="text-xs text-muted-foreground font-mono">{item.sku}</p>
          </div>
        </div>
      ),
    },
    {
      key: "warehouse",
      label: "Warehouse",
      sortable: true,
      render: (item) => (
        <div className="flex items-center gap-2">
          <Warehouse className="w-4 h-4 text-muted-foreground" />
          <span>{item.warehouse}</span>
        </div>
      ),
    },
    {
      key: "quantity",
      label: "Quantity",
      sortable: true,
      align: "right",
      render: (item) => (
        <div className="text-right">
          <p className="font-semibold text-lg">{item.quantity}</p>
          <p className="text-xs text-muted-foreground">
            Min: {item.minStock} | Max: {item.maxStock}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (item) => (
        <Badge
          variant={
            item.status === "In Stock"
              ? "default"
              : item.status === "Low Stock"
              ? "secondary"
              : "destructive"
          }
          className={
            item.status === "In Stock"
              ? "bg-green-100 text-green-800 hover:bg-green-100"
              : item.status === "Low Stock"
              ? "bg-orange-100 text-orange-800 hover:bg-orange-100"
              : ""
          }
        >
          {item.status}
        </Badge>
      ),
    },
    {
      key: "value",
      label: "Value",
      sortable: true,
      align: "right",
      render: (item) => (
        <span className="font-semibold text-secondary">${item.value.toLocaleString()}</span>
      ),
    },
    {
      key: "lastMovement",
      label: "Last Movement",
      render: (item) => <span className="text-muted-foreground">{item.lastMovement}</span>,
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
          <Button size="sm" variant="ghost" className="hover:bg-accent/10">
            <ArrowUpDown className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  const totalValue = inventory.reduce((sum, item) => sum + item.value, 0);
  const lowStockCount = inventory.filter((item) => item.status === "Low Stock").length;
  const outOfStockCount = inventory.filter((item) => item.status === "Out of Stock").length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif font-bold text-foreground mb-2">
            Warehouse & Inventory
          </h1>
          <p className="text-muted-foreground">
            Manage stock levels, track movements, and monitor warehouse operations
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="shadow-elegant">
            <ArrowUpDown className="w-4 h-4 mr-2" />
            Stock Transfer
          </Button>
          <Button className="bg-primary text-primary-foreground shadow-elegant hover:shadow-premium transition-all">
            <Plus className="w-4 h-4 mr-2" />
            Stock Adjustment
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Stock Value"
          value={`$${totalValue.toLocaleString()}`}
          icon={TrendingUp}
          trend={{ value: 8.2, isPositive: true }}
        />
        <StatCard
          title="Total Items"
          value={inventory.reduce((sum, item) => sum + item.quantity, 0).toString()}
          icon={ShoppingBag}
          trend={{ value: 12, isPositive: true }}
        />
        <StatCard
          title="Low Stock Items"
          value={lowStockCount.toString()}
          icon={AlertTriangle}
          trend={{ value: 2, isPositive: false }}
        />
        <StatCard
          title="Out of Stock"
          value={outOfStockCount.toString()}
          icon={AlertTriangle}
          trend={{ value: 1, isPositive: false }}
        />
      </div>

      {/* Warehouse Overview Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="glass-card shadow-elegant hover-lift">
          <CardHeader>
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <Warehouse className="w-5 h-5 text-primary" />
              Main Warehouse
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Items:</span>
                <span className="font-semibold">262</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Capacity:</span>
                <span className="font-semibold text-secondary">75%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-secondary h-2 rounded-full" style={{ width: "75%" }}></div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card shadow-elegant hover-lift">
          <CardHeader>
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <Warehouse className="w-5 h-5 text-accent" />
              Storage B
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Items:</span>
                <span className="font-semibold">0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Capacity:</span>
                <span className="font-semibold text-muted-foreground">0%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-muted-foreground h-2 rounded-full" style={{ width: "0%" }}></div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card shadow-elegant hover-lift">
          <CardHeader>
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <Warehouse className="w-5 h-5 text-secondary" />
              Storage C
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Items:</span>
                <span className="font-semibold">0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Capacity:</span>
                <span className="font-semibold text-muted-foreground">0%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-muted-foreground h-2 rounded-full" style={{ width: "0%" }}></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Inventory Table */}
      <PremiumTable
        data={inventory}
        columns={columns}
        searchPlaceholder="Search by product name, SKU, or warehouse..."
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
            <ShoppingBag className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <p className="text-muted-foreground text-lg">No inventory items found</p>
            <p className="text-muted-foreground text-sm mt-1">
              Add products to start tracking inventory
            </p>
          </div>
        }
      />
    </div>
  );
};

export default Inventory;
