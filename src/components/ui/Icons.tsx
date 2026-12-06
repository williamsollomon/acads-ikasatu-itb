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

export function CanvasScatteredIcon({
  className = "h-4 w-4",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" className={className} {...props}>
      <rect x="2.25" y="2.75" width="4.25" height="4.25" rx="0.8" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="11.25" y="2.25" width="4.25" height="5.25" rx="0.8" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="3.25" y="10.5" width="4.5" height="5" rx="0.8" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="10.75" y="11" width="4.75" height="4" rx="0.8" stroke="currentColor" strokeWidth={strokeWidth} />
    </svg>
  );
}

export function FilmstripRowIcon({
  className = "h-4 w-4",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" className={className} {...props}>
      <rect x="2" y="4.5" width="3.5" height="9" rx="0.8" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="7.25" y="4.5" width="3.5" height="9" rx="0.8" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="12.5" y="4.5" width="3.5" height="9" rx="0.8" stroke="currentColor" strokeWidth={strokeWidth} />
    </svg>
  );
}

export function ListViewIcon({
  className = "h-4 w-4",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" className={className} {...props}>
      <path
        d="M3 4.75H15M3 9H15M3 13.25H11.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MinusIcon({
  className = "h-3.5 w-3.5",
  strokeWidth = 1.6,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M3.25 8H12.75"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CenterFocusIcon({
  className = "h-4 w-4",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" className={className} {...props}>
      <circle cx="9" cy="9" r="3.25" stroke="currentColor" strokeWidth={strokeWidth} />
      <path
        d="M9 2.25V4.25M9 13.75V15.75M2.25 9H4.25M13.75 9H15.75"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function UploadIcon({
  className = "h-4 w-4",
  strokeWidth = 1.6,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" className={className} {...props}>
      <path
        d="M9 12V3.75M9 3.75L5.75 7M9 3.75L12.25 7"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.25 11.75V13.5C3.25 14.19 3.81 14.75 4.5 14.75H13.5C14.19 14.75 14.75 14.19 14.75 13.5V11.75"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FlagIcon({
  className = "h-3.5 w-3.5",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M3.5 14V2.75M3.5 3.25H12.25L10.5 6.25L12.25 9.25H3.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShieldIcon({
  className = "h-3.5 w-3.5",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M8 2L13 4V7.8C13 10.95 10.87 13.3 8 14.25C5.13 13.3 3 10.95 3 7.8V4L8 2Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function KeyIcon({
  className = "h-3.5 w-3.5",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <circle cx="5.5" cy="8" r="2.75" stroke="currentColor" strokeWidth={strokeWidth} />
      <path
        d="M8.25 8H14M12 8V10.25M13.75 8V9.75"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TagIcon({
  className = "h-3.5 w-3.5",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M2.75 8.25V3.5C2.75 3.09 3.09 2.75 3.5 2.75H8.25L13.5 8L8 13.5L2.75 8.25Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <circle cx="5.75" cy="5.75" r="0.85" fill="currentColor" />
    </svg>
  );
}

export function EditIcon({
  className = "h-3.5 w-3.5",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M11.2 2.8L13.2 4.8L5.5 12.5H3.5V10.5L11.2 2.8Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LogoutIcon({
  className = "h-3.5 w-3.5",
  strokeWidth = 1.5,
  ...props
}: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className} {...props}>
      <path
        d="M6.25 2.75H3.75C3.2 2.75 2.75 3.2 2.75 3.75V12.25C2.75 12.8 3.2 13.25 3.75 13.25H6.25"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <path
        d="M9.75 5L13.25 8L9.75 11M13 8H6"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
