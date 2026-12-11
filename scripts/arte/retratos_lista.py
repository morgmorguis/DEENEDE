"""Lista de retratos de enemigos (razas × papeles × género y criaturas) con sus prompts. La usa scripts/arte/retratos.py.

Ids: <raza>-<papel>-<h|m><n> para razas con papel (p. ej. humano-mago-m2) y <grupo>-<criatura>-<n> para lo demás
(goblin-arquero-1, nomuerto-zombi-1). Cada entrada es (prompt, tipo de cuerpo para la herida: carne, hueso,
espectral, piedra o cieno).
"""
import hashlib
import os

ESTILO = ('looking at the viewer, the whole head and the shoulders visible, face in the center of the frame, '
          'gloomy candlelight, deep shadows, muted desaturated palette, grim and moody atmosphere, '
          'painterly brushstrokes, oil painting, dark gothic fantasy art')


def semilla(rid):
    return int(hashlib.md5(rid.encode()).hexdigest()[:8], 16)


def prompt(desc):
    return f'dark fantasy painting, head-and-shoulders portrait of {desc}, {ESTILO}'


# Papel → uniforme (igual en todas las razas, para que un grupo del mismo papel parezca de la misma banda)
PAPELES = {
    'guerrero': ('mercenary soldier', 'wearing a dented steel breastplate over chainmail and a plain gray tabard, a '
                 'longsword'),
    'caballero': ('knight', 'bareheaded, wearing polished full plate armor with a dark blue surcoat bearing a golden '
                  'sun emblem'),
    'barbaro': ('barbarian raider', 'bare muscular shoulders, a wolf fur pelt, tribal tattoos, a greataxe'),
    'bandido': ('bandit', 'wearing worn brown leather armor and a dark hooded cloak with the hood up, a short sword'),
    'explorador': ('ranger', 'wearing a green-brown hooded cloak and leather armor, a longbow and a quiver on the back'),
    'mago': ('wizard', 'wearing deep blue robes with silver embroidery, a wooden staff, a faint arcane glow in the hand'),
    'sectario': ('cultist', 'wearing blood-red hooded robes with a black sigil, the hood up, a ritual dagger'),
    'sacerdote': ('priest', 'wearing white and gold vestments, a holy symbol pendant on the chest, a mace'),
    'druida': ('druid', 'wearing layered green and brown robes with leaves and antler ornaments, a gnarled wooden staff'),
    'bardo': ('bard', 'wearing a fine burgundy doublet with a lace collar, a lute strapped on the back'),
}

# Rasgos comunes. Sin personas negras (lo pidió el usuario el 10 dic 2026).
EDAD = {'h': ['a young man in his early twenties', 'a man in his thirties', 'a weathered middle-aged man',
              'a grizzled old man'],
        'm': ['a young woman in her early twenties', 'a woman in her thirties', 'a hard-faced middle-aged woman',
              'a stern old woman']}
PIEL_HUMANA = ['very pale skin', 'fair skin', 'ruddy weathered skin', 'sun-tanned skin', 'olive skin',
               'fair freckled skin', 'pale skin and east asian features']
PELO = {'h': ['short black hair', 'a shaved head', 'long gray hair', 'red hair tied back', 'cropped blond hair',
              'shoulder-length brown hair', 'bald with a stubbly scalp', 'messy auburn hair', 'salt-and-pepper hair',
              'long white hair', 'dark wavy hair', 'a black topknot'],
        'm': ['a long auburn braid', 'short gray hair', 'straight black hair', 'blonde braids', 'curly dark hair',
              'silver hair in a tight bun', 'wild red hair', 'a brown ponytail', 'shaved sides and a dark crest',
              'long white hair', 'chestnut wavy hair', 'a black bob haircut']}
BARBA = ['a thick beard', 'a braided beard', 'stubble', 'a clean-shaven face', 'a thin mustache', 'a goatee',
         'a short trimmed beard', 'a long forked beard']
SENA = ['a thin scar across the cheek', 'a scar over one eyebrow', 'a crooked broken nose', 'a gold earring',
        'a small tattoo on the neck', 'a pockmarked face', 'an old burn scar on the jaw', 'sharp cheekbones',
        'deep-set cold eyes', 'a notched ear', 'heavy brows', 'a stern thin mouth']

# Por raza y papel: 6 hombres y 1 mujer (≈85 % hombres, lo pidió el usuario el 10 dic 2026). Las mujeres m2 y m3 que ya
# estaban hechas se quedan en la colección (también lo dijo él).
POR_GENERO = {'h': 6, 'm': 1}
_BASE = os.path.join(os.path.dirname(__file__), 'salida', 'retratos', 'base')

