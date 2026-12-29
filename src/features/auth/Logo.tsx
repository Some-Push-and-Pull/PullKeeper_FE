export function Logo({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
      <rect x="2" y="2" width="20" height="20" rx="4" className="fill-brand" />
      <path d="M8 17V7h5a3 3 0 0 1 0 6H8" fill="none" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="stroke-on-brand" />
    </svg>
  );
}
