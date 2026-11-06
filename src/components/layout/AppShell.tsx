"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AppDataProvider, useAppData } from "@/state/AppDataProvider";
import { UIProvider } from "@/state/UIProvider";
import { BottomNav, Logo, SideNav } from "./Nav";
import { SheetHost } from "./SheetHost";
import { SignIn } from "./SignIn";
import { AccountSignIn, LoadError, NewPassword } from "./AccountSignIn";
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
  const { status, mode, loadError, retryLoad, user } = useAppData();

  if (status === "loading" || (status === "ready" && !user)) {
    return (
      <div
        className="flex min-h-dvh items-center justify-center"
        aria-busy="true"
      >
        <Logo className="animate-pulse" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <LoadError
        message={loadError ?? "Please check your connection."}
        onRetry={retryLoad}
      />
    );
  }

  if (status === "recovery") return <NewPassword />;

  if (status === "signed-out") {
    return mode === "cloud" ? <AccountSignIn /> : <SignIn />;
  }

  return (
    <div className="flex min-h-dvh">
      <SideNav />

      <main className="min-w-0 flex-1 pb-[calc(100px+env(safe-area-inset-bottom))] lg:pb-10">
        {/* Mobile top header */}
        {/* Mobile top header */}
        <header className="sticky top-0 z-30 bg-canvas/95 pt-[env(safe-area-inset-top)] backdrop-blur-lg lg:hidden">
          <div className="mx-auto flex h-11 w-full max-w-lg items-center px-6">
            <Link
              href="/"
              aria-label="Plateful home"
              className="inline-flex origin-left scale-[0.85] items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              <Logo />
            </Link>
          </div>
        </header>

        {/* Page content */}
        <div className="mx-auto w-full max-w-lg px-6 pt-4 lg:max-w-3xl lg:px-8 lg:pt-8">
          {children}
        </div>
      </main>

      <BottomNav />
      <SheetHost />
      <ToastHost />
    </div>
  );
}
