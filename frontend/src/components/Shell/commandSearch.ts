export interface Command {
  id: string;
  label: string;
  /** Where it comes from: "Go to", "List · Project", "Group"… */
  hint: string;
  to: string;
}

/**
 * Rank commands for a query: label prefix first, then word prefix, then substring,
 * then in-order characters (fuzzy). An empty query keeps the given order.
 */
export function searchCommands(commands: Command[], query: string, limit = 12): Command[] {
  const q = query.trim().toLowerCase();
  if (!q) return commands.slice(0, limit);
  const score = (label: string): number => {
    const l = label.toLowerCase();
    if (l.startsWith(q)) return 0;
    if (l.split(/[\s:·'"(]+/).some((w) => w.startsWith(q))) return 1;
    if (l.includes(q)) return 2;
    let i = 0;
    for (const ch of l) if (ch === q[i]) i += 1;
    return i === q.length ? 3 : -1;
  };
  return commands
    .map((c, index) => ({ c, s: score(c.label), index }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => a.s - b.s || a.index - b.index)
    .slice(0, limit)
    .map((x) => x.c);
}
