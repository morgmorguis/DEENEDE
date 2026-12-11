"""Pruebas de «Boblin»: un goblin con cara de loco pero amigable y una olla de dos asas como casco.
Saca 5 versiones en salida/retratos-prueba-boblin/ para que el usuario elija una."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import retratos as R  # noqa: E402
from retratos_lista import prompt  # noqa: E402

BASE = ('a goblin named Boblin, a small green-skinned goblin with long pointed ears, a crazy but friendly face, '
        'wearing an old cooking pot with two handles upside down on his head as a helmet, the two pot handles '
        'sticking out on both sides like ears, ')
VARIANTES = [
    'a dented copper pot, wide-open bulging eyes and a huge happy toothy grin, ragged patched clothes',
    'a black iron pot, one eye bigger than the other, a goofy gap-toothed smile, tongue poking out, a wooden spoon',
    'a battered tin pot, wild excited eyes, eyebrows raised high, an enormous grin with crooked teeth, a scruffy scarf',
    'a soot-stained iron pot, cross-eyed manic stare, a cheerful open-mouthed laugh, a leather vest full of pouches',
    'a brass pot with a dent, twitchy wide eyes, a lopsided friendly grin, a little feather tucked under one handle',
]


def main():
    dest = os.path.join(os.path.dirname(__file__), 'salida', 'retratos-prueba-boblin')
    cola = []
    for i, v in enumerate(VARIANTES, 1):
        p = prompt(BASE + v)
        cola.append((R.api('/prompt', {'prompt': R.flujo_qwen(p, 4242 + i * 97)})['prompt_id'],
                     os.path.join(dest, f'boblin-{i}.png')))
    R.ejecutar(cola)


if __name__ == '__main__':
    main()
