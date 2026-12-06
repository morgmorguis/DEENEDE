// Biblioteca de imágenes del DM y avisos de imágenes a los jugadores (también cuando el DM vuelve a enseñar una).
import { describe, expect, it } from 'vitest';
import { imagesToNotify, libraryImages, seenId } from '../imageLibrary';
import type { SharedImage } from '../protocol';

const img = (id: string, o: Partial<SharedImage> = {}): SharedImage => ({ id, title: id, at: 1, shared: false, to: 'all', ...o });

describe('biblioteca de imágenes del DM', () => {
  const images = [
    img('mapa', { title: 'Mapa de la cripta', category: 'map', shared: true, sharedAt: 50 }),
    img('pnj', { title: 'Boblin el goblin', category: 'character', shared: true, sharedAt: 90 }),
    img('borrador', { title: 'Cripta (borrador)', category: 'map', at: 200 }),
    img('pista', { title: 'Carta rota', shared: true, sharedAt: 10, to: ['p1'] }),
  ];
  it('por defecto solo las compartidas, de la última enseñada a la primera', () => {
    expect(libraryImages(images).map((i) => i.id)).toEqual(['pnj', 'mapa', 'pista']);
  });
  it('con «todas» también las que no se han compartido', () => {
    expect(libraryImages(images, { only: 'all' }).map((i) => i.id)).toEqual(['borrador', 'pnj', 'mapa', 'pista']);
  });
  it('filtra por categoría (sin categoría = otros) y busca sin importar tildes ni mayúsculas', () => {
    expect(libraryImages(images, { only: 'all', cat: 'map' }).map((i) => i.id)).toEqual(['borrador', 'mapa']);
    expect(libraryImages(images, { cat: 'other' }).map((i) => i.id)).toEqual(['pista']);
    expect(libraryImages(images, { only: 'all', q: 'CRIPTÁ' }).map((i) => i.id)).toEqual(['borrador', 'mapa']);
  });
});

describe('avisos de imágenes al jugador', () => {
  it('avisa de lo nuevo una sola vez y no de lo que no está compartido', () => {
    const images = [img('a', { shared: true, sharedAt: 5 }), img('b')];
    const first = imagesToNotify(images, [], new Set());
    expect(first.notify.map((i) => i.id)).toEqual(['a']);
    expect(imagesToNotify(images, first.mark, new Set()).notify).toEqual([]);
  });
  it('si el DM la vuelve a enseñar, sale otra vez aunque ya esté en el diario', () => {
    const before = img('a', { shared: true, sharedAt: 5 });
    const seen = [seenId(before)];
    const again = { ...before, sharedAt: 99 };
    expect(imagesToNotify([again], seen, new Set(['img:a'])).notify.map((i) => i.id)).toEqual(['a']);
  });
  it('lo que ya estaba en el diario antes de llevar la cuenta se da por visto sin avisar', () => {
    const r = imagesToNotify([img('a', { shared: true, sharedAt: 5 })], [], new Set(['img:a']));
    expect(r.notify).toEqual([]);
    expect(r.mark).toEqual(['a@5']);
  });
});
