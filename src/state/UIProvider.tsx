"use client";

/**
 * Controls which bottom sheet is open and shows short toasts.
 * Any screen can call `openSheet(...)` without prop-drilling.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ERROR_EVENT, wasReported } from "./errors";
import type { ID, ISODate, MealType } from "@/lib/types";
import type { FoodFormPrefill } from "@/components/foods/FoodForm";

export type SheetState =
  | { kind: "addFood"; date: ISODate; mealType?: MealType; foodId?: ID }
  | { kind: "foodForm"; foodId?: ID; prefillName?: string; prefill?: FoodFormPrefill; source?: "barcode"; then?: { date: ISODate; mealType?: MealType } }
  | { kind: "scan"; then?: { date: ISODate; mealType?: MealType } }
  | { kind: "addMeal"; date: ISODate; mealType?: MealType; mealId?: ID }
  | { kind: "mealForm"; mealId?: ID }
  | { kind: "editEntry"; entryId: ID }
  | { kind: "editLoggedMeal"; groupId: ID }
  | { kind: "copy"; date: ISODate; mealType?: MealType };

export interface Toast {
  id: number;
  message: string;
  tone: "success" | "error";
  action?: { label: string; onClick: () => void };
}

interface UIState {
  sheet: SheetState | null;
  openSheet: (s: SheetState) => void;
  closeSheet: () => void;
  toast: Toast | null;
  showToast: (message: string, action?: Toast["action"]) => void;
  dismissToast: () => void;
}

const UIContext = createContext<UIState | null>(null);

export function UIProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissToast = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setToast(null);
  }, []);

  const showToast = useCallback((message: string, action?: Toast["action"]) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ id: Date.now(), message, action, tone: "success" });
    timer.current = setTimeout(() => setToast(null), action ? 5000 : 2600);
  }, []);

  // Save/load failures from the data layer show up as an error toast.
  useEffect(() => {
    const onError = (e: Event) => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ id: Date.now(), message: (e as CustomEvent<string>).detail, tone: "error" });
      timer.current = setTimeout(() => setToast(null), 6000);
    };
    const onUnhandled = (e: PromiseRejectionEvent) => {
      if (wasReported(e.reason)) e.preventDefault();
    };
    window.addEventListener(ERROR_EVENT, onError);
    window.addEventListener("unhandledrejection", onUnhandled);
    return () => {
      window.removeEventListener(ERROR_EVENT, onError);
      window.removeEventListener("unhandledrejection", onUnhandled);
    };
  }, []);

  const value = useMemo(
    () => ({
      sheet,
      openSheet: (s: SheetState) => {
        dismissToast();
        setSheet(s);
      },
      closeSheet: () => setSheet(null),
      toast,
      showToast,
      dismissToast,
    }),
    [sheet, toast, showToast, dismissToast],
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI(): UIState {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI must be used inside UIProvider");
  return ctx;
}
