"use client";

import { createContext, useContext, useMemo, useState } from "react";
import {
  initialEmergency,
  reduceEmergency,
  type EmergencyAction,
  type EmergencyState,
} from "@/lib/emergency";

type DemoContextValue = {
  emergency: EmergencyState;
  dispatch: (action: EmergencyAction) => void;
};

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [emergency, setEmergency] = useState<EmergencyState>(initialEmergency);
  const value = useMemo<DemoContextValue>(
    () => ({
      emergency,
      dispatch: (action) => {
        setEmergency((current) => reduceEmergency(current, action));
      },
    }),
    [emergency],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const value = useContext(DemoContext);
  if (!value) {
    throw new Error("useDemo must be used within DemoProvider");
  }
  return value;
}
