// Retratos de enemigos para la bolita del combate: catálogo por raza → papel y por criatura, sugerencia según el
// monstruo del bestiario o el nombre, elección al azar sin repetir y validación (biblioteca o imagen propia del DM).
/** Texto en los dos idiomas (como Tr de i18n.ts; no se importa porque room.ts lo usa en el servidor, sin DOM) */
export interface Tr { es: string; en: string }
import { PORTRAIT_IDS } from './portraitIds';

const r = (es: string, en: string): Tr => ({ es, en });

/** Razas con papeles (retratos «raza-papel-hN/mN») */
export const PORTRAIT_RACES: Record<string, Tr> = {
  humano: r('Humano', 'Human'), elfo: r('Elfo', 'Elf'), enano: r('Enano', 'Dwarf'), orco: r('Orco', 'Orc'),
  tiefling: r('Tiefling', 'Tiefling'), draconido: r('Dracónido', 'Dragonborn'), drow: r('Drow', 'Drow'),
  mediano: r('Mediano', 'Halfling'), gnomo: r('Gnomo', 'Gnome'),
};

/** Papeles de las razas */
export const PORTRAIT_ROLES: Record<string, Tr> = {
  guerrero: r('Guerrero', 'Warrior'), caballero: r('Caballero', 'Knight'), barbaro: r('Bárbaro', 'Barbarian'),
  bandido: r('Bandido', 'Bandit'), explorador: r('Explorador', 'Scout'), mago: r('Mago', 'Mage'),
  sectario: r('Sectario', 'Cultist'), sacerdote: r('Sacerdote', 'Priest'), druida: r('Druida', 'Druid'), bardo: r('Bardo', 'Bard'),
};

/** Grupos de criaturas (retratos «grupo-criatura-N») */
export const PORTRAIT_GROUPS: Record<string, Tr> = {
  goblin: r('Goblins', 'Goblins'), hobgoblin: r('Hobgoblins', 'Hobgoblins'), osgo: r('Osgos', 'Bugbears'),
  kobold: r('Kobolds', 'Kobolds'), gnoll: r('Gnolls', 'Gnolls'), lagarto: r('Hombres lagarto', 'Lizardfolk'),
  sahuagin: r('Sahuagin', 'Sahuagin'), licantropo: r('Licántropos', 'Lycanthropes'), nomuerto: r('No muertos', 'Undead'),
  bestia: r('Bestias', 'Beasts'), gigante: r('Gigantes', 'Giants'), infernal: r('Infernales', 'Fiends'),
  dragon: r('Dragones', 'Dragons'), monstruo: r('Monstruos', 'Monsters'), aberracion: r('Aberraciones', 'Aberrations'),
  elemental: r('Elementales', 'Elementals'), constructo: r('Constructos', 'Constructs'), feerico: r('Feéricos', 'Fey'),
  cieno: r('Cienos', 'Oozes'), boblin: r('Boblin', 'Boblin'),
};

