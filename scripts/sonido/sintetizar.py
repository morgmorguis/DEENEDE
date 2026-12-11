"""Efectos de sonido de Di en Di hechos con matemáticas (sin IA ni grabaciones): estilo retro de fantasía.

Uso (vale el Python de ComfyUI portable, que trae numpy, scipy y PyAV):
  python scripts/sonido/sintetizar.py        # escribe scripts/sonido/salida/sfx-*.mp3
Son pruebas para que el usuario las escuche: la app aún no los usa.
Melodías propias (arpegios sencillos), no copiadas de ningún juego.
"""
import os
import numpy as np
from scipy import signal

SR = 44100
AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, 'salida')
rng = np.random.default_rng(7)


def t_(dur):
    return np.arange(int(SR * dur)) / SR


def fase(freq):
    """Fase de una frecuencia que cambia con el tiempo (para barridos)"""
    return 2 * np.pi * np.cumsum(freq) / SR


def barrido(f0, f1, dur, curva='exp'):
    n = int(SR * dur)
    if curva == 'exp':
        return f0 * (f1 / f0) ** np.linspace(0, 1, n)
    return np.linspace(f0, f1, n)


def decae(dur, k):
    return np.exp(-k * t_(dur))


def ataque(x, ms=4):
    n = min(len(x), int(SR * ms / 1000))
    x = x.copy()
    x[:n] *= np.linspace(0, 1, n)
    return x


def cola(x, ms=30):
    n = min(len(x), int(SR * ms / 1000))
    x = x.copy()
    x[-n:] *= np.linspace(1, 0, n)
    return x


def ruido(dur):
    return rng.uniform(-1, 1, int(SR * dur))


def filtro(x, tipo, f, orden=2):
    sos = signal.butter(orden, f, btype=tipo, fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def cuadrada(freq, dur, ancho=0.5):
    ph = fase(np.full(int(SR * dur), freq) if np.isscalar(freq) else freq)
    x = signal.square(ph, ancho)
    return filtro(x, 'lowpass', 6000)  # menos áspera


def triangulo(freq, dur):
    ph = fase(np.full(int(SR * dur), freq) if np.isscalar(freq) else freq)
    return signal.sawtooth(ph, 0.5)


def campana(freq, dur, k=6.0):
    """Tono de campana: parciales que se apagan a distinto ritmo"""
    t = t_(dur)
    x = np.zeros_like(t)
    for mult, amp, kk in ((1, 1, 1), (2.01, .45, 1.6), (3.02, .22, 2.4), (4.17, .12, 3.5)):
        x += amp * np.sin(2 * np.pi * freq * mult * t) * np.exp(-k * kk * t)
    return ataque(x, 2)


def eco(x, ms=140, fb=0.35, veces=4):
    d = int(SR * ms / 1000)
    out = np.concatenate([x, np.zeros(d * veces)])
    for i in range(1, veces + 1):
        out[d * i:d * i + len(x)] += x * fb ** i
    return out


def mezcla(*partes):
    """partes: (inicio_en_segundos, señal)"""
    fin = max(int(SR * s) + len(x) for s, x in partes)
    out = np.zeros(fin)
    for s, x in partes:
        i = int(SR * s)
        out[i:i + len(x)] += x
    return out


def nota(n):
    """Nota MIDI → Hz"""
    return 440 * 2 ** ((n - 69) / 12)


def normal(x, pico=0.89):
    x = x - np.mean(x)
    return cola(x / (np.max(np.abs(x)) + 1e-9) * pico, 20)


# ---------- Efectos ----------

def golpe():
    thump = np.sin(fase(barrido(160, 50, .16))) * decae(.16, 22)
    chas = filtro(ruido(.09), 'lowpass', 2600) * decae(.09, 45)
    return mezcla((0, ataque(thump, 1)), (0, chas * .8))


def critico():
    thump = np.sin(fase(barrido(190, 42, .3))) * decae(.3, 12)
    chas = filtro(ruido(.16), 'bandpass', [600, 5000]) * decae(.16, 25)
    t = t_(.9)
    metal = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-k * t) for f, a, k in
                ((1180, .5, 5), (1873, .35, 6.5), (2651, .25, 8), (3390, .15, 10)))
    brillo = sum(campana(nota(m), .5, 7) * .22 for m in (84, 88, 91))
    return mezcla((0, ataque(thump, 1)), (0, chas), (0.01, metal * .55), (0.06, eco(brillo, 90, .3, 3)))


