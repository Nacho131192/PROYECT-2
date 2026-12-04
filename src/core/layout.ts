export interface Layout { size: 4 | 6; regionRows: number; regionCols: number }
export const LAYOUT_4: Layout = { size: 4, regionRows: 2, regionCols: 2 };
export const LAYOUT_6: Layout = { size: 6, regionRows: 2, regionCols: 3 };

export type GroupKind = 'fila' | 'columna' | 'region' | 'diagonal';
export interface Group { kind: GroupKind; cells: number[] }

/** Grupos en orden: filas, columnas, regiones y, si se piden, diagonales. */
export function groupsOf(layout: Layout, includeDiagonals = false): Group[] {
  const n = layout.size;
  const out: Group[] = [];
  for (let r = 0; r < n; r++) out.push({ kind: 'fila', cells: range(n).map((c) => r * n + c) });
  for (let c = 0; c < n; c++) out.push({ kind: 'columna', cells: range(n).map((r) => r * n + c) });
  for (let br = 0; br < n; br += layout.regionRows) {
    for (let bc = 0; bc < n; bc += layout.regionCols) {
      const cells: number[] = [];
      for (let r = br; r < br + layout.regionRows; r++)
        for (let c = bc; c < bc + layout.regionCols; c++) cells.push(r * n + c);
      out.push({ kind: 'region', cells });
    }
  }
  if (includeDiagonals) {
    out.push({ kind: 'diagonal', cells: range(n).map((i) => i * n + i) });
    out.push({ kind: 'diagonal', cells: range(n).map((i) => i * n + (n - 1 - i)) });
  }
  return out;
}

/** Para cada casilla, los índices de los grupos de sudoku (sin diagonales) que la contienen. */
export function peersOf(layout: Layout): number[][] {
  const n = layout.size;
  const groups = groupsOf(layout);
  const peers: number[][] = Array.from({ length: n * n }, () => []);
  for (const g of groups) for (const a of g.cells) for (const b of g.cells) if (a !== b && !peers[a].includes(b)) peers[a].push(b);
  return peers;
}

function range(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}
