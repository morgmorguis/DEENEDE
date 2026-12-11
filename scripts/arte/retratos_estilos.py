"""Prueba de estilos para los retratos de enemigos: los mismos 5 enemigos en 5 estilos (misma semilla por fila).

Uso (con ComfyUI abierto; Python de ComfyUI portable):
  python scripts/arte/retratos_estilos.py           # genera lo que falte → salida/retratos-estilos/<estilo>/<enemigo>.png
  python scripts/arte/retratos_estilos.py --hoja    # comparativa.jpg (filas = enemigos, columnas = estilos) y bolitas.png
"""
import json, os, sys, time, urllib.parse

sys.path.insert(0, os.path.dirname(__file__))
from generar import NEG, SALIDA, api, flujo  # noqa: E402

DIR = os.path.join(SALIDA, 'retratos-estilos')

ENEMIGOS = {  # id: (semilla, descripción sin estilo)
    'bandido': (1101, 'a scarred human bandit man, stubbled jaw, leather hood and dented chainmail, a notched sword '
                      'over his shoulder'),
    'hechicera': (2202, 'a cold elderly human necromancer woman, long silver hair, dark violet robes with golden runes, '
                        'a faint green glow of magic in her raised hand'),
    'goblin': (3303, 'a snarling goblin warrior, a small green-skinned creature with long pointed ears, yellow eyes, '
                     'sharp crooked teeth, ragged leather armor, a rusty scimitar'),
    'orco': (4404, 'a huge orc berserker, gray-green skin, big lower tusks, tribal war paint, fur pelts on the '
                   'shoulders, a massive greataxe'),
    'esqueleto': (5505, 'an undead skeleton warrior, cracked yellowed skull with glowing blue eye sockets, a rusted '
                        'ancient helmet, torn chainmail'),
}

QNEG = ('text, watermark, signature, letters, frame, border, white margins, extra hands, worst quality, low quality, '
        'lowres, blurry, out of focus, jpeg artifacts, smudge, deformed, disfigured, mutated, bad anatomy, extra limbs, '
        'extra fingers, bad hands, photo, modern clothes')

# estilo: (modelo, plantilla del prompt con {d}, nombre para la hoja)
ESTILOS = {
    '1-tu-referencia': ('qwen', 'dark fantasy painting, head-and-shoulders portrait of {d}, looking at the viewer, '
                        'gloomy candlelight, deep shadows, muted desaturated palette, grim and moody atmosphere, '
                        'painterly brushstrokes, oil painting, dark gothic fantasy art',
                        'Tu referencia (Qwen, oscuro)'),
    '2-portada-qwen': ('qwen', 'head-and-shoulders portrait of {d}, looking at the viewer, dark background, '
                       '1990s fantasy book cover painting, oil and airbrush, rich warm colors, painterly detail',
                       'Portada 90 (Qwen)'),
    '3-como-fondos': ('zimage', 'head-and-shoulders portrait of {d}, looking at the viewer, classic 1980s fantasy '
                      'paperback cover illustration, gouache and acrylic on board, matte finish, bold saturated '
                      'colors, visible brushwork, simple dark painted backdrop, no text, no border, no frame',
                      'Como los fondos (Z-Image)'),
    '4-manual': ('qwen', 'fantasy bestiary illustration, ink linework with watercolor wash and cross-hatching, '
                 'hand-drawn on aged parchment, head-and-shoulders portrait of {d}, looking at the viewer',
                 'Bestiario tinta y acuarela (Qwen)'),
    '5-pixel': ('pixel', 'pixel art, head-and-shoulders portrait of {d}, looking at the viewer, atmospheric indie '
                'game pixel art, muted color palette, dark background, no text, no border, no frame',
                'Pixel art (Z-Image)'),
}


def flujo_qwen(prompt, seed):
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
        '3': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['9', 0], 'text': QNEG}},
        '4': {'class_type': 'EmptySD3LatentImage', 'inputs': {'width': 928, 'height': 1232, 'batch_size': 1}},
        '5': {'class_type': 'KSampler', 'inputs': {'model': ['18', 0], 'positive': ['2', 0], 'negative': ['3', 0],
                                                   'latent_image': ['4', 0], 'seed': seed, 'steps': 30, 'cfg': 4.0,
                                                   'sampler_name': 'euler', 'scheduler': 'simple', 'denoise': 1.0}},
        '6': {'class_type': 'VAEDecode', 'inputs': {'samples': ['5', 0], 'vae': ['10', 0]}},
        '7': {'class_type': 'SaveImage', 'inputs': {'images': ['6', 0], 'filename_prefix': 'dienedi/estilo'}},
    }


