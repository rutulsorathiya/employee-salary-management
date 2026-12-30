export function BarChart({ rows }: { rows: { name: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count))

  return rows.map((row) => (
    <div key={row.name} className="bar">
      <span>{row.name}</span>
      <b>{row.count.toLocaleString()}</b>

      <div>
        <i style={{ width: (row.count / max) * 100 + '%' }} />
      </div>
    </div>
  ))
}
