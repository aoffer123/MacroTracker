"use client";

import { useEffect, useState } from "react";
import { Button, type ButtonProps } from "./Button";
import { cn } from "./cn";

/** Two-tap delete: first tap arms it, second tap confirms. Resets after 3s. */
export function ConfirmButton({ onConfirm, children, confirmLabel = "Tap again to delete", ...rest }: ButtonProps & { onConfirm: () => void; confirmLabel?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <Button
      variant="danger"
      {...rest}
      aria-live="polite"
      className={cn(rest.className, armed && "!bg-danger !text-white")}
      onClick={() => (armed ? onConfirm() : setArmed(true))}
    >
      {armed ? confirmLabel : children}
    </Button>
  );
}
