"""Página para escuchar las muestras de sonido (salida/escuchar.html), con el audio dentro: se abre sola, sin servidor.

Uso: python scripts/sonido/pagina.py   (después de sintetizar.py y melodias.py)
"""
import base64, html, os

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, 'salida')

SECCIONES = [
    ('Efectos del combate', 'Hechos con matemáticas (sin IA ni grabaciones), estilo retro de fantasía. Son tan cortos que apenas pesan.', [
        ('sfx-golpe', 'Golpe', 'Cuando alguien recibe daño'),
        ('sfx-critico', 'Crítico', 'Con un 20 natural: golpe fuerte, metal y brillo'),
        ('sfx-fallo', 'Fallo', 'El ataque no acierta: silbido'),
        ('sfx-cura', 'Curación', 'Campanitas que suben'),
        ('sfx-ensangrentado', 'Ensangrentado', 'Cuando un enemigo se queda a la mitad de vida'),
        ('sfx-derrotado', 'Derrotado', 'Cae a 0: tono que baja y golpe al suelo'),
        ('sfx-tu-turno', 'Tu turno', 'Dos campanadas'),
        ('sfx-presentacion', 'Presentación «VS»', 'Espada que se desenvaina, tambores y gran golpe'),
    ]),
    ('Melodías retro', 'También hechas con matemáticas, como las de las consolas de 8 bits. Melodías propias.', [
        ('sfx-victoria-retro', 'Victoria', 'Fanfarria corta'),
        ('sfx-nivel-retro', 'Subir de nivel', 'Arpegio que sube y destellos'),
        ('sfx-derrota-retro', 'Derrota', 'Melodía triste que baja'),
    ]),
    ('Melodías con IA (ACE-Step, en tu PC)', 'Generadas con la IA de música de Imagia: 10 s y recortadas. Dos versiones de cada una. '
     'Ojo: la IA hace canciones, así que a veces suenan a un trozo de algo más largo.', [
        ('ia-victoria-1', 'Victoria orquestal (1)', 'Metales y timbales'),
        ('ia-victoria-2', 'Victoria orquestal (2)', 'Metales y timbales'),
        ('ia-victoria-chiptune-1', 'Victoria 8 bits (1)', 'Empieza suave: lo fuerte llega al final'),
        ('ia-victoria-chiptune-2', 'Victoria 8 bits (2)', ''),
        ('ia-nivel-1', 'Subir de nivel (1)', 'Arpa, campanitas y coro'),
        ('ia-nivel-2', 'Subir de nivel (2)', 'Arpa, campanitas y coro'),
        ('ia-combate-1', 'Empieza el combate (1)', 'Tambores taiko y metales graves'),
        ('ia-combate-2', 'Empieza el combate (2)', 'Tambores taiko y metales graves'),
        ('ia-derrota-1', 'Derrota (1)', 'Violonchelo triste'),
        ('ia-derrota-2', 'Derrota (2)', 'Violonchelo triste'),
    ]),
]