/** Criaturas de cada grupo («grupo-criatura») */
export const PORTRAIT_KINDS: Record<string, Tr> = {
  'goblin-guerrero': r('Goblin guerrero', 'Goblin warrior'), 'goblin-arquero': r('Goblin arquero', 'Goblin archer'),
  'goblin-jefe': r('Jefe goblin', 'Goblin boss'), 'goblin-chaman': r('Chamán goblin', 'Goblin shaman'),
  'goblin-asesino': r('Goblin asesino', 'Goblin cutthroat'),
  'hobgoblin-soldado': r('Hobgoblin soldado', 'Hobgoblin soldier'), 'hobgoblin-capitan': r('Capitán hobgoblin', 'Hobgoblin captain'),
  'hobgoblin-arquero': r('Hobgoblin arquero', 'Hobgoblin archer'), 'hobgoblin-mago': r('Mago hobgoblin', 'Hobgoblin mage'),
  'osgo-guerrero': r('Osgo guerrero', 'Bugbear warrior'), 'osgo-emboscador': r('Osgo emboscador', 'Bugbear ambusher'),
  'osgo-jefe': r('Jefe osgo', 'Bugbear chief'), 'osgo-viejo': r('Osgo viejo', 'Old bugbear'),
  'kobold-guerrero': r('Kobold guerrero', 'Kobold warrior'), 'kobold-hondero': r('Kobold hondero', 'Kobold slinger'),
  'kobold-chaman': r('Chamán kobold', 'Kobold shaman'), 'kobold-jefe': r('Jefe kobold', 'Kobold chief'), 'kobold-viejo': r('Kobold viejo', 'Old kobold'),
  'gnoll-guerrero': r('Gnoll guerrero', 'Gnoll warrior'), 'gnoll-arquero': r('Gnoll arquero', 'Gnoll archer'),
  'gnoll-lider': r('Líder gnoll', 'Gnoll leader'), 'gnoll-chaman': r('Chamán gnoll', 'Gnoll shaman'),
  'lagarto-guerrero': r('Hombre lagarto', 'Lizardfolk warrior'), 'lagarto-chaman': r('Chamán lagarto', 'Lizardfolk shaman'),
  'lagarto-rey': r('Rey lagarto', 'Lizard king'),
  'sahuagin-guerrero': r('Sahuagin guerrero', 'Sahuagin warrior'), 'sahuagin-sacerdotisa': r('Sacerdotisa sahuagin', 'Sahuagin priestess'),
  'sahuagin-baron': r('Barón sahuagin', 'Sahuagin baron'),
  'licantropo-lobo': r('Hombre lobo', 'Werewolf'), 'licantropo-rata': r('Hombre rata', 'Wererat'),
  'licantropo-jabali': r('Hombre jabalí', 'Wereboar'), 'licantropo-tigre': r('Hombre tigre', 'Weretiger'),
  'nomuerto-esqueleto': r('Esqueleto', 'Skeleton'), 'nomuerto-zombi': r('Zombi', 'Zombie'), 'nomuerto-necrofago': r('Necrófago', 'Ghoul'),
  'nomuerto-tumulario': r('Tumulario', 'Wight'), 'nomuerto-vampiro': r('Vampiro', 'Vampire'), 'nomuerto-momia': r('Momia', 'Mummy'),
  'nomuerto-liche': r('Liche', 'Lich'), 'nomuerto-espectro': r('Espectro', 'Specter'), 'nomuerto-fantasma': r('Fantasma', 'Ghost'),
  'nomuerto-sombra': r('Sombra', 'Shadow'),
  'bestia-lobo': r('Lobo', 'Wolf'), 'bestia-oso': r('Oso', 'Bear'), 'bestia-arana': r('Araña gigante', 'Giant spider'),
  'bestia-rata': r('Rata gigante', 'Giant rat'), 'bestia-murcielago': r('Murciélago gigante', 'Giant bat'), 'bestia-estirge': r('Estirge', 'Stirge'),
  'bestia-cocodrilo': r('Cocodrilo', 'Crocodile'), 'bestia-jabali': r('Jabalí', 'Boar'),
  'gigante-ogro': r('Ogro', 'Ogre'), 'gigante-trol': r('Trol', 'Troll'), 'gigante-ettin': r('Ettin', 'Ettin'),
  'gigante-colinas': r('Gigante de las colinas', 'Hill giant'), 'gigante-piedra': r('Gigante de piedra', 'Stone giant'),
  'gigante-escarcha': r('Gigante de escarcha', 'Frost giant'), 'gigante-fuego': r('Gigante de fuego', 'Fire giant'),
  'gigante-nubes': r('Gigante de las nubes', 'Cloud giant'),
  'infernal-diablillo': r('Diablillo', 'Imp'), 'infernal-quasit': r('Quasit', 'Quasit'), 'infernal-dretch': r('Dretch', 'Dretch'),
  'infernal-sabueso': r('Sabueso infernal', 'Hell hound'), 'infernal-diablo': r('Diablo', 'Devil'), 'infernal-demonio': r('Demonio', 'Demon'),
  'dragon-rojo': r('Dragón rojo', 'Red dragon'), 'dragon-azul': r('Dragón azul', 'Blue dragon'), 'dragon-verde': r('Dragón verde', 'Green dragon'),
  'dragon-negro': r('Dragón negro', 'Black dragon'), 'dragon-blanco': r('Dragón blanco', 'White dragon'),
  'dragon-oro': r('Dragón de oro', 'Gold dragon'), 'dragon-plata': r('Dragón de plata', 'Silver dragon'),
  'dragon-bronce': r('Dragón de bronce', 'Bronze dragon'), 'dragon-guiverno': r('Guiverno', 'Wyvern'),
  'dragon-pseudodragon': r('Pseudodragón', 'Pseudodragon'),
  'monstruo-manticora': r('Mantícora', 'Manticore'), 'monstruo-quimera': r('Quimera', 'Chimera'), 'monstruo-medusa': r('Medusa', 'Medusa'),
  'monstruo-basilisco': r('Basilisco', 'Basilisk'), 'monstruo-osolechuza': r('Osolechuza', 'Owlbear'),
  'monstruo-minotauro': r('Minotauro', 'Minotaur'), 'monstruo-arpia': r('Arpía', 'Harpy'), 'monstruo-mimico': r('Mímico', 'Mimic'),
  'monstruo-grifo': r('Grifo', 'Griffon'), 'monstruo-hidra': r('Hidra', 'Hydra'), 'monstruo-doppelganger': r('Doppelganger', 'Doppelganger'),
  'monstruo-saga': r('Saga', 'Hag'),
  'aberracion-aboleth': r('Aboleth', 'Aboleth'), 'aberracion-otyugh': r('Otyugh', 'Otyugh'), 'aberracion-chuul': r('Chuul', 'Chuul'),
  'aberracion-boca': r('Boca farfullante', 'Gibbering mouther'), 'aberracion-acechador': r('Acechador', 'Cloaker'),
  'elemental-gargola': r('Gárgola', 'Gargoyle'), 'elemental-tierra': r('Elemental de tierra', 'Earth elemental'),
  'elemental-fuego': r('Elemental de fuego', 'Fire elemental'), 'elemental-agua': r('Elemental de agua', 'Water elemental'),
  'elemental-aire': r('Elemental de aire', 'Air elemental'),
  'constructo-armadura': r('Armadura animada', 'Animated armor'), 'constructo-golem': r('Gólem', 'Golem'),
  'constructo-carne': r('Gólem de carne', 'Flesh golem'), 'constructo-homunculo': r('Homúnculo', 'Homunculus'),
  'feerico-satiro': r('Sátiro', 'Satyr'), 'feerico-driade': r('Dríade', 'Dryad'), 'feerico-duendecillo': r('Duendecillo', 'Sprite'),
  'feerico-trasgo': r('Trasgo', 'Redcap'),
  'cieno-cubo': r('Cubo gelatinoso', 'Gelatinous cube'), 'cieno-pudin': r('Pudin negro', 'Black pudding'), 'cieno-gris': r('Cieno gris', 'Gray ooze'),
  'boblin-goblin': r('Boblin', 'Boblin'),
};

