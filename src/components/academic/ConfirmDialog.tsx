"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Batal",
  tone = "default",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCancel();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousFocused?.focus();
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-backdrop-fade"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
    >
      <div
        aria-hidden="true"
        onClick={onCancel}
        className="absolute inset-0 bg-black/25 backdrop-blur-md"
      />

      <div className="relative z-10 w-full max-w-md rounded-[28px] bg-white border border-hairline p-6 sm:p-7 shadow-window animate-folder-spring space-y-5">
        <div className="space-y-2">
          <h3
            id="confirm-dialog-title"
            className="text-xl sm:text-2xl font-light tracking-[-0.025em] text-ink"
          >
            {title}
          </h3>
          <p id="confirm-dialog-desc" className="text-sm sm:text-[15px] leading-relaxed text-muted">
            {description}
          </p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onCancel}
            className="pressable inline-flex h-10 items-center justify-center rounded-full bg-canvas border border-hairline px-5 text-sm font-medium text-ink hover:border-neutral-300"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={cn(
              "pressable inline-flex h-10 items-center justify-center rounded-full px-5 text-sm font-medium text-white",
              tone === "danger"
                ? "bg-[#b91c1c] hover:bg-[#991b1b]"
                : "bg-ink hover:bg-neutral-800"
            )}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
