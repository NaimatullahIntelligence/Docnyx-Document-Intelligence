"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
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

export function DirectionProvider({ children }: { children: ReactNode }) {
  const [direction, setDirectionState] = useState<TextDirection>("ltr");

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      stored = null;
    }
    const next: TextDirection = stored === "rtl" ? "rtl" : "ltr";
    setDirectionState(next);
    applyDirection(next);
  }, []);

  const setDirection = useCallback((next: TextDirection) => {
    setDirectionState(next);
    applyDirection(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode); direction still applies.
    }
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


