const LEGEND_ITEMS = [
  { label: 'Wall', color: 'bg-wall' },
  { label: 'Start', color: 'bg-cell-start' },
  { label: 'End', color: 'bg-cell-end' },
  { label: 'Visited', color: 'bg-visited' },
  { label: 'Frontier', color: 'bg-frontier' },
  { label: 'Path', color: 'bg-path' },
  { label: 'Weighted', color: 'bg-weighted' },
  { label: 'Sample', color: 'bg-pink-400' },
];

export function Legend() {
  return (
    <div className="flex items-center gap-3 flex-wrap">
      {LEGEND_ITEMS.map((item) => (
        <div key={item.label} className="flex items-center gap-1.5">
          <div className={`w-3 h-3 rounded-sm ${item.color}`} />
          <span className="text-xs text-text-secondary">{item.label}</span>
        </div>
      ))}
    </div>
  );
}