export const PORTRAIT_SET: ReadonlySet<string> = new Set(PORTRAIT_IDS);

/** Partes de un id: raza y papel (con género h/m) o grupo y criatura */
export function portraitParts(id: string): { group: string; sub: string; race: boolean; gender?: 'h' | 'm' } {
  const [group = '', sub = '', n = ''] = id.split('-');
  const race = group in PORTRAIT_RACES;
  return { group, sub, race, ...(race && (n[0] === 'h' || n[0] === 'm') ? { gender: n[0] as 'h' | 'm' } : {}) };
}

/** Ids de la biblioteca con ese prefijo («goblin», «goblin-jefe», «humano-mago») */
export const portraitsWith = (prefix: string): string[] => PORTRAIT_IDS.filter((id) => id === prefix || id.startsWith(`${prefix}-`));

/** Grupos que hay en la biblioteca, en su orden: primero las razas y luego las criaturas */
export function portraitTree(): { group: string; race: boolean; subs: string[] }[] {
  const out: { group: string; race: boolean; subs: string[] }[] = [];
  for (const id of PORTRAIT_IDS) {
    const p = portraitParts(id);
    let g = out.find((x) => x.group === p.group);
    if (!g) out.push(g = { group: p.group, race: p.race, subs: [] });
    if (!g.subs.includes(p.sub)) g.subs.push(p.sub);
  }
  return out;
}