# Razas con papel. papeles=None: los 10. pelo/barba: listas propias (None en barba = sin barba; pelo [] = sin pelo).
RAZAS = {
    'humano': {'en': 'human', 'extra': '', 'piel': PIEL_HUMANA},
    'elfo': {'en': 'elf', 'extra': 'long pointed elven ears, fine ageless features',
             'piel': ['very pale skin', 'fair skin', 'fair freckled skin', 'pale golden skin', 'olive skin',
                      'pale skin with silver freckles'],
             'barba': ['a clean-shaven face']},
    'enano': {'en': 'dwarf', 'extra': 'a stout broad-shouldered dwarf with a broad face and a big nose',
              'piel': ['fair skin', 'ruddy weathered skin', 'sun-tanned skin', 'pale skin', 'fair freckled skin',
                       'ashen gray skin'],
              'barba': ['a long braided red beard', 'a huge bushy gray beard', 'a black forked beard with iron rings',
                        'a short thick blond beard', 'a brown beard braided with gold beads',
                        'a white beard tucked into the belt', 'a ginger beard in two thick braids',
                        'a salt-and-pepper square beard', 'a dark beard with a shaved upper lip']},
    'orco': {'en': 'orc', 'extra': 'protruding lower tusks, a heavy brow, pointed ears',
             'piel': ['gray-green skin', 'dark green skin', 'pale gray skin', 'olive-green skin', 'ash-gray skin'],
             'pelo': {'h': ['a black mohawk', 'long black braids', 'a shaved head', 'a dark topknot', 'wild black hair',
                            'a gray mane'],
                      'm': ['a black mohawk', 'long black braids', 'shaved sides and a dark crest', 'a dark topknot',
                            'wild black hair', 'gray braids']},
             'barba': ['a clean-shaven face', 'a short black beard', 'stubble']},
    'tiefling': {'en': 'tiefling', 'extra': 'curved horns on the head, solid glowing eyes',
                 'piel': ['crimson red skin', 'deep purple skin', 'pale lavender skin', 'ashen gray skin', 'fair skin',
                          'dusky rose skin'],
                 'barba': ['a clean-shaven face', 'a thin mustache', 'a goatee', 'stubble']},
    'draconido': {'en': 'dragonborn', 'extra': 'a humanoid dragon: the whole head is a reptilian dragon head with a long snout, scales '
                                    'and fangs, scaly skin, no hair',
                  # rasgos de dragón: con los de cara humana («cejas», «mandíbula») salían personas (tanda 6)
                  'sena': ['a scarred snout', 'a chipped fang', 'a torn neck frill', 'glowing amber eyes',
                           'a broken horn tip', 'a gold ring through the nostril', 'a ridge of spikes along the jaw',
                           'slit-pupil golden eyes'],  # con «not a helmet» salían MÁS cascos: eso va en el negativo
                  'piel': ['red scales', 'blue scales', 'green scales', 'bronze scales', 'gold scales', 'silver scales',
                           'white scales', 'copper scales', 'brass scales', 'black scales'],
                  'pelo': {'h': ['swept-back horns', 'short spiky horns', 'a crest of spines', 'curved ram-like horns'],
                           'm': ['swept-back horns', 'short spiky horns', 'a crest of spines', 'curved ram-like horns']},
                  'barba': None,
                  'edad': {'h': ['a young male', 'an adult male', 'a battle-scarred male', 'an old male'],
                           'm': ['a young she-dragon', 'an adult she-dragon', 'a battle-scarred she-dragon',
                                 'an old she-dragon']}},  # «young female» salía mujer humana
    'drow': {'en': 'drow dark elf', 'extra': 'long pointed elven ears, red or violet eyes',
             'piel': ['ash-gray skin', 'dark slate-gray skin', 'pale lavender-gray skin'],
             'pelo': {'h': ['long white hair', 'white hair in a high ponytail', 'short silver hair', 'long silver braids'],
                      'm': ['long white hair', 'white braids', 'a silver crest', 'long silver hair with a jeweled circlet']},
             'barba': ['a clean-shaven face'],
             'papeles': ['guerrero', 'bandido', 'explorador', 'mago', 'sacerdote']},
    'mediano': {'en': 'halfling', 'extra': 'a small halfling with a round youthful face', 'piel': PIEL_HUMANA,
                'pelo': {'h': ['curly brown hair', 'curly red hair', 'tousled blond hair', 'curly black hair',
                               'gray curls'],
                         'm': ['curly brown hair', 'curly red hair', 'tousled blond hair', 'curly black hair',
                               'gray curls in a bun']},
                'barba': ['a clean-shaven face', 'long sideburns', 'stubble'],
                'papeles': ['bandido', 'explorador', 'mago', 'sacerdote', 'bardo']},
    'gnomo': {'en': 'gnome', 'extra': 'a small gnome with a big nose and bright eyes', 'piel': PIEL_HUMANA,
              'pelo': {'h': ['wild white hair', 'spiky orange hair', 'a bald head with white tufts', 'messy brown hair'],
                       'm': ['wild white hair', 'spiky orange hair', 'two messy brown buns', 'a frizzy blonde mane']},
              'barba': ['a pointy beard', 'a bushy white beard', 'a clean-shaven face', 'a curled mustache'],
              'papeles': ['bandido', 'mago', 'sacerdote', 'bardo', 'druida']},
}
_usados = {}


