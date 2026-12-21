// Ring chart with a total in the middle (mobile components/DonutChart.tsx). Slices are dashed arcs with small gaps.
export interface DonutSlice {
  value: number;
  color: string;
}

const GAP = 2.5;
const R = 52;
const STROKE = 20;
const CIRC = 2 * Math.PI * R;

export function DonutChart({ slices, caption, centerText, size = 160 }: { slices: DonutSlice[]; caption: string; centerText: string; size?: number }) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  // Each slice starts where the ones before it end.
  const arcs = slices.map((s, i) => {
    const start = slices.slice(0, i).reduce((sum, x) => sum + (CIRC * x.value) / total, 0);
    const len = (CIRC * s.value) / total;
    return { ...s, start, dash: Math.max(len - GAP, 1) };
  });
  return (
    <svg width={size} height={size} viewBox="0 0 140 140" role="img" aria-label={`${caption} ${centerText}`}>
      <circle cx={70} cy={70} r={R} fill="none" stroke="var(--input-background)" strokeWidth={STROKE} />
      {arcs.map((a, i) => (
        <circle
          key={i}
          cx={70}
          cy={70}
          r={R}
          fill="none"
          stroke={a.color}
          strokeWidth={STROKE}
          strokeDasharray={`${a.dash} ${CIRC - a.dash}`}
          strokeDashoffset={-a.start}
          transform="rotate(-90 70 70)"
        />
      ))}
      <text x={70} y={66} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--muted-foreground)">{caption}</text>
      <text x={70} y={86} textAnchor="middle" fontSize={centerText.length > 8 ? 14 : 17} fontWeight={800} fill="var(--foreground)">{centerText}</text>
    </svg>
  );
}
