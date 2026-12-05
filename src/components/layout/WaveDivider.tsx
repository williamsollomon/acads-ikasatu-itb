import { cn } from "@/lib/utils";

export interface WaveDividerProps {
  fillClassName?: string;
  flip?: boolean;
  className?: string;
}

/**
 * Tepi bagian bergelombang solid satu warna (inspirasi Arc versi lama),
 * tanpa memakai efek gradasi warna apa pun.
 */
export function WaveDivider({
  fillClassName = "text-paper-warm",
  flip = false,
  className,
}: WaveDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("w-full overflow-hidden leading-none select-none", flip && "rotate-180", className)}
    >
      <svg
        viewBox="0 0 1440 40"
        fill="none"
        preserveAspectRatio="none"
        className={cn("block h-5 sm:h-7 w-full", fillClassName)}
      >
        <path
          d="M0 20C120 6 240 6 360 20C480 34 600 34 720 20C840 6 960 6 1080 20C1200 34 1320 34 1440 20V40H0V20Z"
          fill="currentColor"
        />
        <path
          d="M0 20C120 6 240 6 360 20C480 34 600 34 720 20C840 6 960 6 1080 20C1200 34 1320 34 1440 20"
          stroke="#E5DDCB"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
