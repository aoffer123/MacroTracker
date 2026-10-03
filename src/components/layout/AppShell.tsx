"use client";

import type { ReactNode } from "react";
import { AppDataProvider, useAppData } from "@/state/AppDataProvider";
import { UIProvider } from "@/state/UIProvider";
import { BottomNav, Logo, SideNav } from "./Nav";
import { SheetHost } from "./SheetHost";
import { SignIn } from "./SignIn";
import { ToastHost } from "./ToastHost";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AppDataProvider>
      <UIProvider>
        <Gate>{children}</Gate>
      </UIProvider>
    </AppDataProvider>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const { status } = useAppData();

  if (status === "loading") {
    return (
      <div className="flex min-h-dvh items-center justify-center" aria-busy="true">
        <Logo className="animate-pulse" />
      </div>
    );
  }
  if (status === "signed-out") return <SignIn />;

  return (
    <div className="flex min-h-dvh">
      <SideNav />
      <main className="min-w-0 flex-1 pb-[calc(96px+env(safe-area-inset-bottom))] lg:pb-10">
        <div className="mx-auto w-full max-w-lg px-4 pt-[max(16px,env(safe-area-inset-top))] lg:max-w-3xl lg:px-8 lg:pt-8">{children}</div>
      </main>
      <BottomNav />
      <SheetHost />
      <ToastHost />
    </div>
  );
}
