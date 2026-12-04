interface CalendarProps {
  readonly day: string;
}

export function Calendar({ day }: CalendarProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="6" y="9" width="36" height="33" rx="4" />
      <path d="M6 18h36M15 4v9M33 4v9" />
      <text
        x="24"
        y="36"
        textAnchor="middle"
        fontFamily="Arial,Helvetica,sans-serif"
        fontWeight="700"
        fontSize="11"
        fill="currentColor"
        stroke="none"
      >
        {day}
      </text>
    </svg>
  );
}
