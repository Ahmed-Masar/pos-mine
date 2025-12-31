'use client';

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Monitor } from "lucide-react";

export function DeviceRestriction() {
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      const width = window.innerWidth;
      setIsBlocked(width < 768);
    };

    // Check on mount
    checkScreenSize();

    // Check on resize
    window.addEventListener("resize", checkScreenSize);

    return () => {
      window.removeEventListener("resize", checkScreenSize);
    };
  }, []);

  if (!isBlocked) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md p-8 gradient-card border-border shadow-glow text-center">
        <div className="inline-flex p-4 rounded-full bg-gradient-to-br from-primary to-secondary mb-6">
          <Monitor className="h-12 w-12 text-white" />
        </div>
        <h1 className="text-2xl font-bold mb-4 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          هذا النظام يتطلب شاشة iPad أو أكبر
        </h1>
        <p className="text-muted-foreground">
          يرجى استخدام جهاز لوحي (iPad) أو جهاز كمبيوتر للوصول إلى النظام
        </p>
        <p className="text-sm text-muted-foreground mt-4">
          الحد الأدنى لحجم الشاشة: 768px
        </p>
      </Card>
    </div>
  );
}

