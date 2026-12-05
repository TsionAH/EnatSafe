export type DemoRegistration = {
  fullName: string;
  /** Synthetic demo identity label only — never a real National ID. */
  demoIdentityLabel: string;
  registeredAt: string;
  isDemoAccount: true;
};

const STORAGE_KEY = "enatsafe.demo.session.v1";
const SESSION_EVENT = "enatsafe-demo-session";

/** Cached snapshot for useSyncExternalStore (must be referentially stable). */
let cachedSnapshot: DemoRegistration | null | undefined;

function parseRegistration(raw: string | null): DemoRegistration | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<DemoRegistration>;
    if (
      typeof parsed.fullName !== "string" ||
      typeof parsed.demoIdentityLabel !== "string" ||
      typeof parsed.registeredAt !== "string" ||
      parsed.isDemoAccount !== true
    ) {
      return null;
    }
    return {
      fullName: parsed.fullName,
      demoIdentityLabel: parsed.demoIdentityLabel,
      registeredAt: parsed.registeredAt,
      isDemoAccount: true,
    };
  } catch {
    return null;
  }
}

function readFromStorage(): DemoRegistration | null {
  if (typeof window === "undefined") {
    return null;
  }
  return parseRegistration(window.localStorage.getItem(STORAGE_KEY));
}

function notifySessionListeners() {
  if (typeof window === "undefined") {
    return;
  }
  window.dispatchEvent(new Event(SESSION_EVENT));
}

function invalidateCache() {
  cachedSnapshot = undefined;
}

export function getDemoRegistrationSnapshot(): DemoRegistration | null {
  if (cachedSnapshot === undefined) {
    cachedSnapshot = readFromStorage();
  }
  return cachedSnapshot;
}

export function subscribeDemoRegistration(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }
  const handle = () => {
    invalidateCache();
    onStoreChange();
  };
  window.addEventListener("storage", handle);
  window.addEventListener(SESSION_EVENT, handle);
  return () => {
    window.removeEventListener("storage", handle);
    window.removeEventListener(SESSION_EVENT, handle);
  };
}

export function readDemoRegistration(): DemoRegistration | null {
  return getDemoRegistrationSnapshot();
}

export function saveDemoRegistration(input: {
  fullName: string;
  demoIdentityLabel: string;
}): DemoRegistration {
  const record: DemoRegistration = {
    fullName: input.fullName.trim(),
    demoIdentityLabel: input.demoIdentityLabel.trim(),
    registeredAt: new Date().toISOString(),
    isDemoAccount: true,
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  cachedSnapshot = record;
  notifySessionListeners();
  return record;
}

export function clearDemoRegistration(): void {
  window.localStorage.removeItem(STORAGE_KEY);
  cachedSnapshot = null;
  notifySessionListeners();
}

/** Resume an existing demo session when the identity label matches. */
export function loginDemoRegistration(demoIdentityLabel: string): DemoRegistration | null {
  const existing = readFromStorage();
  if (!existing) {
    return null;
  }
  const wanted = demoIdentityLabel.trim().toLowerCase();
  if (!wanted || existing.demoIdentityLabel.trim().toLowerCase() !== wanted) {
    return null;
  }
  cachedSnapshot = existing;
  notifySessionListeners();
  return existing;
}

export function validateRegistration(input: {
  fullName: string;
  demoIdentityLabel: string;
  password: string;
  confirmPassword: string;
}): string | null {
  if (input.fullName.trim().length < 2) {
    return "ሙሉ ስም ያስገቡ። / Enter a full name.";
  }
  if (input.demoIdentityLabel.trim().length < 2) {
    return "የማሳያ መለያ ያስገቡ። / Enter a synthetic demo identity label.";
  }
  const lower = input.demoIdentityLabel.toLowerCase();
  if (lower.includes("national id") || /\b\d{10,}\b/.test(input.demoIdentityLabel)) {
    return "እውነተኛ ብሔራዊ መታወቂያ አያስገቡ። / Do not enter a real National ID number.";
  }
  if (input.password.length < 6) {
    return "የይለፍ ቃል ቢያንስ 6 ቁምፊ ይሁን። / Password must be at least 6 characters.";
  }
  if (input.password !== input.confirmPassword) {
    return "የይለፍ ቃሎች አይዛመዱም። / Passwords do not match.";
  }
  return null;
}

export function validateDemoLogin(demoIdentityLabel: string): string | null {
  if (demoIdentityLabel.trim().length < 2) {
    return "የማሳያ መለያ ያስገቡ። / Enter a synthetic demo identity label.";
  }
  return null;
}
