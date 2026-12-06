// Imágenes del DM: qué enseña su biblioteca (Campaña → Imágenes compartidas) y cuándo le vuelve a salir el aviso a un jugador.
import type { ImageCategory, SharedImage } from './protocol';

/** Clave de «visto» de una imagen: si el DM la vuelve a enseñar (otro `sharedAt`), cuenta como nueva */
export const seenId = (im: SharedImage) => `${im.id}@${im.sharedAt ?? 0}`;

/** Fecha con la que se ordena: la última vez que se compartió (o cuando se subió) */
export const imageWhen = (im: SharedImage) => im.sharedAt ?? im.at;

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Biblioteca del DM: las compartidas (o todas), de una categoría y que contengan el texto buscado, de la más reciente a la más antigua */
export function libraryImages(images: SharedImage[], o: { only?: 'shared' | 'all'; cat?: ImageCategory | ''; q?: string } = {}): SharedImage[] {
  const q = norm(o.q?.trim() ?? '');
  return images
    .filter((im) => (o.only === 'all' || im.shared) && (!o.cat || (im.category ?? 'other') === o.cat) && (!q || norm(im.title).includes(q)))
    .sort((a, b) => imageWhen(b) - imageWhen(a));
}

/** Qué imágenes avisar a un jugador. `seen`: claves `id@sharedAt` ya vistas en este dispositivo; `saved`: refs «img:<id>» de su diario.
 *  Se avisa de lo compartido que no ha visto, también cuando el DM vuelve a enseñar una que ya tenía. Si ya la tenía en el diario
 *  y este dispositivo aún no llevaba la cuenta de esa imagen (versiones anteriores), se da por vista sin avisar.
 *  `mark`: claves que hay que apuntar como vistas. */
export function imagesToNotify(images: SharedImage[], seen: Iterable<string>, saved: Set<string>): { notify: SharedImage[]; mark: string[] } {
  const seenKeys = new Set(seen);
  const knownIds = new Set([...seenKeys].map((k) => k.slice(0, k.lastIndexOf('@'))));
  const notify: SharedImage[] = [];
  const mark: string[] = [];
  for (const im of images) {
    if (!im.shared) continue;
    const key = seenId(im);
    if (seenKeys.has(key)) continue;
    mark.push(key);
    if (saved.has(`img:${im.id}`) && !knownIds.has(im.id)) continue;
    notify.push(im);
  }
  return { notify, mark };
}
