"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useUI } from "@/state/UIProvider";

export function ToastHost() {
  const { toast, dismissToast } = useUI();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(150px+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 lg:bottom-6">
      {toast && (
        <div
          key={toast.id}
          role={toast.tone === "error" ? "alert" : "status"}
          className={"pointer-events-auto flex max-w-md animate-toast-in items-center gap-3 rounded-2xl py-2.5 pl-4 pr-2 text-[14px] shadow-float " + (toast.tone === "error" ? "bg-danger text-white" : "bg-inverse text-on-inverse")}>
          {toast.tone === "error" ? <AlertCircle className="size-[18px] shrink-0" aria-hidden /> : <CheckCircle2 className="size-[18px] shrink-0 text-pop" aria-hidden />}
          <span className="min-w-0 flex-1">{toast.message}</span>
          {toast.action ? (
            <button
              type="button"
              onClick={() => {
                toast.action!.onClick();
                dismissToast();
              }}
              className="h-9 rounded-xl px-3 font-semibold text-pop hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-pop"
            >
              {toast.action.label}
            </button>
          ) : (
            <span className="w-2" />
          )}
        </div>
      )}
    </div>
  );
}
