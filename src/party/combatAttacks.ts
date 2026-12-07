// Ataques de los enemigos y aliados del DM en el combate: los que les pone el DM, los escritos en sus cajas de ataque y el del bestiario.
import type { CombatAttack, CombatantView } from './protocol';
import { MONSTERS } from './monsters';
import { DAMAGE_TYPES } from '../rules/srd';
import type { DamageType } from '../types';
import { L } from '../i18n';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Tipo de daño escrito («cortante», «fire»…); si no hay, se adivina por el nombre del arma (cimitarra → cortante) */
export function damageTypeOf(text: string, name = ''): DamageType | undefined {
  const words = norm(text).split(/[^a-z]+/).filter(Boolean);
  const exact = DAMAGE_TYPES.find((d) => words.some((w) => w === d.id || w === norm(d.name.es) || w === norm(d.name.en)));
  if (exact) return exact.id;
  const nameWords = norm(name).split(/[^a-z]+/).filter(Boolean);
  return DAMAGE_TYPES.find((d) => d.words.some((w) => nameWords.includes(norm(w))))?.id;
}

/** «Cimitarra +4, 1d6+2 cortante» → nombre, bonificador, daño y tipo */
export function parseAttack(line: string, id = ''): CombatAttack {
  const text = line.replace(/^⚔️\s*/, '').trim();
  const dice = text.match(/\d*\s*d\s*\d+(?:\s*[+-]\s*\d+)?/i);
  // El bonificador es un «+4» o «-1» que no forma parte del daño
  const noDice = dice ? text.replace(dice[0], ' ') : text;
  const bonus = noDice.match(/(^|[\s,(:])([+-]\s*\d+)(?!\d)/);
  const cut = Math.min(...[dice?.index, bonus ? noDice.indexOf(bonus[2]) : undefined].filter((x): x is number => x != null && x >= 0), text.length);
  const name = text.slice(0, cut).replace(/[\s,:;(–-]+$/, '').trim();
  const after = dice ? text.slice((dice.index ?? 0) + dice[0].length) : '';
  const type = damageTypeOf(after, name);
  return {
    id: id || name || text,
    name: name || text,
    bonus: bonus ? Number(bonus[2].replace(/\s+/g, '')) : null,
    damage: dice ? dice[0].replace(/\s+/g, '') : '',
    ...(type ? { type } : {}),
  };
}

/** Ataque en una línea para leerlo de un vistazo: «Cimitarra +4 · 1d6+2 cortante» */
export function attackText(a: CombatAttack): string {
  const t = a.type ? DAMAGE_TYPES.find((d) => d.id === a.type) : undefined;
  return [a.name, a.bonus != null ? `${a.bonus >= 0 ? '+' : ''}${a.bonus}` : '', a.damage ? `· ${a.damage}` : '', t ? L(t.name).toLowerCase() : (a.type ?? '')].filter(Boolean).join(' ');
}

/**
 * Todos los ataques que tiene a mano un combatiente del DM: los que le ha puesto en el combate, los de sus cajas de
 * ataque (vienen en las notas con ⚔️) y el ataque principal del bestiario. Sin repetir nombres.
 */
export function combatAttacks(c: Pick<CombatantView, 'attacks' | 'notes' | 'monster'>): CombatAttack[] {
  const out: CombatAttack[] = [...(c.attacks ?? [])];
  const has = (name: string) => out.some((a) => norm(a.name) === norm(name));
  (c.notes ?? '').split(/\r?\n/).filter((l) => l.trim().startsWith('⚔️')).forEach((l, i) => {
    const a = parseAttack(l, `nota${i}`);
    if (a.name && !has(a.name)) out.push(a);
  });
  const m = c.monster ? MONSTERS.find((x) => x.id === c.monster)?.atk : undefined;
  if (m && !has(L(m[0]))) out.push({ id: 'bestiario', name: L(m[0]), bonus: m[1], damage: m[2], ...(damageTypeOf('', L(m[0])) ? { type: damageTypeOf('', L(m[0])) } : {}) });
  return out;
}
