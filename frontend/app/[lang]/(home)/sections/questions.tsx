export function Questions({ items }: { items: [string, string][] }) {
  return (
    <>
      {items.map(([q, a], i) => (
        <li key={i} className="border-b border-ink/10">
          <details name="faq" open={i === 0} className="group">
            <summary className="grid min-h-[60px] cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-6 rounded-sm py-4 text-[17px] font-medium leading-6 outline-none focus-visible:ring-2 focus-visible:ring-accent-text [&::-webkit-details-marker]:hidden">
              {q}
              <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 text-ink/60 transition-transform duration-300 ease-out group-open:rotate-45 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M8 3v10M3 8h10" />
              </svg>
            </summary>
            <p className="max-w-[62ch] pb-7 text-[16px] leading-[1.6] text-ink/70 motion-safe:animate-rise [--rise:6px]">{a}</p>
          </details>
        </li>
      ))}
    </>
  );
}
