"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeft, Eye, EyeOff, MailCheck } from "lucide-react";
import { errorMessage } from "@/state/errors";
import { useAppData } from "@/state/AppDataProvider";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { Logo } from "./Nav";

type View = "login" | "signup" | "forgot" | "check-email" | "reset-sent";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 6;

function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        <Logo className="justify-center" />
        <h1 className="mt-8 text-center text-[26px] font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-center text-[15px] text-muted">{subtitle}</p>}
        <div className="mt-7">{children}</div>
      </div>
    </main>
  );
}

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-[14px] font-medium text-danger">
      {message}
    </p>
  );
}

export function PasswordField({
  label,
  value,
  onChange,
  error,
  autoComplete,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  autoComplete: "current-password" | "new-password";
  hint?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <TextField
        label={label}
        type={show ? "text" : "password"}
        value={value}
        onValueChange={onChange}
        error={error}
        hint={hint}
        autoComplete={autoComplete}
        autoCapitalize="none"
        className="pr-12"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-1.5 top-[30px] inline-flex size-10 items-center justify-center rounded-full text-muted hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand-500"
      >
        {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
      </button>
    </div>
  );
}

/** Cloud mode: log in, create an account, or reset a password. */
export function AccountSignIn() {
  const { signIn, signUp, sendPasswordReset } = useAppData();
  const [view, setView] = useState<View>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const go = (v: View) => {
    setView(v);
    setErrors({});
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErrors({});
    try {
      await fn();
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const emailError = () => (!email.trim() ? "Enter your email." : !EMAIL_RE.test(email.trim()) ? "That email doesn’t look right." : undefined);

  const submitLogin = () => {
    const e = { email: emailError(), password: password ? undefined : "Enter your password." };
    if (e.email || e.password) return setErrors(e);
    run(() => signIn(email, password));
  };

  const submitSignup = () => {
    const e = {
      name: name.trim() ? undefined : "What should we call you?",
      email: emailError(),
      password: password.length >= MIN_PASSWORD ? undefined : `Use at least ${MIN_PASSWORD} characters.`,
    };
    if (e.name || e.email || e.password) return setErrors(e);
    run(async () => {
      const result = await signUp(email, password, name);
      if (result === "check-email") go("check-email");
    });
  };

  const submitForgot = () => {
    const e = { email: emailError() };
    if (e.email) return setErrors(e);
    run(async () => {
      await sendPasswordReset(email);
      go("reset-sent");
    });
  };

  if (view === "check-email" || view === "reset-sent") {
    return (
      <AuthLayout title="Check your email">
        <div className="rounded-3xl bg-surface p-5 text-center shadow-card">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <MailCheck className="size-6" aria-hidden />
          </div>
          <p className="mt-3 text-[15px]">
            {view === "check-email" ? "We sent a confirmation link to " : "We sent a password reset link to "}
            <span className="font-semibold">{email.trim()}</span>.
          </p>
          <p className="mt-1.5 text-sm text-muted">Open it on this device to continue. It can take a minute, and may land in spam.</p>
          <Button variant="soft" block className="mt-4" onClick={() => go("login")}>
            Back to log in
          </Button>
        </div>
      </AuthLayout>
    );
  }

  if (view === "forgot") {
    return (
      <AuthLayout title="Reset your password" subtitle="We’ll email you a link to choose a new one.">
        <form
          noValidate
          className="grid gap-4 rounded-3xl bg-surface p-4 shadow-card"
          onSubmit={(e) => {
            e.preventDefault();
            submitForgot();
          }}
        >
          <TextField label="Email" type="email" value={email} onValueChange={setEmail} error={errors.email} autoComplete="email" autoCapitalize="none" inputMode="email" />
          <FormError message={errors.form} />
          <Button type="submit" size="lg" block disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </Button>
        </form>
        <Button variant="ghost" block className="mt-3" onClick={() => go("login")} icon={<ArrowLeft className="size-4" aria-hidden />}>
          Back to log in
        </Button>
      </AuthLayout>
    );
  }

  const isSignup = view === "signup";

  return (
    <AuthLayout title={isSignup ? "Create your account" : "Welcome back"} subtitle={isSignup ? "Your foods and diary sync to every device." : "Log in to see your diary."}>
      <Segmented
        label="Choose"
        value={view}
        onChange={(v) => go(v)}
        options={[
          { value: "login", label: "Log in" },
          { value: "signup", label: "Create account" },
        ]}
      />
      <form
        noValidate
        className="mt-4 grid gap-4 rounded-3xl bg-surface p-4 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          if (isSignup) submitSignup();
          else submitLogin();
        }}
      >
        {isSignup && <TextField label="Your name" value={name} onValueChange={setName} error={errors.name} autoComplete="given-name" autoCapitalize="words" />}
        <TextField label="Email" type="email" value={email} onValueChange={setEmail} error={errors.email} autoComplete="email" autoCapitalize="none" inputMode="email" />
        <PasswordField
          label="Password"
          value={password}
          onChange={setPassword}
          error={errors.password}
          autoComplete={isSignup ? "new-password" : "current-password"}
          hint={isSignup ? `At least ${MIN_PASSWORD} characters.` : undefined}
        />
        <FormError message={errors.form} />
        <Button type="submit" size="lg" block disabled={busy}>
          {busy ? "One moment…" : isSignup ? "Create account" : "Log in"}
        </Button>
        {!isSignup && (
          <button
            type="button"
            onClick={() => go("forgot")}
            className="mx-auto rounded-lg px-2 py-1 text-[14px] font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            Forgot password?
          </button>
        )}
      </form>
    </AuthLayout>
  );
}

/** Shown after opening a password-reset link. */
export function NewPassword() {
  const { updatePassword, signOut } = useAppData();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (password.length < MIN_PASSWORD) return setError(`Use at least ${MIN_PASSWORD} characters.`);
    setError(undefined);
    setFormError(undefined);
    setBusy(true);
    try {
      await updatePassword(password);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Choose a new password">
      <form
        noValidate
        className="grid gap-4 rounded-3xl bg-surface p-4 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <PasswordField label="New password" value={password} onChange={setPassword} error={error} autoComplete="new-password" hint={`At least ${MIN_PASSWORD} characters.`} />
        <FormError message={formError} />
        <Button type="submit" size="lg" block disabled={busy}>
          {busy ? "Saving…" : "Save password"}
        </Button>
      </form>
      <Button variant="ghost" block className="mt-3" onClick={signOut}>
        Cancel
      </Button>
    </AuthLayout>
  );
}

/** Shown if the first load fails (for example, no internet). */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <AuthLayout title="Couldn’t load Plateful" subtitle={message}>
      <Button size="lg" block onClick={onRetry}>
        Try again
      </Button>
    </AuthLayout>
  );
}
