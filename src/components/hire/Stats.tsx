export function Stats({ items }: { items: { n: string | number; label: string; colour?: string }[] }) {
  return (
    <div className="stats">
      {items.map((s) => (
        <div key={s.label} className="card stat"><b style={s.colour ? { color: s.colour } : undefined}>{s.n}</b><span>{s.label}</span></div>
      ))}
    </div>
  );
}
