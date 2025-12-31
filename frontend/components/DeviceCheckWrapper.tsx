"use client";

import { useEffect } from "react";
import { useDeviceCheck } from "@/hooks/useDeviceCheck";
import { DeviceRestriction } from "@/components/DeviceRestriction";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { setDeviceCheck } from "@/lib/slices/appSlice";

export function DeviceCheckWrapper({ children }: { children: React.ReactNode }) {
  const isTabletOrLarger = useDeviceCheck();
  const dispatch = useAppDispatch();
  const deviceCheck = useAppSelector((state) => state.app.isTabletOrLarger);

  useEffect(() => {
    dispatch(setDeviceCheck(isTabletOrLarger));
  }, [isTabletOrLarger, dispatch]);

  if (!deviceCheck) {
    return <DeviceRestriction />;
  }

  return <>{children}</>;
}

