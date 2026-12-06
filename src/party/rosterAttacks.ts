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
