"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  initialEmergencySync,
  synchronizeEmergencySession,
  type EmergencySyncState,
} from "@/lib/api/emergency-recovery";
import {
  beginEmergencyEvent,
  cancelEmergencyEvent,
  confirmEmergencyEvent,
  recordContactNotification,
  recordLocationPreviewed,
  resolveEmergencyEvent,
  type EmergencyWorkflowDeps,
  type LocationWorkflowResult,
  type WorkflowResult,
} from "@/lib/api/emergency-workflow";
import {
  canBeginEmergency,
  initialEmergency,
  reduceEmergencyForUi,
  type EmergencyAction,
  type EmergencyState,
  type LocationPreview,
} from "@/lib/emergency";

type DemoContextValue = {
  emergency: EmergencyState;
  sync: EmergencySyncState;
  dispatch: (action: EmergencyAction) => void;
  retrySync: () => Promise<void>;
  beginEmergency: () => Promise<WorkflowResult>;
  confirmEmergency: () => Promise<WorkflowResult>;
  cancelEmergency: () => Promise<WorkflowResult>;
  resolveEmergency: () => Promise<WorkflowResult>;
  previewLocationStatus: (
    kind: Exclude<LocationPreview, "none" | "unavailable">,
  ) => Promise<LocationWorkflowResult>;
  previewContactNotice: () => Promise<WorkflowResult>;
};

const DemoContext = createContext<DemoContextValue | null>(null);

function syncNotReadyMessage(status: EmergencySyncState["status"]): string {
  if (status === "loading") {
    return "Wait until demonstration synchronization finishes before changing the demo event.";
  }
  return "Demonstration synchronization failed. Retry before changing the demo event.";
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [emergency, setEmergency] = useState<EmergencyState>(initialEmergency);
  const [sync, setSync] = useState<EmergencySyncState>(initialEmergencySync);
  const emergencyRef = useRef(emergency);
  const syncRef = useRef(sync);
  const requestLockRef = useRef(false);
  const syncGenerationRef = useRef(0);

  const dispatch = useCallback((action: EmergencyAction) => {
    // Blocks local lifecycle status advances; API applyBackendEvent remains authoritative.
    const next = reduceEmergencyForUi(emergencyRef.current, action);
    emergencyRef.current = next;
    setEmergency(next);
  }, []);

  const runSyncAttempt = useCallback(async () => {
    const generation = ++syncGenerationRef.current;
    const isCurrent = () => syncGenerationRef.current === generation;

    const loadingSync: EmergencySyncState = {
      ...syncRef.current,
      status: "loading",
      error: null,
    };
    syncRef.current = loadingSync;
    setSync(loadingSync);

    try {
      const result = await synchronizeEmergencySession({
        dispatch: (action) => {
          // Generation check before every emergency-state dispatch.
          if (!isCurrent()) {
            return;
          }
          dispatch(action);
        },
        isCurrent,
      });

      if (!isCurrent() || !result.applied) {
        return;
      }

      const nextSync: EmergencySyncState = {
        status: "ready",
        error: null,
        lastTerminalEvent: result.openEvent ? null : result.lastTerminalEvent,
      };
      syncRef.current = nextSync;
      setSync(nextSync);
    } catch (error) {
      if (!isCurrent()) {
        return;
      }
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Could not synchronize the demonstration event state with the demo service.";
      const nextSync: EmergencySyncState = {
        status: "error",
        error: message,
        lastTerminalEvent: null,
      };
      syncRef.current = nextSync;
      setSync(nextSync);
      // Do not invent a local "no event" success state when sync fails.
    }
  }, [dispatch]);

  useEffect(() => {
    void runSyncAttempt();
    return () => {
      // Invalidate any in-flight mount sync so it cannot apply after cleanup.
      syncGenerationRef.current += 1;
    };
  }, [runSyncAttempt]);

  const requireSyncReady = useCallback((): WorkflowResult | null => {
    if (syncRef.current.status === "ready") {
      return null;
    }
    const message = syncNotReadyMessage(syncRef.current.status);
    dispatch({ type: "setRequestError", message });
    return { ok: false, message };
  }, [dispatch]);

  const workflowDeps = useMemo<EmergencyWorkflowDeps>(
    () => ({
      getState: () => emergencyRef.current,
      dispatch,
      acquireRequestLock: () => {
        if (requestLockRef.current) {
          return false;
        }
        requestLockRef.current = true;
        return true;
      },
      releaseRequestLock: () => {
        requestLockRef.current = false;
      },
    }),
    [dispatch],
  );

  const value = useMemo<DemoContextValue>(
    () => ({
      emergency,
      sync,
      dispatch,
      retrySync: runSyncAttempt,
      beginEmergency: async () => {
        const blocked = requireSyncReady();
        if (blocked) {
          return blocked;
        }
        if (!canBeginEmergency(emergencyRef.current, { syncReady: true })) {
          const message = "A demonstration event is already open.";
          dispatch({ type: "setRequestError", message });
          return { ok: false, message };
        }
        return beginEmergencyEvent(workflowDeps);
      },
      confirmEmergency: async () => {
        const blocked = requireSyncReady();
        if (blocked) {
          return blocked;
        }
        return confirmEmergencyEvent(workflowDeps);
      },
      cancelEmergency: async () => {
        const blocked = requireSyncReady();
        if (blocked) {
          return blocked;
        }
        return cancelEmergencyEvent(workflowDeps);
      },
      resolveEmergency: async () => {
        const blocked = requireSyncReady();
        if (blocked) {
          return blocked;
        }
        return resolveEmergencyEvent(workflowDeps);
      },
      previewLocationStatus: async (kind) => {
        const blocked = requireSyncReady();
        if (blocked) {
          return blocked;
        }
        return recordLocationPreviewed(workflowDeps, kind);
      },
      previewContactNotice: async () => {
        const blocked = requireSyncReady();
        if (blocked) {
          return blocked;
        }
        return recordContactNotification(workflowDeps);
      },
    }),
    [dispatch, emergency, requireSyncReady, runSyncAttempt, sync, workflowDeps],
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
