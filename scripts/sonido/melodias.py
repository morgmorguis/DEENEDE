"""Melodías cortas de Di en Di con la IA local (ComfyUI + ACE-Step 1.5 Turbo, el mismo flujo que la pestaña
«Música» de Imagia): victoria, subida de nivel, inicio del combate y derrota. Instrumentales.

Uso (con ComfyUI abierto en 127.0.0.1:8188; vale el Python de ComfyUI portable):
  python scripts/sonido/melodias.py              # genera 2 versiones de cada una en scripts/sonido/salida/
  python scripts/sonido/melodias.py victoria     # solo esa
Cada pieza se genera de 10 s y se recorta (empieza donde suena y se apaga al final).
Son pruebas para que el usuario las escuche: la app aún no las usa.
"""
import json, os, random, sys, time, urllib.parse, urllib.request
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sintetizar import SALIDA, SR, guardar_mp3  # noqa: E402

COMFY = os.environ.get('COMFY', 'http://127.0.0.1:8188')

# nombre: (estilo para ACE-Step, tono, bpm, segundos que se quedan)
PIEZAS = {
    'victoria': ('short triumphant orchestral victory fanfare, heroic brass, trumpets, timpani rolls, cymbal, '
                 'fantasy RPG, epic, major key, instrumental', 'C major', 120, 5.0),
    'victoria-chiptune': ('short triumphant 8-bit chiptune victory fanfare, retro video game music, square waves, '
                          'NES style, happy, major key, instrumental', 'C major', 140, 4.5),
    'nivel': ('short magical level up jingle, ascending harp glissando, sparkling chimes and celesta, choir pad, '
              'fantasy, uplifting, instrumental', 'D major', 110, 4.0),
    'combate': ('short intense orchestral battle intro stinger, taiko drums, low brass hits, staccato strings, '
                'dark fantasy, dramatic, minor key, instrumental', 'D minor', 130, 4.5),
    'presentacion': ('epic cinematic movie trailer intro, massive orchestral impact hit, huge taiko drums, deep braaam brass, '
                     'choir shout, dark fantasy battle, dramatic stinger, minor key, instrumental', 'D minor', 100, 4.5),
    'derrota': ('short sad orchestral defeat theme, slow solo cello and strings, somber, melancholic, dark fantasy, '
                'minor key, instrumental', 'A minor', 70, 5.5),
}
VERSIONES = 2


def api(path, data=None):
    req = urllib.request.Request(COMFY + path, data=json.dumps(data).encode() if data is not None else None,
                                 headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read() if path.startswith('/view') else json.loads(r.read() or b'{}')


def flujo(style, key, bpm, secs, seed):
    return {
        '1': {'class_type': 'UNETLoader', 'inputs': {'unet_name': 'acestep_v1.5_turbo.safetensors', 'weight_dtype': 'default'}},
        '2': {'class_type': 'DualCLIPLoader', 'inputs': {'clip_name1': 'qwen_0.6b_ace15.safetensors',
                                                         'clip_name2': 'qwen_4b_ace15.safetensors', 'type': 'ace', 'device': 'default'}},
        '3': {'class_type': 'VAELoader', 'inputs': {'vae_name': 'ace_1.5_vae.safetensors'}},
        '4': {'class_type': 'ModelSamplingAuraFlow', 'inputs': {'model': ['1', 0], 'shift': 3.0}},
        '5': {'class_type': 'TextEncodeAceStepAudio1.5', 'inputs': {
            'clip': ['2', 0], 'tags': style, 'lyrics': '[Instrumental]', 'seed': seed, 'bpm': bpm, 'duration': float(secs),
            'timesignature': '4', 'language': 'unknown', 'keyscale': key, 'generate_audio_codes': True, 'cfg_scale': 2.0,
            'temperature': 0.85, 'top_p': 0.9, 'top_k': 0, 'min_p': 0.0}},
        '6': {'class_type': 'ConditioningZeroOut', 'inputs': {'conditioning': ['5', 0]}},
        '7': {'class_type': 'EmptyAceStep1.5LatentAudio', 'inputs': {'seconds': float(secs), 'batch_size': 1}},
        '8': {'class_type': 'KSampler', 'inputs': {'model': ['4', 0], 'positive': ['5', 0], 'negative': ['6', 0],
                                                   'latent_image': ['7', 0], 'seed': seed, 'steps': 8, 'cfg': 1.0,
                                                   'sampler_name': 'euler', 'scheduler': 'simple', 'denoise': 1.0}},
        '9': {'class_type': 'VAEDecodeAudio', 'inputs': {'samples': ['8', 0], 'vae': ['3', 0]}},
        '10': {'class_type': 'SaveAudio', 'inputs': {'audio': ['9', 0], 'filename_prefix': 'dienedi/sonido'}},
    }


def leer(datos):
    """Audio (bytes de FLAC) → numpy mono a SR"""
    import av, io
    with av.open(io.BytesIO(datos)) as f:
        res = av.AudioResampler(format='flt', layout='mono', rate=SR)
        trozos = [fr.to_ndarray().reshape(-1) for frame in f.decode(audio=0) for fr in res.resample(frame)]
    return np.concatenate(trozos)


def recortar(x, segundos):
    """Empieza donde de verdad suena y se apaga suavemente al final"""
    umbral = np.max(np.abs(x)) * 0.03
    ini = max(0, int(np.argmax(np.abs(x) > umbral)) - int(SR * .01))
    x = x[ini:ini + int(SR * segundos)]
    fade = int(SR * .7)
    x[-fade:] *= np.linspace(1, 0, fade) ** 2
    return x / (np.max(np.abs(x)) + 1e-9) * 0.89


def main(filtros):
    os.makedirs(SALIDA, exist_ok=True)
    cola = []
    for nombre, (style, key, bpm, keep) in PIEZAS.items():
        if filtros and nombre not in filtros:
            continue
        for v in range(1, VERSIONES + 1):
            seed = random.randrange(2**31)
            pid = api('/prompt', {'prompt': flujo(style, key, bpm, 10, seed)})['prompt_id']
            cola.append((pid, nombre, v, keep, seed))
    print(f'{len(cola)} piezas en cola', flush=True)
    t0 = time.time()
    for pid, nombre, v, keep, seed in cola:
        while True:
            h = api('/history/' + pid).get(pid)
            if h and h.get('status', {}).get('completed') is not None:
                break
            time.sleep(1)
        auds = [a for o in h['outputs'].values() for a in o.get('audio', [])]
        if not auds:
            print('  ERROR', nombre, h.get('status'), flush=True)
            continue
        a = auds[0]
        q = urllib.parse.urlencode({'filename': a['filename'], 'subfolder': a['subfolder'], 'type': a['type']})
        x = recortar(leer(api('/view?' + q)), keep)
        dest = os.path.join(SALIDA, f'ia-{nombre}-{v}.mp3')
        guardar_mp3(x, dest, 96)
        print(f'  ia-{nombre}-{v}.mp3  {len(x) / SR:.1f} s  {os.path.getsize(dest) // 1024} KB  semilla {seed}  ({time.time() - t0:.0f} s)', flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])
