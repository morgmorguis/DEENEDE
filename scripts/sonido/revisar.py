"""Hoja de revisión: forma de onda y espectrograma de cada muestra (salida/revision.png)"""
import glob, io, os
import numpy as np
import av
from PIL import Image, ImageDraw
from scipy import signal

SR = 44100
def leer(p):
    with av.open(p) as f:
        res = av.AudioResampler(format='flt', layout='mono', rate=SR)
        return np.concatenate([fr.to_ndarray().reshape(-1) for frame in f.decode(audio=0) for fr in res.resample(frame)])

import sys
patron = sys.argv[1] if len(sys.argv) > 1 else '*.mp3'
files = sorted(glob.glob(os.path.join('salida', patron)))
W, H = 560, 70
img = Image.new('RGB', (W * 2 + 10, (H + 16) * len(files)), (20, 20, 24))
d = ImageDraw.Draw(img)
for i, p in enumerate(files):
    x = leer(p)
    y0 = i * (H + 16)
    d.text((4, y0), f'{os.path.basename(p)}  {len(x)/SR:.2f}s  pico {np.max(np.abs(x)):.2f}  rms {np.sqrt(np.mean(x**2)):.3f}', fill=(220, 220, 220))
    # onda
    n = len(x); cols = np.array_split(np.abs(x), W)
    for c, seg in enumerate(cols):
        a = float(seg.max()) if len(seg) else 0
        d.line([(c, y0 + 14 + H // 2 - a * H / 2), (c, y0 + 14 + H // 2 + a * H / 2)], fill=(120, 200, 255))
    # espectrograma
    f, t, S = signal.spectrogram(x, SR, nperseg=1024, noverlap=768)
    S = 10 * np.log10(S + 1e-10); S = S[f < 8000]
    S = np.clip((S - S.max() + 70) / 70, 0, 1)
    sp = Image.fromarray((S[::-1] * 255).astype(np.uint8)).resize((W, H))
    img.paste(Image.merge('RGB', (sp, sp.point(lambda v: v * .6), sp.point(lambda v: 255 - v if v > 0 else 0))), (W + 10, y0 + 14))
img.save(os.path.join('salida', sys.argv[2] if len(sys.argv) > 2 else 'revision.png'))
print(len(files), 'archivos')
