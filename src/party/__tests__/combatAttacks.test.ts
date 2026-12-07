// Ataques de los enemigos del DM en el combate: los escritos en una caja («Cimitarra +4, 1d6+2 cortante»), los añadidos y el del bestiario.
import { beforeEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { attackText, combatAttacks, parseAttack } from '../combatAttacks';
import { cleanAttacks } from '../rosterAttacks';

describe('ataques de los enemigos', () => {
  beforeEach(() => setLang('es'));

  it('lee una caja de ataque', () => {
    expect(parseAttack('Cimitarra +4, 1d6+2 cortante')).toMatchObject({ name: 'Cimitarra', bonus: 4, damage: '1d6+2', type: 'cortante' });
    expect(parseAttack('⚔️ Arco corto +4 (1d6 + 2 perforante)')).toMatchObject({ name: 'Arco corto', bonus: 4, damage: '1d6+2', type: 'perforante' });
    expect(parseAttack('Aliento de fuego 6d6 fire')).toMatchObject({ name: 'Aliento de fuego', bonus: null, damage: '6d6', type: 'fuego' });
    // Sin tipo escrito, se adivina por el arma
    expect(parseAttack('Garra +5 2d4+3')).toMatchObject({ name: 'Garra', bonus: 5, damage: '2d4+3', type: 'cortante' });
    expect(parseAttack('Mirada aterradora')).toMatchObject({ name: 'Mirada aterradora', bonus: null, damage: '' });
  });

  it('junta los añadidos, los de sus cajas (en las notas) y el del bestiario sin repetir', () => {
    const list = combatAttacks({
      attacks: [{ id: 'a', name: 'Hacha a dos manos', bonus: 5, damage: '1d12+3', type: 'cortante' }],
      notes: 'Le gusta el oro\n⚔️ Cimitarra +4, 1d6+2 cortante\n⚔️ Hacha a dos manos +5, 1d12+3',
      monster: 'goblin',
    });
    expect(list.map((a) => a.name)).toEqual(['Hacha a dos manos', 'Cimitarra']);
    expect(combatAttacks({ monster: 'goblin' })).toEqual([expect.objectContaining({ name: 'Cimitarra', bonus: 4, damage: '1d6+2' })]);
    expect(combatAttacks({})).toEqual([]);
  });

  it('se leen de un vistazo y se limpian al guardarlos', () => {
    expect(attackText({ id: 'x', name: 'Mordisco', bonus: 5, damage: '2d6+3', type: 'perforante' })).toBe('Mordisco +5 · 2d6+3 perforante');
    expect(cleanAttacks([{ name: ' Daga ', bonus: 99, damage: '1d4 + 2' }, { name: '', damage: '' }, 'x'])).toEqual([{ id: expect.any(String), name: 'Daga', bonus: 30, damage: '1d4+2' }]);
    expect(cleanAttacks([])).toBeUndefined();
    expect(cleanAttacks('nada')).toBeUndefined();
  });
});
