'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { storage, STORAGE_KEYS } from '@/lib/storage';

interface ProtectedRouteProps {
  children: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const router = useRouter();
  const loginState = storage.get(STORAGE_KEYS.LOGIN_STATE, "current");

  useEffect(() => {
    if (!loginState?.isAuthenticated) {
      router.replace('/login');
    }
  }, [loginState, router]);

  if (!loginState?.isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}

