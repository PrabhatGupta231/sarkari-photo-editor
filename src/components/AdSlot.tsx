interface AdSlotProps {
  position: 'top' | 'bottom';
}

export function AdSlot({ position }: AdSlotProps) {
  const isTop = position === 'top';

  return (
    <aside
      aria-label={isTop ? 'Top advertisement slot' : 'Bottom advertisement slot'}
      className="max-w-6xl mx-auto px-4 sm:px-6"
    >
      <div
        className={`w-full rounded-lg border border-dashed border-slate-300 bg-slate-100/70 flex flex-col items-center justify-center text-center px-4 overflow-hidden ${
          isTop
            ? 'min-h-[90px] h-[90px]'
            : 'min-h-[90px] sm:min-h-[110px] py-3'
        }`}
      >
        <p className="text-xs font-medium text-slate-500">
          Advertisement · विज्ञापन (Google AdSense{' '}
          {isTop ? 'Top Leaderboard · 728×90 / 320×90' : 'Bottom Responsive Display'})
        </p>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Fixed height reserved for zero layout shift (CLS) · Replace with your AdSense{' '}
          <code className="font-mono text-slate-500">&lt;ins class=&quot;adsbygoogle&quot;&gt;</code> unit
        </p>
      </div>
    </aside>
  );
}
