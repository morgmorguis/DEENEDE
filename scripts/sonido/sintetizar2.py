"""Segunda ronda de efectos (11 dic 2026): el usuario no quiso el «derrotado», ni el «tu turno», el «fallo» podía
mejorar y la presentación debía ser más épica. Varias versiones distintas de cada uno, con eco de sala
(reverberación) y un sintetizador tipo metales para que suenen más grandes.

Uso: python scripts/sonido/sintetizar2.py   → scripts/sonido/salida/r2-*.mp3
"""
import os
import sys
import numpy as np
from scipy import signal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sintetizar import (SALIDA, SR, ataque, barrido, campana, cola, cuadrada, decae, eco, fase, filtro, guardar_mp3,
                        mezcla, normal, nota, ruido, t_)

rng = np.random.default_rng(11)


def sala(x, segundos=2.2, humedo=0.35, brillo=5000):
    """Reverberación: se convoluciona con ruido que se apaga (una sala de piedra grande)"""
    x = cola(x, 80)  # sin cortes bruscos antes del eco
    n = int(SR * segundos)
    ir = rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n)
    ir = filtro(ir, 'lowpass', brillo)
    ir /= np.sqrt(np.sum(ir ** 2))
    seco = np.concatenate([x, np.zeros(n)])
    mojado = np.zeros_like(seco)
    conv = signal.fftconvolve(x, ir)[:len(seco)]
    mojado[:len(conv)] = conv
    mojado *= np.max(np.abs(x)) / (np.max(np.abs(mojado)) + 1e-9)
    return seco * (1 - humedo) + mojado * humedo * 1.6


def filtro_movil(x, cortes):
    """Paso bajo de 2 polos con el corte cambiando en el tiempo (cortes: array del mismo largo)"""
    a = 1 - np.exp(-2 * np.pi * np.asarray(cortes) / SR)
    y1 = np.zeros_like(x)
    y2 = np.zeros_like(x)
    p1 = p2 = 0.0
    for i in range(len(x)):
        p1 += a[i] * (x[i] - p1)
        p2 += a[i] * (p1 - p2)
        y2[i] = p2
    return y2


def metales(midis, dur, abre=(250, 3200), t_abre=.25, vibrato=0.0):
    """Acorde de metales sintéticos (sierras desafinadas con un filtro que se abre)"""
    t = t_(dur)
    x = np.zeros_like(t)
    for m in midis:
        f = nota(m) * (1 + vibrato * np.sin(2 * np.pi * 5.2 * t))
        for d in (-.004, 0, .0045):
            x += signal.sawtooth(fase(f * (1 + d)))
    lo, hi = abre
    env_f = lo + (hi - lo) * np.minimum(1, t / t_abre) * np.exp(-0.8 * t)
    x = filtro_movil(x / (3 * len(midis)), env_f)
    amp = np.minimum(1, t / .035) * np.exp(-0.9 * t)
    return cola(x * amp, 60)


def tambor(f0=120, f1=48, dur=.6, k=6, golpe=.5):
    cuerpo = np.sin(fase(barrido(f0, f1, dur))) * decae(dur, k)
    piel = filtro(ruido(.08), 'lowpass', 1800) * decae(.08, 40) * golpe
    return mezcla((0, ataque(cuerpo, 1)), (0, piel))


def metal_ping(f, dur=.12, k=35):
    t = t_(dur)
    x = sum(a * np.sin(2 * np.pi * f * m * t) for m, a in ((1, 1), (1.47, .6), (2.09, .4), (2.76, .25)))
    return ataque(x * np.exp(-k * t), 1)


