// Conjuros con las reglas de 2024 (nombres del Manual 2024, fichas antiguas al día, dados en combate), estados y desempate de iniciativa.
import { beforeEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { findSpell, refreshSpell, spellDice, spellRolls } from '../spells';
import { normalizeCharacter, sampleCharacter } from '../factory';
import { sortOrder } from '../engine';
import { conditionByName } from '../srd';

beforeEach(() => setLang('es'));

const dice = (en: string, o: { charLevel?: number; slot?: number; mod?: number } = {}) => {
  const info = findSpell(en);
  expect(info, en).toBeTruthy();
  return spellDice(info!, { charLevel: o.charLevel ?? 1, slot: o.slot, mod: o.mod });
};

describe('nombres del Manual del Jugador 2024', () => {
  it('reconoce los conjuros con el nombre de su mago', () => {
    expect(findSpell('Tasha’s Hideous Laughter')?.name.en).toBe('Hideous Laughter');
    expect(findSpell("Tasha's Hideous Laughter")?.name.en).toBe('Hideous Laughter');
    expect(findSpell('Risa horrible de Tasha')?.name.en).toBe('Hideous Laughter');
    expect(findSpell("Tenser's Floating Disk")?.name.en).toBe('Floating Disk');
    expect(findSpell("Melf's Acid Arrow")?.name.en).toBe('Acid Arrow');
    expect(findSpell("Bigby's Hand")?.name.en).toBe('Arcane Hand');
    expect(findSpell('Mano de Bigby')?.name.en).toBe('Arcane Hand');
    expect(findSpell("Leomund's Tiny Hut")?.name.en).toBe('Tiny Hut');
    expect(findSpell('Espada de Mordenkainen')?.name.en).toBe('Arcane Sword');
  });
  it('no confunde nombres que no existen', () => {
    expect(findSpell('Tasha')).toBeUndefined();
    expect(findSpell('Conjuro inventado')).toBeUndefined();
  });
});

describe('conjuros guardados en la ficha', () => {
  it('se ponen al día con los datos de 2024 sin tocar el nombre ni las notas', () => {
    const old = { id: 'x', name: 'Dormir', level: 1, prepared: true, castingTime: '1 acción', range: '90 pies', concentration: false, notes: 'Mis notas' };
    const sleep = findSpell('Sleep')!;
    const fresh = refreshSpell(old);
    expect(fresh.name).toBe('Dormir');
    expect(fresh.notes).toBe('Mis notas');
    expect(fresh.castingTime).toBe(sleep.time.es);
    expect(fresh.range).toBe(sleep.range.es);
    expect(fresh.concentration).toBe(sleep.concentration);
  });
  it('los que no están en la base se quedan como están', () => {
    const own = { id: 'y', name: 'Rayo casero', level: 2, prepared: true, castingTime: '1 acción', range: '30 pies', concentration: false };
    expect(refreshSpell(own)).toEqual(own);
  });
  it('al cargar una ficha', () => {
    const c = sampleCharacter();
    const raw = { ...c, spells: [{ id: 'z', name: 'Curar heridas', level: 3, prepared: true, castingTime: '1 acción', range: 'Toque', concentration: true }] };
    const n = normalizeCharacter(raw as never);
    expect(n.spells[0].level).toBe(1);
    expect(n.spells[0].concentration).toBe(false);
  });
});

describe('dados de los conjuros en combate', () => {
  it('curación con el modificador y el espacio usado', () => {
    expect(dice('Cure Wounds', { mod: 3 })).toMatchObject({ kind: 'heal', expr: '2d8+3' });
    expect(dice('Cure Wounds', { mod: 3, slot: 2 })?.expr).toBe('4d8+3');
    expect(dice('Healing Word', { mod: 2 })).toMatchObject({ kind: 'heal', expr: '2d4+2' });
    expect(dice('Mass Healing Word', { mod: 2, slot: 4 })?.expr).toBe('3d4+2');
    expect(dice('Prayer of Healing', { slot: 3 })).toMatchObject({ kind: 'heal', expr: '3d8' });
  });
  it('daño con salvación o ataque', () => {
    expect(dice('Fireball', { slot: 4 })).toMatchObject({ kind: 'damage', expr: '9d6', save: true });
    expect(dice('Burning Hands')).toMatchObject({ kind: 'damage', expr: '3d6', save: true, attack: false });
    expect(dice('Ice Knife')).toMatchObject({ kind: 'damage', expr: '1d10', attack: true });
    // Sin daño también se sabe si pide salvación (Risa horrible) o ataque (Descarga de fuego)
    expect(spellRolls(findSpell('Tasha’s Hideous Laughter')!)).toEqual({ attack: false, save: true });
    expect(spellRolls(findSpell('Fire Bolt')!)).toEqual({ attack: true, save: false });
    expect(dice('Vampiric Touch')?.kind).toBe('damage');
    expect(dice('Spiritual Weapon', { mod: 3 })?.expr).toBe('1d8+3');
  });
  it('los trucos suben con el nivel del personaje', () => {
    expect(dice('Fire Bolt', { charLevel: 2 })?.expr).toBe('1d10');
    expect(dice('Fire Bolt', { charLevel: 5 })?.expr).toBe('2d10');
    expect(dice('Toll the Dead', { charLevel: 11 })?.expr).toBe('3d8');
    // Descarga sobrenatural suma rayos, no dados
    expect(dice('Eldritch Blast', { charLevel: 11 })?.expr).toBe('1d10');
  });
  it('los conjuros sin daño ni curación no dan dados', () => {
    expect(dice('Mage Armor')).toBeNull();
    expect(dice('Shield')).toBeNull();
  });
});

describe('estados', () => {
  it('reconoce el estado escrito de varias formas', () => {
    expect(conditionByName('Aturdido')?.title).toBe('Aturdido');
    expect(conditionByName('Aturdida')?.title).toBe('Aturdido');
    expect(conditionByName('Stunned 2r')?.title).toBe('Aturdido');
    expect(conditionByName('incapacitado')?.effects.length).toBeGreaterThan(0);
    expect(conditionByName('Agotamiento 3')?.title).toBe('Agotamiento');
    expect(conditionByName('Furia')).toBeNull();
  });
});

describe('iniciativa en solitario', () => {
  it('en un empate va antes quien tiene más Destreza (sin dato, cuenta 10)', () => {
    const order = [
      { id: 'a', name: 'Lobo', kind: 'enemy' as const, initiative: 14 },
      { id: 'self', name: '', kind: 'self' as const, initiative: 14 },
      { id: 'b', name: 'Elfa', kind: 'ally' as const, initiative: 14, dex: 18 },
      { id: 'c', name: 'Orco', kind: 'enemy' as const, initiative: 16, dex: 6 },
    ];
    expect(sortOrder(order, 0, 12).order.map((e) => e.id)).toEqual(['c', 'b', 'self', 'a']);
    expect(sortOrder(order, 0, 8).order.map((e) => e.id)).toEqual(['c', 'b', 'a', 'self']);
  });
});
