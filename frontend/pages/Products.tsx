"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Edit, Trash2, ShoppingBag } from "lucide-react";

const mockProducts = [
  {
    id: "1",
    name: "Porcelain Floor Tiles 60x60",
    sku: "PFT-6060",
    category: "Floor Tiles",
    size: "60x60 cm",
    pricePerSqm: 120,
    piecesPerCarton: 4,
    sqmPerCarton: 1.44,
    stock: 150,
    status: "In Stock",
  },
  {
    id: "2",
    name: "Marble Wall Tiles 30x60",
    sku: "MWT-3060",
    category: "Wall Tiles",
    size: "30x60 cm",
    pricePerSqm: 95,
    piecesPerCarton: 6,
    sqmPerCarton: 1.08,
    stock: 89,
    status: "In Stock",
  },
  {
    id: "3",
    name: "Ceramic Kitchen Tiles",
    sku: "CKT-2525",
    category: "Kitchen",
    size: "25x25 cm",
    pricePerSqm: 75,
    piecesPerCarton: 16,
    sqmPerCarton: 1.0,
    stock: 25,
    status: "Low Stock",
  },
  {
    id: "4",
    name: "Bathroom Floor Tiles",
    sku: "BFT-3030",
    category: "Bathroom",
    size: "30x30 cm",
    pricePerSqm: 85,
    piecesPerCarton: 11,
    sqmPerCarton: 0.99,
    stock: 112,
    status: "In Stock",
  },
  {
    id: "5",
    name: "Porcelain Wall Tiles White",
    sku: "PWT-2060",
    category: "Wall Tiles",
    size: "20x60 cm",
    pricePerSqm: 88,
    piecesPerCarton: 8,
    sqmPerCarton: 0.96,
    stock: 5,
    status: "Low Stock",
  },
];

const Products = () => {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProducts = mockProducts.filter(
    (product) =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-serif font-bold text-foreground">Products</h1>
        <Button className="gradient-primary text-primary-foreground shadow-elegant">
          <Plus className="w-4 h-4 mr-2" />
          Add Product
        </Button>
      </div>

      {/* Search and Filter */}
      <Card className="glass-card shadow-elegant">
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search products by name, SKU, or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-12"
              />
            </div>
            <Button variant="outline" className="h-12 px-6">
              Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Products Table */}
      <Card className="glass-card shadow-elegant">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border hover:bg-transparent">
                  <TableHead className="font-semibold">Product</TableHead>
                  <TableHead className="font-semibold">SKU</TableHead>
                  <TableHead className="font-semibold">Category</TableHead>
                  <TableHead className="font-semibold">Size</TableHead>
                  <TableHead className="font-semibold text-right">Price/m²</TableHead>
                  <TableHead className="font-semibold text-right">Stock</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => (
                  <TableRow
                    key={product.id}
                    className="border-b border-border hover:bg-muted/30 transition-colors"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <ShoppingBag className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{product.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {product.piecesPerCarton} pcs/carton • {product.sqmPerCarton}m²/carton
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{product.sku}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{product.category}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{product.size}</TableCell>
                    <TableCell className="text-right font-semibold text-secondary">
                      ${product.pricePerSqm}
                    </TableCell>
                    <TableCell className="text-right">{product.stock}</TableCell>
                    <TableCell>
                      <Badge
                        variant={product.status === "In Stock" ? "default" : "destructive"}
                        className={
                          product.status === "In Stock"
                            ? "bg-green-100 text-green-800 hover:bg-green-100"
                            : ""
                        }
                      >
                        {product.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="ghost">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="ghost">
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredProducts.length === 0 && (
            <div className="text-center py-12">
              <ShoppingBag className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground text-lg">No products found</p>
              <p className="text-muted-foreground text-sm mt-1">
                Try adjusting your search or filters
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="glass-card shadow-elegant">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Total Products</p>
              <p className="text-3xl font-serif font-bold text-foreground">
                {mockProducts.length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card shadow-elegant">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Low Stock Items</p>
              <p className="text-3xl font-serif font-bold text-destructive">
                {mockProducts.filter((p) => p.status === "Low Stock").length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card shadow-elegant">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Total Stock Value</p>
              <p className="text-3xl font-serif font-bold text-secondary">$45,231</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Products;
