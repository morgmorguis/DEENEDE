// Ataques del DM en cajas separadas: se guardan uno por línea y las fichas antiguas (con «;») se siguen leyendo.
import { describe, expect, it } from 'vitest';
import { attacksNote, joinAttacks, splitAttacks } from '../rosterAttacks';

describe('ataques de los personajes del DM', () => {
  it('separa por líneas y también las fichas antiguas con «;»', () => {
    expect(splitAttacks('Cimitarra +4, 1d6+2\nArco corto +4, 1d6+2')).toEqual(['Cimitarra +4, 1d6+2', 'Arco corto +4, 1d6+2']);
    expect(splitAttacks('Cimitarra +4, 1d6+2 cortante; Arco corto +4, 1d6+2')).toEqual(['Cimitarra +4, 1d6+2 cortante', 'Arco corto +4, 1d6+2']);
    expect(splitAttacks('  \r\n ')).toEqual([]);
    expect(splitAttacks(undefined)).toEqual([]);
  });

  it('al guardar quita las cajas vacías y no deja saltos de línea dentro de un ataque', () => {
    expect(joinAttacks(['Mordisco +5, 2d6+3', '', '  ', 'Garra +5,\n1d8+3 '])).toBe('Mordisco +5, 2d6+3\nGarra +5, 1d8+3');
    expect(joinAttacks(['', ''])).toBe('');
    expect(splitAttacks(joinAttacks(['A +1, 1d4', 'B +2, 1d6']))).toEqual(['A +1, 1d4', 'B +2, 1d6']);
  });

  it('en las notas del combate cada ataque va en su línea con ⚔️', () => {
    expect(attacksNote('Mordisco +5, 2d6+3\nGarra +5, 1d8+3')).toBe('⚔️ Mordisco +5, 2d6+3\n⚔️ Garra +5, 1d8+3');
    expect(attacksNote('')).toBe('');
  });
});
