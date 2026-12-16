// Illustrative frame shaped after screenshots of the Cotulla High School model. NOT a Tekla export: no real dimensions or member sizes.
export type V = [number, number, number];
export type Member = { a: V; b: V; t: number };
export const GROUPS = ['base', 'columns', 'primary', 'secondary', 'bracing', 'connections', 'roof'] as const;
export type Group = (typeof GROUPS)[number];
export const TEKLA: Record<Group, string> = { base: '#9a3b32', columns: '#7a3d9e', primary: '#3f7a2c', secondary: '#c9941a', bracing: '#14917c', connections: '#a8463a', roof: '#4d8a34' };

export function build(): Record<Group, Member[]> {
  const g = Object.fromEntries(GROUPS.map((k) => [k, [] as Member[]])) as Record<Group, Member[]>;
  const add = (k: Group, a: V, b: V, t: number) => g[k].push({ a, b, t });
  // block: x0,x1,z0,z1, column height, roof rise, bays x, bays z, joists per bay
  function block(x0: number, x1: number, z0: number, z1: number, h: number, rise: number, nx: number, nz: number, j: number, floors: number[] = []) {
    const X = (i: number) => x0 + ((x1 - x0) * i) / nx;
    const Z = (k: number) => z0 + ((z1 - z0) * k) / nz;
    const Y = (z: number) => h + rise * (1 - Math.abs((2 * (z - z0)) / (z1 - z0) - 1));
    for (let i = 0; i <= nx; i++)
      for (let k = 0; k <= nz; k++) {
        const x = X(i), z = Z(k), y = Y(z);
        add('base', [x - 0.35, 0, z], [x + 0.35, 0, z], 0.55);
        add('columns', [x, 0, z], [x, y, z], 0.32);
        add('connections', [x, y - 0.3, z], [x, y + 0.15, z], 0.5);
        if (k < nz) add('roof', [x, y, z], [x, Y(Z(k + 1)), Z(k + 1)], 0.26);
        if (i < nx) add(k === 0 || k === nz ? 'connections' : 'primary', [x, y, z], [X(i + 1), y, z], 0.24);
        for (const f of floors) {
          if (i < nx) add('primary', [x, f, z], [X(i + 1), f, z], 0.24);
          if (k < nz) add('primary', [x, f, z], [x, f, Z(k + 1)], 0.24);
        }
      }
    for (let i = 0; i < nx; i++)
      for (let s = 1; s < j; s++) {
        const x = X(i + s / j);
        for (let k = 0; k < nz; k++) add('secondary', [x, Y(Z(k)) + 0.1, Z(k)], [x, Y(Z(k + 1)) + 0.1, Z(k + 1)], 0.16);
      }
    for (const i of [1, nx - 1])
      for (const z of [z0, z1]) {
        const levels = [0, ...floors, h];
        for (let l = 0; l < levels.length - 1; l++) {
          add('bracing', [X(i), levels[l], z], [X(i + 1), levels[l + 1], z], 0.14);
          add('bracing', [X(i + 1), levels[l], z], [X(i), levels[l + 1], z], 0.14);
        }
      }
  }
  block(-28, -12, -6, 20, 4.5, 3, 4, 6, 3); // front wing
  block(-12, 3, -9, 6, 11, 2, 4, 3, 2, [4, 7.5]); // central tower
  block(3, 22, -9, 8, 6, 2, 5, 4, 4); // joisted wing
  block(22, 38, -9, -5, 4.5, 0.8, 5, 1, 2); // rear canopy
  block(34, 38, -5, 2, 4.5, 0.6, 1, 2, 2); // canopy return
  for (let z = -6; z <= 20; z += 0.9) add('secondary', [-31, 4, z], [-28, 4.5, z], 0.12); // eave outriggers
  add('connections', [-31, 4, -6], [-31, 4, 20], 0.22);
  return g;
}
