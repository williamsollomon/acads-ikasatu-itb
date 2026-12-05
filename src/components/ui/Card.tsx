import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: "surface" | "warm";
  interactive?: boolean;
  children: ReactNode;
}

export function Card({
  tone = "surface",
  interactive = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-apple border border-line/80 p-5 sm:p-6 shadow-subtle",
        tone === "surface" ? "bg-paper-surface" : "bg-paper-warm",
        interactive && "pressable hover:border-line-strong hover:shadow-lift",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