# Segunda ronda (11 dic 2026): el usuario no quiso derrotado (6), fallo (3) ni tu turno (7) y quería la presentación (8)
# más épica. Se numera desde 22 para no confundirlo con la primera página.
SECCIONES2 = [
    ('Derrotado (en vez del 6)', 'Cuando alguien cae a 0 PG.', [
        ('r2-derrotado-caida', 'Cae con la armadura', 'Golpe sordo, chatarra que rebota y polvo'),
        ('r2-derrotado-campana', 'Toque de difunto', 'Campana grave con eco de catedral (larga, 4,5 s)'),
        ('r2-derrotado-espada', 'Se le cae el arma', 'Clang de metal que rebota y golpe del cuerpo'),
        ('r2-derrotado-epico', 'Caída dramática', 'Acorde grave de metales que se apaga y tambor'),
    ]),
    ('Fallo (en vez del 3)', 'El ataque no acierta.', [
        ('r2-fallo-tajo', 'Tajo al aire', 'Un espadazo rápido que corta el aire'),
        ('r2-fallo-esquiva', 'Esquiva', 'Dos silbidos: el golpe y el que se aparta'),
        ('r2-fallo-flecha', 'Flecha que se clava', 'Pasa silbando y se clava en la madera'),
        ('r2-fallo-retro', '«Bloop» de juego', 'Dos notas que bajan, más de videojuego'),
    ]),
    ('Tu turno (en vez del 7)', 'Suena en el móvil del jugador al que le toca.', [
        ('r2-turno-cuerno', 'Cuerno de batalla', 'Dos notas de cuerno con eco'),
        ('r2-turno-tambor', 'Tambor y metales', 'Dos golpes de tambor de guerra y un acorde'),
        ('r2-turno-magia', 'Destello mágico', 'Campanitas que suben muy deprisa'),
    ]),
    ('Presentación «VS», más épica (en vez del 8)', 'Al empezar los turnos, con la pantalla de los dos bandos.', [
        ('r2-presentacion-impacto', 'Gran impacto', 'Sube la tensión y ¡BOOM!: golpe grave, platos y metales'),
        ('r2-presentacion-tambores', 'Tambores de guerra', 'Cuatro tambores que crecen, espada y golpe final'),
        ('ia-presentacion-1', 'Tráiler con IA (1)', 'ACE-Step: orquesta, taikos y coro'),
        ('ia-presentacion-2', 'Tráiler con IA (2)', 'ACE-Step: orquesta, taikos y coro'),
    ]),
]

# Tercera ronda: solo le medio gustó el silbido de la flecha (28), sin clavarse (es un fallo).
SECCIONES3 = [
    ('Fallo: la flecha pasa de largo (sin clavarse)', 'Versiones del 28 solo con el silbido.', [
        ('r3-fallo-flecha-sola', 'El 28 sin el golpe', 'El mismo silbido, sin clavarse'),
        ('r3-fallo-flecha-pasa', 'Pasa al lado', 'El tono baja al pasar junto a la oreja'),
        ('r3-fallo-flecha-plumas', 'Con plumas', 'Más grave, se oye el aleteo de las plumas'),
        ('r3-fallo-flecha-rapida', 'Rápida y cerca', 'Más corta, casi te roza'),
        ('r3-fallo-dos-flechas', 'Dos flechas', 'Pasan dos seguidas'),
    ]),
]

