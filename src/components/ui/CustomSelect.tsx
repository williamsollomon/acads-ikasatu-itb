"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { CheckIcon, ChevronDownIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

export interface CustomSelectOption<T extends string = string> {
  value: T;
  label: string;
  /** Teks ringkas yang tampil di tombol trigger saat terpilih (opsional, default memakai label) */
  triggerLabel?: string;
  /** Badge/kode pendek di sebelah kiri teks (mis. kode fakultas atau huruf nilai) */
  badge?: string;
  /** Keterangan singkat di sebelah kanan atau di bawah opsi */
  meta?: string;
  /** Penanda titik biru kecil (mis. fakultas yang sudah memiliki kurikulum) */
  highlightDot?: boolean;
  /** Swatch lingkaran warna solid opsional di kiri label */
  swatchColor?: string;
  swatchBorder?: string;
}

export interface CustomSelectProps<T extends string = string> {
  id?: string;
  value: T;
  options: readonly CustomSelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  placeholder?: string;
  size?: "sm" | "md";
  triggerClassName?: string;
  menuMinWidth?: number;
  align?: "left" | "right";
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: "down" | "up";
}

export function CustomSelect<T extends string = string>({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  ariaLabelledBy,
  placeholder = "Pilih...",
  size = "md",
  triggerClassName,
  menuMinWidth,
  align = "left",
}: CustomSelectProps<T>) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const listboxId = `${triggerId}-listbox`;

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);
  const [mounted, setMounted] = useState(false);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const selectedIndex = options.findIndex((opt) => opt.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const gap = 6;
    const edgePadding = 12;

    const desiredWidth = Math.max(rect.width, menuMinWidth ?? 0);
    const width = Math.min(desiredWidth, viewportW - edgePadding * 2);

    let left = align === "right" ? rect.right - width : rect.left;
    if (left + width > viewportW - edgePadding) {
      left = viewportW - edgePadding - width;
    }
    if (left < edgePadding) {
      left = edgePadding;
    }

    const spaceBelow = viewportH - rect.bottom - gap - edgePadding;
    const spaceAbove = rect.top - gap - edgePadding;
    const preferredMaxHeight = 296;

    const shouldFlipUp = spaceBelow < 180 && spaceAbove > spaceBelow;
    const placement: "down" | "up" = shouldFlipUp ? "up" : "down";
    const availableSpace = shouldFlipUp ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(preferredMaxHeight, availableSpace));
    const top = shouldFlipUp ? rect.top - gap : rect.bottom + gap;

    setMenuPos({ top, left, width, maxHeight, placement });
  }, [align, menuMinWidth]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    }

    function handleViewportChange() {
      updatePosition();
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    window.addEventListener("resize", handleViewportChange, { passive: true });
    window.addEventListener("scroll", handleViewportChange, {
      passive: true,
      capture: true,
    });

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const initialIdx = selectedIndex >= 0 ? selectedIndex : 0;
    setHighlightedIndex(initialIdx);
  }, [open, selectedIndex]);

  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    const el = optionRefs.current[highlightedIndex];
    el?.scrollIntoView({ block: "nearest" });
  }, [open, highlightedIndex]);

  function selectOption(opt: CustomSelectOption<T>) {
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (options.length === 0) return;

    if (!open) {
      if (
        event.key === "Enter" ||
        event.key === " " ||
        event.key === "ArrowDown" ||
        event.key === "ArrowUp"
      ) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    switch (event.key) {
      case "Escape":
        event.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
      case "ArrowDown":
        event.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % options.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
        break;
      case "Home":
        event.preventDefault();
        setHighlightedIndex(0);
        break;
      case "End":
        event.preventDefault();
        setHighlightedIndex(options.length - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (highlightedIndex >= 0 && options[highlightedIndex]) {
          selectOption(options[highlightedIndex]);
        }
        break;
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          "pressable group flex w-full items-center justify-between gap-2 border text-left transition-colors",
          size === "md"
            ? "h-11 rounded-xl px-3.5 text-sm sm:text-[15px]"
            : "h-9 rounded-lg px-2.5 text-sm",
          open
            ? "border-ink bg-white text-ink"
            : "border-hairline bg-canvas text-ink hover:border-neutral-300",
          triggerClassName
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {selectedOption?.swatchColor ? (
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 rounded-full border"
              style={{
                backgroundColor: selectedOption.swatchColor,
                borderColor: selectedOption.swatchBorder ?? selectedOption.swatchColor,
              }}
            />
          ) : null}
          {selectedOption?.badge ? (
            <span
              className={cn(
                "shrink-0 rounded-md border font-mono font-medium text-ink",
                size === "md"
                  ? "bg-white border-hairline px-2 py-0.5 text-xs"
                  : "bg-white border-hairline px-1.5 py-0.5 text-[11px]"
              )}
            >
              {selectedOption.badge}
            </span>
          ) : null}
          <span className="truncate font-medium tabular-nums">
            {selectedOption
              ? selectedOption.triggerLabel ?? selectedOption.label
              : placeholder}
          </span>
        </span>

        <ChevronDownIcon
          className={cn(
            "h-4 w-4 shrink-0 text-subtle transition-transform duration-200",
            open && "rotate-180 text-ink"
          )}
        />
      </button>

      {mounted && open && menuPos
        ? createPortal(
            <ul
              ref={menuRef}
              id={listboxId}
              role="listbox"
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledBy}
              style={{
                position: "fixed",
                left: `${menuPos.left}px`,
                width: `${menuPos.width}px`,
                maxHeight: `${menuPos.maxHeight}px`,
                ...(menuPos.placement === "down"
                  ? { top: `${menuPos.top}px` }
                  : { bottom: `${window.innerHeight - menuPos.top}px` }),
              }}
              className={cn(
                "z-[70] overflow-y-auto overscroll-contain rounded-2xl border border-hairline bg-white p-1.5 shadow-window",
                menuPos.placement === "down"
                  ? "animate-dropdown-down"
                  : "animate-dropdown-up"
              )}
            >
              {options.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <li
                    key={opt.value}
                    ref={(el) => {
                      optionRefs.current[idx] = el;
                    }}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onMouseDown={(e) => {
                      // Mencegah blur trigger sebelum klik selesai
                      e.preventDefault();
                    }}
                    onClick={() => selectOption(opt)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors select-none",
                      isSelected
                        ? "bg-canvas font-medium text-ink"
                        : isHighlighted
                          ? "bg-canvas/80 text-ink"
                          : "text-muted hover:bg-canvas/60 hover:text-ink"
                    )}
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      {opt.swatchColor ? (
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 rounded-full border"
                          style={{
                            backgroundColor: opt.swatchColor,
                            borderColor: opt.swatchBorder ?? opt.swatchColor,
                          }}
                        />
                      ) : null}
                      {opt.badge ? (
                        <span
                          className={cn(
                            "shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-medium",
                            isSelected
                              ? "border-ink bg-ink text-white"
                              : "border-hairline bg-white text-ink"
                          )}
                        >
                          {opt.badge}
                        </span>
                      ) : null}
                      <span className="truncate tabular-nums">{opt.label}</span>
                      {opt.highlightDot ? (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-diaBlue"
                        />
                      ) : null}
                    </span>

                    <span className="flex shrink-0 items-center gap-2">
                      {opt.meta ? (
                        <span className="font-mono text-[11px] text-subtle tabular-nums">
                          {opt.meta}
                        </span>
                      ) : null}
                      {isSelected ? (
                        <CheckIcon className="h-3.5 w-3.5 text-diaBlue" strokeWidth={1.8} />
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ul>,
            document.body
          )
        : null}
    </>
  );
}
