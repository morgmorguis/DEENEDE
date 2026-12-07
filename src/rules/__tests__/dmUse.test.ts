// El DM marca como gastados rasgos, conjuros, objetos, recursos y espacios de la ficha de un jugador desde el combate.
import { beforeEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { blankCharacter } from '../factory';
import { applyDmUse } from '../dmUse';
import { applyRest } from '../engine';
import type { Character } from '../../types';

function pj(): Character {
  const c = blankCharacter();
  c.level = 5;
  c.slots = [{ max: 4, used: 0 }, { max: 2, used: 2 }, { max: 0, used: 0 }, { max: 0, used: 0 }, { max: 0, used: 0 }, { max: 0, used: 0 }, { max: 0, used: 0 }, { max: 0, used: 0 }, { max: 0, used: 0 }];
  c.spells = [
    { id: 's1', name: 'Curar heridas', level: 1, prepared: true, castingTime: '1 acción', range: 'Toque', concentration: false },
    { id: 's2', name: 'Llama sagrada', level: 0, prepared: true, castingTime: '1 acción', range: '60 pies', concentration: false },
  ];
  c.features = [
    { id: 'f1', name: 'Furia', text: '' },
    { id: 'f2', name: 'Oleada de acción', text: '', recharge: 'short' },
    { id: 'f3', name: 'Ataque extra', text: '' },
  ];
  c.resources = [{ id: 'r1', key: 'rage', name: 'Furia', max: 3, used: 0, recovers: 'long' }];
  c.consumables = [{ id: 'k1', name: 'Flechas', qty: 20, kind: 'ammo', used: 0 }];
  c.items = [{ id: 'i1', name: 'Poción de curación', qty: 2, type: 'potion' } as Character['items'][number]];
  return c;
}

describe('el DM gasta cosas de la ficha', () => {
  beforeEach(() => setLang('es'));

  it('un conjuro gasta un espacio de su nivel (los trucos no)', () => {
    const r = applyDmUse(pj(), { kind: 'spell', name: 'Curar heridas', id: 's1' })!;
    expect(r.c.slots[0].used).toBe(1);
    expect(r.text).toContain('Curar heridas');
    expect(applyDmUse(pj(), { kind: 'spell', name: 'Llama sagrada', id: 's2' })).toBeNull();
    // Sin espacios de ese nivel no hay nada que gastar
    expect(applyDmUse(pj(), { kind: 'slot', name: '2', level: 2 })).toBeNull();
    // Y se puede devolver
    const back = applyDmUse(r.c, { kind: 'spell', name: 'Curar heridas', id: 's1', undo: true })!;
    expect(back.c.slots[0].used).toBe(0);
  });

  it('un rasgo con recurso gasta un uso; uno sin recurso queda marcado hasta el descanso', () => {
    const a = applyDmUse(pj(), { kind: 'feature', name: 'Furia', id: 'f1' })!;
    expect(a.c.resources[0].used).toBe(1);
    expect(a.c.features[0].used).toBeUndefined();
    const b = applyDmUse(pj(), { kind: 'feature', name: 'Oleada de acción', id: 'f2' })!;
    expect(b.c.features[1].used).toBe(true);
    // Ya gastado: no se gasta dos veces
    expect(applyDmUse(b.c, { kind: 'feature', name: 'Oleada de acción', id: 'f2' })).toBeNull();
    // El descanso corto lo recupera (se recarga con descanso corto); el largo, todos
    expect(applyRest(b.c, 'short').char.features[1].used).toBeUndefined();
    const c = applyDmUse(pj(), { kind: 'feature', name: 'Ataque extra', id: 'f3' })!;
    expect(applyRest(c.c, 'short').char.features[2].used).toBe(true);
    expect(applyRest(c.c, 'long').char.features[2].used).toBeUndefined();
  });

  it('objetos: la munición cuenta como gastada en el combate y los objetos bajan uno', () => {
    const a = applyDmUse(pj(), { kind: 'item', name: 'Flechas', id: 'k1' })!;
    expect(a.c.consumables[0]).toMatchObject({ qty: 20, used: 1 });
    const b = applyDmUse(pj(), { kind: 'item', name: 'Poción de curación', id: 'i1' })!;
    expect(b.c.items[0].qty).toBe(1);
    const none = applyDmUse(applyDmUse(b.c, { kind: 'item', name: 'Poción de curación', id: 'i1' })!.c, { kind: 'item', name: 'Poción de curación', id: 'i1' });
    expect(none).toBeNull();
  });

  it('recursos y espacios sueltos, con su límite', () => {
    let c = pj();
    for (let i = 0; i < 3; i++) c = applyDmUse(c, { kind: 'resource', name: 'Furia' })!.c;
    expect(c.resources[0].used).toBe(3);
    expect(applyDmUse(c, { kind: 'resource', name: 'Furia' })).toBeNull();
    expect(applyDmUse(c, { kind: 'slot', name: '1', level: 1 })!.c.slots[0].used).toBe(1);
    // No cambia la ficha original
    expect(pj().slots[0].used).toBe(0);
  });
});