# Cuarta ronda: sonidos grabados de Kenney (CC0), descargados de OpenGameArt (kenney.py).
SECCIONES4 = [
    ('Derrotado (grabado)', 'Grabaciones reales de cuero y metal, mezcladas con eco.', [
        ('r4-derrotado-cuero-metal', 'Cae con la armadura', 'Golpe de cuero contra el suelo y metal'),
        ('r4-derrotado-tajo-caida', 'Tajo y caída', 'Un tajo, el cuerpo cae y suena el metal'),
        ('r4-derrotado-chatarra', 'Se le cae todo', 'Metal que cae y rebota'),
    ]),
    ('Tu turno', 'Desenvainar un arma, o un toque de música corto.', [
        ('r4-turno-desenvaina-1', 'Desenvaina (1)', 'Grabación de un cuchillo saliendo de la funda'),
        ('r4-turno-desenvaina-2', 'Desenvaina (2)', ''),
        ('r4-turno-desenvaina-3', 'Desenvaina (3)', 'Más metálico'),
        ('jk-nes14', 'Toque de 8 bits', 'Sube, muy corto'),
        ('jk-hit14', 'Toque «HIT»', 'Sube, muy corto'),
        ('jk-pizza04', 'Toque de cuerdas', 'Pizzicato, sube'),
    ]),
    ('Fallo (otra idea)', 'Por si quieres compararlo con las flechas 37-41.', [
        ('r4-fallo-corte-1', 'Corte al aire (1)', 'Grabación de un cuchillo cortando'),
        ('r4-fallo-corte-2', 'Corte al aire (2)', ''),
    ]),
    ('Presentación «VS»', 'Voz de anunciador grabada (en inglés, como en los juegos de lucha) con espada y gran golpe.', [
        ('r4-presentacion-fight', '«Fight!»', 'Espada que sale, «¡Lucha!» y golpe'),
        ('r4-presentacion-prepare', '«Prepare yourself!»', '«¡Prepárate!» y golpe'),
        ('r4-presentacion-ready-fight', '«Ready?… Fight!»', '«¿Listos?», espada, «¡Lucha!» y golpe'),
        ('r4-presentacion-round1', '«Round 1… Fight!»', 'Como en las recreativas'),
    ]),
    ('Victoria o subir de nivel (melodías cortas que suben)', 'De Kenney: son toques de 0,5 a 1,5 s, más cortos que las del 9 al 21.', [
        ('jk-hit15', 'Estilo «HIT» (1)', ''),
        ('jk-hit11', 'Estilo «HIT» (2)', ''),
        ('jk-nes12', '8 bits', ''),
        ('jk-steel02', 'Tambor metálico', 'Steel drum, alegre'),
        ('jk-sax02', 'Saxofón', ''),
        ('jk-pizza02', 'Cuerdas pellizcadas', ''),
        ('r4-victoria-you-win', '«You win!»', 'Toque «HIT» y la voz del anunciador'),
    ]),
    ('Derrota (melodías cortas que bajan)', '', [
        ('jk-nes11', '8 bits', ''),
        ('jk-steel01', 'Tambor metálico', ''),
        ('jk-sax01', 'Saxofón', ''),
        ('jk-pizza01', 'Cuerdas pellizcadas', ''),
    ]),
]


# Quinta ronda: Stable Audio 3 en ComfyUI (efectos_ia.py). Realista, sin voces. Cada sonido con los dos modelos.
def _par(nombre, titulo, cuando):
    return [('sa-sfx-' + nombre, titulo + ' · modelo de efectos', cuando),
            ('sa-medium-' + nombre, titulo + ' · modelo Medium', cuando)]


SECCIONES5 = [
    ('Derrotado', 'Cada uno con los dos modelos: el de efectos (Small-SFX) y el grande (Medium).',
     _par('derrotado-armadura', 'Cae con armadura', 'Cota de malla y placas contra la piedra, golpe del cuerpo y la espada')
     + _par('derrotado-cae', 'Cuerpo que cae', 'Golpe sordo contra la tierra, cuero y tela')
     + _par('derrotado-cine', 'Caída de película', 'Golpe grave, metal a lo lejos y eco oscuro')),
    ('Tu turno', '',
     _par('turno-desenvaina', 'Desenvainar espada', 'Roce y timbre metálico')
     + _par('turno-campana', 'Campana', 'Una campanada grave en una sala de piedra')
     + _par('turno-tambor', 'Tambor de guerra', 'Un golpe de tambor y un brillo metálico')),
    ('Fallo', 'Para comparar con las flechas 37-41.',
     _par('fallo-espada', 'Espadazo al aire', 'Silbido de la espada, sin golpe')
     + _par('fallo-flecha', 'Flecha que pasa', 'Silba junto a la oreja y se aleja, sin clavarse')),
    ('Presentación «VS» (épica)', '',
     _par('presentacion-trailer', 'Tráiler', 'Sube la tensión y gran impacto con metales graves y taikos')
     + _par('presentacion-espadas', 'Espadas y estruendo', 'Espadas que salen y un gran estruendo en una caverna')
     + _par('presentacion-tambores', 'Tambores de guerra', 'Tres golpes que crecen y un impacto final')),
    ('Melodías de orquesta (solo modelo Medium)', 'Por si las del 9 al 21 no te convencen.', [
        ('sa-medium-victoria-1', 'Victoria (1)', 'Trompas, trompetas y timbales'),
        ('sa-medium-victoria-2', 'Victoria (2)', 'Trompas, trompetas y timbales'),
        ('sa-medium-nivel-1', 'Subir de nivel (1)', 'Arpa, celesta y cuerdas que suben'),
        ('sa-medium-nivel-2', 'Subir de nivel (2)', 'Arpa, celesta y cuerdas que suben'),
        ('sa-medium-derrota-1', 'Derrota (1)', 'Violonchelos y trompa que bajan'),
        ('sa-medium-derrota-2', 'Derrota (2)', 'Violonchelos y trompa que bajan'),
    ]),
]


