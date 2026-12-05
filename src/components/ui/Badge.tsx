import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "dark" | "outline";

const toneStyles: Record<BadgeTone, string> = {
  neutral: "bg-paper-warm text-ink-muted",
  dark: "bg-ink text-paper-surface",
  outline: "bg-transparent text-ink-muted border border-line",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: ReactNode;
}

export function Badge({ tone = "neutral", className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-xs font-medium",
        toneStyles[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export interface SectionIndexProps {
  number: string;
  label: string;
  className?: string;
}

export function SectionIndex({ number, label, className }: SectionIndexProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle",
        className
      )}
    >
      <span className="tabular-nums text-ink">{number}</span>
      <span aria-hidden="true">/</span>
      <span>{label}</span>
    </div>
  );
}
