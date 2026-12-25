"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { DIRECTION_STORAGE_KEY } from "@/lib/direction";

export type TextDirection = "ltr" | "rtl";

const STORAGE_KEY = DIRECTION_STORAGE_KEY;

type DirectionContextValue = {
  direction: TextDirection;
  setDirection: (direction: TextDirection) => void;
  toggleDirection: () => void;
};

const DirectionContext = createContext<DirectionContextValue | null>(null);

function applyDirection(direction: TextDirection) {
  const root = document.documentElement;
  root.setAttribute("dir", direction);
  root.setAttribute("lang", direction === "rtl" ? "ar" : "en");
}

const directionListeners = new Set<() => void>();

function subscribeDirection(listener: () => void) {
  directionListeners.add(listener);
  return () => {
    directionListeners.delete(listener);
  };
}

// In-memory fallback so the toggle still works when storage is
// unavailable (private mode), matching the previous state behavior.
let memoryDirection: TextDirection | null = null;

function storedDirection(): TextDirection {
  if (memoryDirection) return memoryDirection;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "rtl" ? "rtl" : "ltr";
  } catch {
    return "ltr";
  }
}

export function DirectionProvider({ children }: { children: ReactNode }) {
  const direction = useSyncExternalStore(
    subscribeDirection,
    storedDirection,
    () => "ltr" as TextDirection,
  );

  useEffect(() => {
    applyDirection(direction);
  }, [direction]);

  const setDirection = useCallback((next: TextDirection) => {
    memoryDirection = next;
    applyDirection(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode); direction still applies.
    }
    directionListeners.forEach((listener) => listener());
  }, []);

  const toggleDirection = useCallback(() => {
    setDirection(direction === "rtl" ? "ltr" : "rtl");
  }, [direction, setDirection]);

  const value = useMemo(
    () => ({ direction, setDirection, toggleDirection }),
    [direction, setDirection, toggleDirection],
  );

  return <DirectionContext.Provider value={value}>{children}</DirectionContext.Provider>;
}

export function useDirection(): DirectionContextValue {
  const context = useContext(DirectionContext);
  if (!context) {
    throw new Error("useDirection must be used inside a DirectionProvider.");
  }
  return context;
}