# Sexta ronda: más derrotados como el 70, y victoria y subir de nivel nuevas (nivel más corto).
# 7.ª ronda: victorias con toque de videojuego («objetivo cumplido») y subir de nivel corto en el mismo estilo
SECCIONES7 = [
    ('Victoria · «misión cumplida»', 'Fanfarria corta de metales que sube a un acorde triunfal, con un destello encima.', [
        ('sa7-sfx-victoria-mision', 'modelo de efectos', ''),
        ('sa7-medium-victoria-mision-2', 'modelo Medium (1)', ''),
        ('sa7-medium-victoria-mision-3', 'modelo Medium (2)', ''),
        ('sa7-medium-victoria-mision-4', 'modelo Medium (3)', ''),
    ]),
    ('Victoria · «objetivo cumplido»', 'Arpa y campanitas que suben y acaban en un acorde cálido de metales.', [
        ('sa7-sfx-victoria-logro', 'modelo de efectos', ''),
        ('sa7-medium-victoria-logro-2', 'modelo Medium (1)', ''),
        ('sa7-medium-victoria-logro-3', 'modelo Medium (2)', ''),
        ('sa7-medium-victoria-logro-4', 'modelo Medium (3)', ''),
    ]),
    ('Victoria · trompetas y redoble', 'Trompetas sobre un redoble de caja y acorde final con platillo.', [
        ('sa7-sfx-victoria-trompetas', 'modelo de efectos', ''),
        ('sa7-medium-victoria-trompetas-2', 'modelo Medium (1)', ''),
        ('sa7-medium-victoria-trompetas-3', 'modelo Medium (2)', ''),
    ]),
    ('Victoria · campanas y cuerno', 'Campanas y un motivo corto de cuerno que acaba en un acorde brillante.', [
        ('sa7-sfx-victoria-campanas', 'modelo de efectos', ''),
        ('sa7-medium-victoria-campanas-2', 'modelo Medium (1)', ''),
        ('sa7-medium-victoria-campanas-3', 'modelo Medium (2)', ''),
    ]),
    ('Subir de nivel · «logro» (cortos)', 'Arpegio rápido de orquesta que sube y acaba en un destello. Por si te sirven también.', [
        ('sa7-sfx-nivel-logro-1', 'modelo de efectos (1)', ''),
        ('sa7-sfx-nivel-logro-2', 'modelo de efectos (2)', ''),
        ('sa7-medium-nivel-logro-3', 'modelo Medium (1)', ''),
        ('sa7-medium-nivel-logro-4', 'modelo Medium (2)', ''),
    ]),
]

