"""Efectos de sonido realistas con Stable Audio 3 en ComfyUI (5.ª ronda, 11 dic 2026).

El usuario quiere sonidos de cine, realistas: nada de videojuego ni dibujos animados, y sin voces.
Modelos (Comfy-Org/stable-audio-3 en Hugging Face, licencia comunitaria de Stability AI):
  sfx    → stable_audio_3_small_sfx.safetensors   (2,27 GB, especializado en efectos)
  medium → stable_audio_3_medium.safetensors      (9,22 GB, efectos y música, más calidad)
  + text_encoders/t5gemma_b_b_ul2.safetensors (los dos). Flujo de la plantilla «Stable Audio 3.0 Medium»
  de ComfyUI sin la ampliación del texto con Qwen: 8 pasos, CFG 1, lcm/simple.

Uso (ComfyUI abierto en 127.0.0.1:8188):
  python scripts/sonido/efectos_ia.py                 # todo → scripts/sonido/salida/sa-<modelo>-<nombre>.mp3
  python scripts/sonido/efectos_ia.py derrotado       # solo los que empiezan así
  python scripts/sonido/efectos_ia.py --modelo=medium # solo con ese modelo
  python scripts/sonido/efectos_ia.py --ronda6        # la 6.ª ronda (SONIDOS6) → salida/sa6-*.mp3
  python scripts/sonido/efectos_ia.py --ronda7        # la 7.ª ronda (SONIDOS7) → salida/sa7-*.mp3

7.ª ronda: para la VICTORIA (y subir de nivel) el usuario sí quiere un poco de «videojuego», como al cumplir
un objetivo; sigue sin querer dibujos animados ni voces.
"""
import json, os, random, sys, time, urllib.parse, urllib.request

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from melodias import leer  # noqa: E402
from sintetizar import SALIDA, SR, guardar_mp3  # noqa: E402

COMFY = os.environ.get('COMFY', 'http://127.0.0.1:8188')
MODELOS = {'sfx': 'stable_audio_3_small_sfx.safetensors', 'medium': 'stable_audio_3_medium.safetensors'}
SIN = ' No voice, no speech, no singing.'

# nombre: (descripción, segundos que se generan, segundos que se quedan, modelos)
SONIDOS = {
    'derrotado-armadura': ('A heavy armored warrior collapses onto a stone floor: chainmail and steel plates clatter, '
                           'a dull body thud, a dropped sword rings briefly. Realistic foley, close, dungeon reverb.', 4, 3.0, 'sfx medium'),
    'derrotado-cae': ('A body falls heavily onto dirt ground: deep thud, leather and cloth rustle, a little dust. '
                      'Realistic cinematic foley, close perspective.', 3, 2.2, 'sfx medium'),
    'derrotado-cine': ('Cinematic low impact for a fallen warrior: deep sub boom, distant metal clang, long dark reverb tail. '
                       'Somber film sound design, no music.', 4, 3.5, 'sfx medium'),
    'turno-desenvaina': ('A steel longsword is drawn from its scabbard: smooth scrape and a sharp metallic ring. '
                         'Realistic foley, close, short.', 3, 1.8, 'sfx medium'),
    'turno-campana': ('A single deep bronze bell strike in a large stone hall, long natural reverb, solemn. Realistic recording.',
                      4, 3.0, 'sfx medium'),
    'turno-tambor': ('A single deep war drum hit followed by a soft metallic shimmer, cinematic, realistic.', 3, 2.2, 'sfx medium'),
    'fallo-espada': ('A heavy sword swing whooshes through the air and misses. Fast swish, no impact. Realistic foley.',
                     2, 1.0, 'sfx medium'),
    'fallo-flecha': ('An arrow flies past close to the ear with a sharp whistle and fades into the distance. No impact. '
                     'Realistic recording.', 2, 1.2, 'sfx medium'),
    'presentacion-trailer': ('Epic cinematic trailer hit for a battle about to begin: rising tension swell, then a massive '
                             'impact with deep braam brass, huge taiko drums and a long dark reverb tail. Dark fantasy film score.',
                             6, 5.0, 'sfx medium'),
    'presentacion-espadas': ('Swords drawn with a metallic ring, then a huge cinematic boom and low rumble in a vast cavern. '
                             'Dark fantasy film sound design.', 6, 4.5, 'sfx medium'),
    'presentacion-tambores': ('Ancient war drums in a huge cave: three powerful hits building up, ending in a massive impact with '
                              'metallic scrape and long reverb. Cinematic.', 6, 5.0, 'sfx medium'),
    # Melodías (solo el Medium hace música bien)
    'victoria': ('Short triumphant orchestral victory fanfare: heroic French horns and trumpets, timpani roll, cymbal swell, '
                 'resolving on a major chord. Cinematic fantasy film score, real orchestra.', 7, 6.0, 'medium medium'),
    'nivel': ('Short magical orchestral flourish for gaining power: ascending harp glissando, celesta sparkle, warm strings '
              'swell into a bright major chord. Cinematic fantasy film score.', 6, 5.0, 'medium medium'),
    'derrota': ('Short somber orchestral sting: low cellos and a solemn French horn descending, fading into silence. '
                'Dark fantasy film score, real orchestra.', 7, 6.0, 'medium medium'),
}

