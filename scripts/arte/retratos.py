"""Retratos de enemigos para la bolita del combate: retrato normal + versión herida (ensangrentado), centrados en la cara.

Estilo elegido por el usuario (10 dic 2026): el de su retrato del elfo pícaro hecho en Imagia (Qwen-Image 2512,
«dark fantasy painting… dark gothic fantasy art»). Herido = el MISMO retrato editado con Qwen-Image-Edit 2511.

Uso (con ComfyUI abierto; Python de ComfyUI portable). Cada paso hace solo lo que falte:
  python scripts/arte/retratos.py generar [filtro…]   # retratos → salida/retratos/base/<id>.png
  python scripts/arte/retratos.py caras [filtro…]     # el Qwen libre de IA Local (Ollama) localiza la cara → caras.json
  python scripts/arte/retratos.py heridos [filtro…]   # versión herida → salida/retratos/herido/<id>.png (colores igualados
                                                      # al original; si la cara cambia de tono, hasta 3 intentos → heridos.json)
  python scripts/arte/retratos.py recortar            # cuadrado centrado en la cara → salida/retratos/app/<id>(-herido).webp
  python scripts/arte/retratos.py hoja                # hojas de revisión: salida/retratos/hoja-*.jpg
  python scripts/arte/retratos.py todo [filtro…]      # todo lo anterior
  python scripts/arte/retratos.py tanda --max=75      # los siguientes 75 que falten de la lista completa (~1 hora),
                                                      # con hoja salida/retratos/tanda-N-*.jpg y registro tandas.json
  --lista=piloto (por defecto) elige qué lista de retratos; --rehacer repite aunque exista.
Ajuste a mano de un recorte: en salida/retratos/ajustes.json {"id": {"zoom": 1.1, "dx": 0.02, "dy": -0.03}}.
"""
import base64, hashlib, io, json, os, shutil, sys, time, urllib.parse, urllib.request

sys.path.insert(0, os.path.dirname(__file__))
from generar import SALIDA, api  # noqa: E402
from retratos_lista import RAZAS, RENOMBRES, lista, semilla  # noqa: E402

DIR = os.path.join(SALIDA, 'retratos')
COMFY_INPUT = os.environ.get('COMFY_INPUT', r'D:\IA COSAS\ComfyUI_windows_portable\ComfyUI\input')
OLLAMA = os.environ.get('OLLAMA', 'http://127.0.0.1:11434')
QWEN_LIBRE = 'ialocal-libre'
LADO = 256  # retrato final (px)

NEG = ('text, watermark, signature, letters, frame, border, white margins, cropped head, extra hands, worst quality, '
       'low quality, lowres, blurry, out of focus, jpeg artifacts, smudge, deformed, disfigured, mutated, bad anatomy, '
       'extra limbs, extra fingers, bad hands, photo, modern clothes')
# Dracónidos: lo que no se quiere va aquí (escrito en positivo con «not» lo pintaba igual, tanda 6)
NEG_DRAGON = ', human face, human nose, human lips, human skin on the face, helmet, dragon helmet, mask, headdress'
# Heridas para «ensangrentado»: varias por tipo de cuerpo (se elige una por retrato) para que no sean siempre iguales
HERIDAS = {
    'carne': ['badly wounded after a sword fight: a deep bleeding gash across the face, blood running down from the '
              'forehead, a split lip, blood spatter on the clothes',
              'beaten and bruised after a brawl: a black swollen eye, a broken bleeding nose, dark bruises on the cheek '
              'and the jaw, a cut eyebrow, dirt and sweat on the face',
              'mauled by claws: three parallel bleeding claw scratches across the cheek, a torn ear, blood dripping down '
              'the neck, rips in the clothes',
              'bleeding from a head wound: blood soaking the hair on one side and running down over one eye, a cut on '
              'the chin, raw scrapes on the cheek'],
    # dracónidos: sin ojo morado ni nariz rota (con eso el editor les ponía cara humana, tanda 5)
    'escamas': ['badly wounded after a sword fight: a deep bleeding gash across the scaly snout, cracked and torn '
                'scales, dark blood running down the scaly jaw and neck, blood spatter on the armor',
                'mauled by claws: three parallel bleeding claw scratches through the scales of the cheek, a chipped '
                'broken horn, blood dripping down the scaly neck',
                'battered in battle: scales torn off on one side of the dragon head, a bleeding wound above the eye, '
                'blood trickling from the nostrils of the snout'],
    'hueso': ['damaged in battle: a large crack across the skull with a broken piece missing, chipped teeth, bone dust',
              'hit by a heavy blow: the skull cracked from the top, the helmet or headgear dented, bone splinters',
              'falling apart: part of the jaw broken off, cracks spreading across the skull and the collarbones, '
              'cobwebs and grave dirt'],
    'espectral': ['fading and torn: parts of the ghostly body dissolving into wisps of smoke, the glow dim and flickering',
                  'ripped apart: ragged tears through the spectral form with cold light leaking out of them',
                  'unstable and breaking up: the outline splitting into shards of mist, the glow sputtering'],
    'piedra': ['cracked in battle: deep cracks across the face and the body, chunks broken off, dust and pebbles falling',
               'smashed by a heavy blow: a large piece missing from the head, a web of fractures, debris',
               'shattered on one side: fractures spreading from a deep impact, broken edges, scorch marks'],
    'cieno': ['torn apart: chunks of the body splattered off, the surface sagging and leaking',
              'burned and shrinking: scorched patches, steam rising, the body smaller and wobbling',
              'cut open: deep slashes through the jelly with goo dripping out, debris spilling'],
}
SUJETO = {'escamas': 'dragon-headed reptilian humanoid', 'carne': 'creature', 'hueso': 'undead skeleton', 'espectral': 'ghostly creature', 'piedra': 'creature',
          'cieno': 'ooze creature'}
