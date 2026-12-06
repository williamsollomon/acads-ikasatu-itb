import type { SVGProps } from "react";

export interface IconProps extends SVGProps<SVGSVGElement> {
  strokeWidth?: number;
}

export function SearchIcon({
  className = "h-4 w-4",
  strokeWidth = 1.6,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={className} {...props}>
      <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth={strokeWidth} />
      <path
        d="M13.5 13.5L16.5 16.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CloseIcon({
  className = "h-3.5 w-3.5",
  strokeWidth = 1.6,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PlusIcon({
  className = "h-3.5 w-3.5",
  strokeWidth = 1.6,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M8 3.25V12.75M3.25 8H12.75"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TrashIcon({
  className = "h-4 w-4",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={className} {...props}>
      <path
        d="M4.5 6H15.5M8 6V4.5C8 4.22 8.22 4 8.5 4H11.5C11.78 4 12 4.22 12 4.5V6M6 6L6.7 15.1C6.74 15.61 7.16 16 7.67 16H12.33C12.84 16 13.26 15.61 13.3 15.1L14 6"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckIcon({
  className = "h-3.5 w-3.5",
  strokeWidth = 1.7,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M3.25 8.5L6.5 11.75L12.75 4.75"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronDownIcon({
  className = "h-4 w-4",
  strokeWidth = 1.6,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={className} {...props}>
      <path
        d="M5.5 7.75L10 12.25L14.5 7.75"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronLeftIcon({
  className = "h-4 w-4",
  strokeWidth = 1.6,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M10.25 3.5L5.75 8L10.25 12.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronRightIcon({
  className = "h-4 w-4",
  strokeWidth = 1.6,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M5.75 3.5L10.25 8L5.75 12.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ExternalArrowIcon({
  className = "h-3.5 w-3.5",
  strokeWidth = 1.6,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M5 11L11 5M11 5H6.5M11 5V9.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrophyIcon({
  className = "h-6 w-6",
  strokeWidth = 1.6,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className} {...props}>
      <path
        d="M8 4H16V10C16 12.21 14.21 14 12 14C9.79 14 8 12.21 8 10V4Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 6H5.5C5.5 8.5 6.4 10 8 10.5M16 6H18.5C18.5 8.5 17.6 10 16 10.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 14V18M8.5 20H15.5M10 18H14"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UserIcon({
  className = "h-6 w-6",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={className} {...props}>
      <circle cx="12" cy="8.5" r="3.5" stroke="currentColor" strokeWidth={strokeWidth} />
      <path
        d="M5.5 19.5C6.4 16.2 8.9 14.5 12 14.5C15.1 14.5 17.6 16.2 18.5 19.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}