def pixelar(path):
    """Como le gusta al usuario: reducir ×4, 96 colores y ampliar sin suavizar"""
    from PIL import Image
    im = Image.open(path).convert('RGB')
    w, h = im.size
    small = im.resize((w // 4, h // 4), Image.LANCZOS).quantize(96, dither=Image.Dither.NONE).convert('RGB')
    small.resize((w, h), Image.NEAREST).save(path)


def generar():
    cola = []
    for modelo in ('qwen', 'zimage', 'pixel'):  # agrupado por modelo: menos cambios en la gráfica
        for est, (mod, plantilla, _) in ESTILOS.items():
            if mod != modelo:
                continue
            for en, (seed, desc) in ENEMIGOS.items():
                dest = os.path.join(DIR, est, en + '.png')
                if os.path.exists(dest):
                    continue
                p = plantilla.format(d=desc)
                if mod == 'qwen':
                    wf = flujo_qwen(p, seed)
                else:
                    wf = flujo(p, 832, 1216, seed, mod == 'pixel')
                    wf['7']['inputs']['filename_prefix'] = 'dienedi/estilo'
                    if mod == 'pixel':
                        wf['3']['inputs']['text'] = NEG
                cola.append((api('/prompt', {'prompt': wf})['prompt_id'], dest, mod == 'pixel'))
    print(f'{len(cola)} imágenes en cola', flush=True)
    t0 = time.time()
    for i, (pid, dest, pix) in enumerate(cola):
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
        if pix:
            pixelar(dest)
        print(f'  {i + 1}/{len(cola)} {os.path.relpath(dest, DIR)} ({time.time() - t0:.0f} s)', flush=True)


def hoja():
    from PIL import Image, ImageDraw
    cw, ch, top, left = 240, 318, 28, 90
    img = Image.new('RGB', (left + cw * len(ESTILOS), top + ch * len(ENEMIGOS)), (20, 18, 16))
    d = ImageDraw.Draw(img)
    S = 64
    bol = Image.new('RGB', (left + (S + 14) * len(ENEMIGOS), 20 + (S + 26) * len(ESTILOS)), (28, 24, 20))
    db = ImageDraw.Draw(bol)
    mask = Image.new('L', (S * 4, S * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, S * 4 - 1, S * 4 - 1), fill=255)
    mask = mask.resize((S, S), Image.LANCZOS)
    for c, (est, (_, _, nombre)) in enumerate(ESTILOS.items()):
        d.text((left + c * cw + 6, 8), nombre, fill=(230, 210, 160))
        db.text((6, 20 + c * (S + 26) + S // 2 - 6), est.split('-', 1)[0], fill=(230, 210, 160))
        for r, en in enumerate(ENEMIGOS):
            if c == 0:
                d.text((6, top + r * ch + ch // 2), en, fill=(230, 210, 160))
            p = os.path.join(DIR, est, en + '.png')
            if not os.path.exists(p):
                continue
            im = Image.open(p).convert('RGB')
            img.paste(im.resize((cw - 4, ch - 4), Image.LANCZOS), (left + c * cw + 2, top + r * ch + 2))
            w, h = im.size
            cara = im.crop((int(w * .18), int(h * .06), int(w * .82), int(h * .06 + w * .64))).resize((S, S), Image.LANCZOS)
            x, y = left + r * (S + 14), 20 + c * (S + 26)
            db.ellipse((x - 3, y - 3, x + S + 2, y + S + 2), fill=(200, 60, 60))
            bol.paste(cara, (x, y), mask)
    img.save(os.path.join(DIR, 'comparativa.jpg'), quality=86)
    bol.save(os.path.join(DIR, 'bolitas.png'))
    print(os.path.join(DIR, 'comparativa.jpg'))


if __name__ == '__main__':
    hoja() if '--hoja' in sys.argv else generar()
