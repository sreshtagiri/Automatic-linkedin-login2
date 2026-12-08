export function toCsv(rows: Array<Record<string, string>>): string {
  const first = rows[0];
  if (!first) return "";
  const cols = Object.keys(first);
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c] ?? "")).join(","))].join("\n");
}
