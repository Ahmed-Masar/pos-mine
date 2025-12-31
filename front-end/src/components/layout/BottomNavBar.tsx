'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Warehouse,
  RotateCcw,
  Users,
  BarChart3,
  Settings,
  Store,
} from "lucide-react";

const menuItems = [
  { title: "الرئيسية", url: "/dashboard", icon: LayoutDashboard },
  { title: "نقطة البيع", url: "/pos", icon: ShoppingCart },
  { title: "سيراميك", url: "/ceramic-pos", icon: Store },
  { title: "المنتجات", url: "/products", icon: Package },
  { title: "المخزن", url: "/warehouse", icon: Warehouse },
  { title: "المرتجعات", url: "/returns", icon: RotateCcw },
  { title: "العملاء", url: "/customers", icon: Users },
  { title: "التقارير", url: "/reports", icon: BarChart3 },
  { title: "الإعدادات", url: "/settings", icon: Settings },
];

export function BottomNavBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 pb-safe">
      <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl px-2 py-2">
        <div className="flex items-center gap-1 overflow-x-auto max-w-[95vw]">
          {menuItems.map((item) => {
            const isActive = pathname === item.url;
            return (
              <Link
                key={item.url}
                href={item.url}
                className={`flex flex-col items-center justify-center gap-1 px-4 py-2.5 rounded-xl transition-all duration-300 min-w-[70px] group ${
                  isActive
                    ? "bg-primary text-primary-foreground scale-105 shadow-lg"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                }`}
              >
                <item.icon className={`h-5 w-5 transition-all duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-125 group-hover:-translate-y-1'}`} />
                <span className="text-xs font-medium transition-all duration-300 group-hover:scale-105">{item.title}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
