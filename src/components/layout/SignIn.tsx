"use client";

import { useState } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { validateUsername } from "@/lib/validation";
import { useAppData } from "@/state/AppDataProvider";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Avatar, Logo } from "./Nav";

/**
 * Lightweight profile picker. There is no password yet; real auth will
 * replace this screen and supply the user id from a session instead.
 */
export function SignIn() {
  const { users, signIn, createProfile } = useAppData();
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();

  const create = async () => {
    const err = validateUsername(name, users.map((u) => u.username));
    setError(err);
    if (!err) await createProfile(name.trim());
  };

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        <Logo className="justify-center" />
        <h1 className="mt-8 text-center text-[26px] font-bold tracking-tight">Who’s tracking today?</h1>
        <p className="mt-1.5 text-center text-[15px] text-muted">Pick your profile. Each one keeps its own goals, foods and diary.</p>

        {users.length > 0 && (
          <ul className="mt-8 divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-card">
            {users.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => signIn(u.id)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-canvas/70 focus-visible:bg-canvas focus-visible:outline-none"
                >
                  <Avatar name={u.displayName} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{u.displayName}</span>
                    <span className="block text-[13px] text-muted">{u.calorieGoal.toLocaleString()} cal daily goal</span>
                  </span>
                  <ChevronRight className="size-5 text-faint" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        <form
          noValidate
          className="mt-6 rounded-3xl bg-surface p-4 shadow-card"
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
        >
          <TextField
            label={users.length ? "New profile" : "Your name"}
            placeholder="Enter a name"
            value={name}
            onValueChange={(v) => {
              setName(v);
              if (error) setError(undefined);
            }}
            error={error}
            autoComplete="nickname"
            autoCapitalize="words"
            enterKeyHint="go"
          />
          <Button type="submit" block size="lg" className="mt-3" icon={<ArrowRight className="size-5" aria-hidden />}>
            Create profile
          </Button>
        </form>
        <p className="mt-4 text-center text-[12px] text-faint">Data is saved on this device.</p>
      </div>
    </main>
  );
}
