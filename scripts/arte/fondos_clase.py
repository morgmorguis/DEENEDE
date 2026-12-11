"""Fondos pintados de la pantalla de subida de nivel: uno por clase (public/fondos-clase/<clase>.webp).

Uso (con ComfyUI abierto en 127.0.0.1:8188; vale el Python de ComfyUI portable):
  python scripts/arte/fondos_clase.py               # genera los que falten en scripts/arte/salida/clases/
  python scripts/arte/fondos_clase.py mago --rehacer # vuelve a generar ese (semilla nueva)
  python scripts/arte/fondos_clase.py --procesar    # los pasa a public/fondos-clase (webp ligero)
Sin personajes (como mucho un animal): objetos y lugares de cada clase, con el centro despejado para el emblema.
"""
import json, os, random, sys, time, urllib.parse

sys.path.insert(0, os.path.dirname(__file__))
from escenas import ESTILO  # noqa: E402
from generar import api, flujo  # noqa: E402

AQUI = os.path.dirname(__file__)
SALIDA = os.path.join(AQUI, 'salida', 'clases')
PUBLICO = os.path.join(AQUI, '..', '..', 'public', 'fondos-clase')

CLASES = {
    'barbaro': ('a huge battle axe embedded in a blood-stained boulder on a windswept tundra, a roaring bonfire, wolf pelts, '
                'storm clouds', 'blood red, fiery orange and black'),
    'bardo': ('an ornate lute resting on a candlelit tavern stage, scattered flowers and gold coins, velvet curtains, '
              'swirling ribbons of glowing light in the air', 'magenta, rose and warm gold'),
    'clerigo': ('a radiant golden holy sun symbol on a marble altar in a vast cathedral, sunbeams through tall windows, '
                'floating golden motes of light', 'gold, ivory and warm white'),
    'druida': ('a sacred ancient oak inside a circle of mossy standing stones, glowing green spirals of light, vines and wild flowers, '
               'a white stag in the mist', 'emerald, moss green and soft gold'),
    'guerrero': ('a longsword and a dented round shield planted in the ground of an empty battlefield at dawn, torn banners, '
                 'smoke', 'steel gray, cold blue and pale gold'),
    'monje': ('a mountain monastery with curved pagoda roofs on a cliff above a sea of clouds at sunrise, stone steps, '
              'orange prayer flags, cherry blossom petals in the wind', 'saffron orange, peach and soft pink'),
    'paladin': ('a gleaming shield and a holy sword resting before a white stone shrine with a golden sun emblem on a hill, '
                'a column of holy light from the clouds, white doves', 'gold, white and sky blue'),
    'explorador': ('a longbow and a quiver of arrows on a mossy rock overlooking a vast wild forest valley, a hawk in flight, '
                   'distant mountains', 'forest green, teal and amber'),
    'picaro': ('a moonlit rooftop of a medieval city at night, a dagger stuck in a wooden beam, an open chest of gold coins, '
               'lockpicks, a hooded crow', 'slate blue, charcoal and silver'),
    'hechicero': ('a crackling orb of fire floating above a volcanic altar, swirling flames and dragon scales, rivers of lava',
                  'crimson, fiery orange and black'),
    'brujo': ('a sinister glowing eye inside a violet portal in a ruined temple, an open forbidden tome with glowing sigils, '
              'shadowy tentacles at the edges', 'violet, deep purple and black'),
    'mago': ("a wizard's tower study at night, floating open spellbooks, a glowing crystal ball, star charts and scrolls, "
             'arcane circles of light', 'deep blue, cobalt and silver'),
}
W, H = 832, 1216


def generar(filtros, rehacer):
    os.makedirs(SALIDA, exist_ok=True)
    semillas_f = os.path.join(SALIDA, 'semillas.json')
    semillas = json.load(open(semillas_f, encoding='utf-8')) if os.path.exists(semillas_f) else {}
    cola = []
    for cid, (escena, colores) in CLASES.items():
        if filtros and cid not in filtros:
            continue
        dest = os.path.join(SALIDA, f'{cid}.png')
        if os.path.exists(dest) and not rehacer:
            continue
        prompt = (f'vertical composition, uncluttered center, no people, {escena}, '
                  f'color palette dominated by {colores}, {ESTILO}')
        seed = random.randrange(2**32)
        pid = api('/prompt', {'prompt': flujo(prompt, W, H, seed, False)})['prompt_id']
        cola.append((pid, dest, seed, cid))
    print(f'{len(cola)} imágenes en cola', flush=True)
    t0 = time.time()
    for i, (pid, dest, seed, cid) in enumerate(cola):
        while True:
            h = api('/history/' + pid).get(pid)
            if h and h.get('status', {}).get('completed') is not None:
                break
            time.sleep(1)
        imgs = [f for o in h['outputs'].values() for f in o.get('images', [])]
        if not imgs:
            print('  ERROR', cid, h.get('status'), flush=True)
            continue
        f = imgs[0]
        q = urllib.parse.urlencode({'filename': f['filename'], 'subfolder': f['subfolder'], 'type': f['type']})
        open(dest, 'wb').write(api('/view?' + q))
        semillas[cid] = seed
        json.dump(semillas, open(semillas_f, 'w', encoding='utf-8'), indent=1, sort_keys=True)
        print(f'  {i + 1}/{len(cola)} {cid} ({time.time() - t0:.0f} s)', flush=True)


def procesar():
    from PIL import Image
    os.makedirs(PUBLICO, exist_ok=True)
    total = 0
    for cid in CLASES:
        src = os.path.join(SALIDA, f'{cid}.png')
        if not os.path.exists(src):
            continue
        im = Image.open(src).convert('RGB')
        im = im.resize((540, round(540 * im.height / im.width)), Image.LANCZOS)
        dest = os.path.join(PUBLICO, f'{cid}.webp')
        im.save(dest, 'WEBP', quality=72, method=6)
        total += os.path.getsize(dest)
        print(f'  {cid}.webp {os.path.getsize(dest) // 1024} KB')
    print(f'Total: {total // 1024} KB')


if __name__ == '__main__':
    args = sys.argv[1:]
    if '--procesar' in args:
        procesar()
    else:
        generar([a for a in args if not a.startswith('--')], '--rehacer' in args)