# Sin frases sobre «pálido» u «oscuro»: con ellas el editor aclaraba las pieles oscuras (probado 10 dic 2026)
CONSERVAR = ('Only add the damage. Everything else stays identical to the original image: the same {s} of the same '
             'species, with exactly the same skin color and complexion as in the original, the same facial features, '
             'eyes, hair, clothing, armor and accessories (add or remove nothing), the same pose, framing, background, '
             'lighting and painting style. No arrows, bolts, blades or any object stuck in the body.')
# El usuario no quiere flechas ni armas clavadas: solo sangre, cortes y moratones (10 dic 2026)


# criaturas que con fuerza 1 pierden lo que las distingue (cara de búho, segunda cabeza)
# Con fuerza 1 el editor de heridas viste a los animales o les pone cara humana (tanda 13): a estos, más suave
SUAVES = ('monstruo-osolechuza', 'gigante-ettin', 'infernal-sabueso', 'monstruo-basilisco', 'monstruo-mimico',
          'nomuerto-tumulario', 'nomuerto-zombi', 'sahuagin-guerrero')
GRUPOS_SUAVES = ('bestia',)
# Aún más suave: a 0,65 las arañas seguían sacando cara humana (tanda 15)
MUY_SUAVES = ('bestia-arana',)


def herida(rid, cuerpo):
    """Instrucción de edición: la variante sale del id (siempre la misma para el mismo retrato)"""
    variantes = HERIDAS[cuerpo]
    v = variantes[semilla(rid + '-herida') % len(variantes)]
    s = 'person' if cuerpo == 'carne' and rid.split('-')[0] in RAZAS else SUJETO[cuerpo]
    extra = (' Keep the reptilian dragon head with its long snout, scales and horns exactly as it is; do not turn '
             'it into a human face.') if cuerpo == 'escamas' else ''
    return f'Make this exact same {s} look {v}. ' + CONSERVAR.format(s=s) + extra


def flujo_qwen(prompt, seed, neg=NEG):
    return {
        '1': {'class_type': 'UNETLoader', 'inputs': {'unet_name': 'qwen_image_2512_fp8_e4m3fn.safetensors',
                                                     'weight_dtype': 'default'}},
        '9': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': 'qwen_2.5_vl_7b_fp8_scaled.safetensors',
                                                     'type': 'qwen_image'}},
        '10': {'class_type': 'VAELoader', 'inputs': {'vae_name': 'qwen_image_vae.safetensors'}},
        '11': {'class_type': 'ModelSamplingAuraFlow', 'inputs': {'model': ['1', 0], 'shift': 3.1}},
        '18': {'class_type': 'EasyCache', 'inputs': {'model': ['11', 0], 'reuse_threshold': 0.2, 'start_percent': 0.15,
                                                     'end_percent': 0.95, 'verbose': False}},
        '2': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['9', 0], 'text': prompt}},
        '3': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['9', 0], 'text': neg}},
        '4': {'class_type': 'EmptySD3LatentImage', 'inputs': {'width': 928, 'height': 1232, 'batch_size': 1}},
        '5': {'class_type': 'KSampler', 'inputs': {'model': ['18', 0], 'positive': ['2', 0], 'negative': ['3', 0],
                                                   'latent_image': ['4', 0], 'seed': seed, 'steps': 30, 'cfg': 4.0,
                                                   'sampler_name': 'euler', 'scheduler': 'simple', 'denoise': 1.0}},
        '6': {'class_type': 'VAEDecode', 'inputs': {'samples': ['5', 0], 'vae': ['10', 0]}},
        '7': {'class_type': 'SaveImage', 'inputs': {'images': ['6', 0], 'filename_prefix': 'dienedi/retrato'}},
    }


