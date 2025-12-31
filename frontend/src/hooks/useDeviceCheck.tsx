import { useState, useEffect } from "react";

const TABLET_MIN_WIDTH = 768;

export const useDeviceCheck = () => {
  const [isTabletOrLarger, setIsTabletOrLarger] = useState(
    window.innerWidth >= TABLET_MIN_WIDTH
  );

  useEffect(() => {
    const checkDevice = () => {
      setIsTabletOrLarger(window.innerWidth >= TABLET_MIN_WIDTH);
    };

    window.addEventListener("resize", checkDevice);
    checkDevice();

    return () => window.removeEventListener("resize", checkDevice);
  }, []);

  return isTabletOrLarger;
};
