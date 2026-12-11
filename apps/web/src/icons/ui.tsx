import type { ReactNode } from "react";

interface StrokeIconProps {
  readonly round?: "cap" | "join" | "both";
  readonly children: ReactNode;
}

function StrokeIcon({ round = "both", children }: StrokeIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap={round === "join" ? undefined : "round"}
      strokeLinejoin={round === "cap" ? undefined : "round"}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function PlusIcon() {
  return (
    <StrokeIcon round="cap">
      <path d="M12 5v14M5 12h14" />
    </StrokeIcon>
  );
}

export function MicIcon() {
  return (
    <StrokeIcon>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </StrokeIcon>
  );
}

export function CameraIcon() {
  return (
    <StrokeIcon>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </StrokeIcon>
  );
}

export function SpeakerIcon() {
  return (
    <StrokeIcon>
      <path d="M11 5L6 9H3v6h3l5 4z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </StrokeIcon>
  );
}

export function CardsIcon() {
  return (
    <StrokeIcon round="join">
      <rect x="3" y="6" width="13" height="14" rx="2" />
      <path d="M8 6V4h11a2 2 0 0 1 2 2v12h-5" />
    </StrokeIcon>
  );
}

export function PrinterIcon() {
  return (
    <StrokeIcon round="join">
      <path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z" />
    </StrokeIcon>
  );
}

export function UploadIcon() {
  return (
    <StrokeIcon>
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
      <path d="M14 3v6h6M12 18v-6M9 15l3-3 3 3" />
    </StrokeIcon>
  );
}

export function CloseIcon() {
  return (
    <StrokeIcon round="cap">
      <path d="M6 6l12 12M18 6L6 18" />
    </StrokeIcon>
  );
}

export function ArrowLeftIcon() {
  return (
    <StrokeIcon>
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </StrokeIcon>
  );
}

export function SendIcon() {
  return (
    <StrokeIcon>
      <path d="M5 12h14M12 5l7 7-7 7" />
    </StrokeIcon>
  );
}

export function ListIcon() {
  return (
    <StrokeIcon>
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </StrokeIcon>
  );
}
