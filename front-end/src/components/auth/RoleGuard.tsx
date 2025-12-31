import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAppSelector } from "@/store/hooks";

interface RoleGuardProps {
  children: ReactNode;
  allowedRoles?: string[];
  disallowedRoles?: string[];
  fallbackPath?: string;
}

export function RoleGuard({
  children,
  allowedRoles,
  disallowedRoles,
  fallbackPath = "/dashboard",
}: RoleGuardProps) {
  const location = useLocation();
  const { user } = useAppSelector((state) => state.auth);

  const userRole = user?.role;

  if (!userRole) {
    return <>{children}</>;
  }

  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to={fallbackPath} replace state={{ from: location }} />;
  }

  if (disallowedRoles && disallowedRoles.includes(userRole)) {
    return <Navigate to={fallbackPath} replace state={{ from: location }} />;
  }

  return <>{children}</>;
}