def fallo():
    dur = .38
    x = ruido(dur)
    # Silbido: el centro del filtro sube y baja (por tramos, con fundido)
    out = np.zeros_like(x)
    trozos = 24
    centros = np.concatenate([np.geomspace(350, 2200, trozos // 2), np.geomspace(2200, 700, trozos - trozos // 2)])
    n = len(x) // trozos
    for i, c in enumerate(centros):
        seg = filtro(x, 'bandpass', [c * .7, c * 1.4])[i * n:(i + 1) * n]
        out[i * n:i * n + len(seg)] = seg
    env = np.sin(np.linspace(0, np.pi, len(out))) ** 1.5
    return filtro(out * env, 'lowpass', 5000)


def cura():
    notas = (72, 76, 79, 84, 88)
    partes = [(i * .085, campana(nota(m), .7, 4.5) * (.9 - i * .08)) for i, m in enumerate(notas)]
    brillo = filtro(ruido(.6), 'highpass', 7000) * decae(.6, 6) * .05
    return eco(mezcla(*partes, (.1, brillo)), 120, .3, 3)


def ensangrentado():
    golpe_h = np.sin(fase(barrido(210, 70, .22))) * decae(.22, 14)
    chof = filtro(ruido(.18), 'lowpass', 900) * decae(.18, 18)
    gotas = mezcla(*[(.08 + i * .07, np.sin(fase(barrido(900 - i * 90, 300, .05))) * decae(.05, 60) * .25) for i in range(4)])
    return mezcla((0, ataque(golpe_h, 2)), (0, chof * .9), (0, gotas))


def derrotado():
    caida = triangulo(barrido(520, 90, .75), .75) * np.linspace(1, .25, int(SR * .75)) ** 1.2
    caida = filtro(caida, 'lowpass', 2500)
    golpe_f = np.sin(fase(barrido(110, 38, .4))) * decae(.4, 9)
    polvo = filtro(ruido(.35), 'lowpass', 700) * decae(.35, 10) * .5
    return mezcla((0, ataque(caida, 5) * .55), (.72, ataque(golpe_f, 2)), (.72, polvo))


def tu_turno():
    return eco(mezcla((0, campana(nota(79), .7, 4)), (.13, campana(nota(84), .9, 3.2) * 1.1)), 160, .25, 3)


def presentacion():
    boom = np.sin(fase(barrido(95, 36, 1.3))) * decae(1.3, 3.2)
    crash = filtro(ruido(1.0), 'highpass', 1500) * decae(1.0, 5) * .35
    espada = filtro(ruido(.42), 'bandpass', [3500, 9000]) * np.sin(np.linspace(0, np.pi, int(SR * .42))) * .55
    tam = mezcla(*[(i * .12, np.sin(fase(barrido(140, 60, .2))) * decae(.2, 18) * .7) for i in range(3)])
    return mezcla((0, espada), (.42, tam), (.78, ataque(boom, 2)), (.78, crash))


def fanfarria(notas, dur_nota, onda='cuadrada', final=1.2):
    """notas: lista de (midi, longitud en golpes); la última se alarga con vibrato"""
    partes, t = [], 0.0
    for i, (m, largo) in enumerate(notas):
        d = dur_nota * largo
        ultimo = i == len(notas) - 1
        if ultimo:
            d = final
        f = nota(m)
        if ultimo:
            f = f * (1 + .006 * np.sin(2 * np.pi * 5.5 * t_(d)))
        x = cuadrada(f, d, .25) if onda == 'cuadrada' else triangulo(f, d)
        env = np.minimum(1, t_(d) * 200) * (np.exp(-1.2 * t_(d)) if ultimo else np.exp(-3 * t_(d)))
        partes.append((t, cola(x * env, 25)))
        t += dur_nota * largo
    return mezcla(*partes)


def bajo(notas_t, dur):
    return mezcla(*[(s, cola(triangulo(nota(m), d) * np.exp(-2 * t_(d)), 30) * .6) for s, m, d in notas_t])


def victoria_retro():
    mel = fanfarria([(67, 1), (72, 1), (76, 1), (79, 2), (76, 1), (79, 1), (84, 4)], .11, final=1.3)
    b = bajo([(0, 48, .44), (.44, 55, .33), (.77, 48, 1.5)], 2)
    return mezcla((0, mel * .55), (0, b * .7))


def nivel_retro():
    arp = fanfarria([(m, 1) for m in (60, 64, 67, 72, 76, 79, 84, 88)], .055, final=.9)
    brillo = sum(campana(nota(m), 1.2, 2.5) * .2 for m in (84, 88, 91, 96))
    return mezcla((0, arp * .5), (.42, eco(brillo, 110, .3, 4)))


def derrota_retro():
    mel = fanfarria([(76, 2), (74, 2), (72, 2), (71, 2), (69, 4)], .16, onda='triangulo', final=1.6)
    b = bajo([(0, 45, .64), (.64, 41, .64), (1.28, 40, .64), (1.92, 33, 1.8)], 4)
    return mezcla((0, mel * .6), (0, b * .7))


EFECTOS = {
    'golpe': golpe, 'critico': critico, 'fallo': fallo, 'cura': cura, 'ensangrentado': ensangrentado,
    'derrotado': derrotado, 'tu-turno': tu_turno, 'presentacion': presentacion,
    'victoria-retro': victoria_retro, 'nivel-retro': nivel_retro, 'derrota-retro': derrota_retro,
}


def guardar_mp3(x, dest, kbps=64):
    import av
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with av.open(dest, 'w', format='mp3') as out:
        st = out.add_stream('libmp3lame', rate=SR, layout='mono')
        st.bit_rate = kbps * 1000
        frame_len = 1152
        for i in range(0, len(pcm), frame_len):
            fr = av.AudioFrame.from_ndarray(pcm[None, i:i + frame_len], format='s16', layout='mono')
            fr.sample_rate = SR
            for p in st.encode(fr):
                out.mux(p)
        for p in st.encode(None):
            out.mux(p)


if __name__ == '__main__':
    os.makedirs(SALIDA, exist_ok=True)
    total = 0
    for nombre, fn in EFECTOS.items():
        x = normal(fn())
        dest = os.path.join(SALIDA, f'sfx-{nombre}.mp3')
        guardar_mp3(x, dest)
        kb = os.path.getsize(dest) / 1024
        total += kb
        print(f'  sfx-{nombre}.mp3  {len(x) / SR:.2f} s  {kb:.0f} KB')
    print(f'Total: {total:.0f} KB')
