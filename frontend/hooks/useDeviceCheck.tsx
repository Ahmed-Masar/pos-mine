"use client";

import { useState, useEffect } from "react";

const TABLET_MIN_WIDTH = 768;

export const useDeviceCheck = () => {
  const [isTabletOrLarger, setIsTabletOrLarger] = useState(false);
  
  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsTabletOrLarger(window.innerWidth >= TABLET_MIN_WIDTH);
    }

    const checkDevice = () => {
      if (typeof window !== "undefined") {
        setIsTabletOrLarger(window.innerWidth >= TABLET_MIN_WIDTH);
      }
    };

    if (typeof window !== "undefined") {
      checkDevice();
      window.addEventListener("resize", checkDevice);
      return () => window.removeEventListener("resize", checkDevice);
    }
  }, []);

  return isTabletOrLarger;
};
