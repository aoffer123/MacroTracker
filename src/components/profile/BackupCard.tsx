"use client";

import { useRef, useState } from "react";
import { Download, FileUp, X } from "lucide-react";
import { backupFileName, buildBackup, parseBackup, type Backup } from "@/lib/backup";
import { errorMessage } from "@/state/errors";
import { useAppData, useCurrentUser } from "@/state/AppDataProvider";
import { useUI } from "@/state/UIProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** Export this account's data to a file, or import a backup file into it. */
export function BackupCard() {
  const user = useCurrentUser();
  const { foods, meals, entries, importBackup, mode } = useAppData();
  const { showToast } = useUI();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [applyGoals, setApplyGoals] = useState(true);
  const [fileError, setFileError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const exportData = () => {
    const backup = buildBackup(user, foods, meals, entries);
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Backup downloaded");
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setFileError(undefined);
    try {
      setPending(parseBackup(await file.text()));
    } catch (err) {
      setFileError(errorMessage(err));
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const confirmImport = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const counts = await importBackup(pending, { applyGoals });
      setPending(null);
      showToast(`Imported ${plural(counts.foods, "food")}, ${plural(counts.meals, "meal")} and ${plural(counts.entries, "diary entry", "diary entries")}`);
    } catch {
      /* the error toast already explains what happened */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="grid gap-3 p-4">
      <p className="text-[14px] text-muted">
        {mode === "cloud"
          ? "Your data syncs to your account automatically. You can also download a copy, or bring in a backup from the old on-device version."
          : "Data is saved on this device only. Download a backup to keep it safe or move it to a cloud account."}
      </p>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={exportData} icon={<Download className="size-4" aria-hidden />}>
          Download
        </Button>
        <Button variant="secondary" onClick={() => fileInput.current?.click()} icon={<FileUp className="size-4" aria-hidden />}>
          Import file
        </Button>
      </div>
      <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => onFile(e.target.files?.[0])} />

      {fileError && (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-[14px] font-medium text-danger">
          {fileError}
        </p>
      )}

      {pending && (
        <div className="rounded-2xl bg-brand-50 p-4" role="region" aria-label="Import preview">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-brand-700">Ready to import</p>
              <p className="mt-0.5 text-[14px]">
                {plural(pending.foods.length, "food")}, {plural(pending.meals.length, "meal")} and {plural(pending.entries.length, "diary entry", "diary entries")}
                {pending.profile.displayName ? ` from ${pending.profile.displayName}` : ""}.
              </p>
            </div>
            <button
              type="button"
              aria-label="Cancel import"
              onClick={() => setPending(null)}
              className="-mr-1 -mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              <X className="size-4" />
            </button>
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-3 text-[14px]">
            <input type="checkbox" checked={applyGoals} onChange={(e) => setApplyGoals(e.target.checked)} className="size-5 accent-[var(--color-brand-600)]" />
            Also use this backup’s goals ({pending.profile.calorieGoal.toLocaleString()} cal)
          </label>
          <p className="mt-2 text-[12.5px] text-muted">Items are added to what you already have. Importing the same file again won’t create duplicates.</p>
          <Button block className="mt-3" onClick={confirmImport} disabled={busy}>
            {busy ? "Importing…" : "Import"}
          </Button>
        </div>
      )}
    </Card>
  );
}
