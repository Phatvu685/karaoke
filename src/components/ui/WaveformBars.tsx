export function WaveformBars({ count = 5 }: { count?: number }) {
  return (
    <div className="flex items-end gap-0.5" style={{ height: 20 }}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-full animate-sound-wave"
          style={{
            width: 3,
            background: `linear-gradient(180deg, #7138FF, #00C8FF)`,
            animationDelay: `${i * 0.1}s`,
            animationDuration: `${0.5 + i * 0.08}s`,
            minHeight: 4,
          }}
        />
      ))}
    </div>
  );
}