def rasgo(raza, papel, genero, n):
    """Combinación de rasgos estable (sale del id) y distinta de las demás de la misma raza y género"""
    cfg = RAZAS[raza]
    usados = _usados.setdefault((raza, genero), {})
    rid = f'{raza}-{papel}-{genero}{n}'
    if rid in usados:
        return usados[rid]
    piel = cfg['piel']
    pelo = cfg.get('pelo', PELO)[genero]
    barba = cfg.get('barba', BARBA)
    h = semilla(rid)
    for _ in range(200):
        partes = [cfg.get('edad', EDAD)[genero][h % 4], 'with ' + piel[(h >> 3) % len(piel)], pelo[(h >> 7) % len(pelo)]]
        if genero == 'h' and barba:
            partes.append(barba[(h >> 11) % len(barba)])
        sena = cfg.get('sena', SENA)
        partes.append(sena[(h >> 15) % len(sena)])
        clave = tuple(partes[:3])  # edad + piel + pelo: lo que más distingue una cara
        if clave not in {tuple(v[:3]) for v in usados.values()}:
            break
        h = semilla(str(h))
    usados[rid] = partes
    return partes


def persona(raza, papel, genero, n):
    rid = f'{raza}-{papel}-{genero}{n}'
    cfg = RAZAS[raza]
    p = rasgo(raza, papel, genero, n)
    nombre, uniforme = PAPELES[papel]
    extra = f' ({cfg["extra"]})' if cfg['extra'] else ''  # junto a la raza, para que no salga una persona humana
    if genero == 'm' and raza == 'draconido':  # «cara femenina» le ponía cara humana
        desc = f'a female {cfg["en"]} {nombre}{extra}, {p[0]} {", ".join(p[1:])}, {uniforme}'
    elif genero == 'm' and raza != 'humano':  # tanda 3: las enanas y la orca salían con cara de hombre (y barba)
        mujer = 'beardless, ' if raza == 'enano' else ''
        desc = (f'a female {cfg["en"]} {nombre}{extra}, clearly a woman with a feminine face, {mujer}{p[0]} '
                f'{", ".join(p[1:])}, {uniforme}')
    else:
        desc = f'a {cfg["en"]} {nombre}{extra}, {p[0]} {", ".join(p[1:])}, {uniforme}'
    return rid, (prompt(desc), 'escamas' if raza == 'draconido' else 'carne')


