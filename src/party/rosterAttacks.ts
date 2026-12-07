// Ataques de los personajes preparados del DM: se guardan como texto, un ataque por línea (compatible con lo antiguo).

/** Separa el texto guardado en ataques sueltos. Las fichas antiguas los tenían en una línea separados por «;». */
export const splitAttacks = (s?: string | null): string[] =>
  (s ?? '').split(/\r?\n|;/).map((x) => x.trim()).filter(Boolean);

/** Junta las cajas del formulario en el texto que se guarda (quita las vacías). */
export const joinAttacks = (list: string[]): string =>
  list.map((x) => x.replace(/\s*\r?\n\s*/g, ' ').trim()).filter(Boolean).join('\n');

/** Líneas para las notas del combate: cada ataque en su línea con ⚔️. */
export const attacksNote = (s?: string | null): string =>
  splitAttacks(s).map((a) => `⚔️ ${a}`).join('\n');

/** Ataques que guarda un combatiente: como mucho 20, con nombre y daño cortos (lo que venga de fuera se limpia). */
export function cleanAttacks(list: unknown): { id: string; name: string; bonus: number | null; damage: string; type?: string }[] | undefined {
  if (!Array.isArray(list)) return undefined;
  const out = list.slice(0, 20).flatMap((a) => {
    if (!a || typeof a !== 'object') return [];
    const x = a as Record<string, unknown>;
    const name = typeof x.name === 'string' ? x.name.trim().slice(0, 60) : '';
    const damage = typeof x.damage === 'string' ? x.damage.replace(/\s+/g, '').slice(0, 30) : '';
    if (!name && !damage) return [];
    const bonus = typeof x.bonus === 'number' && Number.isFinite(x.bonus) ? Math.max(-20, Math.min(30, Math.round(x.bonus))) : null;
    const type = typeof x.type === 'string' && x.type.trim() ? x.type.trim().slice(0, 30) : undefined;
    const id = typeof x.id === 'string' && x.id ? x.id.slice(0, 20) : Math.random().toString(36).slice(2, 10);
    return [{ id, name, bonus, damage, ...(type ? { type } : {}) }];
  });
  return out.length ? out : undefined;
}
