// Lo que el DM marca como gastado en la ficha de un jugador desde el combate: rasgos, conjuros (gastan un espacio), objetos, recursos y espacios.
import type { Character } from '../types';
import type { SheetUse } from '../party/protocol';
import { findResource } from './engine';
import { resourceName } from './srd';
import { T } from '../i18n';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Gasta (o devuelve con `undo`) un espacio del nivel pedido; si es de pacto, el de pacto */
function slot(c: Character, level: number, undo: boolean): string | null {
  if (c.pactSlots && c.pactSlots.max > 0 && (c.slots.every((s) => s.max === 0) || level === c.pactSlots.level)) {
    const p = c.pactSlots;
    if (undo ? p.used <= 0 : p.used >= p.max) return null;
    p.used += undo ? -1 : 1;
    return T(`espacio de pacto (quedan ${p.max - p.used}/${p.max})`, `Pact slot (${p.max - p.used}/${p.max} left)`);
  }
  const s = c.slots[level - 1];
  if (!s || s.max === 0 || (undo ? s.used <= 0 : s.used >= s.max)) return null;
  s.used += undo ? -1 : 1;
  return T(`espacio de nivel ${level} (quedan ${s.max - s.used}/${s.max})`, `level ${level} slot (${s.max - s.used}/${s.max} left)`);
}

/**
 * Aplica en la ficha lo que gasta el DM. Devuelve la ficha cambiada (una copia) y la frase del aviso, o `null` si no
 * hay nada que gastar (no lo encuentra, no quedan usos o ya estaba gastado).
 */
export function applyDmUse(input: Character, use: SheetUse): { c: Character; text: string } | null {
  const c: Character = JSON.parse(JSON.stringify(input));
  const undo = !!use.undo;
  const verb = undo ? T('te devuelve', 'gives you back') : T('marca como gastado', 'marks as used');
  switch (use.kind) {
    case 'resource': {
      const r = findResource(c, use.name);
      if (!r || (undo ? r.used <= 0 : r.used >= r.max)) return null;
      r.used += undo ? -1 : 1;
      return { c, text: `${verb}: ${resourceName(r)} (${T('quedan', 'left')} ${r.max - r.used}/${r.max})` };
    }
    case 'slot': {
      const t = slot(c, Math.max(1, Math.min(9, use.level ?? 1)), undo);
      return t ? { c, text: `${verb}: ${t}` } : null;
    }
    case 'spell': {
      const s = c.spells.find((x) => x.id === use.id) ?? c.spells.find((x) => same(x.name, use.name));
      if (!s || s.level === 0) return null;
      const t = slot(c, Math.max(s.level, use.level ?? s.level), undo);
      return t ? { c, text: `${verb}: ${s.name} → ${t}` } : null;
    }
    case 'feature': {
      const f = c.features.find((x) => x.id === use.id) ?? c.features.find((x) => same(x.name, use.name));
      if (!f) return null;
      // Si el rasgo tiene un recurso con usos (Furia, Segundo aliento…), se gasta un uso
      const r = c.resources.find((x) => same(x.name, f.name) || same(resourceName(x), f.name));
      if (r) {
        if (undo ? r.used <= 0 : r.used >= r.max) return null;
        r.used += undo ? -1 : 1;
        return { c, text: `${verb}: ${f.name} (${T('quedan', 'left')} ${r.max - r.used}/${r.max})` };
      }
      if (!!f.used !== undo) return null;
      if (undo) delete f.used; else f.used = true;
      return { c, text: `${verb}: ${f.name}` };
    }
    case 'item': {
      // Munición y consumibles: cuenta como gastado en este combate; objetos: uno menos
      const k = c.consumables.find((x) => x.id === use.id) ?? (use.id ? undefined : c.consumables.find((x) => same(x.name, use.name)));
      if (k) {
        if (undo ? k.used <= 0 : k.used >= k.qty) return null;
        k.used += undo ? -1 : 1;
        return { c, text: `${verb}: ${k.name} (${T('quedan', 'left')} ${k.qty - k.used})` };
      }
      const it = c.items.find((x) => x.id === use.id) ?? (use.id ? undefined : c.items.find((x) => same(x.name, use.name)));
      if (!it || (!undo && it.qty <= 0)) return null;
      it.qty += undo ? 1 : -1;
      return { c, text: `${verb}: ${it.name} (${T('quedan', 'left')} ${it.qty})` };
    }
  }
  return null;
}
