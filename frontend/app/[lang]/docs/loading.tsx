// A docs page while it loads, inside the layout's sidebar: the title, the lede and a few paragraphs, in place
export default function Loading() {
  const line = "h-3.5 rounded-full bg-ink/[0.07]";
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse motion-reduce:animate-none">
      <div className="h-11 w-3/5 rounded-full bg-ink/[0.08] sm:h-12" />
      <div className="mt-6 max-w-[52ch] space-y-3">
        <div className={`${line} w-full`} />
        <div className={`${line} w-4/5`} />
      </div>
      <div className="mt-10 max-w-[68ch] space-y-10 border-t border-ink/10 pt-12">
        {[0, 1, 2].map((p) => (
          <div key={p} className="space-y-3">
            <div className="h-6 w-2/5 rounded-full bg-ink/[0.08]" />
            <div className={`${line} w-full`} />
            <div className={`${line} w-11/12`} />
            <div className={`${line} w-3/5`} />
          </div>
        ))}
      </div>
    </div>
  );
}