SECCIONES6 = [
    ('Derrotado (parecidos al 70)', 'Todos con el modelo de efectos, como el 70.', [
        ('sa6-sfx-derrotado-tierra-1', 'Cae en tierra (1)', 'La misma descripción que el 70'),
        ('sa6-sfx-derrotado-tierra-2', 'Cae en tierra (2)', 'La misma descripción que el 70'),
        ('sa6-sfx-derrotado-tierra-3', 'Cae en tierra (3)', 'La misma descripción que el 70'),
        ('sa6-sfx-derrotado-piedra-1', 'Cae en piedra (1)', 'Golpe sordo contra suelo de piedra'),
        ('sa6-sfx-derrotado-piedra-2', 'Cae en piedra (2)', 'Golpe sordo contra suelo de piedra'),
        ('sa6-sfx-derrotado-cuero-1', 'Se desploma (1)', 'Primero las rodillas, luego el cuerpo y las hebillas'),
        ('sa6-sfx-derrotado-cuero-2', 'Se desploma (2)', 'Primero las rodillas, luego el cuerpo y las hebillas'),
    ]),
    ('Victoria (nuevas)', '', [
        ('sa6-sfx-victoria-cuerno', 'Cuerno de guerra · modelo de efectos', 'Una nota larga que resuena en un valle'),
        ('sa6-medium-victoria-cuerno', 'Cuerno de guerra · modelo Medium', 'Una nota larga que resuena en un valle'),
        ('sa6-medium-victoria-fanfarria-1', 'Fanfarria corta (1)', 'Tres notas de trompeta y acorde final'),
        ('sa6-medium-victoria-fanfarria-2', 'Fanfarria corta (2)', 'Tres notas de trompeta y acorde final'),
        ('sa6-medium-victoria-resolucion-1', 'Final de película (1)', 'Cuerdas y trompas que acaban en un acorde con timbal'),
        ('sa6-medium-victoria-resolucion-2', 'Final de película (2)', 'Cuerdas y trompas que acaban en un acorde con timbal'),
        ('sa6-sfx-victoria-envaina', 'Envainar · modelo de efectos', 'La espada vuelve a la funda, tambor y brillo'),
        ('sa6-medium-victoria-envaina', 'Envainar · modelo Medium', 'La espada vuelve a la funda, tambor y brillo'),
    ]),
    ('Subir de nivel (más cortas, 1-2 s)', '', [
        ('sa6-sfx-nivel-brillo', 'Brillo mágico · modelo de efectos', 'Un soplo que sube y acaba en un timbre de cristal'),
        ('sa6-medium-nivel-brillo', 'Brillo mágico · modelo Medium', 'Un soplo que sube y acaba en un timbre de cristal'),
        ('sa6-medium-nivel-arpa-1', 'Arpa (1)', 'Arpa que sube y una nota de celesta'),
        ('sa6-medium-nivel-arpa-2', 'Arpa (2)', 'Arpa que sube y una nota de celesta'),
        ('sa6-sfx-nivel-campanas', 'Campanitas · modelo de efectos', 'Tres campanitas que suben'),
        ('sa6-medium-nivel-campanas', 'Campanitas · modelo Medium', 'Tres campanitas que suben'),
        ('sa6-sfx-nivel-aura', 'Aura · modelo de efectos', 'Energía que crece hasta un tono brillante'),
        ('sa6-medium-nivel-aura', 'Aura · modelo Medium', 'Energía que crece hasta un tono brillante'),
    ]),
]


def main(secciones=SECCIONES, nombre='escuchar.html', inicio=1, titulo='Pruebas de sonido',
         intro='Escúchalas y dime por número cuáles te gustan (o si no te gusta ninguna de algún tipo).'):
    filas, n, total = [], inicio - 1, 0
    for titulo_s, nota, items in secciones:
        filas.append(f'<h2>{html.escape(titulo_s)}</h2><p class="nota">{html.escape(nota)}</p>')
        for archivo, etiqueta, cuando in items:
            p = os.path.join(SALIDA, archivo + '.mp3')
            if not os.path.exists(p):
                continue
            n += 1
            datos = open(p, 'rb').read()
            total += len(datos)
            b64 = base64.b64encode(datos).decode()
            filas.append(
                f'<div class="item"><span class="num">{n}</span><div class="txt"><b>{html.escape(etiqueta)}</b>'
                f'<small>{html.escape(cuando)}{" · " if cuando else ""}{len(datos) // 1024 or 1} KB</small></div>'
                f'<audio controls preload="none" src="data:audio/mpeg;base64,{b64}"></audio></div>')
    pagina = f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Di en Di · {html.escape(titulo)}</title>
