"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { navigateTo } from "@/lib/slices/navigationSlice";

interface NavLinkProps {
  href: string;
  className?: string;
  activeClassName?: string;
  children: React.ReactNode;
  end?: boolean;
}

const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(
  ({ className, activeClassName, href, end = false, children, ...props }, ref) => {
    const pathname = usePathname();
    const dispatch = useAppDispatch();
    const currentPage = useAppSelector((state) => state.navigation.currentPage);
    const isActive = end 
      ? (pathname === href || currentPage === href)
      : (pathname.startsWith(href) || currentPage.startsWith(href));

    const handleClick = () => {
      dispatch(navigateTo(href));
    };

    return (
      <Link
        ref={ref}
        href={href}
        onClick={handleClick}
        className={cn(className, isActive && activeClassName)}
        {...props}
      >
        {children}
      </Link>
    );
  }
);

NavLink.displayName = "NavLink";

export { NavLink };