# Humanoides «monstruo» y criaturas: grupo → {criatura: (tipo de cuerpo, [descripción de cada retrato])}
CRIATURAS = {
    'goblin': {
        'guerrero': ('carne', ['a snarling goblin warrior, a small green-skinned creature with long pointed ears, yellow '
                               'eyes and sharp crooked teeth, ragged leather armor, a rusty scimitar',
                               'a female goblin warrior with olive-green skin, long pointed ears, a scarred lip, a dented '
                               'iron cap and a crude spear',
            'a scrawny goblin warrior with pale green skin, one torn ear, a gap-toothed grin, a leather skullcap and a jagged short sword',
            'a fat goblin warrior with dark olive skin, a squashed nose, beady red eyes, a rusty chain shirt and a spiked club']),
        'arquero': ('carne', ['a sneaky goblin archer with yellow-green skin, huge pointed ears, a hood of patched hide '
                              'and a shortbow']),
        'jefe': ('carne', ['a goblin boss with dark green skin, a crown of bones, a heavy fur mantle and a notched '
                           'cleaver, cruel grin',
            'a goblin boss with gray-green skin, a scarred face, a stolen dented knight helmet too big for his head and a heavy fur collar']),
        'chaman': ('carne', ['an old goblin shaman with wrinkled gray-green skin, feathers and bones in a ragged hood, '
                             'a glowing fetish staff']),
        'asesino': ('carne', ['a goblin cutthroat with mottled green skin, black face paint, a black rag hood and two '
                              'curved knives']),
    },
    'hobgoblin': {
        'soldado': ('carne', ['a disciplined hobgoblin soldier with red-orange skin, a flat nose, black topknot and '
                              'lacquered plate armor',
                              'a female hobgoblin soldier with orange skin, a black braid and a crested iron helmet',
            'a veteran hobgoblin soldier with dark orange skin, a scarred jaw, a black topknot and dark lacquered armor',
            'a young hobgoblin soldier with bright red-orange skin, a stern face, an iron half-helm and a spear']),
        'capitan': ('carne', ['a hobgoblin captain with dark red skin, gray topknot, ornate lacquered armor with a war '
                              'banner on the back']),
        'arquero': ('carne', ['a hobgoblin archer with rust-colored skin, a scarred face and a lacquered leather '
                              'cuirass, a longbow']),
        'mago': ('carne', ['a hobgoblin war mage with orange skin, ritual scars, black and red robes over armor, '
                           'crackling arcane sparks']),
    },
    'osgo': {
        'guerrero': ('carne', ['a hulking bugbear warrior, a hairy goblinoid with a bear-like snout, yellow-brown fur '
                               'and a morningstar',
                               'a female bugbear with reddish-brown fur, a long snout and a leather harness, a heavy club',
            'a bugbear warrior, a tall hairy goblin-like humanoid with a goblin face, long pointed ears, a squashed nose, coarse dark brown hair on the face, a broken fang, small mean eyes and a spiked mace',
            'a bugbear brute, a tall hairy goblin-like humanoid with a goblin face, long pointed ears, a flat nose, ginger shaggy hair and sideburns, a torn ear, a crude iron collar and a heavy axe']),
        'emboscador': ('carne', ['a stealthy bugbear ambusher with dark brown fur, a hide hood and a javelin']),
        'jefe': ('carne', ['a bugbear chief with grizzled fur, a necklace of teeth and a spiked iron helmet']),
        'viejo': ('carne', ['an old one-eyed bugbear with gray fur, a scarred snout and a heavy fur cloak']),
    },
    'kobold': {
        'guerrero': ('carne', ['a kobold warrior, a small reptilian dog-like creature with rust-red scales, small horns '
                               'and a spear',
                               'a female kobold with orange scales, a leather harness and a crude dagger',
            'a kobold warrior, a small reptilian dog-like creature with green scales, a scarred snout, a bone helmet and a short spear',
            'a kobold skirmisher, a small scaly reptilian humanoid with a lizard snout, yellow-orange scales, two small horns, a torn head frill, war paint and a pick']),
        'hondero': ('carne', ['a kobold slinger with brown scales, goggles of bone and a sling']),
        'chaman': ('carne', ['a kobold dragon shaman with blue scales, a dragon-skull headdress and a glowing staff']),
        'jefe': ('carne', ['a kobold chieftain with dark red scales, a dented crown and a cloak of dragon scales']),
        'viejo': ('carne', ['an old kobold with faded gray scales, cloudy eyes and many trinkets on a cord']),
    },
    'gnoll': {
        'guerrero': ('carne', ['a gnoll warrior, a hyena-headed humanoid with spotted fur, bared fangs, crude hide armor '
                               'and a flail',
                               'a female gnoll with tawny spotted fur, a bone necklace and a spear',
            'a gnoll warrior, a hyena-headed humanoid with dark brown spotted fur, a torn ear, a bloody muzzle and a battleaxe',
            'a gnoll raider, a hyena-headed humanoid with sandy fur and black spots, a spiked collar and a glaive']),
        'arquero': ('carne', ['a gnoll hunter with dark spotted fur, a longbow and a trophy of bones']),
        'lider': ('carne', ['a gnoll pack lord with a scarred hyena face, a mane of black fur and a cloak of skins']),
        'chaman': ('carne', ['a gnoll shaman with gray spotted fur, red ritual paint and a staff of skulls']),
    },
    'lagarto': {
        'guerrero': ('carne', ['a lizardfolk warrior, a reptilian humanoid with green scales, a crocodilian snout and a '
                               'bone-studded shield',
                               'a female lizardfolk hunter with olive and yellow scales and a spear',
            'a lizardfolk warrior, a reptilian humanoid with brown and black scales, a crocodilian snout with a scar, a bone headdress and a club',
            'a lizardfolk scout, a reptilian humanoid with teal scales, a crocodilian snout, yellow eyes, a necklace of teeth and javelins',
            'a big lizardfolk warrior, a reptilian humanoid with dark green scales, a crocodilian snout, a ridge of broken spikes and a wooden shield']),
        'chaman': ('carne', ['a lizardfolk shaman with dark green scales, feathers and painted skull charms']),
        'rey': ('carne', ['a lizardfolk king with dark gray scales, a crown of teeth and a trident']),
    },
    'sahuagin': {
        'guerrero': ('carne', ['a sahuagin warrior, a fish-like humanoid with blue-green scales, fins and a mouth of '
                               'needle teeth, a trident',
                               'a sahuagin hunter with dark green scales, spined fins and a coral spear',
            'a sahuagin warrior, a fish-like humanoid with a fish face, deep blue scales, a huge mouth full of needle teeth, black round eyes and a bone harness',
            'a sahuagin raider, a shark-like humanoid with a shark face, gray-green scales, a tall spiny head fin and a net',
            'a scarred sahuagin warrior, a fish-like humanoid with a fish face, teal scales, torn fins, pale dead eyes and a barbed spear']),
        'sacerdotisa': ('carne', ['a female sahuagin priestess, a fish-like humanoid with pale green scales, a fish face with '
                                  'big round eyes, fins on the head and a wide mouth of needle teeth, a shark-tooth '
                                  'headdress and a glowing pearl']),
        'baron': ('carne', ['a huge sahuagin baron with dark blue scales, four arms and a crown of coral']),
    },
    'licantropo': {
        'lobo': ('carne', ['a werewolf, half man half wolf, gray fur, a snarling wolf head with yellow eyes, torn clothes',
                           'a female werewolf with black fur, a wolf snout and remains of a peasant dress',
            'a werewolf with brown fur, a long wolf snout with bloody fangs, glowing amber eyes and the torn remains of a hunter coat']),
        'rata': ('carne', ['a wererat, a hunched rat-headed humanoid with brown fur, red eyes and a dagger',
                           'a female wererat with gray fur, a long snout and a ragged cloak',
            'a wererat thief with black fur, a pointed rat snout, long whiskers, yellow teeth and a hooded cloak']),
        'jabali': ('carne', ['a wereboar, a boar-headed brute with bristly black hair and big tusks']),
        'tigre': ('carne', ['a weretiger, a tiger-headed humanoid with orange striped fur and silk clothes']),
    },
    'nomuerto': {
        'esqueleto': ('hueso', ['an undead skeleton warrior, a yellowed skull with glowing blue eye sockets, a rusted '
                                'ancient helmet, torn chainmail',
                                'an undead skeleton archer, a cracked brown skull with green glowing eye sockets, a '
                                'tattered hood and a bow',
            'an undead skeleton soldier, a white skull with red glowing eye sockets, a broken jaw, a dented round helmet and a rusty shield',
            'an undead skeleton, a grimy cracked skull with missing teeth, faint pale light in the eye sockets, rags and a rusty spear',
            'an undead skeleton knight, a dark old skull with violet glowing eye sockets, a crowned helmet with a broken visor, rusted plate armor']),
        'zombi': ('carne', ['a rotting zombie with gray-green decayed skin, milky eyes, an open jaw and torn clothes',
                            'a bloated zombie peasant woman with pale blue-gray rotten skin and tangled hair',
            'a zombie farmer with rotten pale gray skin, a missing ear, empty white eyes, a torn straw hat and a ragged shirt',
            'a zombie soldier with decayed green skin, teeth showing through a torn cheek, a broken helmet and rusty chainmail',
            'a drowned zombie with swollen blue-gray skin, seaweed in the hair and dripping water']),
        'necrofago': ('carne', ['a ghoul with gaunt gray skin stretched over bones, long pointed tongue, sharp teeth and '
                                'glowing eyes',
                                'a ghast, a putrid ghoul with green-gray skin, long claws and a hungry grin',
            'a ghoul with mottled blue-gray skin, a bald head, a lipless mouth of sharp teeth and hungry yellow eyes',
            'a ghoul with ash-gray skin, pointed ears, sunken cheeks, red eyes and blood around the mouth']),
        'tumulario': ('carne', ['a wight, an undead warrior with withered gray skin, burning blue eyes, ancient bronze '
                                'armor and a crown',
            'a wight, an undead barbarian lord with dried gray skin over the skull, cold blue glowing eyes, rusted iron armor and a fur cloak']),
        'vampiro': ('carne', ['a vampire lord with deathly pale skin, red eyes, fangs, slicked black hair and a '
                              'high-collared black cloak',
                              'a female vampire with deathly pale skin, red eyes, fangs and a dark velvet gown',
                              'a vampire spawn with gray-pale skin, sunken red eyes, fangs and ragged clothes',
            'a vampire spawn, a gaunt young man with ashen skin, red eyes, long fangs, blood on the chin and a torn noble shirt']),
        'momia': ('carne', ['a mummy wrapped in rotting linen bandages, glowing eyes in a dried brown face, a gold '
                            'collar']),
        'liche': ('hueso', ['a lich, a skeletal undead sorcerer with glowing violet eyes, a jeweled crown and dark '
                            'ornate robes']),
        'espectro': ('espectral', ['a wraith, a translucent ghostly hooded figure made of pale blue mist with a gaunt '
                                   'skeletal face and burning white eyes',
            'a specter, the pale translucent ghost of a tormented man with hollow glowing eyes, a gaping mouth and wisps of mist']),
        'fantasma': ('espectral', ['a translucent pale green ghost of a sorrowful knight with a flowing ethereal beard',
                                   'a banshee, the translucent ghost of an elf woman with wild floating hair and a '
                                   'screaming mouth']),
        'sombra': ('espectral', ['a shadow creature, a humanoid silhouette of living darkness with faint white eyes',
            'a shadow, a tall thin figure of black smoke with a faint skull-like face and two pale eyes',
            'a shadow, a hunched silhouette of pure darkness with long thin fingers and glowing gray eyes']),
    },
    'bestia': {
        'lobo': ('carne', ['a snarling gray wolf, head and shoulders', 'a huge dire wolf with black fur and yellow eyes',
                           'a worg, a monstrous evil wolf with dark fur and red eyes',
            'a gray and white wolf with pale blue eyes and bared teeth, snow on the fur',
            'a black wolf with a scarred muzzle and amber eyes, snarling']),
        'oso': ('carne', ['a roaring brown bear, head and shoulders', 'a black bear with a scarred muzzle']),
        'arana': ('carne', ['a giant spider with black hairy body, many glowing eyes and dripping fangs',
            'a giant hunting spider seen from the front, a hairy brown striped spider head with eight shining black eyes, big fangs and hairy legs around it',
            'a giant cave spider seen from the front, a pale gray chitinous spider head with clusters of small red eyes, curved fangs dripping venom and spindly legs',
            'a phase spider, a giant blue-black spider with glowing violet eyes, its body half fading into mist']),
        'rata': ('carne', ['a giant rat with matted gray fur, red eyes and long yellow teeth',
            'a giant rat with brown fur, a scarred nose, long whiskers and yellow teeth',
            'a diseased giant rat with patchy black fur, open sores and red eyes',
            'a swarm of rats, many rats climbing over each other, one big rat in front with red eyes']),
        'estirge': ('carne', [
            'a stirge, a small bat-like flying monster with a long needle-like proboscis instead of a mouth, rust-red fur and four insect legs',
            'a stirge, a mosquito-like bat creature with leathery wings, small black eyes and a long blood-red proboscis',
            'a bloated stirge full of blood, a bat-like creature with a long thin proboscis and mottled brown fur']),
        'murcielago': ('carne', ['a giant bat with leathery wings, big ears and bared fangs',
            'a giant vampire bat, a wild bat face with a wrinkled leaf-shaped nose, huge pointed ears, small black eyes, sharp fangs and wide leathery wings']),
        'cocodrilo': ('carne', ['a huge crocodile head rising from dark water, rows of teeth',
            'a crocodile with dark green scales and an open toothy mouth among swamp reeds']),
        'jabali': ('carne', ['a giant boar with bristly black fur and huge curved tusks']),
    },
    'gigante': {
        'ogro': ('carne', ['a brutish ogre with warty gray-brown skin, a huge underbite, crude hides and a tree-trunk club',
            'an ogre with greasy pale yellow skin, a bald lumpy head, small piggy eyes, a broken tooth and a fur vest',
            'an ogre with dark red-brown skin, a wild black beard, a big flat nose and a necklace of skulls']),
        'trol': ('carne', ['a troll with rubbery green skin, a long nose, wild black hair, long clawed fingers',
            'a troll with gray-green warty skin, a long hooked nose, stringy black hair and a mouth of tusks']),
        'ettin': ('carne', ['an ettin, a two-headed giant with ugly brutish faces, both heads visible, crude armor']),
        'colinas': ('carne', ['a hill giant with ruddy skin, a dull brutish face and animal hides']),
        'piedra': ('carne', ['a stone giant with gray stone-like skin, a bald head and calm stern face']),
        'escarcha': ('carne', ['a frost giant with pale blue skin, a white braided beard and icy armor']),
        'fuego': ('carne', ['a fire giant with coal-black skin, a fiery orange beard and dark iron armor']),
        'nubes': ('carne', ['a cloud giant with pale skin, silver hair and noble robes, clouds behind']),
    },
    'infernal': {
        'diablillo': ('carne', ['an imp, a tiny red devil with bat wings, small horns and a mischievous grin',
            'an imp, a tiny devil with dark crimson skin, small bat wings, yellow eyes and a sly grin']),
        'quasit': ('carne', ['a quasit, a small green demon with warty skin, horns and long claws',
            'a quasit, a tiny demon with blue-gray skin, bulging eyes, small horns and a barbed tail']),
        'dretch': ('carne', ['a dretch, a squat pale demon with a pot belly, a drooling mouth and small horns',
            'a dretch, a small ugly demon with rubbery gray skin, a flabby body, a gaping drooling mouth and tiny eyes',
            'a dretch, a hunched pinkish demon with a bloated belly, stubby horns and a wide toothy mouth']),
        'sabueso': ('carne', ['a hell hound, a black dog with glowing red eyes and fire in its jaws',
            'a hell hound with red-black fur, bony horns, burning yellow eyes and smoke from its mouth',
            'a hell hound, a huge black mastiff with cracked skin glowing like embers and fire dripping from its jaws']),
        'diablo': ('carne', ['a barbed devil with red spiky skin covered in barbs and burning eyes',
                             'a horned devil with dark red skin, great curved horns and a cruel face']),
        'demonio': ('carne', ['a vrock, a vulture-headed demon with gray feathers and a long neck',
                              'a balor, a huge fire demon with dark red skin, great horns and flames around the head']),
    },
    'dragon': {
        'rojo': ('carne', ['a young red dragon head and neck, crimson scales, swept-back horns, smoke from the nostrils']),
        'azul': ('carne', ['a young blue dragon head and neck, blue scales, a single great horn on the snout, lightning']),
        'verde': ('carne', ['a young green dragon head and neck, emerald scales, a frilled crest, poison mist']),
        'negro': ('carne', ['a young black dragon head and neck, black scales, forward curving horns, acid dripping']),
        'blanco': ('carne', ['a young white dragon head and neck, white scales, a spiny crest, frost breath']),
        'oro': ('carne', ['a gold dragon head and neck, gleaming gold scales, whisker-like tendrils, wise eyes']),
        'plata': ('carne', ['a silver dragon head and neck, silver scales, a smooth frilled crest, calm gaze']),
        'bronce': ('carne', ['a bronze dragon head and neck, bronze scales, a ridged frill, sea spray']),
        'guiverno': ('carne', ['a wyvern head and neck, brown-green scales, a long toothy snout and leathery wings']),
        'pseudodragon': ('carne', ['a pseudodragon, a tiny red-brown dragon with a reptile head, scales, small horns, '
                                     'leathery bat wings and big curious golden eyes']),
    },
    'monstruo': {
        'manticora': ('carne', ['a manticore with a human-like bearded face, a lion mane and bat wings']),
        'quimera': ('carne', ['a chimera, the lion head in front with a goat head and a dragon head beside it']),
        'medusa': ('carne', ['a medusa, a woman with green scaled skin, glowing eyes and a mass of living snakes as hair']),
        'basilisco': ('carne', ['a basilisk, a reptile head with gray-green scales and glowing yellow eyes']),
        'osolechuza': ('carne', ['an owlbear, a beast with an owl head and beak, brown feathers and bear shoulders']),
        'minotauro': ('carne', ['a minotaur with a bull head, huge horns, brown fur and a ring in the nose']),
        'arpia': ('carne', ['a harpy, a hag-like woman with feathered vulture wings, wild hair and talons',
            'a harpy, a monstrous hag-like woman with a gaunt pale human face in the center, sharp teeth, wild black hair, gray feathered vulture wings rising behind the shoulders',
            'a harpy, a monstrous old woman with a wrinkled cruel human face, a hooked nose, stringy gray hair, brown vulture wings behind the shoulders and greasy feathers']),
        'mimico': ('carne', ['a mimic, a living wooden treasure chest monster seen from the front: the chest itself is the creature, the open lid and the front edge of the chest are lined with sharp wooden teeth like jaws, a long slimy purple tongue hangs out of the chest, two small yellow eyes in the wood of the lid, iron bands and an old lock']),
        'grifo': ('carne', ['a griffon with an eagle head, golden feathers and a lion body',
            'a griffon with a white eagle head, a sharp hooked beak, fierce orange eyes and brown feathers']),
        'hidra': ('carne', ['a hydra, several serpent heads with green scales rising together, the middle head forward']),
        'doppelganger': ('carne', ['a doppelganger, a gray-skinned humanoid with a blank featureless face and big eyes']),
        'saga': ('carne', ['a green hag, an old crone with green skin, long tangled hair and long black nails']),
    },
    'aberracion': {
        'aboleth': ('carne', ['an aboleth, a huge fish-like aberration with three red eyes in a column and slimy '
                              'tentacles']),
        'otyugh': ('carne', ['an otyugh, a garbage-eating monster with a huge toothy maw and an eye stalk']),
        'chuul': ('carne', ['a chuul, a lobster-like aberration with huge pincers and writhing tentacles at the mouth']),
        'boca': ('carne', ['a gibbering mouther, a blob of flesh covered in many eyes and mouths']),
        'acechador': ('carne', ['a cloaker, a flying monster shaped like a manta ray, its body a huge black '
                                  'leathery cloak with bony ridges, a pale face-like underside with two glowing red '
                                  'eyes and rows of small teeth, a long whip tail']),
    },
    'elemental': {
        'gargola': ('piedra', ['a gargoyle, a horned demonic creature made of gray stone with bat wings folded behind '
                               'its shoulders and a fanged snarl',
            'a gargoyle with a beaked face of dark weathered stone, stone horns and stone wings']),
        'tierra': ('piedra', ['an earth elemental, a hulking humanoid of rock and soil with glowing crystal eyes']),
        'fuego': ('espectral', ['a fire elemental, a humanoid shape of roaring flames with bright eyes']),
        'agua': ('espectral', ['a water elemental, a towering wave in humanoid shape with a foaming face']),
        'aire': ('espectral', ['an air elemental, a swirling whirlwind with a faint stormy face']),
    },
    'constructo': {
        'armadura': ('piedra', ['an animated armor, an empty suit of dark plate armor with a hollow helmet and a faint '
                                'glow inside',
            'an animated armor, a rusty suit of plate armor with a horned helmet and a red glow inside the empty eye slits']),
        'golem': ('piedra', ['a stone golem, a massive humanoid statue of carved gray stone with glowing runes',
                             'an iron golem, a massive humanoid of dark iron with a horned helmet and fiery eyes']),
        'carne': ('carne', ['a flesh golem, a hulking patchwork body of stitched pale flesh with metal bolts']),
        'homunculo': ('carne', ['a homunculus, a tiny gray winged creature with leathery skin and a sly face']),
    },
    'feerico': {
        'satiro': ('carne', ['a satyr with goat horns, curly brown hair, a goatee and a mischievous grin',
            'a satyr, a man with a human face, curved ram horns on the forehead, a red beard, pointed goat ears, a sly grin, and a panpipe']),
        'driade': ('carne', ['a dryad with bark-like green skin, leaves for hair and amber eyes']),
        'duendecillo': ('carne', ['a sprite, a tiny fey with dragonfly wings, pointed ears and a tiny bow',
            'a sprite, a tiny fey woman with pale blue skin, butterfly wings and a tiny spear']),
        'trasgo': ('carne', ['a redcap, a small wiry fey with a blood-red cap, iron boots and a jagged scythe']),
    },
    'cieno': {
        'cubo': ('cieno', ['a gelatinous cube, a translucent green jelly cube with bones and coins floating inside']),
        'pudin': ('cieno', ['a black pudding, a heap of glossy black ooze rising up']),
        'gris': ('cieno', ['a gray ooze, a puddle of wet gray slime rising up like a wave']),
    },    # Boblin: personaje del usuario (2026-12-11), elegido entre 5 pruebas de prueba_boblin.py (la 1)
    'boblin': {
        'goblin': ('carne', ['a goblin named Boblin, a small green-skinned goblin with long pointed ears, a crazy but '
                             'friendly face, wearing an old cooking pot with two handles upside down on his head as a '
                             'helmet, the two pot handles sticking out on both sides like ears, a dented copper pot, '
                             'wide-open bulging eyes and a huge happy toothy grin, ragged patched clothes']),
    },
}