/** Nombre de un retrato de la biblioteca: «Goblin guerrero», «Orco · Bandido» */
export function portraitLabel(id: string): Tr {
  const p = portraitParts(id);
  if (p.race) {
    const race = PORTRAIT_RACES[p.group], role = PORTRAIT_ROLES[p.sub];
    return r(`${race?.es ?? p.group} · ${role?.es ?? p.sub}`, `${race?.en ?? p.group} · ${role?.en ?? p.sub}`);
  }
  return PORTRAIT_KINDS[`${p.group}-${p.sub}`] ?? r(id, id);
}

/** Retratos que encajan con cada monstruo del bestiario (prefijos de la biblioteca) */
const BY_MONSTER: Record<string, string[]> = {
  commoner: ['humano-bardo', 'humano-explorador', 'humano-druida'], rat: ['bestia-rata'], swarm_rats: ['bestia-rata'],
  stirge: ['bestia-estirge'], giant_bat: ['bestia-murcielago'],
  kobold: ['kobold-guerrero', 'kobold-hondero'], bandit: ['humano-bandido'], bandit_captain: ['humano-bandido'],
  thug: ['humano-bandido', 'humano-barbaro'], assassin: ['humano-bandido'], guard: ['humano-guerrero'],
  cultist: ['humano-sectario'], scout: ['humano-explorador'], priest: ['humano-sacerdote'], mage: ['humano-mago'],
  archmage: ['humano-mago'], veteran: ['humano-guerrero', 'humano-caballero'], knight: ['humano-caballero'],
  berserker: ['humano-barbaro'], gladiator: ['humano-guerrero', 'humano-barbaro'],
  goblin: ['goblin-guerrero', 'goblin-arquero', 'goblin-asesino'], goblin_boss: ['goblin-jefe'],
  hobgoblin: ['hobgoblin-soldado', 'hobgoblin-arquero'], bugbear: ['osgo-guerrero', 'osgo-emboscador'],
  gnoll: ['gnoll-guerrero', 'gnoll-arquero'], lizardfolk: ['lagarto-guerrero'], sahuagin: ['sahuagin-guerrero'],
  skeleton: ['nomuerto-esqueleto'], zombie: ['nomuerto-zombi'], ghoul: ['nomuerto-necrofago'], ghast: ['nomuerto-necrofago'],
  shadow: ['nomuerto-sombra'], specter: ['nomuerto-espectro'], wraith: ['nomuerto-espectro'], ghost: ['nomuerto-fantasma'],
  banshee: ['nomuerto-fantasma'], wight: ['nomuerto-tumulario'], vampire_spawn: ['nomuerto-vampiro'], lich: ['nomuerto-liche'],
  wolf: ['bestia-lobo'], dire_wolf: ['bestia-lobo'], worg: ['bestia-lobo'], brown_bear: ['bestia-oso'], black_bear: ['bestia-oso'],
  giant_spider_small: ['bestia-arana'], giant_spider: ['bestia-arana'], phase_spider: ['bestia-arana'], crocodile: ['bestia-cocodrilo'],
  wererat: ['licantropo-rata'], werewolf: ['licantropo-lobo'],
  imp: ['infernal-diablillo'], quasit: ['infernal-quasit'], dretch: ['infernal-dretch'], hell_hound: ['infernal-sabueso'],
  ogre: ['gigante-ogro'], troll: ['gigante-trol'], ettin: ['gigante-ettin'], hill_giant: ['gigante-colinas'],
  stone_giant: ['gigante-piedra'], frost_giant: ['gigante-escarcha'], fire_giant: ['gigante-fuego'], cloud_giant: ['gigante-nubes'],
  young_red_dragon: ['dragon-rojo'], adult_red_dragon: ['dragon-rojo'], young_blue_dragon: ['dragon-azul'],
  young_green_dragon: ['dragon-verde'], young_black_dragon: ['dragon-negro'], young_white_dragon: ['dragon-blanco'],
  wyvern: ['dragon-guiverno'], pseudodragon: ['dragon-pseudodragon'],
  manticore: ['monstruo-manticora'], chimera: ['monstruo-quimera'], medusa: ['monstruo-medusa'], basilisk: ['monstruo-basilisco'],
  owlbear: ['monstruo-osolechuza'], minotaur: ['monstruo-minotauro'], harpy: ['monstruo-arpia'], mimic: ['monstruo-mimico'],
  griffon: ['monstruo-grifo'], hydra: ['monstruo-hidra'], doppelganger: ['monstruo-doppelganger'], green_hag: ['monstruo-saga'],
  aboleth: ['aberracion-aboleth'], otyugh: ['aberracion-otyugh'],
  gargoyle: ['elemental-gargola'], earth_elemental: ['elemental-tierra'], fire_elemental: ['elemental-fuego'],
  water_elemental: ['elemental-agua'], air_elemental: ['elemental-aire'],
  animated_armor: ['constructo-armadura'], stone_golem: ['constructo-golem'],
  sprite: ['feerico-duendecillo'], satyr: ['feerico-satiro'],
  gelatinous_cube: ['cieno-cubo'], black_pudding: ['cieno-pudin'],
};

