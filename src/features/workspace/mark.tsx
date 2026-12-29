export function Mark({ size = 20 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      className="shrink-0"
    >
      <path d="M2.5 3v14M7.5 8.5v3M12.5 5.5v9M17.5 6.5v7" />
    </svg>
  );
}
