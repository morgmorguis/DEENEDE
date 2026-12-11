import { describe, expect, it } from 'vitest';
import { cleanPortrait, isCustomPortrait, pickPortrait, portraitLabel, portraitParts, portraitSrc, portraitTree, PORTRAIT_KINDS, PORTRAIT_SET, suggestPortraits, woundedState } from '../portraits';
import { PORTRAIT_IDS } from '../portraitIds';
import { MONSTERS } from '../monsters';
import { apply, createRoom, join, viewFor, type Room } from '../room';
import type { Command } from '../protocol';

const all = (ids: string[], prefix: string) => ids.length > 0 && ids.every((id) => id.startsWith(prefix));

describe('retratos de enemigos', () => {
  it('cada retrato de la biblioteca tiene nombre en los dos idiomas', () => {
    for (const id of PORTRAIT_IDS) {
      const l = portraitLabel(id);
      expect(l.es).not.toBe(id);
      expect(l.en).not.toBe(id);
    }
    // Y cada criatura con nombre tiene algún retrato
    for (const kind of Object.keys(PORTRAIT_KINDS)) expect(PORTRAIT_IDS.some((id) => id.startsWith(`${kind}-`))).toBe(true);
  });

  it('el árbol va por raza → papel y por grupo → criatura', () => {
    const tree = portraitTree();
    expect(tree[0]).toMatchObject({ group: 'humano', race: true });
    expect(tree.find((g) => g.group === 'humano')!.subs).toContain('bandido');
    expect(tree.find((g) => g.group === 'goblin')).toMatchObject({ race: false });
    expect(portraitParts('orco-mago-m1')).toEqual({ group: 'orco', sub: 'mago', race: true, gender: 'm' });
    expect(portraitParts('nomuerto-esqueleto-2')).toEqual({ group: 'nomuerto', sub: 'esqueleto', race: false });
  });

  it('sugiere por el monstruo del bestiario', () => {
    expect(all(suggestPortraits('goblin', 'Goblin guerrero'), 'goblin-')).toBe(true);
    expect(all(suggestPortraits('wolf', 'Lobo'), 'bestia-lobo-')).toBe(true);
    expect(all(suggestPortraits('werewolf', 'Hombre lobo'), 'licantropo-lobo-')).toBe(true);
    expect(all(suggestPortraits('bandit', 'Bandido'), 'humano-bandido-')).toBe(true);
    expect(all(suggestPortraits('young_red_dragon', 'Dragón rojo joven'), 'dragon-rojo-')).toBe(true);
    // Casi todo el bestiario tiene retrato
    const sin = MONSTERS.filter((m) => !suggestPortraits(m.id, m.name.es).length).map((m) => m.id);
    expect(sin).toEqual([]);
  });

  it('sugiere por el nombre si no viene del bestiario', () => {
    expect(all(suggestPortraits(undefined, 'Esqueleto 3'), 'nomuerto-esqueleto-')).toBe(true);
    expect(all(suggestPortraits(undefined, 'Hombre lobo'), 'licantropo-lobo-')).toBe(true);
    expect(all(suggestPortraits(undefined, 'Lobo gris 2'), 'bestia-lobo-')).toBe(true);
    expect(all(suggestPortraits(undefined, 'Bandido orco'), 'orco-bandido-')).toBe(true);
    expect(all(suggestPortraits(undefined, 'Elf mage'), 'elfo-mago-')).toBe(true);
    expect(all(suggestPortraits(undefined, 'Sectaria'), 'humano-sectario-')).toBe(true);
    expect(all(suggestPortraits(undefined, 'Boblin'), 'boblin-')).toBe(true);
    expect(suggestPortraits(undefined, 'Cosa rara')).toEqual([]);
    // La raza del nombre cambia la del bestiario
    expect(all(suggestPortraits('bandit', 'Bandido enano'), 'enano-bandido-')).toBe(true);
  });

  it('elige sin repetir mientras queden libres', () => {
    const c = ['a', 'b', 'c'];
    expect(pickPortrait(c, ['a', 'b'], () => 0.99)).toBe('c');
    expect(pickPortrait(c, ['a', 'b', 'c'], () => 0)).toBe('a');
    expect(pickPortrait([], [])).toBeUndefined();
  });

  it('acepta retratos de la biblioteca e imágenes propias pequeñas', () => {
    expect(cleanPortrait('goblin-jefe-1')).toBe('goblin-jefe-1');
    expect(cleanPortrait('goblin-jefe-99')).toBeUndefined();
    expect(cleanPortrait('data:image/webp;base64,AAAA')).toBe('data:image/webp;base64,AAAA');
    expect(cleanPortrait('data:image/svg+xml;base64,AAAA')).toBeUndefined();
    expect(isCustomPortrait(`data:image/jpeg;base64,${'A'.repeat(30_000)}`)).toBe(false);
    expect(cleanPortrait(42)).toBeUndefined();
    expect(portraitSrc('goblin-jefe-1', true)).toBe('retratos/goblin-jefe-1-herido.webp');
    expect(woundedState('bloodied')).toBe(true);
    expect(woundedState('hurt')).toBe(false);
  });
});

