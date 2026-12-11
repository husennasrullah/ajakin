/** Hand-drawn lemon underline for a word in a headline. */
export function Swoosh({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 16" fill="none" preserveAspectRatio="none" className={`h-[0.14em] ${className}`}>
      <path d="M4 11C50 4 120 2 196 8" stroke="var(--color-accent)" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