/** Palabras del nombre que indican la raza (para «Bandido orco» o «Elf Mage») */
const RACE_WORDS: [string, string[]][] = [
  ['draconido', ['draconido', 'draconida', 'dragonborn']], ['tiefling', ['tiefling']], ['drow', ['drow', 'elfo oscuro', 'dark elf']],
  ['elfo', ['elfo', 'elfa', 'elf']], ['enano', ['enano', 'enana', 'dwarf']], ['orco', ['orco', 'orca', 'orc']],
  ['mediano', ['mediano', 'mediana', 'halfling']], ['gnomo', ['gnomo', 'gnoma', 'gnome']], ['humano', ['humano', 'humana', 'human']],
];
/** Palabras del nombre que indican el papel */
const ROLE_WORDS: [string, string[]][] = [
  ['caballero', ['caballero', 'paladin', 'knight']], ['barbaro', ['barbaro', 'berserker', 'barbarian']],
  ['bandido', ['bandido', 'bandida', 'ladron', 'ladrona', 'maton', 'asesino', 'asesina', 'pirata', 'bandit', 'thief', 'thug', 'assassin', 'pirate', 'rogue', 'picaro']],
  ['explorador', ['explorador', 'exploradora', 'cazador', 'cazadora', 'arquero', 'arquera', 'scout', 'ranger', 'hunter', 'archer']],
  ['mago', ['mago', 'maga', 'hechicero', 'hechicera', 'brujo', 'bruja', 'mage', 'wizard', 'sorcerer', 'warlock', 'archimago']],
  ['sectario', ['sectario', 'sectaria', 'cultista', 'cultist']], ['sacerdote', ['sacerdote', 'sacerdotisa', 'clerigo', 'priest', 'cleric']],
  ['druida', ['druida', 'druid']], ['bardo', ['bardo', 'barda', 'bard', 'juglar']],
  ['guerrero', ['guerrero', 'guerrera', 'soldado', 'mercenario', 'mercenaria', 'guardia', 'guardian', 'veterano', 'gladiador', 'warrior', 'soldier', 'mercenary', 'guard', 'fighter', 'veteran', 'gladiator']],
];
/** Otras formas de nombrar a las criaturas (además de su nombre en los dos idiomas) */
const KIND_WORDS: Record<string, string[]> = {
  'licantropo-lobo': ['hombre lobo', 'mujer lobo', 'werewolf'], 'licantropo-rata': ['hombre rata', 'wererat'],
  'bestia-lobo': ['lobo', 'loba', 'huargo', 'wolf', 'worg'], 'bestia-rata': ['rata', 'rat'], 'bestia-arana': ['arana', 'spider'],
  'bestia-murcielago': ['murcielago', 'bat'], 'bestia-estirge': ['estirge', 'stirge'], 'bestia-oso': ['oso', 'osa', 'bear'], 'nomuerto-vampiro': ['vampiro', 'vampira', 'vampire'],
  'nomuerto-espectro': ['espectro', 'aparecido', 'specter', 'wraith'], 'nomuerto-fantasma': ['fantasma', 'banshee', 'ghost'],
  'nomuerto-necrofago': ['necrofago', 'ghoul', 'ghast'], 'gigante-ogro': ['ogro', 'ogre'], 'gigante-trol': ['trol', 'troll'],
  'goblin-jefe': ['jefe goblin', 'goblin boss'], 'goblin-guerrero': ['goblin'], 'hobgoblin-soldado': ['hobgoblin'],
  'osgo-guerrero': ['osgo', 'bugbear'], 'kobold-guerrero': ['kobold'], 'gnoll-guerrero': ['gnoll'],
  'lagarto-guerrero': ['hombre lagarto', 'lizardfolk'], 'sahuagin-guerrero': ['sahuagin'], 'boblin-goblin': ['boblin'],
  'dragon-rojo': ['dragon rojo', 'red dragon'], 'infernal-demonio': ['demonio', 'demon'], 'infernal-diablo': ['diablo', 'devil'],
};