def flujo_herido(imagen, seed, texto, fuerza=1.0):
    """Igual que «Editar» de Imagia con Qwen-Image-Edit 2511 (LoRA Lightning de 4 pasos)"""
    wf = {'1': {'class_type': 'UNETLoader', 'inputs': {'unet_name': 'qwen_image_edit_2511_int8_convrot.safetensors',
                                                       'weight_dtype': 'default'}},
          '2': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': 'qwen_2.5_vl_7b_fp8_scaled.safetensors',
                                                       'type': 'qwen_image'}},
          '3': {'class_type': 'VAELoader', 'inputs': {'vae_name': 'qwen_image_vae.safetensors'}},
          '4': {'class_type': 'ModelSamplingAuraFlow', 'inputs': {'model': ['1', 0], 'shift': 3.1}},
          '5': {'class_type': 'CFGNorm', 'inputs': {'model': ['4', 0], 'strength': 1.0}},
          '6': {'class_type': 'LoraLoaderModelOnly', 'inputs': {
              'model': ['5', 0], 'lora_name': 'Qwen-Image-Edit-2511-Lightning-4steps-V1.0-bf16.safetensors',
              'strength_model': 1.0}},
          '20': {'class_type': 'LoadImage', 'inputs': {'image': imagen}},
          '21': {'class_type': 'FluxKontextImageScale', 'inputs': {'image': ['20', 0]}},
          '22': {'class_type': 'VAEEncode', 'inputs': {'pixels': ['21', 0], 'vae': ['3', 0]}}}
    for nid, prompt in (('7', texto), ('8', '')):
        wf[nid] = {'class_type': 'TextEncodeQwenImageEditPlus', 'inputs': {'clip': ['2', 0], 'vae': ['3', 0],
                                                                         'prompt': prompt, 'image1': ['21', 0]}}
        wf[str(int(nid) + 2)] = {'class_type': 'FluxKontextMultiReferenceLatentMethod',
                                 'inputs': {'conditioning': [nid, 0], 'reference_latents_method': 'index_timestep_zero'}}
    wf.update({'11': {'class_type': 'KSampler', 'inputs': {
                   'model': ['6', 0], 'positive': ['9', 0], 'negative': ['10', 0], 'latent_image': ['22', 0],
                   'seed': seed, 'steps': 4, 'cfg': 1.0, 'sampler_name': 'euler', 'scheduler': 'simple', 'denoise': fuerza}},
               '12': {'class_type': 'VAEDecode', 'inputs': {'samples': ['11', 0], 'vae': ['3', 0]}},
               '13': {'class_type': 'SaveImage', 'inputs': {'images': ['12', 0], 'filename_prefix': 'dienedi/herido'}}})
    return wf


def ejecutar(cola, ajuste=None):
    """cola: [(prompt_id, destino)]; baja cada imagen al terminar"""
    t0 = time.time()
    for i, (pid, dest) in enumerate(cola):
        while True:
            h = api('/history/' + pid).get(pid)
            if h and h.get('status', {}).get('completed') is not None:
                break
            time.sleep(1)
        imgs = [f for o in h['outputs'].values() for f in o.get('images', [])]
        if not imgs:
            print('  ERROR', dest, h.get('status'), flush=True)
            continue
        f = imgs[0]
        q = urllib.parse.urlencode({'filename': f['filename'], 'subfolder': f['subfolder'], 'type': f['type']})
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        open(dest, 'wb').write(api('/view?' + q))
        if ajuste:
            ajuste(dest)
        print(f'  {i + 1}/{len(cola)} {os.path.relpath(dest, DIR)} ({time.time() - t0:.0f} s)', flush=True)


def otra_semilla(rid, sumar=0):
    """Cuántas veces se ha repetido un retrato (semillas.json); con sumar=1 apunta una repetición más"""
    f = os.path.join(DIR, 'semillas.json')
    d = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
    if sumar:
        d[rid] = d.get(rid, 0) + sumar
        json.dump(d, open(f, 'w', encoding='utf-8'), indent=1, sort_keys=True)
    return d.get(rid, 0)