# Ids del piloto que ya existen con otro nombre (se reaprovechan; retratos.py los copia al id nuevo)
RENOMBRES = {'esqueleto-guerrero-1': 'nomuerto-esqueleto-1', 'espectro-1': 'nomuerto-espectro-1',
             'gargola-1': 'elemental-gargola-1'}


def lista(nombre):
    """{id: (prompt, tipo de cuerpo)}"""
    out = []
    if nombre == 'piloto':  # 10 papeles con un hombre y una mujer, 3+3 de bandido y de mago, y 5 criaturas de prueba
        for p in PAPELES:
            nmax = 3 if p in ('bandido', 'mago') else 1
            for g in 'hm':
                out += [persona('humano', p, g, n) for n in range(1, nmax + 1)]
        return dict(out)
    if nombre == 'completa':
        for raza, cfg in RAZAS.items():
            for p in cfg.get('papeles') or PAPELES:
                for g, cuantos in POR_GENERO.items():
                    out += [persona(raza, p, g, n) for n in range(1, cuantos + 1)]
                # las mujeres de más que ya estaban hechas (tanda 1) se quedan en la colección
                out += [persona(raza, p, 'm', n) for n in (2, 3)
                        if os.path.exists(os.path.join(_BASE, f'{raza}-{p}-m{n}.png'))]
        for grupo, bichos in CRIATURAS.items():
            for bicho, (cuerpo, descs) in bichos.items():
                out += [(f'{grupo}-{bicho}-{i + 1}', (prompt(d), cuerpo)) for i, d in enumerate(descs)]
        return dict(out)
    raise SystemExit(f'lista desconocida: {nombre}')
