'use client';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

export default function CeramicPOSLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <div className="fixed inset-0 overflow-hidden">
        {children}
      </div>
    </ProtectedRoute>
  );
}