# 6.ª ronda (11 dic 2026). Elegidos de la 5.ª: fallo 80 (sfx fallo-espada, semilla 1396687346), turno 75 (medium
# turno-desenvaina, 1206180710), derrotado 70 (sfx derrotado-cae, 1043236849) y presentación al azar entre 84 (sfx
# trailer, 1547131774), 85 (medium trailer, 1491820084) y 89 (medium tambores, 1077888876); copias en salida/elegidos.
# Pide más opciones de derrotado como el 70, y victoria y subir de nivel nuevas (nivel más corto).
SONIDOS6 = {
    'derrotado-tierra': (SONIDOS['derrotado-cae'][0], 3, 2.2, 'sfx sfx sfx'),
    'derrotado-piedra': ('A body falls heavily onto a stone floor: deep dull thud, leather and cloth rustle. '
                         'Realistic cinematic foley, close perspective.', 3, 2.2, 'sfx sfx'),
    'derrotado-cuero': ('A warrior in leather armor collapses to the ground: knees hit first, then the body, a short '
                        'rattle of buckles. Realistic foley, close.', 3, 2.2, 'sfx sfx'),
    'victoria-cuerno': ('A single medieval war horn blows a long triumphant note that echoes across a mountain valley. '
                        'Realistic recording.', 5, 3.5, 'sfx medium'),
    'victoria-fanfarria': ('Very short heroic fanfare of three notes on natural trumpets, ending on a bright major chord. '
                           'Real orchestra, 3 seconds.', 5, 3.5, 'medium medium'),
    'victoria-resolucion': ('Cinematic triumphant resolve: warm strings and French horns swell onto a major chord with a '
                            'timpani hit, then ring out. Film score, 3 seconds.', 5, 3.5, 'medium medium'),
    'victoria-envaina': ('A sword slides back into its scabbard with a firm click, then a warm low drum hit and a bright '
                         'metallic shimmer. Realistic, cinematic.', 4, 3.0, 'sfx medium'),
    'nivel-brillo': ('A magical power-up: soft rising whoosh into a bright crystalline chime ring, glowing aura. '
                     'Cinematic sound design, 2 seconds.', 3, 2.0, 'sfx medium'),
    'nivel-arpa': ('A quick ascending harp glissando ending on a sparkling celesta note. Real instruments, 2 seconds.',
                   3, 2.0, 'medium medium'),
    'nivel-campanas': ('Three small bells ringing quickly in rising pitch, bright and magical. Short realistic recording.',
                       3, 2.0, 'sfx medium'),
    'nivel-aura': ('Magic energy surges through a body: a deep warm swell rising into a shimmering high tone. '
                   'Short cinematic sound design.', 3, 2.0, 'sfx medium'),
}


def api(path, data=None):
    req = urllib.request.Request(COMFY + path, data=json.dumps(data).encode() if data is not None else None,
                                 headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read() if path.startswith('/view') else json.loads(r.read() or b'{}')


# 7.ª ronda: victoria «objetivo cumplido» (más de videojuego, pero orquestal) y subir de nivel corto en el mismo estilo
SONIDOS7 = {
    'victoria-mision': ('Fantasy RPG quest complete jingle: a short bright orchestral brass fanfare rising to a triumphant '
                        'major chord, with a sparkling chime on top. Video game achievement sound, polished, 3 seconds.',
                        5, 3.5, 'sfx medium medium medium'),
    'victoria-logro': ('Objective complete notification from a fantasy adventure video game: an uplifting rising arpeggio '
                       'on harp and glockenspiel resolving into a warm brass chord. Short and satisfying, 2.5 seconds.',
                       5, 3.2, 'sfx medium medium medium'),
    'victoria-trompetas': ('Victory stinger from a medieval fantasy video game: snappy trumpets over a snare drum roll, '
                           'ending on a big major chord with a cymbal. Orchestral, short, 3 seconds.',
                           5, 3.5, 'sfx medium medium'),
    'victoria-campanas': ('Quest completed sound: bright bells and a short heroic horn motif rising to a glowing resolved '
                          'chord, magical shimmer tail. Fantasy game reward sound, 3 seconds.',
                          5, 3.5, 'sfx medium medium'),
    'nivel-logro': ('Level up sound from a fantasy RPG video game: a very quick rising orchestral arpeggio with a bright '
                    'chime at the end. Short and satisfying, 1.5 seconds.', 3, 1.8, 'sfx sfx medium medium'),
}


def flujo(ckpt, texto, secs, seed):
    return {
        '1': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': ckpt}},
        '2': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': 't5gemma_b_b_ul2.safetensors', 'type': 'stable_audio',
                                                     'device': 'default'}},
        '3': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['2', 0], 'text': texto}},
        '4': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['2', 0], 'text': ''}},
        '5': {'class_type': 'EmptyLatentAudio', 'inputs': {'seconds': float(secs), 'batch_size': 1}},
        '6': {'class_type': 'KSampler', 'inputs': {'model': ['1', 0], 'positive': ['3', 0], 'negative': ['4', 0],
                                                   'latent_image': ['5', 0], 'seed': seed, 'steps': 8, 'cfg': 1.0,
                                                   'sampler_name': 'lcm', 'scheduler': 'simple', 'denoise': 1.0}},
        '7': {'class_type': 'VAEDecodeAudio', 'inputs': {'samples': ['6', 0], 'vae': ['1', 2]}},
        '8': {'class_type': 'SaveAudio', 'inputs': {'audio': ['7', 0], 'filename_prefix': 'dienedi/efecto'}},
    }


