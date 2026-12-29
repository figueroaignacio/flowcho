/** One thread that settles. Its small cut, for 16 px, is in brand/logo. */
export function Mark({ size = 20 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth="30"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d="M27 128V65a27 27 0 0 1 54 0v126a27 27 0 0 0 54 0V101a27 27 0 0 1 54 0a27 27 0 0 0 27 27h13" />
    </svg>
  );
}
