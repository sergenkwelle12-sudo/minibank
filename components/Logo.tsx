export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} fill="none" stroke="#c9a24b" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d="M32 6 6 22h52L32 6Z" /><path d="M12 28v22M24 28v22M40 28v22M52 28v22" /><path d="M6 56h52M10 50h44" />
    </svg>
  );
}