def recortar(x, segundos):
    """Empieza donde suena, como mucho `segundos`, sin la cola en silencio y con un final suave"""
    umbral = np.max(np.abs(x)) * 0.02
    sonando = np.nonzero(np.abs(x) > umbral)[0]
    ini = max(0, int(sonando[0]) - int(SR * .005)) if len(sonando) else 0
    fin = min(len(x), int(sonando[-1]) + int(SR * .05)) if len(sonando) else len(x)
    x = x[ini:min(fin, ini + int(SR * segundos))].astype(np.float64)
    fade = min(int(SR * .4), len(x) // 4)
    x[-fade:] *= np.linspace(1, 0, fade) ** 2
    return igualar(x)


def igualar(x, rms_obj=0.12, techo=0.8):
    """Volumen parecido para todos: sube los flojos (hasta ×4) y redondea los picos en vez de saturar"""
    x = x / (np.max(np.abs(x)) + 1e-9)
    rms = float(np.sqrt(np.mean(x ** 2)))
    if rms < rms_obj:
        x = x * min(rms_obj / rms, 4.0)
    a = np.abs(x)
    codo = 0.6
    a = np.where(a <= codo, a, codo + 0.3 * np.tanh((a - codo) / 0.3))
    x = np.sign(x) * a
    return x / max(1.0, float(np.max(np.abs(x))) / techo)


def main(filtros):
    os.makedirs(SALIDA, exist_ok=True)
    trabajos = []
    solo = [f.split('=', 1)[1] for f in filtros if f.startswith('--modelo=')]
    lista, prefijo = ((SONIDOS7, 'sa7') if '--ronda7' in filtros else (SONIDOS6, 'sa6') if '--ronda6' in filtros
                      else (SONIDOS, 'sa'))
    filtros = [f for f in filtros if not f.startswith('--')]
    for modelo in solo or MODELOS:  # agrupados por modelo: cambiar de modelo cuesta tiempo
        for nombre, (texto, secs, keep, mods) in lista.items():
            if filtros and not any(nombre.startswith(f) for f in filtros):
                continue
            for v, m in enumerate(mods.split(), 1):
                if m != modelo:
                    continue
                sufijo = f'-{v}' if mods.split().count(m) > 1 else ''
                seed = random.randrange(2**31)
                pid = api('/prompt', {'prompt': flujo(MODELOS[m], texto + SIN, secs, seed)})['prompt_id']
                trabajos.append((pid, f'{prefijo}-{m}-{nombre}{sufijo}', keep, seed))
    print(f'{len(trabajos)} sonidos en cola', flush=True)
    t0 = time.time()
    for pid, archivo, keep, seed in trabajos:
        while True:
            h = api('/history/' + pid).get(pid)
            if h and h.get('status', {}).get('completed') is not None:
                break
            time.sleep(1)
        auds = [a for o in h['outputs'].values() for a in o.get('audio', [])]
        if not auds:
            print('  ERROR', archivo, json.dumps(h.get('status'))[:600], flush=True)
            continue
        a = auds[0]
        q = urllib.parse.urlencode({'filename': a['filename'], 'subfolder': a['subfolder'], 'type': a['type']})
        x = recortar(leer(api('/view?' + q)), keep)
        dest = os.path.join(SALIDA, archivo + '.mp3')
        guardar_mp3(x, dest, 96)
        print(f'  {archivo}.mp3  {len(x) / SR:.1f} s  {os.path.getsize(dest) // 1024} KB  semilla {seed}  ({time.time() - t0:.0f} s)',
              flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])
