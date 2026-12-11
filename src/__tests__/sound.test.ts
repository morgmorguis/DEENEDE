import { describe, expect, it, vi } from 'vitest';

vi.mock('../store', () => ({ useStore: { getState: () => ({ settings: {} }) } }));

import { downFor, presentationFor, victoryFor } from '../sound';

describe('sonido de la presentación', () => {
  it('todos los dispositivos eligen la misma presentación para el mismo combate', () => {
    expect(presentationFor('ev-abc123')).toBe(presentationFor('ev-abc123'));
  });

  it('«derrotado» también sale igual en todos y usa los tres', () => {
    expect(downFor('ev-x9')).toBe(downFor('ev-x9'));
    const vistos = new Set(Array.from({ length: 60 }, (_, i) => downFor(`ev-${i}`)));
    expect([...vistos].sort()).toEqual(['derrotado-1', 'derrotado-2', 'derrotado-3']);
  });

  it('la victoria también sale igual en todos y usa las tres', () => {
    expect(victoryFor('ev-fin')).toBe(victoryFor('ev-fin'));
    const vistas = new Set(Array.from({ length: 60 }, (_, i) => victoryFor(`ev-${i}`)));
    expect([...vistas].sort()).toEqual(['victoria-1', 'victoria-2', 'victoria-3']);
  });

  it('salen las tres presentaciones', () => {
    const vistas = new Set(Array.from({ length: 60 }, (_, i) => presentationFor(`ev-${i}-${i * 7}`)));
    expect([...vistas].sort()).toEqual(['presentacion-1', 'presentacion-2', 'presentacion-3']);
  });
});