def silbido(dur, c0, c1, c2, ancho=.35):
    """Ruido con un filtro de banda que va de c0 a c1 y luego a c2 (golpe que corta el aire)"""
    x = ruido(dur)
    trozos = 28
    centros = np.concatenate([np.geomspace(c0, c1, trozos // 2), np.geomspace(c1, c2, trozos - trozos // 2)])
    n = len(x) // trozos
    out = np.zeros_like(x)
    for i, c in enumerate(centros):
        seg = filtro(x, 'bandpass', [c * (1 - ancho), c * (1 + ancho)])[i * n:(i + 1) * n]
        out[i * n:i * n + len(seg)] = seg
    return out


# ---------- Derrotado ----------

def derrotado_caida():
    """Cuerpo con armadura que cae: golpe sordo, chatarra que rebota y polvo"""
    thud = tambor(95, 32, .6, 7, .9)
    pings = [(0.03 + i * 0.06 + rng.uniform(0, .03), metal_ping(rng.uniform(1800, 3600), .14, 30) * (.5 - i * .07))
             for i in range(6)]
    polvo = filtro(ruido(.6), 'lowpass', 600) * decae(.6, 6) * .35
    return sala(mezcla((0, thud), (0, polvo), *pings), 1.2, .2)


def derrotado_campana():
    """Toque de difunto: campana grave con eco de catedral"""
    t = t_(4.0)
    f = nota(50)
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-k * t) for m, a, k in
            ((1, 1, .9), (2.0, .5, 1.3), (2.4, .35, 1.8), (3.0, .25, 2.2), (4.2, .15, 3), (.5, .6, .7)))
    golpe_c = filtro(ruido(.05), 'bandpass', [800, 3000]) * decae(.05, 60) * .4
    return sala(mezcla((0, cola(ataque(x, 2), 1500)), (0, golpe_c)), 2.5, .35, 3500)


def derrotado_espada():
    """Su arma cae al suelo: clang, rebote y golpe del cuerpo"""
    def clang(f, dur, k):
        t = t_(dur)
        return ataque(sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-k * kk * t) for m, a, kk in
                          ((1, 1, 1), (2.32, .7, 1.3), (3.71, .45, 1.8), (5.12, .3, 2.4))), 1)
    return sala(mezcla((0, clang(620, 1.0, 3.5)), (.19, clang(640, .6, 6) * .45), (.32, clang(630, .3, 10) * .2),
                       (.05, tambor(90, 35, .5, 8, .6) * .8)), 1.2, .2)


def derrotado_epico():
    """Caída dramática: acorde grave de metales que se apaga, tambor y eco"""
    acorde = metales([38, 45, 50, 53], 2.2, (150, 1600), .15)
    return sala(mezcla((0, acorde * .8), (0, tambor(80, 30, 1.0, 4, .8))), 2.4, .3, 3000)


# ---------- Fallo ----------

def fallo_tajo():
    """Tajo rápido que corta el aire"""
    s = silbido(.24, 1400, 4800, 1100, .3)
    env = np.exp(-((t_(.24) - .07) / .05) ** 2)
    return filtro(s * env, 'lowpass', 9000)


def fallo_esquiva():
    """Dos silbidos: el golpe y la esquiva"""
    def uno(d, c):
        return silbido(d, c * .5, c * 1.6, c * .6, .3) * np.sin(np.linspace(0, np.pi, int(SR * d))) ** 2
    return mezcla((0, uno(.2, 2600)), (.16, uno(.18, 1700) * .55))


def fallo_flecha():
    """Una flecha que pasa silbando y se clava en la madera"""
    d = .45
    tono = np.sin(fase(barrido(3200, 1900, d))) * np.sin(np.linspace(0, np.pi, int(SR * d))) ** 3 * .35
    aire = silbido(d, 3000, 5000, 2500, .25) * np.sin(np.linspace(0, np.pi, int(SR * d))) ** 2 * .6
    toc = mezcla((0, tambor(420, 180, .12, 40, .7)), (0, filtro(ruido(.04), 'bandpass', [1500, 4000]) * decae(.04, 80) * .4))
    vibra = np.sin(2 * np.pi * 180 * t_(.3)) * np.exp(-14 * t_(.3)) * (1 + .5 * np.sin(2 * np.pi * 28 * t_(.3))) * .25
    return mezcla((0, tono + aire), (d - .02, toc), (d, vibra))


def fallo_retro():
    """¡Bloop! dos notas que bajan (más de juego)"""
    a = cuadrada(barrido(nota(79), nota(76), .09), .09, .5) * np.exp(-8 * t_(.09))
    b = cuadrada(barrido(nota(74), nota(67), .16), .16, .5) * np.exp(-9 * t_(.16))
    return mezcla((0, cola(a, 10) * .5), (.09, cola(b, 30) * .5))


# ---------- Tu turno ----------

def turno_cuerno():
    """Cuerno de batalla: dos notas, la segunda más larga"""
    a = metales([57], .32, (300, 2400), .08, .004)
    b = metales([64], .9, (300, 2800), .12, .006)
    return sala(mezcla((0, a), (.3, b)), 1.6, .3, 4000)


