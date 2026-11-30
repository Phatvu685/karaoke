'use client';

interface VUMeterProps {
  level: number;        // 0–1
  isClipping: boolean;
  vertical?: boolean;
}

export function VUMeter({ level, isClipping, vertical = false }: VUMeterProps) {
  const bars = 12;
  const activeBars = Math.round(level * bars);

  if (vertical) {
    return (
      <div className="flex flex-col-reverse gap-0.5" style={{ height: 48 }}>
        {Array.from({ length: bars }).map((_, i) => {
          const isActive = i < activeBars;
          const isHigh = i >= bars * 0.75;
          const isMid = i >= bars * 0.5;
          const color = isClipping && isHigh ? '#FF2D78' : isHigh ? '#FF8C00' : isMid ? '#FFD700' : '#7138FF';
          return (
            <div
              key={i}
              className="rounded-sm transition-all duration-75"
              style={{
                width: 8,
                height: 3,
                background: isActive ? color : 'rgba(255,255,255,0.1)',
                boxShadow: isActive ? `0 0 4px ${color}` : 'none',
              }}
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex gap-0.5 items-end" style={{ height: 20 }}>
      {Array.from({ length: bars }).map((_, i) => {
        const isActive = i < activeBars;
        const isHigh = i >= bars * 0.75;
        const isMid = i >= bars * 0.5;
        const color = isClipping && isHigh ? '#FF2D78' : isHigh ? '#FF8C00' : isMid ? '#FFD700' : '#7138FF';
        return (
          <div
            key={i}
            className="rounded-sm transition-all duration-75"
            style={{
              width: 3,
              height: isActive ? `${40 + i * 5}%` : '20%',
              background: isActive ? color : 'rgba(255,255,255,0.1)',
              boxShadow: isActive ? `0 0 4px ${color}` : 'none',
            }}
          />
        );
      })}
    </div>
  );
}