<style>
body {{ margin: 0; background: #17110f; color: #eadfcb; font: 16px/1.45 system-ui, sans-serif; }}
main {{ max-width: 680px; margin: 0 auto; padding: 20px 14px 40px; }}
h1 {{ color: #e8b84a; font-size: 1.5rem; margin: 0 0 6px; }}
h2 {{ color: #e8b84a; font-size: 1.1rem; margin: 26px 0 2px; border-bottom: 1px solid #4a3a2c; padding-bottom: 4px; }}
.nota {{ color: #b3a48c; font-size: .9rem; margin: 4px 0 10px; }}
.item {{ display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 10px; margin: 8px 0; background: #241a16; border: 1px solid #4a3a2c; border-radius: 10px; }}
.num {{ flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: #e8b84a; color: #17110f; font-weight: 700; }}
.txt {{ flex: 1 1 200px; display: flex; flex-direction: column; }}
.txt small {{ color: #b3a48c; }}
audio {{ flex: 1 1 260px; height: 40px; }}
.pie {{ margin-top: 26px; color: #b3a48c; font-size: .9rem; }}
</style></head><body><main>
<h1>🎲 Di en Di · {html.escape(titulo)}</h1>
<p>{html.escape(intro)} <b>Ninguna está en la app todavía.</b></p>
{''.join(filas)}
<p class="pie">{n - inicio + 1} muestras · {total // 1024} KB en total. Si eliges un efecto de cada tipo y una melodía de cada,
la app pesaría unos 100-300 KB más (los retratos ya ocupan 9 MB). En la app se podría apagar el sonido y bajar el volumen.</p>
</main></body></html>'''
    dest = os.path.join(SALIDA, nombre)
    open(dest, 'w', encoding='utf-8').write(pagina)
    print(dest, n - inicio + 1, 'muestras', total // 1024, 'KB')


if __name__ == '__main__':
    import sys
    if '--ronda6' in sys.argv:
        main(SECCIONES6, 'escuchar6.html', 96, 'Pruebas de sonido (6.ª ronda)',
             'Más derrotados como el 70, y victoria y subir de nivel nuevas. Siguen la numeración (empiezan en 96).')
    elif '--ronda7' in sys.argv:
        main(SECCIONES7, 'escuchar7.html', 119, 'Pruebas de sonido (7.ª ronda)',
             'Victorias con un toque de videojuego, como al cumplir un objetivo (orquesta, sin voces). Siguen la numeración (empiezan en 119).')
    elif '--ronda5' in sys.argv:
        main(SECCIONES5, 'escuchar5.html', 68, 'Pruebas de sonido (5.ª ronda, IA realista)',
             'Hechos con Stable Audio 3 en tu PC: realistas y sin voces. Siguen la numeración (empiezan en 68).')
    elif '--ronda4' in sys.argv:
        main(SECCIONES4, 'escuchar4.html', 42, 'Pruebas de sonido (4.ª ronda, grabados)',
             'Sonidos grabados de verdad (Kenney, licencia CC0: gratis y sin tener que nombrarle). Siguen la numeración (empiezan en 42).')
    elif '--ronda3' in sys.argv:
        main(SECCIONES3, 'escuchar3.html', 37, 'Pruebas de sonido (3.ª ronda)',
             'La flecha del 28 sin clavarse. Siguen la numeración (empiezan en 37).')
    elif '--ronda2' in sys.argv:
        main(SECCIONES2, 'escuchar2.html', 22, 'Pruebas de sonido (2.ª ronda)',
             'Nuevas versiones de lo que no te convenció. Siguen la numeración de la primera página (empiezan en 22).')
    else:
        main()
