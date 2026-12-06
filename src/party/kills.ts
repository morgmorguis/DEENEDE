// Kill count común del grupo: junta las bajas de la partida por personaje (cada jugador y cada aliado del DM) con su total.
import type { KillRecord, Member } from './protocol';

export interface KillGroup {
  key: string;
  name: string;
  kind: 'pc' | 'npc';
  /** Jugador dueño (personajes jugadores) */
  ownerId?: string;
  total: number;
  /** Enemigos abatidos agrupados por nombre («Goblin» ×3), de más a menos */
  targets: [string, number][];
  last: number;
}

/** «Goblin guerrero 2» → «Goblin guerrero» para agrupar */
export const baseName = (n: string) => n.replace(/\s+\d+$/, '').trim() || n;

/** Un apartado por personaje: los jugadores por su dueño (aunque cambie el nombre) y los aliados por su nombre */
export function killGroups(kills: KillRecord[], members: Pick<Member, 'id' | 'name' | 'summary'>[] = []): KillGroup[] {
  const groups = new Map<string, KillGroup & { counts: Map<string, number> }>();
  for (const k of kills) {
    const key = k.byKind === 'pc' && k.ownerId ? `pc:${k.ownerId}` : `npc:${baseName(k.by).toLowerCase()}`;
    let g = groups.get(key);
    if (!g) {
      const m = k.ownerId ? members.find((x) => x.id === k.ownerId) : undefined;
      g = { key, name: m?.summary?.name ?? k.by, kind: k.byKind, ...(k.ownerId ? { ownerId: k.ownerId } : {}), total: 0, targets: [], last: 0, counts: new Map() };
      groups.set(key, g);
    }
    g.total += 1;
    g.last = Math.max(g.last, k.at);
    const t = baseName(k.target);
    g.counts.set(t, (g.counts.get(t) ?? 0) + 1);
  }
  return [...groups.values()]
    .map(({ counts, ...g }) => ({ ...g, targets: [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) }))
    .sort((a, b) => b.total - a.total || a.last - b.last);
}