describe('retratos en la partida', () => {
  function setup() {
    let room: Room = { ...createRoom(), open: true };
    const dm = join(room, 'DM', undefined, room.dmKey); room = dm.room;
    const p1 = join(room, 'Ana'); room = p1.room;
    const run = (who: string, cmd: Command) => { const r = apply(room, who, cmd); if (r.error) throw new Error(r.error); room = r.room; };
    run(dm.member.id, { t: 'start' });
    return { get room() { return room; }, run, dm: dm.member.id, p1: p1.member.id };
  }

  it('los enemigos nuevos llevan un retrato que encaja y distinto entre ellos', () => {
    const s = setup();
    s.run(s.dm, { t: 'add', combatants: [1, 2, 3].map((n) => ({ name: `Goblin ${n}`, kind: 'monster' as const, hpMax: 7, monster: 'goblin', initiative: 1 })) });
    const ps = s.room.encounter.order.filter((c) => c.kind === 'monster').map((c) => c.portrait);
    expect(ps.every((p) => p && PORTRAIT_SET.has(p) && p.startsWith('goblin-'))).toBe(true);
    expect(new Set(ps).size).toBe(3);
    // Los jugadores ven el retrato
    expect(viewFor(s.room, s.p1)!.encounter.order.find((c) => c.name === 'Goblin 1')!.portrait).toBe(ps[0]);
    // Uno que no se reconoce se queda sin retrato
    s.run(s.dm, { t: 'add', combatants: [{ name: 'Cosa rara', kind: 'monster', hpMax: 7, initiative: 1 }] });
    expect(s.room.encounter.order.find((c) => c.name === 'Cosa rara')!.portrait).toBeUndefined();
  });

  it('el DM lo cambia, lo quita o pone uno propio; lo que no vale se descarta', () => {
    const s = setup();
    s.run(s.dm, { t: 'add', combatants: [{ name: 'Lobo', kind: 'monster', hpMax: 11, monster: 'wolf', initiative: 1 }] });
    const id = s.room.encounter.order.find((c) => c.name === 'Lobo')!.id;
    const get = () => s.room.encounter.order.find((c) => c.id === id)!.portrait;
    s.run(s.dm, { t: 'update', id, patch: { portrait: 'bestia-oso-1' } });
    expect(get()).toBe('bestia-oso-1');
    s.run(s.dm, { t: 'update', id, patch: { portrait: 'javascript:alert(1)' } });
    expect(get()).toBeUndefined();
    s.run(s.dm, { t: 'update', id, patch: { portrait: 'data:image/webp;base64,QUJD' } });
    expect(get()).toBe('data:image/webp;base64,QUJD');
    s.run(s.dm, { t: 'update', id, patch: { portrait: '' } }); // «Sin retrato» (undefined no viaja en JSON)
    expect(get()).toBeUndefined();
  });

  it('los preparados (Personajes y Encuentros) guardan su retrato y lo llevan al combate', () => {
    const s = setup();
    s.run(s.dm, { t: 'rosterSave', entry: { id: 'jefe', name: 'Grukk', kind: 'monster', level: '3', hpMax: 30, ac: 14, initBonus: 1, notes: '', portrait: 'orco-barbaro-h2' } });
    s.run(s.dm, { t: 'rosterSave', entry: { id: 'malo', name: 'Raro', kind: 'monster', level: '1', hpMax: 5, ac: 10, initBonus: 0, notes: '', portrait: 'https://example.com/x.png' } });
    expect(s.room.roster.find((x) => x.id === 'jefe')!.portrait).toBe('orco-barbaro-h2');
    expect(s.room.roster.find((x) => x.id === 'malo')!.portrait).toBeUndefined();
    s.run(s.dm, { t: 'rosterToCombat', id: 'jefe', count: 1, hidden: false });
    expect(s.room.encounter.order.find((c) => c.name === 'Grukk')!.portrait).toBe('orco-barbaro-h2');
    s.run(s.dm, { t: 'encounterSave', encounter: { id: 'e1', name: 'Puente', notes: '', entries: [
      { id: 'a', name: 'Boblin', kind: 'monster', count: 1, hidden: false, hpMax: 7, ac: 12, initBonus: 2, portrait: 'boblin-goblin-1' },
      { id: 'b', name: 'Esqueleto', kind: 'monster', count: 2, hidden: false, hpMax: 13, ac: 13, initBonus: 3, monster: 'skeleton' },
    ] } });
    expect(s.room.encounters[0].entries[0].portrait).toBe('boblin-goblin-1');
    s.run(s.dm, { t: 'encounterLoad', id: 'e1' });
    const o = s.room.encounter.order;
    expect(o.find((c) => c.name === 'Boblin')!.portrait).toBe('boblin-goblin-1');
    const esq = o.filter((c) => c.name.startsWith('Esqueleto')).map((c) => c.portrait);
    expect(esq.every((p) => p?.startsWith('nomuerto-esqueleto-'))).toBe(true);
    expect(new Set(esq).size).toBe(2);
  });
});