def descartar(rid, que):
    """Mueve a descartes/ (no se borra nada) el retrato base o el herido y lo que sale de él"""
    dest = os.path.join(DIR, 'descartes')
    os.makedirs(dest, exist_ok=True)
    marca = time.strftime('%H%M%S')
    rutas = [os.path.join(DIR, 'herido', rid + '.png'), os.path.join(DIR, 'app', rid + '-herido.webp')]
    if que == 'base':
        rutas += [os.path.join(DIR, 'base', rid + '.png'), os.path.join(DIR, 'app', rid + '.webp')]
        f = os.path.join(DIR, 'caras.json')
        if os.path.exists(f):
            datos = json.load(open(f, encoding='utf-8'))
            if datos.pop(rid, None) is not None:
                json.dump(datos, open(f, 'w', encoding='utf-8'), indent=1, sort_keys=True)
    for r in rutas:
        if os.path.exists(r):
            os.replace(r, os.path.join(dest, f'{marca}-{os.path.basename(os.path.dirname(r))}-{os.path.basename(r)}'))


def soltar_comfy():
    try:  # que ComfyUI suelte la gráfica para el Qwen libre (como hace Imagia)
        api('/free', {'unload_models': True, 'free_memory': True})
        time.sleep(3)
    except Exception:
        pass


def es_dragon(path):
    """El Qwen libre dice si el personaje tiene cabeza de dragón (True) o cara humana con casco o máscara (False).
    Preguntar por la nariz humana acierta más que preguntar «humano o dragón» (probado 10 dic 2026)"""
    esquema = {'type': 'object', 'properties': {'nariz_humana': {'type': 'boolean'}, 'hocico_de_reptil': {'type': 'boolean'}},
               'required': ['nariz_humana', 'hocico_de_reptil']}
    texto = ('Look closely at the face of the main character in this painting. Does the face have a human nose and '
             'human lips (a person, even if wearing a dragon-shaped helmet or mask)? Does the face itself have a long '
             'reptile snout covered in scales? Answer nariz_humana true/false and hocico_de_reptil true/false.')
    r = ollama('/api/chat', {'model': QWEN_LIBRE, 'stream': False, 'think': False, 'keep_alive': '120s',
                             'format': esquema, 'options': {'temperature': 0, 'num_ctx': 8192, 'num_predict': 60},
                             'messages': [{'role': 'user', 'content': texto, 'images': [_jpeg64(path)]}]})
    return not json.loads(r['message']['content'])['nariz_humana']


