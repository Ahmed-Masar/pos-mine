"use client";

import {
  Home,
  ShoppingCart,
  ShoppingBag,
  Warehouse,
  Users,
  Settings,
  Receipt,
  ArrowLeftRight,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import {
  Sidebar as SidebarUI,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";

const menuItems = [
  {
    title: "Dashboard",
    icon: Home,
    url: "/",
  },
  {
    title: "Point of Sale",
    icon: ShoppingCart,
    url: "/pos",
  },
  {
    title: "Products",
    icon: ShoppingBag,
    url: "/products",
  },
  {
    title: "Inventory",
    icon: Warehouse,
    url: "/inventory",
  },
  {
    title: "Returns",
    icon: ArrowLeftRight,
    url: "/returns",
  },
  {
    title: "Customers",
    icon: Users,
    url: "/customers",
  },
  {
    title: "Invoices",
    icon: Receipt,
    url: "/invoices",
  },
  {
    title: "Settings",
    icon: Settings,
    url: "/settings",
  },
];

export function Sidebar() {
  return (
    <SidebarUI className="border-r border-sidebar-border glass-sidebar">
      <SidebarHeader className="border-b border-sidebar-border p-6">
        <div>
          <h2 className="font-serif text-lg font-semibold text-sidebar-foreground">
            POS
          </h2>
          <p className="text-xs text-sidebar-foreground/60">Management System</p>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60 uppercase tracking-wider text-xs font-semibold px-4">
            Main Menu
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      href={item.url}
                      end
                      className="flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 hover:bg-sidebar-accent text-sidebar-foreground/80"
                      activeClassName="bg-sidebar-primary text-sidebar-primary-foreground font-medium shadow-elegant"
                    >
                      <item.icon className="w-5 h-5" />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-4">
        <div className="flex items-center gap-3 px-2">
          <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground font-semibold">
            A
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-sidebar-foreground">Admin User</p>
            <p className="text-xs text-sidebar-foreground/60">admin@ceramic.shop</p>
          </div>
        </div>
      </SidebarFooter>
    </SidebarUI>
  );
}
