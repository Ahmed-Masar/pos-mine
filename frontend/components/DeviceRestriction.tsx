"use client";

import { Tablet, AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";

export const DeviceRestriction = () => {
  const [screenWidth, setScreenWidth] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      setScreenWidth(window.innerWidth);
      const handleResize = () => {
        setScreenWidth(window.innerWidth);
      };
      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    }
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background p-6">
      <div className="max-w-md w-full text-center space-y-6 animate-fade-in">
        <div className="w-24 h-24 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
          <Tablet className="w-12 h-12 text-primary" />
        </div>
        
        <div className="space-y-3">
          <div className="flex items-center justify-center gap-2 text-destructive">
            <AlertCircle className="w-5 h-5" />
            <h1 className="text-2xl font-serif font-bold">Screen Size Too Small</h1>
          </div>
          
          <div className="space-y-2">
            <p className="text-foreground text-lg font-medium">
              📱 This system requires an iPad or larger screen
            </p>
            <p className="text-muted-foreground">
              Minimum resolution: 768px width
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-border space-y-3">
          <p className="text-sm text-muted-foreground">
            Please access this system using:
          </p>
          <div className="flex flex-col gap-2 text-sm">
            <div className="flex items-center justify-center gap-2 text-foreground">
              <div className="w-2 h-2 rounded-full bg-primary"></div>
              <span>iPad or Tablet (768px+)</span>
            </div>
            <div className="flex items-center justify-center gap-2 text-foreground">
              <div className="w-2 h-2 rounded-full bg-primary"></div>
              <span>Desktop Computer</span>
            </div>
            <div className="flex items-center justify-center gap-2 text-foreground">
              <div className="w-2 h-2 rounded-full bg-primary"></div>
              <span>Laptop</span>
            </div>
          </div>
        </div>

        {mounted && (
          <div className="text-xs text-muted-foreground pt-4">
            Current screen width: {screenWidth}px
          </div>
        )}
      </div>
    </div>
  );
};