def _jpeg64(path):
    from PIL import Image
    im = Image.open(path).convert('RGB')
    w, h = im.size
    small = im.resize((w * 1000 // h, 1000), Image.LANCZOS) if h > 1000 else im
    buf = io.BytesIO()
    small.save(buf, 'JPEG', quality=92)
    return base64.b64encode(buf.getvalue()).decode()


def especie_base(items, rondas=5):
    """Dracónidos: si el retrato sale como humano con casco de dragón, se repite con otra semilla"""
    for ronda in range(rondas):
        mirar = [r for r, (_, c) in items.items() if c == 'escamas' and os.path.exists(os.path.join(DIR, 'base', r + '.png'))
                 and not _visto(r, 'base')]
        if not mirar:
            return
        soltar_comfy()
        malos = []
        for rid in mirar:
            if es_dragon(os.path.join(DIR, 'base', rid + '.png')):
                _visto(rid, 'base', True)
            else:
                malos.append(rid)
        ollama('/api/generate', {'model': QWEN_LIBRE, 'keep_alive': 0}, timeout=30)
        print(f'especie (ronda {ronda + 1}): {len(mirar)} dracónidos mirados, con cara humana: {", ".join(malos) or "ninguno"}',
              flush=True)
        if not malos or ronda == rondas - 1:
            return
        for rid in malos:
            descartar(rid, 'base')
            otra_semilla(rid, 1)
        generar({r: items[r] for r in malos}, False)


def _visto(rid, que, poner=False):
    """Registro de los dracónidos ya comprobados (especie.json)"""
    f = os.path.join(DIR, 'especie.json')
    d = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
    if poner:
        d.setdefault(rid, {})[que] = True
        json.dump(d, open(f, 'w', encoding='utf-8'), indent=1, sort_keys=True)
    return d.get(rid, {}).get(que, False)


def generar(items, rehacer):
    cola = []
    for rid, (prompt, cuerpo) in items.items():
        dest = os.path.join(DIR, 'base', rid + '.png')
        if os.path.exists(dest) and not rehacer:
            continue
        neg = NEG + (NEG_DRAGON if cuerpo == 'escamas' else '')
        cola.append((api('/prompt', {'prompt': flujo_qwen(prompt, semilla(rid) + 1000 * otra_semilla(rid), neg)})
                     ['prompt_id'], dest))
    print(f'generar: {len(cola)} retratos', flush=True)
    ejecutar(cola)


def _pixeles(im):
    """Píxeles RGB (float) y máscara de los que NO son sangre (rojo intenso)"""
    import numpy as np
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return a, ~((r > g * 1.5) & (r > b * 1.5) & (r > 60))


def igualar_color(base_p, herido_p):
    """Deja el herido del mismo tamaño que el original y con sus mismos colores (media y contraste por canal, sin
    contar la sangre): la edición tiende a aclarar la imagen y a quitarle lo pálido a la piel"""
    import numpy as np
    from PIL import Image
    base = Image.open(base_p).convert('RGB')
    her = Image.open(herido_p).convert('RGB')
    if her.size != base.size:
        her = her.resize(base.size, Image.LANCZOS)
    a, ma = _pixeles(base)
    h, mh = _pixeles(her)
    for c in range(3):
        sa, sh = a[..., c][ma], h[..., c][mh]
        h[..., c] = (h[..., c] - sh.mean()) / max(sh.std(), 1) * sa.std() + sa.mean()
    Image.fromarray(np.clip(h, 0, 255).astype(np.uint8)).save(herido_p)


def cambio_cara(rid):
    """Cuánto cambia la cara entre el original y el herido: (brillo, verde-rojo). Sirve para ver si la edición ha
    cambiado de persona o de especie (una piel oscura aclarada, un goblin que pierde el verde…)"""
    import numpy as np
    from PIL import Image
    caras_f = os.path.join(DIR, 'caras.json')
    caja = (json.load(open(caras_f, encoding='utf-8')) if os.path.exists(caras_f) else {}).get(rid) or [.3, .1, .7, .45]
    out = []
    for sub in ('base', 'herido'):
        im = Image.open(os.path.join(DIR, sub, rid + '.png'))
        w, h = im.size
        a, m = _pixeles(im.crop((int(caja[0] * w), int(caja[1] * h), int(caja[2] * w), int(caja[3] * h))))
        f = a[m]
        out.append((np.median(f @ np.array([0.299, 0.587, 0.114], np.float32)), np.median(f[:, 1] - f[:, 0])))
    return float(out[1][0] - out[0][0]), float(out[1][1] - out[0][1])


def nota_cambio(dy, dv):
    """>1 = la cara ha cambiado demasiado. Aclararse es lo grave (cambia de persona); oscurecerse es normal con un ojo
    morado o sangre seca, así que se tolera bastante más (tanda 1: 6 falsos avisos por moratones)"""
    return (dy / 25 if dy > 0 else -dy / 45) + abs(dv) / 14


def heridos(items, rehacer, intentos=4):
    """Versión herida de cada retrato; si la cara cambia demasiado de tono, se repite con otra semilla"""
    carpeta = os.path.join(COMFY_INPUT, 'dienedi-retratos')
    os.makedirs(carpeta, exist_ok=True)
    reg_f = os.path.join(DIR, 'heridos.json')
    reg = json.load(open(reg_f, encoding='utf-8')) if os.path.exists(reg_f) else {}
    pend = [rid for rid in items if os.path.exists(os.path.join(DIR, 'base', rid + '.png'))
            and (rehacer or not os.path.exists(os.path.join(DIR, 'herido', rid + '.png')))]
    for intento in range(intentos):
        if not pend:
            break
        cola = []
        for rid in pend:
            shutil.copyfile(os.path.join(DIR, 'base', rid + '.png'), os.path.join(carpeta, rid + '.png'))
            # dracónidos al 0,65: a fuerza 1 el editor les ponía cara humana (prueba del 11 dic 2026: 6 de 6 bien)
            fuerza = 0.65 if items[rid][1] in ('escamas', 'espectral') or rid.rsplit('-', 1)[0] in SUAVES \
                or rid.split('-')[0] in GRUPOS_SUAVES else 1.0
            if rid.rsplit('-', 1)[0] in MUY_SUAVES:
                fuerza = 0.5
            wf = flujo_herido(f'dienedi-retratos/{rid}.png', semilla(rid) + 7 + intento * 1000, herida(rid, items[rid][1]),
                              fuerza)
            dest = os.path.join(DIR, 'herido', rid + ('.png' if intento == 0 else f'.i{intento}.png'))
            cola.append((api('/prompt', {'prompt': wf})['prompt_id'], dest))
        print(f'heridos (intento {intento + 1}): {len(cola)} retratos', flush=True)
        ejecutar(cola, lambda d: igualar_color(os.path.join(DIR, 'base', os.path.basename(d).split('.')[0] + '.png'), d))
        humanos = set()
        dragones = [r for r in pend if items[r][1] == 'escamas']
        if dragones:
            soltar_comfy()
            for rid in dragones:
                nuevo = os.path.join(DIR, 'herido', rid + ('.png' if intento == 0 else f'.i{intento}.png'))
                if not es_dragon(nuevo):
                    humanos.add(rid)
            ollama('/api/generate', {'model': QWEN_LIBRE, 'keep_alive': 0}, timeout=30)
            print(f'  dracónidos heridos con cara humana: {", ".join(sorted(humanos)) or "ninguno"}', flush=True)
        malos = []
        for rid in pend:
            fin = os.path.join(DIR, 'herido', rid + '.png')
            nuevo = fin if intento == 0 else os.path.join(DIR, 'herido', f'{rid}.i{intento}.png')
            if nuevo != fin:  # se queda con el intento que menos cambie la cara
                os.replace(fin, fin + '.tmp')
                shutil.copyfile(nuevo, fin)
            dy, dv = cambio_cara(rid)
            nota = nota_cambio(dy, dv) + (9 if rid in humanos else 0)
            previo = reg.get(rid, {}).get('nota') if intento else None
            if previo is not None and previo <= nota:  # el anterior era mejor: se recupera
                os.replace(fin + '.tmp', fin)
                nota, dy, dv = previo, reg[rid]['brillo'], reg[rid]['verde']
            elif nuevo != fin:
                os.remove(fin + '.tmp')
            reg[rid] = {'intento': intento + 1, 'brillo': round(dy, 1), 'verde': round(dv, 1), 'nota': round(nota, 2),
                        'ok': nota <= 1}
            if nota > 1:
                malos.append(rid)
        json.dump(reg, open(reg_f, 'w', encoding='utf-8'), indent=1, sort_keys=True)
        pend = malos
    if pend:
        print('  revisar a mano (la cara cambia demasiado):', ', '.join(pend), flush=True)


def ollama(path, data, timeout=600):
    req = urllib.request.Request(OLLAMA + path, data=json.dumps(data).encode(), headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read() or b'null')


def caja_cara(path):
    """[x0, y0, x1, y1] de la cara en fracciones de la imagen, según el Qwen libre"""
    from PIL import Image
    im = Image.open(path).convert('RGB')
    w, h = im.size
    small = im.resize((w * 1000 // h, 1000), Image.LANCZOS) if h > 1000 else im
    buf = io.BytesIO()
    small.save(buf, 'JPEG', quality=92)
    esquema = {'type': 'object', 'properties': {k: {'type': 'number'} for k in ('x0', 'y0', 'x1', 'y1')},
               'required': ['x0', 'y0', 'x1', 'y1']}
    texto = ('This is a portrait painting. Give the bounding box of the main character\'s face only: from the top of '
             'the forehead down to the bottom of the chin, and from cheek to cheek, without the hair, hood, helmet or '
             'beard below the chin. Answer with the coordinates of the box '
             'as fractions of the image width (x) and height (y), from 0 to 1, with (0, 0) at the top-left corner.')
    r = ollama('/api/chat', {'model': QWEN_LIBRE, 'stream': False, 'think': False, 'keep_alive': '120s',
                             'format': esquema, 'options': {'temperature': 0, 'num_ctx': 8192, 'num_predict': 200},
                             'messages': [{'role': 'user', 'content': texto,
                                           'images': [base64.b64encode(buf.getvalue()).decode()]}]})
    c = json.loads(r['message']['content'])
    caja = [c['x0'], c['y0'], c['x1'], c['y1']]
    if max(caja) > 1.5:  # algunos Qwen contestan en milésimas aunque se les pida otra cosa
        caja = [v / 1000 for v in caja]
    return [round(min(max(v, 0), 1), 4) for v in caja]


def caras(items, rehacer):
    f = os.path.join(DIR, 'caras.json')
    datos = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
    pend = [rid for rid in items if os.path.exists(os.path.join(DIR, 'base', rid + '.png'))
            and (rehacer or rid not in datos)]
    if not pend:
        return
    try:  # que ComfyUI suelte la gráfica para el Qwen libre (como hace Imagia)
        api('/free', {'unload_models': True, 'free_memory': True})
        time.sleep(3)
    except Exception:
        pass
    print(f'caras: {len(pend)} retratos', flush=True)
    for i, rid in enumerate(pend):
        datos[rid] = caja_cara(os.path.join(DIR, 'base', rid + '.png'))
        json.dump(datos, open(f, 'w', encoding='utf-8'), indent=1, sort_keys=True)
        print(f'  {i + 1}/{len(pend)} {rid} {datos[rid]}', flush=True)
    ollama('/api/generate', {'model': QWEN_LIBRE, 'keep_alive': 0}, timeout=30)  # suelta la gráfica


def recorte(rid, size):
    """Cuadrado (x0, y0, lado) en píxeles: la cara (frente-barbilla) ocupa ~52 % del círculo y queda en el centro"""
    w, h = size
    caras_f = os.path.join(DIR, 'caras.json')
    caja = json.load(open(caras_f, encoding='utf-8')).get(rid) if os.path.exists(caras_f) else None
    aj_f = os.path.join(DIR, 'ajustes.json')
    aj = (json.load(open(aj_f, encoding='utf-8')) if os.path.exists(aj_f) else {}).get(rid, {})
    if caja:
        x0, y0, x1, y1 = caja[0] * w, caja[1] * h, caja[2] * w, caja[3] * h
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        lado = max(y1 - y0, (x1 - x0) * 1.25) / 0.52
    else:  # sin datos: arriba y en el centro, como se pide al generar
        cx, cy, lado = w / 2, h * 0.3, w * 0.55
    lado = min(lado / aj.get('zoom', 1), w, h)
    cx += aj.get('dx', 0) * lado
    cy += aj.get('dy', 0) * lado
    x = min(max(cx - lado / 2, 0), w - lado)
    y = min(max(cy - lado / 2, 0), h - lado)
    return int(x), int(y), int(lado)


def recortar(items):
    from PIL import Image
    out = os.path.join(DIR, 'app')
    os.makedirs(out, exist_ok=True)
    n = 0
    for rid in items:
        for sub, suf in (('base', ''), ('herido', '-herido')):
            p = os.path.join(DIR, sub, rid + '.png')
            if not os.path.exists(p):
                continue
            im = Image.open(p).convert('RGB')
            x, y, lado = recorte(rid, im.size)
            im.crop((x, y, x + lado, y + lado)).resize((LADO, LADO), Image.LANCZOS).save(
                os.path.join(out, rid + suf + '.webp'), 'WEBP', quality=80, method=6)
            n += 1
    total = sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out))
    print(f'recortar: {n} imágenes en app/ ({total / 1024:.0f} KB en total)', flush=True)


def hoja(items, nombre='hoja'):
    """Revisión: por retrato, normal y herido a tamaño de bolita (40 y 64 px) y el original con el recorte marcado"""
    from PIL import Image, ImageDraw
    ids = [r for r in items if os.path.exists(os.path.join(DIR, 'app', r + '.webp'))]
    reg_f = os.path.join(DIR, 'heridos.json')
    reg = json.load(open(reg_f, encoding='utf-8')) if os.path.exists(reg_f) else {}
    cw, ch = 300, 236
    cols = 4
    for parte in range(0, len(ids), 24):
        trozo = ids[parte:parte + 24]
        filas = (len(trozo) + cols - 1) // cols
        img = Image.new('RGB', (cols * cw, filas * ch), (26, 22, 19))
        d = ImageDraw.Draw(img)
        for i, rid in enumerate(trozo):
            x, y = (i % cols) * cw, (i // cols) * ch
            base = Image.open(os.path.join(DIR, 'base', rid + '.png')).convert('RGB')
            rx, ry, rl = recorte(rid, base.size)
            mini = base.resize((120, int(120 * base.height / base.width)), Image.LANCZOS)
            f = 120 / base.width
            ImageDraw.Draw(mini).ellipse((rx * f, ry * f, (rx + rl) * f, (ry + rl) * f), outline=(255, 210, 80), width=2)
            img.paste(mini, (x + 6, y + 6))
            for j, suf in enumerate(('', '-herido')):
                p = os.path.join(DIR, 'app', rid + suf + '.webp')
                if not os.path.exists(p):
                    continue
                cara = Image.open(p).convert('RGB')
                for S, oy in ((64, 10), (40, 84)):
                    m = Image.new('L', (S * 4, S * 4), 0)
                    ImageDraw.Draw(m).ellipse((0, 0, S * 4 - 1, S * 4 - 1), fill=255)
                    bx, by = x + 140 + j * 76, y + oy + (j * 0)
                    d.ellipse((bx - 3, by - 3, bx + S + 2, by + S + 2), fill=(74, 222, 128) if j == 0 else (220, 50, 50))
                    img.paste(cara.resize((S, S), Image.LANCZOS), (bx, by), m.resize((S, S), Image.LANCZOS))
            mal = not reg.get(rid, {}).get('ok', True)
            d.text((x + 6, y + ch - 20), rid + ('  ! REVISAR HERIDO' if mal else ''), fill=(255, 90, 90) if mal else (230, 210, 160))
        dest = os.path.join(DIR, f'{nombre}-{parte // 24 + 1}.jpg')
        img.save(dest, quality=88)
        print(dest)


def reaprovechar():
    """Copia al id nuevo lo hecho en el piloto con otro nombre (RENOMBRES de retratos_lista.py)"""
    for viejo, nuevo in RENOMBRES.items():
        for sub in ('base', 'herido'):
            a, b = os.path.join(DIR, sub, viejo + '.png'), os.path.join(DIR, sub, nuevo + '.png')
            if os.path.exists(a) and not os.path.exists(b):
                shutil.copyfile(a, b)
        for js in ('caras.json', 'heridos.json'):
            f = os.path.join(DIR, js)
            if os.path.exists(f):
                d = json.load(open(f, encoding='utf-8'))
                if viejo in d and nuevo not in d:
                    d[nuevo] = d[viejo]
                    json.dump(d, open(f, 'w', encoding='utf-8'), indent=1, sort_keys=True)


def tanda(items, n):
    """Hace los siguientes n retratos que falten (retrato, cara, herido, recorte y hoja) y apunta la tanda"""
    reaprovechar()
    hecho = lambda r: os.path.exists(os.path.join(DIR, 'app', r + '-herido.webp'))  # noqa: E731
    pend = [r for r in items if not hecho(r)]
    trozo = {r: items[r] for r in pend[:n]}
    if not trozo:
        print('tanda: no queda nada por hacer', flush=True)
        return
    log_f = os.path.join(DIR, 'tandas.json')
    log = json.load(open(log_f, encoding='utf-8')) if os.path.exists(log_f) else []
    num = len(log) + 1
    t0 = time.time()
    print(f'tanda {num}: {len(trozo)} retratos ({list(trozo)[0]} … {list(trozo)[-1]})', flush=True)
    generar(trozo, False)
    especie_base(trozo)  # 5 rondas: ~60 % de los dracónidos salen bien a la primera
    caras(trozo, False)
    heridos(trozo, False)
    recortar(trozo)
    hoja(trozo, f'tanda-{num}')
    reg_f = os.path.join(DIR, 'heridos.json')
    reg = json.load(open(reg_f, encoding='utf-8')) if os.path.exists(reg_f) else {}
    revisar = [r for r in trozo if not reg.get(r, {}).get('ok', True)]
    minutos = (time.time() - t0) / 60
    hechos = sum(1 for r in items if hecho(r))
    log.append({'tanda': num, 'inicio': time.strftime('%Y-%m-%d %H:%M', time.localtime(t0)), 'minutos': round(minutos),
                'retratos': list(trozo), 'revisar': revisar})
    json.dump(log, open(log_f, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(f'@@TANDA {num} hecha en {minutos:.0f} min · {hechos}/{len(items)} retratos terminados · '
          f'quedan {len(items) - hechos} · a revisar: {", ".join(revisar) or "ninguno"}', flush=True)


def repasar_dragones(items):
    hechos = [r for r, (_, c) in items.items() if c == 'escamas' and os.path.exists(os.path.join(DIR, 'app', r + '-herido.webp'))]
    soltar_comfy()
    for rid in hechos:
        if not es_dragon(os.path.join(DIR, 'base', rid + '.png')):
            print('  base humana:', rid, flush=True)
            descartar(rid, 'base')
            otra_semilla(rid, 1)
            continue
        _visto(rid, 'base', True)
        if not es_dragon(os.path.join(DIR, 'herido', rid + '.png')):
            print('  herido humano:', rid, flush=True)
            descartar(rid, 'herido')
    ollama('/api/generate', {'model': QWEN_LIBRE, 'keep_alive': 0}, timeout=30)


def main(args):
    paso = args[0] if args else 'todo'
    rehacer = '--rehacer' in args
    nombre = next((a[8:] for a in args if a.startswith('--lista=')), 'completa' if paso == 'tanda' else 'piloto')
    filtros = [a for a in args[1:] if not a.startswith('--')]
    items = {k: v for k, v in lista(nombre).items() if not filtros or any(f in k for f in filtros)}
    if paso == 'dragones':  # repaso de los dracónidos ya hechos: los que tengan cara humana se rehacen en la tanda
        return repasar_dragones(items)
    if paso == 'tanda':
        return tanda(items, int(next((a[6:] for a in args if a.startswith('--max=')), '75')))
    if paso in ('generar', 'todo'):
        generar(items, rehacer)
    if paso in ('caras', 'todo'):  # antes que los heridos: la comprobación del tono mira la cara
        caras(items, rehacer)
    if paso in ('heridos', 'todo'):
        heridos(items, rehacer)
    if paso in ('recortar', 'todo'):
        recortar(items)
    if paso in ('hoja', 'todo'):
        hoja(items)


if __name__ == '__main__':
    main(sys.argv[1:])