def turno_tambor():
    """Tambor de guerra y nota de metales"""
    return sala(mezcla((0, tambor(130, 55, .5, 7)), (.18, tambor(110, 50, .5, 7) * .8),
                       (.36, metales([57, 64, 69], 1.0, (250, 3000), .1, .003) * .9)), 1.8, .28, 4000)


def turno_magia():
    """Destello mágico: campanitas que suben muy deprisa y brillo"""
    escala = (72, 74, 76, 79, 81, 84, 86, 88, 91)
    partes = [(i * .03, campana(nota(m), .8, 5) * (.5 + i * .05)) for i, m in enumerate(escala)]
    brillo = filtro(ruido(.8), 'highpass', 6500) * decae(.8, 4) * .06
    return sala(mezcla(*partes, (.05, brillo)), 1.5, .3, 7000)


# ---------- Presentación «VS» ----------

def presentacion_impacto():
    """Subida de tensión y GRAN impacto: subgrave, golpe, platos y acorde de metales"""
    d = 1.0
    sube_r = filtro_movil(ruido(d), np.geomspace(300, 9000, int(SR * d))) * np.linspace(0, 1, int(SR * d)) ** 2 * .7
    sube_t = np.sin(fase(barrido(110, 440, d))) * np.linspace(0, 1, int(SR * d)) ** 3 * .25
    sub = np.sin(fase(barrido(70, 28, 2.2))) * decae(2.2, 1.6)
    boom = np.tanh(3 * tambor(110, 40, 1.2, 3, 1)) * .8
    plato = filtro(ruido(1.8), 'highpass', 2500) * decae(1.8, 2.5) * .35
    braaam = metales([26, 38, 45, 50, 53], 2.4, (120, 1800), .35) * 1.1
    return sala(mezcla((0, sube_r + sube_t), (d, sub), (d, boom), (d, plato), (d, braaam)), 3.0, .32, 3500)


def presentacion_tambores():
    """Tambores de guerra que crecen, espada desenvainada y golpe final con metales"""
    golpes = [(i * .27, tambor(150 - i * 12, 50, .45, 6 - i * .6, .6) * (.45 + i * .15)) for i in range(4)]
    espada = silbido(.5, 3500, 9000, 7000, .25) * np.sin(np.linspace(0, np.pi, int(SR * .5))) * .5
    final = 1.2
    gran = np.tanh(2.5 * tambor(100, 34, 1.4, 2.6, 1))
    braaam = metales([26, 38, 45, 50, 57], 2.2, (150, 2200), .3) * 1.1
    plato = filtro(ruido(1.6), 'highpass', 3000) * decae(1.6, 2.8) * .3
    return sala(mezcla(*golpes, (.7, espada), (final, gran), (final, braaam), (final, plato)), 3.0, .3, 3500)


EFECTOS2 = {
    'derrotado-caida': derrotado_caida, 'derrotado-campana': derrotado_campana,
    'derrotado-espada': derrotado_espada, 'derrotado-epico': derrotado_epico,
    'fallo-tajo': fallo_tajo, 'fallo-esquiva': fallo_esquiva, 'fallo-flecha': fallo_flecha, 'fallo-retro': fallo_retro,
    'turno-cuerno': turno_cuerno, 'turno-tambor': turno_tambor, 'turno-magia': turno_magia,
    'presentacion-impacto': presentacion_impacto, 'presentacion-tambores': presentacion_tambores,
}


def recorta_silencio(x, umbral=0.002):
    """Quita la cola de la reverberación que ya no se oye"""
    idx = np.nonzero(np.abs(x) > umbral * np.max(np.abs(x)))[0]
    return x[:idx[-1] + int(SR * .05)] if len(idx) else x


if __name__ == '__main__':
    os.makedirs(SALIDA, exist_ok=True)
    total = 0
    for nombre, fn in EFECTOS2.items():
        x = normal(recorta_silencio(fn()))
        # Mismo volumen a oído para todos: los muy densos (onda cuadrada) se bajan
        rms = float(np.sqrt(np.mean(x ** 2)))
        if rms > .15:
            x *= .15 / rms
        dest = os.path.join(SALIDA, f'r2-{nombre}.mp3')
        guardar_mp3(x, dest)
        kb = os.path.getsize(dest) / 1024
        total += kb
        print(f'  r2-{nombre}.mp3  {len(x) / SR:.2f} s  {kb:.0f} KB', flush=True)
    print(f'Total: {total:.0f} KB')
