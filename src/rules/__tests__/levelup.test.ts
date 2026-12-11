import { describe, expect, it } from 'vitest';
import { applyLevelUp, levelUpDiff, newSpellAllowance } from '../levelup';
import { maxHp } from '../calc';
import { createCharacter, sampleCharacter } from '../factory';
import { levelEntry } from '../progression';
import { setLang } from '../../i18n';

describe('subir de nivel', () => {
  it('bárbaro 3→4 con mejora de característica', () => {
    setLang('es');
    const c = sampleCharacter();
    expect(c.level).toBe(3);
    const con = c.abilities.con;
    const n = applyLevelUp(c, { hpGain: 9, asi: { mode: 'asi', plus: { con: 2 } } });
    expect(n.level).toBe(4);
    expect(n.abilities.con).toBe(Math.min(20, con + 2));
    // +9 del dado y +1 por nivel si sube el modificador de CON
    const delta = Math.floor((n.abilities.con - 10) / 2) - Math.floor((con - 10) / 2);
    expect(n.hp.max).toBe(c.hp.max + 9 + delta * 4);
  });
  it('con la dote Duro, la vida máxima real y la actual suben lo mismo (y el resumen lo cuenta)', () => {
    setLang('es');
    const c = { ...sampleCharacter(), feats: 'Duro' };
    c.hp.current = 8;
    const before = maxHp(c);
    const n = applyLevelUp(c, { hpGain: 10 });
    // +10 del dado y CON y +2 de Duro por el nivel nuevo
    expect(maxHp(n)).toBe(before + 12);
    expect(n.hp.current).toBe(8 + 12);
    expect(levelUpDiff(c, n).stats.find((x) => x.label === 'PG máximos')).toMatchObject({ from: String(before), to: String(before + 12) });
    // A tope de vida, sigue a tope (antes se quedaba en la vida «base» de la hoja)
    const full = { ...c, hp: { ...c.hp, current: before } };
    const m = applyLevelUp(full, { hpGain: 10 });
    expect(m.hp.current).toBe(maxHp(m));
  });
  it('mago 2→3: subclase, espacios y conjuros nuevos', () => {
    const c = createCharacter({ name: 'Ana', classId: 'mago', level: 2, species: 'Humano', background: 'Sabio', abilities: { str: 8, dex: 14, con: 13, int: 16, wis: 12, cha: 10 }, skills: ['arcanos'] });
    expect(levelEntry('mago', 3).choices[0].kind).toBe('subclass');
    const allow = newSpellAllowance('mago', 2);
    expect(allow.maxLevel).toBe(2);
    expect(allow.spells).toBe(1);
    const n = applyLevelUp(c, { hpGain: 5, subclass: 'evoker', spells: ['Misty Step'] });
    expect(n.subclass).toBe('Evocador');
    expect(n.slots.map((s) => s.max)).toEqual([4, 2]);
    expect(n.spells.some((s) => s.name === 'Paso brumoso')).toBe(true);
    expect(n.features.some((f) => f.name === 'Evocador')).toBe(true);
  });
  it('pícaro 5→6 con pericia y guerrero 1→2', () => {
    const r = createCharacter({ name: 'R', classId: 'picaro', level: 5, species: 'Humano', background: 'Criminal', abilities: { str: 8, dex: 16, con: 12, int: 12, wis: 12, cha: 10 }, skills: ['sigilo', 'atletismo'] });
    const n = applyLevelUp(r, { hpGain: 6, expertise: ['atletismo'] });
    expect(n.skillProf.atletismo).toBe(2);
    const f = createCharacter({ name: 'F', classId: 'guerrero', level: 1, species: 'Humano', background: 'Soldado', abilities: { str: 16, dex: 12, con: 14, int: 8, wis: 10, cha: 10 }, skills: [] });
    const f2 = applyLevelUp(f, { hpGain: 8 });
    expect(f2.resources.some((x) => x.key === 'action_surge')).toBe(true);
    expect(f2.features.some((x) => x.name === 'Oleada de acción')).toBe(true);
  });
});