const norm = (s: string) => ` ${s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ').trim()} `;
const has = (name: string, word: string) => name.includes(` ${word} `);

/** Criatura de la biblioteca que nombra el texto (la frase más larga gana: «hombre lobo» antes que «lobo») */
function kindInName(name: string): string | undefined {
  let best: string | undefined, len = 0;
  for (const [kind, tr] of Object.entries(PORTRAIT_KINDS)) {
    for (const w of [tr.es, tr.en, ...(KIND_WORDS[kind] ?? [])].map((x) => norm(x).trim())) {
      if (w && w.length > len && has(name, w)) { best = kind; len = w.length; }
    }
  }
  return best;
}

const wordIn = (name: string, table: [string, string[]][]) => table.find(([, ws]) => ws.some((w) => has(name, w)))?.[0];

/** Retratos que encajan con un enemigo: por su monstruo del bestiario y, si no, por su nombre. Vacío si no se sabe. */
export function suggestPortraits(monster: string | undefined, name: string): string[] {
  const n = norm(name);
  const race = wordIn(n, RACE_WORDS);
  let prefixes = monster ? BY_MONSTER[monster] : undefined;
  if (!prefixes) {
    const kind = kindInName(n);
    const role = wordIn(n, ROLE_WORDS);
    if (kind && !(race && role)) prefixes = [kind];
    else if (race || role) prefixes = role ? [`${race ?? 'humano'}-${role}`] : [race!];
  }
  // «Bandido orco»: el papel del bestiario con la raza del nombre
  if (prefixes && race && race !== 'humano') {
    const swapped = prefixes.map((p) => (p.startsWith('humano-') ? `${race}-${p.slice(7)}` : p));
    if (swapped.some((p) => portraitsWith(p).length)) prefixes = swapped;
  }
  return [...new Set((prefixes ?? []).flatMap(portraitsWith))];
}

/** Uno al azar de los candidatos, mejor si aún no lo lleva nadie del combate */
export function pickPortrait(candidates: string[], used: Iterable<string>, rnd: () => number = Math.random): string | undefined {
  if (!candidates.length) return undefined;
  const taken = new Set(used);
  const free = candidates.filter((id) => !taken.has(id));
  const pool = free.length ? free : candidates;
  return pool[Math.floor(rnd() * pool.length) % pool.length];
}

/** Imagen propia del DM: data URL pequeño (como la cara de los jugadores) */
export const MAX_CUSTOM_PORTRAIT = 24_000;
export const isCustomPortrait = (p: string) => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p) && p.length <= MAX_CUSTOM_PORTRAIT;

/** Retrato válido (de la biblioteca o propio) o undefined */
export const cleanPortrait = (p: unknown): string | undefined => (typeof p === 'string' && (PORTRAIT_SET.has(p) || isCustomPortrait(p)) ? p : undefined);

/** Con la mitad de la vida o menos se ve la versión herida */
export const woundedState = (state: string | undefined) => state === 'bloodied' || state === 'down';

/** Dirección de la imagen: la de la biblioteca (normal o herida) o la propia del DM */
export function portraitSrc(p: string, wounded = false): string {
  if (p.startsWith('data:')) return p;
  return `retratos/${p}${wounded ? '-herido' : ''}.webp`;
}
