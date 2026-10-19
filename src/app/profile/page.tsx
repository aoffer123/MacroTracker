"use client";

import { useState } from "react";
import { LogOut, Trash2, Users } from "lucide-react";
import { BackupCard } from "@/components/profile/BackupCard";
import { calculateCaloriesFromMacros, formatCalories } from "@/lib/nutrition";
import type { User } from "@/lib/types";
import { hasErrors, parseNumber, validateGoal } from "@/lib/validation";
import { Avatar } from "@/components/layout/Nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { NumberField, TextField } from "@/components/ui/Field";
import { useAppData, useCurrentUser } from "@/state/AppDataProvider";
import { cn } from "@/components/ui/cn";
import { useUI } from "@/state/UIProvider";

type GoalKey = "calorieGoal" | "proteinGoal" | "carbGoal" | "fatGoal";

function toForm(u: User) {
  return {
    displayName: u.displayName,
    calorieGoal: String(u.calorieGoal),
    proteinGoal: String(u.proteinGoal),
    carbGoal: String(u.carbGoal),
    fatGoal: String(u.fatGoal),
    weight: u.weight !== undefined ? String(u.weight) : "",
    targetWeight: u.targetWeight !== undefined ? String(u.targetWeight) : "",
  };
}

export default function ProfilePage() {
  const user = useCurrentUser();
  return <ProfileForm key={user.id} user={user} />;
}

function ProfileForm({ user }: { user: User }) {
  const { updateProfile, signOut, deleteAccount, foods, meals, entries, mode } = useAppData();
  const { showToast } = useUI();
  const [form, setForm] = useState(() => toForm(user));
  const [errors, setErrors] = useState<Partial<Record<keyof ReturnType<typeof toForm>, string>>>({});

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(user));

  const macroCalories = calculateCaloriesFromMacros({
    protein: parseNumber(form.proteinGoal) ?? 0,
    carbs: parseNumber(form.carbGoal) ?? 0,
    fat: parseNumber(form.fatGoal) ?? 0,
  });
  const calorieGoal = parseNumber(form.calorieGoal) ?? 0;
  const gap = Math.round(macroCalories - calorieGoal);

  const save = async () => {
    const optionalNum = (v: string) => {
      if (!v.trim()) return undefined;
      const n = parseNumber(v);
      return n === null || n <= 0 ? "Enter a number above 0, or leave it blank." : undefined;
    };
    const errs = {
      displayName: form.displayName.trim() ? undefined : "Enter a display name.",
      calorieGoal: validateGoal(form.calorieGoal, "calorie"),
      proteinGoal: validateGoal(form.proteinGoal, "protein"),
      carbGoal: validateGoal(form.carbGoal, "carb"),
      fatGoal: validateGoal(form.fatGoal, "fat"),
      weight: optionalNum(form.weight),
      targetWeight: optionalNum(form.targetWeight),
    };
    setErrors(errs);
    if (hasErrors(errs)) return;
    const goals = Object.fromEntries((["calorieGoal", "proteinGoal", "carbGoal", "fatGoal"] as GoalKey[]).map((k) => [k, parseNumber(form[k])!]));
    await updateProfile({
      displayName: form.displayName.trim(),
      ...goals,
      weight: form.weight.trim() ? parseNumber(form.weight)! : undefined,
      targetWeight: form.targetWeight.trim() ? parseNumber(form.targetWeight)! : undefined,
    });
    showToast("Profile saved");
  };

  return (
    <>
      <PageHeader title="Profile" />

      <Card className="flex items-center gap-4 p-4">
        <Avatar name={user.displayName} size={56} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold">{user.displayName}</p>
          {mode === "cloud" && <p className="truncate text-[13px] text-muted">{user.username}</p>}
          <p className="text-[13px] text-muted">
            {foods.length} foods · {meals.length} meals · {new Set(entries.map((e) => e.date)).size} days logged
          </p>
        </div>
      </Card>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <SectionTitle>Daily goals</SectionTitle>
        <Card className="grid gap-4 p-4">
          <NumberField label="Calories" suffix="cal" integer value={form.calorieGoal} onValueChange={set("calorieGoal")} error={errors.calorieGoal} />
          <div className="grid grid-cols-3 gap-2">
            <NumberField label="Protein" suffix="g" value={form.proteinGoal} onValueChange={set("proteinGoal")} error={errors.proteinGoal} />
            <NumberField label="Carbs" suffix="g" value={form.carbGoal} onValueChange={set("carbGoal")} error={errors.carbGoal} />
            <NumberField label="Fat" suffix="g" value={form.fatGoal} onValueChange={set("fatGoal")} error={errors.fatGoal} />
          </div>
          <p className="rounded-2xl bg-canvas px-3 py-2.5 text-[13px] text-muted">
            Your macro goals add up to <span className="tabular font-semibold text-ink">{formatCalories(macroCalories)} cal</span>
            {calorieGoal > 0 && Math.abs(gap) >= 25 ? `, ${formatCalories(Math.abs(gap))} ${gap > 0 ? "above" : "below"} your calorie goal.` : ", which lines up with your calorie goal."}
          </p>
        </Card>

        <SectionTitle>About you</SectionTitle>
        <Card className="grid gap-4 p-4">
          <TextField label="Display name" value={form.displayName} onValueChange={set("displayName")} error={errors.displayName} autoCapitalize="words" />
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Weight" placeholder="Optional" suffix="lb" value={form.weight} onValueChange={set("weight")} error={errors.weight} />
            <NumberField label="Target weight" placeholder="Optional" suffix="lb" value={form.targetWeight} onValueChange={set("targetWeight")} error={errors.targetWeight} />
          </div>
        </Card>

        <div className={cn("mt-4", dirty && "sticky bottom-[calc(84px+env(safe-area-inset-bottom))] z-10 lg:bottom-4")}>
          <Button type="submit" size="lg" block disabled={!dirty} className={dirty ? "shadow-float" : undefined}>
            {dirty ? "Save Changes" : "All changes saved"}
          </Button>
        </div>
      </form>

      <SectionTitle>Your data</SectionTitle>
      <BackupCard />

      <SectionTitle>Account</SectionTitle>
      <Card className="grid gap-2 p-2">
        {mode === "local" && (
          <Button variant="ghost" block className="justify-start" onClick={signOut} icon={<Users className="size-5" aria-hidden />}>
            Switch profile
          </Button>
        )}
        <Button variant="ghost" block className="justify-start" onClick={signOut} icon={<LogOut className="size-5" aria-hidden />}>
          Log out
        </Button>
        <ConfirmButton
          variant="ghost"
          block
          className="justify-start text-danger"
          onConfirm={() => deleteAccount().catch(() => undefined)}
          confirmLabel={mode === "cloud" ? "Tap again to delete your account and all its data" : "Tap again to delete this profile and all its data"}
        >
          <Trash2 className="size-5" aria-hidden /> {mode === "cloud" ? "Delete account" : "Delete profile"}
        </ConfirmButton>
      </Card>
      <p className="mt-3 px-1 text-center text-[12px] text-faint">Goals are set manually. Plateful doesn’t make health recommendations.</p>
    </>
  );
}
