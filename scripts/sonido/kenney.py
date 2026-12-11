"""Cuarta ronda (11 dic 2026): sonidos GRABADOS de Kenney (CC0, sin atribución obligatoria), descargados de
OpenGameArt en scripts/sonido/descargas/<paquete>/archivos (no van al repositorio). Lo sintetizado no convenció
al usuario para derrotado, tu turno y la presentación.

Uso:
  python -I scripts/sonido/kenney.py analizar   → duración, volumen y si las melodías suben o bajan
  python -I scripts/sonido/kenney.py            → salida/r4-*.mp3 (mezclas) y salida/jk-*.mp3 (melodías cortas)
"""
import io
import os
import sys

import av
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from sintetizar import SALIDA, SR, cola, guardar_mp3, mezcla, normal  # noqa: E402
from sintetizar2 import recorta_silencio, sala, tambor  # noqa: E402

DESC = os.path.join(AQUI, 'descargas')
RPG = os.path.join(DESC, 'rpg-audio', 'archivos')
JING = os.path.join(DESC, 'music-jingles', 'archivos')
VOZ = os.path.join(DESC, 'voiceover-pack-fighter', 'archivos')


def leer(ruta):
    """.ogg → numpy mono a SR, sin el silencio del principio"""
    with av.open(ruta) as f:
        res = av.AudioResampler(format='flt', layout='mono', rate=SR)
        x = np.concatenate([fr.to_ndarray().reshape(-1) for frame in f.decode(audio=0) for fr in res.resample(frame)])
    x = x.astype(np.float64)
    umbral = np.max(np.abs(x)) * .02
    ini = max(0, int(np.argmax(np.abs(x) > umbral)) - int(SR * .005))
    x = x[ini:]
    return x / (np.max(np.abs(x)) + 1e-9) * .9  # mismo nivel para todos (los de desenvainar vienen muy flojos)


def rpg(n):
    return leer(os.path.join(RPG, n + '.ogg'))


def voz(n):
    return leer(os.path.join(VOZ, n + '.ogg'))


def jing(n):
    return leer(os.path.join(JING, 'jingles_' + n + '.ogg'))


def contorno(x):
    """Semitonos entre la nota dominante del principio y la del final (positivo = sube)"""
    n = 4096
    tramos = [x[i:i + n] * np.hanning(n) for i in range(0, len(x) - n, n // 2)]
    if len(tramos) < 4:
        return 0.0
    freqs = np.fft.rfftfreq(n, 1 / SR)
    zona = (freqs > 150) & (freqs < 2000)
    picos, pesos = [], []
    for t in tramos:
        mag = np.abs(np.fft.rfft(t))[zona]
        picos.append(freqs[zona][np.argmax(mag)])
        pesos.append(np.sqrt(np.mean(t ** 2)))
    picos, pesos = np.array(picos), np.array(pesos)
    vivos = pesos > pesos.max() * .15
    picos = picos[vivos]
    k = max(1, len(picos) // 3)
    return float(12 * np.log2(np.median(picos[-k:]) / np.median(picos[:k])))


def analizar():
    for carpeta in (RPG, VOZ):
        print('==', os.path.basename(os.path.dirname(carpeta)))
        for a in sorted(os.listdir(carpeta)):
            if a.endswith('.ogg'):
                x = leer(os.path.join(carpeta, a))
                print(f'  {a[:-4]:22s} {len(x) / SR:5.2f} s  pico {np.max(np.abs(x)):.2f}')
    print('== jingles (semitonos: + sube, - baja)')
    for a in sorted(os.listdir(JING)):
        if a.endswith('.ogg'):
            x = leer(os.path.join(JING, a))
            print(f'  {a[8:-4]:8s} {len(x) / SR:5.2f} s  {contorno(x):+6.1f}')


def boom(dur=1.6):
    """Golpe grave de cine (subgrave + tambor saturado)"""
    from sintetizar import barrido, decae, fase
    sub = np.sin(fase(barrido(70, 28, dur))) * decae(dur, 2)
    return mezcla((0, sub * .9), (0, np.tanh(3 * tambor(110, 40, 1.2, 3, 1)) * .8))


MEZCLAS = {
    # Derrotado: cuerpo que cae + metal (armadura / arma)
    'derrotado-cuero-metal': lambda: sala(mezcla((0, rpg('dropLeather')), (.07, rpg('metalPot2') * .55),
                                                 (0, tambor(90, 32, .5, 8, .4) * .5)), 1.0, .18),
    'derrotado-tajo-caida': lambda: sala(mezcla((0, rpg('chop')), (.28, rpg('dropLeather')),
                                                (.33, rpg('metalPot3') * .45)), 1.0, .18),
    'derrotado-chatarra': lambda: sala(mezcla((0, rpg('metalPot1')), (.16, rpg('metalPot3') * .6),
                                              (.05, rpg('dropLeather') * .8)), 1.2, .2),
    # Tu turno: desenvainar
    'turno-desenvaina-1': lambda: sala(rpg('drawKnife1'), .9, .15),
    'turno-desenvaina-2': lambda: sala(rpg('drawKnife2'), .9, .15),
    'turno-desenvaina-3': lambda: sala(np.tanh(5 * rpg('drawKnife3')) * .6, .9, .15),
    # Fallo: corte al aire (alternativa a la flecha)
    'fallo-corte-1': lambda: sala(rpg('knifeSlice'), .6, .12),
    'fallo-corte-2': lambda: sala(rpg('knifeSlice2'), .6, .12),
    # Presentación: voz de anunciador + espada + gran golpe
    'presentacion-fight': lambda: sala(mezcla((0, rpg('drawKnife1') * .7), (.45, voz('fight')), (.45, boom() * .65)),
                                       2.4, .25, 4000),
    'presentacion-prepare': lambda: sala(mezcla((0, voz('prepare_yourself')), (1.1, boom() * .65)), 2.4, .25, 4000),
    'presentacion-ready-fight': lambda: sala(mezcla((0, voz('ready')), (.85, rpg('drawKnife2') * .7),
                                                    (1.25, voz('fight')), (1.25, boom() * .65)), 2.4, .25, 4000),
    'presentacion-round1': lambda: sala(mezcla((0, voz('round_1')), (1.0, voz('fight')), (1.0, boom() * .65)),
                                        2.4, .25, 4000),
    # Victoria con voz
    'victoria-you-win': lambda: sala(mezcla((0, jing('HIT15') * .8), (.45, voz('you_win'))), 1.6, .2, 5000),
}


def guardar(x, nombre, kbps=64):
    x = normal(recorta_silencio(cola(x, 30)))
    rms = float(np.sqrt(np.mean(x ** 2)))
    if rms > .15:
        x *= .15 / rms
    dest = os.path.join(SALIDA, nombre + '.mp3')
    guardar_mp3(x, dest, kbps)
    return len(x) / SR, os.path.getsize(dest) / 1024


if __name__ == '__main__':
    if 'analizar' in sys.argv:
        analizar()
        sys.exit()
    for nombre, fn in MEZCLAS.items():
        d, kb = guardar(fn(), 'r4-' + nombre)
        print(f'  r4-{nombre}.mp3  {d:.2f} s  {kb:.0f} KB', flush=True)
    for a in sorted(os.listdir(JING)):
        if a.endswith('.ogg'):
            x = leer(os.path.join(JING, a))
            d, kb = guardar(x, 'jk-' + a[8:-4].lower(), 80)
    print('melodías cortas convertidas')
