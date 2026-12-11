"""Copia a la app los retratos de enemigos terminados (normal y herido) y escribe la lista de ids.

- public/retratos/<id>.webp y <id>-herido.webp: recorte centrado en la cara, 192 px (la bolita es de 32-44 px y el
  selector los enseña a 64 px; 192 basta para pantallas ×3 sin hinchar el APK).
- src/party/portraitIds.ts: los ids en el orden de retratos_lista.py (lo lee src/party/portraits.ts).

Uso (con el Python de ComfyUI):  python scripts/arte/retratos_app.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import retratos as R  # noqa: E402
from retratos_lista import lista  # noqa: E402

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LADO = 192


def main():
    from PIL import Image
    dest = os.path.join(RAIZ, 'public', 'retratos')
    os.makedirs(dest, exist_ok=True)
    ids, faltan = [], []
    for rid in lista('completa'):
        rutas = [os.path.join(R.DIR, sub, rid + '.png') for sub in ('base', 'herido')]
        if not all(os.path.exists(p) for p in rutas):
            faltan.append(rid)
            continue
        for p, suf in zip(rutas, ('', '-herido')):
            im = Image.open(p).convert('RGB')
            x, y, lado = R.recorte(rid, im.size)
            im.crop((x, y, x + lado, y + lado)).resize((LADO, LADO), Image.LANCZOS).save(
                os.path.join(dest, rid + suf + '.webp'), 'WEBP', quality=78, method=6)
        ids.append(rid)
    # Quita los de ids que ya no están en la lista (p. ej. renombrados)
    validos = {i + s + '.webp' for i in ids for s in ('', '-herido')}
    for f in os.listdir(dest):
        if f.endswith('.webp') and f not in validos:
            os.remove(os.path.join(dest, f))
    ts = os.path.join(RAIZ, 'src', 'party', 'portraitIds.ts')
    filas = []
    for i in range(0, len(ids), 6):
        filas.append('  ' + ' '.join(f"'{x}'," for x in ids[i:i + 6]))
    with open(ts, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Ids de los retratos de enemigos de public/retratos (generado por scripts/arte/retratos_app.py; no editar a mano)\n')
        f.write('export const PORTRAIT_IDS: readonly string[] = [\n' + '\n'.join(filas) + '\n];\n')
    total = sum(os.path.getsize(os.path.join(dest, f)) for f in os.listdir(dest))
    print(f'{len(ids)} retratos ({len(ids) * 2} imágenes, {total / 1024 / 1024:.1f} MB) en public/retratos')
    if faltan:
        print('sin terminar (no se copian):', ', '.join(faltan))


if __name__ == '__main__':
    main()
