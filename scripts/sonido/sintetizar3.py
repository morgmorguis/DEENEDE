"""Tercera ronda (11 dic 2026): del 2.º lote al usuario solo le medio gustó el silbido de la flecha (28), pero sin el
golpe final (es un fallo: la flecha no se clava). Versiones solo con el silbido.

Uso: python scripts/sonido/sintetizar3.py   → scripts/sonido/salida/r3-*.mp3
"""
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sintetizar import SALIDA, SR, barrido, cola, fase, guardar_mp3, mezcla, normal, ruido, t_
from sintetizar2 import recorta_silencio, sala, silbido


def banda_movil(x, centros, q=.6):
    """Filtro de banda (variable de estado) con el centro cambiando en el tiempo"""
    f = 2 * np.sin(np.pi * np.minimum(np.asarray(centros), 7000) / SR)
    low = band = 0.0
    out = np.empty_like(x)
    for i in range(len(x)):
        low += f[i] * band
        high = x[i] - low - q * band
        band += f[i] * high
        out[i] = band
    return out


def flecha_que_pasa(dur=.6, cruce=.28, tono=2600, doppler=.18, rapidez=.06, cerca=.07, plumas=0.0, aire=1.0):
    """Una flecha que pasa al lado: el tono baja al cruzar (efecto Doppler) y suena más fuerte cuando está más cerca"""
    t = t_(dur)
    dop = 1 + doppler * np.tanh(-(t - cruce) / rapidez)
    env = 1 / (1 + ((t - cruce) / cerca) ** 2)
    if plumas:
        env = env * (1 + plumas * np.sin(2 * np.pi * 43 * t))
    silb = np.sin(fase(tono * dop)) * env ** 1.6 * .3
    soplo = banda_movil(ruido(dur), tono * 1.5 * dop, .5) * env * aire
    return cola(silb + soplo, 40)


def flecha_sola():
    """El 28 tal cual, sin clavarse: solo el silbido"""
    d = .45
    tono = np.sin(fase(barrido(3200, 1900, d))) * np.sin(np.linspace(0, np.pi, int(SR * d))) ** 3 * .35
    aire = silbido(d, 3000, 5000, 2500, .25) * np.sin(np.linspace(0, np.pi, int(SR * d))) ** 2 * .6
    return sala(cola(tono + aire, 40), .5, .12, 6000)


def flecha_pasa():
    return sala(flecha_que_pasa(), .6, .12, 6000)


def flecha_plumas():
    """Más grave y se oye el aleteo de las plumas"""
    return sala(flecha_que_pasa(.6, .3, 1900, .2, .07, .08, plumas=.7, aire=1.3), .6, .12, 6000)


def flecha_rapida():
    """Más corta y cerca de la oreja"""
    return sala(flecha_que_pasa(.38, .16, 3000, .25, .035, .045, aire=1.2), .4, .1, 7000)


def dos_flechas():
    return sala(mezcla((0, flecha_que_pasa(.5, .22, 2800, .18, .05, .06)),
                       (.14, flecha_que_pasa(.5, .22, 2300, .2, .05, .07) * .75)), .6, .12, 6000)


EFECTOS3 = {
    'fallo-flecha-sola': flecha_sola, 'fallo-flecha-pasa': flecha_pasa, 'fallo-flecha-plumas': flecha_plumas,
    'fallo-flecha-rapida': flecha_rapida, 'fallo-dos-flechas': dos_flechas,
}

if __name__ == '__main__':
    os.makedirs(SALIDA, exist_ok=True)
    for nombre, fn in EFECTOS3.items():
        x = normal(recorta_silencio(fn()))
        rms = float(np.sqrt(np.mean(x ** 2)))
        if rms > .15:
            x *= .15 / rms
        dest = os.path.join(SALIDA, f'r3-{nombre}.mp3')
        guardar_mp3(x, dest)
        print(f'  r3-{nombre}.mp3  {len(x) / SR:.2f} s  {os.path.getsize(dest) / 1024:.0f} KB', flush=True)
