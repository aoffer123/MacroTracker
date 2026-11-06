"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Hash, Loader2, ScanBarcode } from "lucide-react";
import type { IScannerControls } from "@zxing/browser";
import { formatCalories } from "@/lib/nutrition";
import { cleanBarcode, lookupBarcode, type BarcodeFood } from "@/lib/openFoodFacts";
import type { ISODate, MealType } from "@/lib/types";
import { formatQuantity } from "@/lib/units";
import { errorMessage } from "@/state/errors";
import { useUI } from "@/state/UIProvider";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { MacroBadge } from "@/components/ui/MacroBadge";
import { MacroInline } from "@/components/ui/MacroInline";
import { Sheet } from "@/components/ui/Sheet";

type View =
  | { step: "scan" }
  | { step: "looking"; code: string }
  | { step: "found"; food: BarcodeFood }
  | { step: "missing"; code: string };

async function makeReader() {
  const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]);
  hints.set(DecodeHintType.TRY_HARDER, true);
  return new BrowserMultiFormatReader(hints);
}

/**
 * Scan a package barcode (live camera, a photo, or typing the number), look it
 * up in Open Food Facts, then hand off to the Create Food form to double-check.
 */
export function BarcodeSheet({ then }: { then?: { date: ISODate; mealType?: MealType } }) {
  const { closeSheet, openSheet } = useUI();
  const [view, setView] = useState<View>({ step: "scan" });
  const [camera, setCamera] = useState<"starting" | "on" | "off">("starting");
  const [cameraNote, setCameraNote] = useState<string>();
  const [typed, setTyped] = useState("");
  const [typedError, setTypedError] = useState<string>();
  const [photoError, setPhotoError] = useState<string>();
  const [lookupError, setLookupError] = useState<string>();

  const videoRef = useRef<HTMLVideoElement>(null);
  const controls = useRef<IScannerControls | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);

  const stopCamera = () => {
    controls.current?.stop();
    controls.current = null;
  };

  const lookup = useCallback(async (raw: string) => {
    const code = cleanBarcode(raw);
    if (!code) return;
    stopCamera();
    setLookupError(undefined);
    setView({ step: "looking", code });
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const food = await lookupBarcode(code, ctrl.signal);
      setView(food ? { step: "found", food } : { step: "missing", code });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setLookupError(errorMessage(err));
      setView({ step: "scan" });
    }
  }, []);

  // Live camera scanning while on the scan step.
  useEffect(() => {
    if (view.step !== "scan") return;
    let cancelled = false;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamera("off");
        setCameraNote("This browser can’t use the camera here. Take a photo or type the number instead.");
        return;
      }
      try {
        const reader = await makeReader();
        if (cancelled || !videoRef.current) return;
        controls.current = await reader.decodeFromConstraints({ video: { facingMode: { ideal: "environment" } }, audio: false }, videoRef.current, (result) => {
          if (result) void lookup(result.getText());
        });
        if (cancelled) stopCamera();
        else setCamera("on");
      } catch (err) {
        if (cancelled) return;
        const name = (err as Error).name;
        setCamera("off");
        setCameraNote(
          name === "NotAllowedError"
            ? "Camera access is turned off for this site. You can allow it in your browser settings, or take a photo or type the number instead."
            : "Couldn’t start the camera. Take a photo of the barcode or type the number instead.",
        );
      }
    })();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [view.step, lookup]);

  useEffect(() => () => abort.current?.abort(), []);

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(undefined);
    const url = URL.createObjectURL(file);
    try {
      const reader = await makeReader();
      const result = await reader.decodeFromImageUrl(url);
      void lookup(result.getText());
    } catch {
      setPhotoError("Couldn’t find a barcode in that photo. Try again closer up with good light, or type the number.");
    } finally {
      URL.revokeObjectURL(url);
      if (photoInput.current) photoInput.current.value = "";
    }
  };

  const submitTyped = () => {
    if (!cleanBarcode(typed)) {
      setTypedError("Barcode numbers are 8 to 14 digits, printed under the bars.");
      return;
    }
    setTypedError(undefined);
    void lookup(typed);
  };

  const continueWith = (f: BarcodeFood) => {
    const name = f.brand && !f.name.toLowerCase().includes(f.brand.toLowerCase()) ? `${f.brand} ${f.name}` : f.name;
    openSheet({
      kind: "foodForm",
      source: "barcode",
      then,
      prefill: {
        name,
        servingAmount: String(f.servingAmount),
        servingUnit: f.servingUnit,
        protein: String(f.protein),
        carbs: String(f.carbs),
        fat: String(f.fat),
        calories: f.calories === null ? "" : String(f.calories),
      },
    });
  };

  const backToScan = () => {
    setCamera("starting");
    setView({ step: "scan" });
  };

  return (
    <Sheet open tall title="Scan a barcode" subtitle="Powered by Open Food Facts" onClose={closeSheet} onBack={view.step !== "scan" ? backToScan : undefined}>
      {view.step === "scan" && (
        <div className="grid gap-4">
          <div className="relative overflow-hidden rounded-3xl bg-black" style={{ aspectRatio: "4 / 3" }}>
            <video ref={videoRef} className="size-full object-cover" muted playsInline aria-label="Camera preview" />
            {camera === "on" && (
              <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-[38%] w-[78%] rounded-2xl border-[3px] border-white/90 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]" />
              </div>
            )}
            {camera !== "on" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-white">
                {camera === "starting" ? <Loader2 className="size-7 animate-spin" aria-hidden /> : <ScanBarcode className="size-8 opacity-80" aria-hidden />}
                <p className="max-w-xs text-[14px]">{camera === "starting" ? "Starting camera…" : cameraNote}</p>
              </div>
            )}
          </div>
          {camera === "on" && <p className="-mt-1 text-center text-[13.5px] text-muted">Hold the barcode inside the box. It scans by itself.</p>}

          {lookupError && (
            <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-[14px] font-medium text-danger">
              {lookupError}
            </p>
          )}

          <div className="grid gap-2 rounded-3xl bg-surface p-4 shadow-card">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-muted">Other ways</p>
            <Button variant="secondary" block onClick={() => photoInput.current?.click()} icon={<Camera className="size-4" aria-hidden />}>
              Take a photo of the barcode
            </Button>
            <input ref={photoInput} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
            {photoError && (
              <p role="alert" className="text-[13px] font-medium text-danger">
                {photoError}
              </p>
            )}
            <form
              noValidate
              className="mt-2 grid grid-cols-[1fr_auto] items-start gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                submitTyped();
              }}
            >
              <TextField
                label="Or type the number"
                hideLabel
                placeholder="Type the barcode number"
                inputMode="numeric"
                autoComplete="off"
                value={typed}
                onValueChange={setTyped}
                error={typedError}
              />
              <Button type="submit" className="h-12" icon={<Hash className="size-4" aria-hidden />}>
                Look up
              </Button>
            </form>
          </div>
        </div>
      )}

      {view.step === "looking" && (
        <div className="flex flex-col items-center gap-3 py-16 text-center" role="status">
          <Loader2 className="size-8 animate-spin text-brand-600" aria-hidden />
          <p className="font-semibold">Looking up {view.code}…</p>
        </div>
      )}

      {view.step === "found" && (
        <div className="grid gap-4">
          <div className="rounded-3xl bg-surface p-4 shadow-card">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-brand-700">Found it</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h3 className="text-[18px] font-semibold leading-tight">{view.food.name}</h3>
              <MacroBadge n={view.food} />
            </div>
            {view.food.brand && <p className="text-[14px] text-muted">{view.food.brand}</p>}
            <div className="mt-3 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] text-muted">
                  Per {formatQuantity(view.food.servingAmount, view.food.servingUnit)}
                  {view.food.servingLabel && !view.food.per100 && view.food.servingLabel.replace(/\s/g, "") !== formatQuantity(view.food.servingAmount, view.food.servingUnit).replace(/\s/g, "")
                    ? ` (${view.food.servingLabel})`
                    : ""}
                </p>
                <MacroInline n={view.food} className="mt-1" />
              </div>
              <p className="tabular shrink-0 text-right">
                <span className="block text-[24px] font-bold leading-none">{view.food.calories === null ? "?" : formatCalories(view.food.calories)}</span>
                <span className="text-[12px] text-muted">cal</span>
              </p>
            </div>
            {view.food.per100 && <p className="mt-3 rounded-2xl bg-carbs-soft px-3 py-2 text-[13px]">The database only had numbers per 100 g. You can change the serving size on the next screen.</p>}
          </div>
          <Button size="lg" block onClick={() => continueWith(view.food)}>
            Check &amp; save this food
          </Button>
          <Button variant="ghost" block onClick={backToScan}>
            Scan something else
          </Button>
        </div>
      )}

      {view.step === "missing" && (
        <div className="grid gap-4">
          <div className="rounded-3xl bg-surface p-5 text-center shadow-card">
            <p className="text-[32px]" aria-hidden>
              🔎
            </p>
            <h3 className="mt-1 text-[17px] font-semibold">Not in the database yet</h3>
            <p className="mt-1 text-[14px] text-muted">We couldn’t find barcode {view.code}. You can add it yourself from the nutrition label in under a minute.</p>
          </div>
          <Button size="lg" block onClick={() => openSheet({ kind: "foodForm", then })}>
            Create it from the label
          </Button>
          <Button variant="ghost" block onClick={backToScan}>
            Try scanning again
          </Button>
        </div>
      )}
    </Sheet>
  );
}
