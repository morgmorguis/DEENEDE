// Conjuros de las reglas 2024: los más habituales escritos a mano con un resumen (aquí) y el resto del
// SRD 5.2 (CC-BY-4.0) y del Player’s Handbook 2024 generados en spellsGen.ts. Sirven para el texto
// predictivo, la lista de disponibles, explicar conjuros al mantenerlos pulsados y completar datos al importar.
import { GEN_SPELLS } from './spellsGen';
import { L, type Tr } from '../i18n';

export interface SpellInfo {
  name: Tr;
  level: number;
  time: Tr;
  range: Tr;
  components: string;
  duration: Tr;
  concentration: boolean;
  ritual: boolean;
  text: Tr;
}

const ACT: Tr = { es: 'Acción', en: 'Action' };
const BON: Tr = { es: 'Acción adicional', en: 'Bonus Action' };
const REA: Tr = { es: 'Reacción', en: 'Reaction' };
const MIN1: Tr = { es: '1 minuto', en: '1 minute' };
const INST: Tr = { es: 'Instantáneo', en: 'Instantaneous' };
const HOUR1: Tr = { es: '1 hora', en: '1 hour' };
const MIN10: Tr = { es: '10 minutos', en: '10 minutes' };
const H8: Tr = { es: '8 horas', en: '8 hours' };
const TOUCH: Tr = { es: 'Toque', en: 'Touch' };
const SELF: Tr = { es: 'Personal', en: 'Self' };
const ft = (n: number): Tr => ({ es: `${n} pies`, en: `${n} feet` });
const r = (es: string, en: string): Tr => ({ es, en });

const s = (name: Tr, level: number, time: Tr, range: Tr, components: string, duration: Tr, concentration: boolean, text: Tr, ritual = false): SpellInfo =>
  ({ name, level, time, range, components, duration, concentration, ritual, text });

const HAND_SPELLS: SpellInfo[] = [
  // Trucos
  s(r('Descarga de fuego', 'Fire Bolt'), 0, ACT, ft(120), 'V, S', INST, false, r('Ataque de conjuro a distancia: 1d10 de daño de fuego. Enciende objetos inflamables que no se lleven puestos. El daño sube a 2d10 en nivel 5, 3d10 en 11 y 4d10 en 17.', 'Ranged spell attack: 1d10 Fire damage. Ignites flammable objects that aren’t worn or carried. Damage increases to 2d10 at level 5, 3d10 at 11 and 4d10 at 17.')),
  s(r('Descarga sobrenatural', 'Eldritch Blast'), 0, ACT, ft(120), 'V, S', INST, false, r('Un rayo de energía: ataque de conjuro a distancia, 1d10 de daño de fuerza. Lanzas 2 rayos en nivel 5, 3 en 11 y 4 en 17 (puedes repartirlos entre objetivos).', 'A beam of crackling energy: ranged spell attack, 1d10 Force damage. You create 2 beams at level 5, 3 at 11 and 4 at 17 (split among targets as you like).')),
  s(r('Llama sagrada', 'Sacred Flame'), 0, ACT, ft(60), 'V, S', INST, false, r('El objetivo hace una salvación de Destreza o recibe 1d8 de daño radiante. No se beneficia de cobertura media ni de tres cuartos. Escala a 2d8, 3d8 y 4d8.', 'The target makes a Dexterity save or takes 1d8 Radiant damage. It gains no benefit from Half or Three-Quarters Cover. Scales to 2d8, 3d8 and 4d8.')),
  s(r('Rayo de escarcha', 'Ray of Frost'), 0, ACT, ft(60), 'V, S', INST, false, r('Ataque de conjuro a distancia: 1d8 de daño de frío y su Velocidad se reduce 10 pies hasta el inicio de tu siguiente turno. Escala con tu nivel.', 'Ranged spell attack: 1d8 Cold damage and its Speed is reduced by 10 feet until the start of your next turn. Scales with your level.')),
  s(r('Burla cruel', 'Vicious Mockery'), 0, ACT, ft(60), 'V', INST, false, r('Insultos cargados de magia: el objetivo hace una salvación de Sabiduría o recibe 1d6 de daño psíquico y tiene desventaja en su siguiente tirada de ataque antes del final de su siguiente turno.', 'Magic-laced insults: the target makes a Wisdom save or takes 1d6 Psychic damage and has Disadvantage on its next attack roll before the end of its next turn.')),
  s(r('Agarre electrizante', 'Shocking Grasp'), 0, ACT, TOUCH, 'V, S', INST, false, r('Ataque de conjuro cuerpo a cuerpo: 1d8 de daño de relámpago y el objetivo no puede hacer ataques de oportunidad hasta el inicio de su siguiente turno.', 'Melee spell attack: 1d8 Lightning damage and the target can’t make Opportunity Attacks until the start of its next turn.')),
  s(r('Toque gélido', 'Chill Touch'), 0, ACT, TOUCH, 'V, S', INST, false, r('Ataque de conjuro cuerpo a cuerpo: 1d10 de daño necrótico y el objetivo no puede recuperar puntos de golpe hasta el final de tu siguiente turno.', 'Melee spell attack: 1d10 Necrotic damage and the target can’t regain Hit Points until the end of your next turn.')),
  s(r('Salpicadura de ácido', 'Acid Splash'), 0, ACT, ft(60), 'V, S', INST, false, r('Una burbuja de ácido estalla en una esfera de 5 pies: cada criatura dentro hace una salvación de Destreza o recibe 1d6 de daño de ácido.', 'An acid bubble bursts in a 5-foot-radius Sphere: each creature in it makes a Dexterity save or takes 1d6 Acid damage.')),
  s(r('Rociada venenosa', 'Poison Spray'), 0, ACT, ft(30), 'V, S', INST, false, r('Ataque de conjuro a distancia: 1d12 de daño de veneno.', 'Ranged spell attack: 1d12 Poison damage.')),
  s(r('Mano de mago', 'Mage Hand'), 0, ACT, ft(30), 'V, S', MIN1, false, r('Una mano espectral que puede manipular objetos de hasta 10 libras, abrir puertas o recipientes. No puede atacar, activar objetos mágicos ni llevar más de eso.', 'A spectral hand that can manipulate objects up to 10 pounds, open doors or containers. It can’t attack, activate magic items or carry more than that.')),
  s(r('Prestidigitación', 'Prestidigitation'), 0, ACT, ft(10), 'V, S', HOUR1, false, r('Trucos mágicos menores: chispas, limpiar o ensuciar un objeto, calentar o enfriar comida, crear una marca o un pequeño objeto ilusorio, encender o apagar una vela.', 'Minor magical tricks: sparks, clean or soil an object, warm or chill food, make a mark or a small illusory trinket, light or snuff a candle.')),
  s(r('Luz', 'Light'), 0, ACT, TOUCH, 'V, M', HOUR1, false, r('Un objeto emite luz brillante en un radio de 20 pies y tenue 20 pies más.', 'An object sheds Bright Light in a 20-foot radius and Dim Light for an additional 20 feet.')),
  s(r('Orientación', 'Guidance'), 0, ACT, TOUCH, 'V, S', MIN1, true, r('Una criatura voluntaria elige una habilidad; puede sumar 1d4 a una prueba de característica con esa habilidad mientras dure.', 'A willing creature chooses a skill; it can add 1d4 to one ability check using that skill before the spell ends.')),
  s(r('Taumaturgia', 'Thaumaturgy'), 0, ACT, ft(30), 'V', MIN1, false, r('Pequeñas maravillas: voz atronadora, llamas que parpadean, temblores, sonidos, puertas que se abren o se cierran, ojos que cambian.', 'Minor wonders: booming voice, flickering flames, tremors, sounds, doors flying open or slamming shut, altered eyes.')),
  s(r('Ilusión menor', 'Minor Illusion'), 0, ACT, ft(30), 'S, M', MIN1, false, r('Creas un sonido o la imagen de un objeto de hasta un cubo de 5 pies. Una prueba de Inteligencia (Investigación) contra tu CD revela que es una ilusión.', 'Create a sound or an image of an object no larger than a 5-foot Cube. An Intelligence (Investigation) check against your DC reveals the illusion.')),
  s(r('Mensaje', 'Message'), 0, ACT, ft(120), 'S, M', { es: '1 asalto', en: '1 round' }, false, r('Susurras un mensaje a una criatura que puede responderte en susurros; nadie más lo oye.', 'You whisper a message to a creature that can reply in a whisper only you hear.')),
  s(r('Reparar', 'Mending'), 0, { es: '1 minuto', en: '1 minute' }, TOUCH, 'V, S, M', INST, false, r('Repara una sola rotura o desgarrón de un objeto (no más de 1 pie en cualquier dimensión).', 'Repairs a single break or tear in an object (no larger than 1 foot in any dimension).')),
  s(r('Estabilizar', 'Spare the Dying'), 0, ACT, ft(15), 'V, S', INST, false, r('Una criatura a 0 puntos de golpe queda Estable.', 'A creature with 0 Hit Points becomes Stable.')),
  s(r('Artesanía druídica', 'Druidcraft'), 0, ACT, ft(30), 'V, S', INST, false, r('Pequeños efectos naturales: predecir el tiempo, hacer florecer una planta, efectos sensoriales, encender o apagar una vela.', 'Minor nature effects: predict the weather, make a flower bloom, sensory effects, light or snuff a candle.')),
  s(r('Crear llama', 'Produce Flame'), 0, BON, SELF, 'V, S', { es: '10 minutos', en: '10 minutes' }, false, r('Una llama en tu mano que da luz. Puedes lanzarla como ataque de conjuro a distancia (60 pies): 1d8 de daño de fuego.', 'A flame in your hand that sheds light. You can hurl it as a ranged spell attack (60 feet): 1d8 Fire damage.')),
  s(r('Garrote encantado', 'Shillelagh'), 0, BON, TOUCH, 'V, S, M', MIN1, false, r('Tu garrote o bastón usa tu aptitud mágica para atacar y hacer daño, y su dado de daño pasa a ser d8 (más en niveles altos). Puede hacer daño de fuerza.', 'Your club or quarterstaff uses your spellcasting ability for attack and damage, and its damage die becomes a d8 (higher at later levels). It can deal Force damage.')),
  // Más trucos de 2024
  s(r('Elementalismo', 'Elementalism'), 0, ACT, ft(30), 'V, S', INST, false, r('Control menor de los elementos en un cubo de 5 pies: avivar o apagar una llama pequeña, levantar una brisa o polvo, crear vapor o humo, enfriar o calentar un poco algo, o hacer brotar una pizca de agua o tierra. Efectos pequeños, sin daño.', 'Minor control of the elements in a 5-foot cube: fan or snuff a small flame, stir a breeze or dust, make mist or smoke, slightly chill or warm something, or produce a bit of water or earth. Small effects, no damage.')),
  s(r('Resistencia', 'Resistance'), 0, ACT, TOUCH, 'V, S', MIN1, true, r('Eliges un tipo de daño (ácido, contundente, frío, fuego, relámpago, necrótico, perforante, veneno, radiante, cortante o trueno). Una vez por turno, cuando la criatura reciba ese daño, lo reduce en 1d4.', 'Choose a damage type (Acid, Bludgeoning, Cold, Fire, Lightning, Necrotic, Piercing, Poison, Radiant, Slashing or Thunder). Once per turn, when the creature takes that damage, it reduces it by 1d4.')),
  s(r('Destello estelar', 'Starry Wisp'), 0, ACT, ft(60), 'V, S', INST, false, r('Ataque de conjuro a distancia: 1d8 de daño radiante. Hasta el final de tu siguiente turno el objetivo da luz tenue y no se beneficia de estar Invisible. Escala a 2d8, 3d8 y 4d8.', 'Ranged spell attack: 1d8 Radiant damage. Until the end of your next turn the target sheds Dim Light and can’t benefit from the Invisible condition. Scales to 2d8, 3d8 and 4d8.')),
  s(r('Látigo de espinas', 'Thorn Whip'), 0, ACT, ft(30), 'V, S, M', INST, false, r('Ataque de conjuro cuerpo a cuerpo: 1d6 de daño perforante y, si el objetivo es Grande o menor, lo atraes hasta 10 pies hacia ti. Escala a 2d6, 3d6 y 4d6.', 'Melee spell attack: 1d6 Piercing damage and, if the target is Large or smaller, you pull it up to 10 feet toward you. Scales to 2d6, 3d6 and 4d6.')),
  s(r('Palmada atronadora', 'Thunderclap'), 0, ACT, r('Personal (5 pies alrededor)', 'Self (5-foot radius)'), 'S', INST, false, r('Cada criatura a 5 pies de ti hace una salvación de Constitución o recibe 1d6 de daño de trueno. El estruendo se oye a 100 pies. Escala a 2d6, 3d6 y 4d6.', 'Each creature within 5 feet of you makes a Constitution save or takes 1d6 Thunder damage. The sound is audible 100 feet away. Scales to 2d6, 3d6 and 4d6.')),
  s(r('Estallido hechicero', 'Sorcerous Burst'), 0, ACT, ft(120), 'V, S', INST, false, r('Ataque de conjuro a distancia: 1d8 del tipo que elijas (ácido, frío, fuego, relámpago, veneno, psíquico o trueno). Cada 8 que saques te deja tirar otro d8, hasta tantas veces como tu modificador de lanzamiento. Escala a 2d8, 3d8 y 4d8.', 'Ranged spell attack: 1d8 of a type you choose (Acid, Cold, Fire, Lightning, Poison, Psychic or Thunder). Each 8 you roll lets you roll another d8, up to your spellcasting modifier times. Scales to 2d8, 3d8 and 4d8.')),
  s(r('Astilla mental', 'Mind Sliver'), 0, ACT, ft(60), 'V', INST, false, r('El objetivo hace una salvación de Inteligencia o recibe 1d6 de daño psíquico y resta 1d4 a su siguiente salvación antes del final de tu siguiente turno. Escala a 2d6, 3d6 y 4d6.', 'The target makes an Intelligence save or takes 1d6 Psychic damage and subtracts 1d4 from its next saving throw before the end of your next turn. Scales to 2d6, 3d6 and 4d6.')),
  s(r('Toque de difuntos', 'Toll the Dead'), 0, ACT, ft(60), 'V, S', INST, false, r('El objetivo hace una salvación de Sabiduría o recibe 1d8 de daño necrótico (1d12 si ya le falta algún punto de golpe). Escala con tu nivel.', 'The target makes a Wisdom save or takes 1d8 Necrotic damage (1d12 if it is missing any Hit Points). Scales with your level.')),
  s(r('Impacto certero', 'True Strike'), 0, ACT, SELF, 'S, M', INST, false, r('Haces un ataque con un arma con la que tengas competencia usando tu característica de lanzamiento en vez de FUE o DES; el daño puede ser radiante. Desde nivel 5 suma 1d6 radiante (2d6 a nivel 11 y 3d6 a nivel 17).', 'Make one attack with a weapon you’re proficient with, using your spellcasting ability instead of STR or DEX; the damage can be Radiant. From level 5 it adds 1d6 Radiant (2d6 at 11, 3d6 at 17).')),
  s(r('Protección contra armas', 'Blade Ward'), 0, ACT, SELF, 'V, S', MIN1, true, r('Mientras dure, cuando una criatura haga una tirada de ataque contra ti, resta 1d4 al resultado.', 'For the duration, whenever a creature makes an attack roll against you, it subtracts 1d4 from the roll.')),
  s(r('Amistad', 'Friends'), 0, ACT, ft(10), 'S, M', MIN1, true, r('Un humanoide que veas hace una salvación de Sabiduría o queda Hechizado por ti. Termina si recibe daño o si atacas, dañas u obligas a alguien a salvar; al terminar sabe que lo hechizaste.', 'A Humanoid you can see makes a Wisdom save or has the Charmed condition. It ends if the target takes damage or you attack, deal damage or force a save; when it ends, the target knows you charmed it.')),
  s(r('Luces danzantes', 'Dancing Lights'), 0, ACT, ft(120), 'V, S, M', MIN1, true, r('Creas hasta cuatro luces del tamaño de una antorcha (luz tenue a 10 pies) o las combinas en una forma Mediana brillante. Con una acción adicional las mueves hasta 60 pies.', 'You create up to four torch-sized lights (Dim Light in a 10-foot radius) or combine them into one glowing Medium form. As a Bonus Action you move them up to 60 feet.')),
  s(r('Palabra radiante', 'Word of Radiance'), 0, ACT, r('Personal (5 pies alrededor)', 'Self (5-foot radius)'), 'V, M', INST, false, r('Cada criatura que elijas a 5 pies de ti hace una salvación de Constitución o recibe 1d6 de daño radiante. Escala a 2d6, 3d6 y 4d6.', 'Each creature of your choice within 5 feet makes a Constitution save or takes 1d6 Radiant damage. Scales to 2d6, 3d6 and 4d6.')),

  // Nivel 1
  s(r('Proyectil mágico', 'Magic Missile'), 1, ACT, ft(120), 'V, S', INST, false, r('Tres dardos que impactan automáticamente: 1d4+1 de daño de fuerza cada uno. Un dardo más por cada nivel de espacio por encima de 1.', 'Three darts that hit automatically: 1d4 + 1 Force damage each. One more dart per slot level above 1.')),
  s(r('Escudo', 'Shield'), 1, REA, SELF, 'V, S', { es: '1 asalto', en: '1 round' }, false, r('Cuando te impactan con un ataque o te objetivo un Proyectil mágico: +5 a la CA hasta el inicio de tu siguiente turno (también contra el ataque que lo provocó) y no te afecta Proyectil mágico.', 'When hit by an attack or targeted by Magic Missile: +5 AC until the start of your next turn (including against the triggering attack) and you take no damage from Magic Missile.')),
  s(r('Curar heridas', 'Cure Wounds'), 1, ACT, TOUCH, 'V, S', INST, false, r('Una criatura recupera 2d8 + tu modificador de aptitud mágica en PG (+2d8 por nivel de espacio por encima de 1).', 'A creature regains 2d8 + your spellcasting modifier HP (+2d8 per slot level above 1).')),
  s(r('Palabra de curación', 'Healing Word'), 1, BON, ft(60), 'V', INST, false, r('Una criatura que puedas ver recupera 2d4 + tu modificador de aptitud mágica en PG (+2d4 por nivel de espacio por encima de 1).', 'A creature you can see regains 2d4 + your spellcasting modifier HP (+2d4 per slot level above 1).')),
  s(r('Bendición', 'Bless'), 1, ACT, ft(30), 'V, S, M', MIN1, true, r('Hasta tres criaturas suman 1d4 a sus tiradas de ataque y de salvación mientras dure. Una criatura más por nivel de espacio por encima de 1.', 'Up to three creatures add 1d4 to attack rolls and saving throws for the duration. One more creature per slot level above 1.')),
  s(r('Perdición', 'Bane'), 1, ACT, ft(30), 'V, S, M', MIN1, true, r('Hasta tres criaturas hacen una salvación de Carisma; si fallan, restan 1d4 a sus tiradas de ataque y de salvación.', 'Up to three creatures make a Charisma save; on a failure they subtract 1d4 from attack rolls and saving throws.')),
  s(r('Saeta guía', 'Guiding Bolt'), 1, ACT, ft(120), 'V, S', { es: '1 asalto', en: '1 round' }, false, r('Ataque de conjuro a distancia: 4d6 de daño radiante y el siguiente ataque contra el objetivo antes del final de tu siguiente turno tiene ventaja.', 'Ranged spell attack: 4d6 Radiant damage, and the next attack roll against the target before the end of your next turn has Advantage.')),
  s(r('Onda atronadora', 'Thunderwave'), 1, ACT, SELF, 'V, S', INST, false, r('Cubo de 15 pies desde ti: salvación de Constitución o 2d8 de daño de trueno y empujado 10 pies; mitad de daño si la supera.', '15-foot Cube from you: Constitution save or 2d8 Thunder damage and pushed 10 feet; half damage on a success.')),
  s(r('Manos ardientes', 'Burning Hands'), 1, ACT, SELF, 'V, S', INST, false, r('Cono de 15 pies: salvación de Destreza o 3d6 de daño de fuego (mitad si la supera).', '15-foot Cone: Dexterity save or 3d6 Fire damage (half on a success).')),
  s(r('Dormir', 'Sleep'), 1, ACT, ft(60), 'V, S, M', MIN1, true, r('Esfera de 5 pies: cada criatura hace una salvación de Sabiduría o queda Incapacitada hasta el final de su siguiente turno; si vuelve a fallar, cae Inconsciente. Despierta si recibe daño o alguien la sacude.', '5-foot Sphere: each creature makes a Wisdom save or is Incapacitated until the end of its next turn; if it fails again, it falls Unconscious. It wakes if it takes damage or someone shakes it.')),
  s(r('Hechizar persona', 'Charm Person'), 1, ACT, ft(30), 'V, S', HOUR1, false, r('Un humanoide hace una salvación de Sabiduría (con ventaja si lo estáis atacando) o queda Hechizado por ti. Sabe que lo hechizaste cuando termina.', 'A Humanoid makes a Wisdom save (with Advantage if you or allies are fighting it) or is Charmed by you. It knows it was charmed when the spell ends.')),
  s(r('Detectar magia', 'Detect Magic'), 1, ACT, SELF, 'V, S', MIN10, true, r('Percibes la magia a 30 pies de ti y puedes ver su aura y su escuela.', 'You sense magic within 30 feet and can see its aura and school.'), true),
  s(r('Armadura de mago', 'Mage Armor'), 1, ACT, TOUCH, 'V, S, M', H8, false, r('Una criatura sin armadura tiene CA base 13 + su modificador de Destreza.', 'An unarmored creature’s base AC becomes 13 + its Dexterity modifier.')),
  s(r('Castigo divino', 'Divine Smite'), 1, BON, SELF, 'V', INST, false, r('Justo después de impactar con un arma cuerpo a cuerpo o un ataque sin armas: el objetivo recibe 2d8 de daño radiante extra (+1d8 si es infernal o muerto viviente; +1d8 por cada nivel de espacio por encima de 1).', 'Right after you hit with a melee weapon or an Unarmed Strike: the target takes an extra 2d8 Radiant damage (+1d8 if it’s a Fiend or Undead; +1d8 per slot level above 1).')),
  s(r('Encontrar familiar', 'Find Familiar'), 1, r('1 hora', '1 hour'), ft(10), 'V, S, M', INST, false, r('Invocas un espíritu con forma de animal pequeño que te sirve: puede ayudar, explorar y compartes sus sentidos. Puede entregar tus conjuros de toque.', 'You summon a spirit in the form of a small animal that serves you: it can Help, scout and share its senses with you. It can deliver your touch spells.'), true),
  s(r('Hablar con los animales', 'Speak with Animals'), 1, ACT, SELF, 'V, S', r('10 minutos', '10 minutes'), false, r('Entiendes a las bestias y puedes comunicarte verbalmente con ellas durante la duración.', 'You can comprehend and verbally communicate with Beasts for the duration.'), true),
  s(r('Encontrar corcel', 'Find Steed'), 2, ACT, ft(30), 'V, S', INST, false, r('Invocas un espíritu con forma de montura leal (celestial, feérica o infernal) que te obedece en combate y comparte tus conjuros de efecto propio.', 'You summon a loyal otherworldly steed (celestial, fey or fiendish) that obeys you in combat and can share your self-targeting spells.')),
  s(r('Marca del cazador', 'Hunter’s Mark'), 1, BON, ft(90), 'V', HOUR1, true, r('Marcas a una criatura: tus impactos con ataques le hacen 1d6 de daño de fuerza extra y tienes ventaja en Percepción y Supervivencia para encontrarla. Si cae, puedes pasar la marca con una acción adicional.', 'You mark a creature: your attack hits deal an extra 1d6 Force damage to it and you have Advantage on Perception and Survival checks to find it. If it drops, you can move the mark as a Bonus Action.')),
  s(r('Maleficio', 'Hex'), 1, BON, ft(90), 'V, S, M', HOUR1, true, r('Maldices a una criatura: tus impactos le hacen 1d6 de daño necrótico extra y tiene desventaja en las pruebas de la característica que elijas.', 'You curse a creature: your hits deal an extra 1d6 Necrotic damage to it and it has Disadvantage on checks with the ability you choose.')),
  s(r('Escudo de la fe', 'Shield of Faith'), 1, BON, ft(60), 'V, S, M', MIN10, true, r('Una criatura gana +2 a la CA mientras dure.', 'A creature gains +2 AC for the duration.')),
  s(r('Fuego feérico', 'Faerie Fire'), 1, ACT, ft(60), 'V', MIN1, true, r('Cubo de 20 pies: salvación de Destreza o la criatura brilla; los ataques contra ella tienen ventaja y no puede beneficiarse de ser Invisible.', '20-foot Cube: Dexterity save or the creature is outlined in light; attack rolls against it have Advantage and it can’t benefit from being Invisible.')),
  s(r('Enmarañar', 'Entangle'), 1, ACT, ft(90), 'V, S', MIN1, true, r('Cuadrado de 20 pies de terreno difícil: salvación de Fuerza o la criatura queda Apresada. Puede liberarse con una prueba de Fuerza (Atletismo).', '20-foot square of Difficult Terrain: Strength save or the creature is Restrained. It can escape with a Strength (Athletics) check.')),
  s(r('Orden imperiosa', 'Command'), 1, ACT, ft(60), 'V', { es: 'Instantáneo', en: 'Instantaneous' }, false, r('Das una orden de una palabra (Acércate, Suelta, Huye, Arrodíllate, Alto). Salvación de Sabiduría o la cumple en su siguiente turno.', 'You speak a one-word command (Approach, Drop, Flee, Grovel, Halt). Wisdom save or it follows it on its next turn.')),
  s(r('Santuario', 'Sanctuary'), 1, BON, ft(30), 'V, S, M', MIN1, false, r('Quien intente atacar a la criatura protegida hace una salvación de Sabiduría o debe elegir otro objetivo. Termina si la criatura protegida ataca o lanza un conjuro que afecte a un enemigo.', 'Anyone who tries to attack the warded creature makes a Wisdom save or must choose another target. It ends if the warded creature attacks or casts a spell that affects an enemy.')),
  s(r('Heroísmo', 'Heroism'), 1, ACT, TOUCH, 'V, S', MIN1, true, r('La criatura es inmune a Asustado y gana PG temporales iguales a tu modificador de aptitud mágica al inicio de cada uno de sus turnos.', 'The creature is immune to Frightened and gains Temporary HP equal to your spellcasting modifier at the start of each of its turns.')),
  s(r('Caída de pluma', 'Feather Fall'), 1, REA, ft(60), 'V, M', MIN1, false, r('Hasta cinco criaturas que caen descienden a 60 pies por asalto y no reciben daño por caída.', 'Up to five falling creatures descend at 60 feet per round and take no falling damage.')),
  s(r('Infligir heridas', 'Inflict Wounds'), 1, ACT, TOUCH, 'V, S', INST, false, r('El objetivo hace una salvación de Constitución o recibe 2d10 de daño necrótico (mitad si la supera).', 'The target makes a Constitution save or takes 2d10 Necrotic damage (half on a success).')),

  // Nivel 2
  s(r('Paso brumoso', 'Misty Step'), 2, BON, SELF, 'V', INST, false, r('Te teletransportas hasta 30 pies a un espacio libre que puedas ver.', 'You teleport up to 30 feet to an unoccupied space you can see.')),
  s(r('Inmovilizar persona', 'Hold Person'), 2, ACT, ft(60), 'V, S, M', MIN1, true, r('Un humanoide hace una salvación de Sabiduría o queda Paralizado. Repite la salvación al final de cada uno de sus turnos.', 'A Humanoid makes a Wisdom save or is Paralyzed. It repeats the save at the end of each of its turns.')),
  s(r('Invisibilidad', 'Invisibility'), 2, ACT, TOUCH, 'V, S, M', HOUR1, true, r('Una criatura gana la condición Invisible. Termina si ataca, hace daño o lanza un conjuro.', 'A creature has the Invisible condition. It ends if the target attacks, deals damage or casts a spell.')),
  s(r('Arma espiritual', 'Spiritual Weapon'), 2, BON, ft(60), 'V, S', MIN1, true, r('Un arma espectral flotante: al lanzarlo y como acción adicional después, ataque de conjuro cuerpo a cuerpo de 1d8 + tu modificador de fuerza. Puedes moverla 20 pies.', 'A floating spectral weapon: when cast and as a Bonus Action later, a melee spell attack for 1d8 + your spellcasting modifier Force damage. You can move it 20 feet.')),
  s(r('Rayo abrasador', 'Scorching Ray'), 2, ACT, ft(120), 'V, S', INST, false, r('Tres rayos de fuego: un ataque de conjuro a distancia por rayo, 2d6 de daño de fuego cada uno.', 'Three fiery rays: one ranged spell attack per ray, 2d6 Fire damage each.')),
  s(r('Romper', 'Shatter'), 2, ACT, ft(60), 'V, S, M', INST, false, r('Esfera de 10 pies: salvación de Constitución o 3d8 de daño de trueno (mitad si la supera). Desventaja para criaturas de piedra, cristal o metal.', '10-foot Sphere: Constitution save or 3d8 Thunder damage (half on a success). Creatures made of stone, crystal or metal have Disadvantage.')),
  s(r('Ayuda', 'Aid'), 2, ACT, ft(30), 'V, S, M', H8, false, r('Hasta tres criaturas aumentan sus PG máximos y actuales en 5 (+5 por nivel de espacio por encima de 2).', 'Up to three creatures increase their HP maximum and current HP by 5 (+5 per slot level above 2).')),
  s(r('Restablecimiento menor', 'Lesser Restoration'), 2, BON, TOUCH, 'V, S', INST, false, r('Termina una de estas condiciones: Cegado, Ensordecido, Paralizado o Envenenado.', 'Ends one condition: Blinded, Deafened, Paralyzed or Poisoned.')),
  s(r('Imagen múltiple', 'Mirror Image'), 2, ACT, SELF, 'V, S', MIN1, false, r('Tres duplicados ilusorios: cuando te atacan, tira un d6 por duplicado; con 3 o más el ataque impacta a un duplicado y lo destruye.', 'Three illusory duplicates: when attacked, roll a d6 per duplicate; on a 3 or higher the attack hits and destroys a duplicate instead.')),
  s(r('Telaraña', 'Web'), 2, ACT, ft(60), 'V, S, M', HOUR1, true, r('Cubo de 20 pies de telarañas: terreno difícil y salvación de Destreza o la criatura queda Apresada.', '20-foot Cube of webs: Difficult Terrain, and a Dexterity save or the creature is Restrained.')),
  s(r('Oscuridad', 'Darkness'), 2, ACT, ft(60), 'V, M', { es: '10 minutos', en: '10 minutes' }, true, r('Esfera de 15 pies de oscuridad mágica: la visión en la oscuridad no ve a través.', '15-foot Sphere of magical darkness: Darkvision can’t see through it.')),
  s(r('Silencio', 'Silence'), 2, ACT, ft(120), 'V, S', MIN10, true, r('Esfera de 20 pies donde no hay sonido: no se pueden lanzar conjuros con componente verbal dentro.', '20-foot Sphere with no sound: spells with a Verbal component can’t be cast inside.'), true),
  s(r('Pasar sin dejar rastro', 'Pass without Trace'), 2, ACT, SELF, 'V, S, M', HOUR1, true, r('Tú y tus aliados a 30 pies tenéis +10 en pruebas de Destreza (Sigilo) y no dejáis rastro.', 'You and allies within 30 feet have a +10 bonus to Dexterity (Stealth) checks and leave no tracks.')),
  s(r('Rayo de luna', 'Moonbeam'), 2, ACT, ft(120), 'V, S, M', MIN1, true, r('Cilindro de 5 pies de luz: salvación de Constitución o 2d10 de daño radiante (mitad si la supera). Puedes moverlo 60 pies como acción adicional.', '5-foot Cylinder of light: Constitution save or 2d10 Radiant damage (half on a success). You can move it 60 feet as a Bonus Action.')),
  s(r('Piel robliza', 'Barkskin'), 2, BON, TOUCH, 'V, S, M', HOUR1, false, r('La CA de la criatura no puede ser inferior a 17.', 'The creature’s AC can’t be less than 17.')),
  s(r('Sugestión', 'Suggestion'), 2, ACT, ft(30), 'V, M', H8, true, r('Sugieres un curso de acción razonable; salvación de Sabiduría o la criatura lo sigue.', 'You suggest a reasonable course of action; on a failed Wisdom save the creature pursues it.')),

  // Nivel 3
  s(r('Bola de fuego', 'Fireball'), 3, ACT, ft(150), 'V, S, M', INST, false, r('Esfera de 20 pies: salvación de Destreza o 8d6 de daño de fuego (mitad si la supera). +1d6 por nivel de espacio por encima de 3.', '20-foot Sphere: Dexterity save or 8d6 Fire damage (half on a success). +1d6 per slot level above 3.')),
  s(r('Contraconjuro', 'Counterspell'), 3, REA, ft(60), 'S', INST, false, r('Cuando ves a una criatura lanzar un conjuro: hace una salvación de Constitución o el conjuro falla y no gasta el espacio.', 'When you see a creature casting a spell: it makes a Constitution save or the spell fails and the slot isn’t expended.')),
  s(r('Celeridad', 'Haste'), 3, ACT, ft(30), 'V, S, M', MIN1, true, r('Velocidad doble, +2 a la CA, ventaja en salvaciones de Destreza y una acción adicional limitada por turno. Al terminar, el objetivo no puede moverse ni actuar hasta después de su siguiente turno.', 'Doubled Speed, +2 AC, Advantage on Dexterity saves and an extra limited action each turn. When it ends, the target can’t move or act until after its next turn.')),
  s(r('Volar', 'Fly'), 3, ACT, TOUCH, 'V, S, M', MIN10, true, r('Una criatura gana velocidad de vuelo de 60 pies.', 'A creature gains a Fly Speed of 60 feet.')),
  s(r('Revivificar', 'Revivify'), 3, ACT, TOUCH, 'V, S, M', INST, false, r('Devuelve a la vida con 1 PG a una criatura que haya muerto hace como mucho 1 minuto. Consume un diamante de 300 po.', 'Returns to life with 1 HP a creature that died within the last minute. Consumes a diamond worth 300+ GP.')),
  s(r('Espíritus guardianes', 'Spirit Guardians'), 3, ACT, SELF, 'V, S, M', { es: '10 minutos', en: '10 minutes' }, true, r('Emanación de 15 pies: los enemigos que entren o terminen su turno dentro hacen una salvación de Sabiduría o reciben 3d8 de daño radiante o necrótico (mitad si la superan); su velocidad se reduce a la mitad.', '15-foot Emanation: enemies entering or ending their turn there make a Wisdom save or take 3d8 Radiant or Necrotic damage (half on a success); their Speed is halved.')),
  s(r('Relámpago', 'Lightning Bolt'), 3, ACT, SELF, 'V, S, M', INST, false, r('Línea de 100 pies: salvación de Destreza o 8d6 de daño de relámpago (mitad si la supera).', '100-foot Line: Dexterity save or 8d6 Lightning damage (half on a success).')),
  s(r('Disipar magia', 'Dispel Magic'), 3, ACT, ft(120), 'V, S', INST, false, r('Termina los conjuros de nivel 3 o menos sobre un objetivo. Para los de nivel superior haces una prueba con tu aptitud mágica (CD 10 + nivel del conjuro).', 'Ends spells of level 3 or lower on a target. For higher-level spells, make a spellcasting ability check (DC 10 + the spell’s level).')),
  s(r('Patrón hipnótico', 'Hypnotic Pattern'), 3, ACT, ft(120), 'S, M', MIN1, true, r('Cubo de 30 pies: salvación de Sabiduría o la criatura queda Hechizada e Incapacitada con velocidad 0. Termina si recibe daño o alguien la sacude.', '30-foot Cube: Wisdom save or the creature is Charmed and Incapacitated with Speed 0. It ends if it takes damage or someone shakes it.')),

  // Nivel 4-5
  s(r('Polimorfar', 'Polymorph'), 4, ACT, ft(60), 'V, S, M', HOUR1, true, r('Transformas a una criatura en una bestia (salvación de Sabiduría si no está dispuesta). Gana PG temporales iguales a los de la bestia.', 'You turn a creature into a Beast (Wisdom save if unwilling). It gains Temporary HP equal to the Beast’s HP.')),
  s(r('Invisibilidad mayor', 'Greater Invisibility'), 4, ACT, TOUCH, 'V, S', MIN1, true, r('Una criatura es Invisible mientras dure, aunque ataque o lance conjuros.', 'A creature has the Invisible condition for the duration, even if it attacks or casts spells.')),
  s(r('Puerta dimensional', 'Dimension Door'), 4, ACT, ft(500), 'V', INST, false, r('Te teletransportas hasta 500 pies, y puedes llevar a una criatura voluntaria contigo.', 'You teleport up to 500 feet and can bring one willing creature with you.')),
  s(r('Destierro', 'Banishment'), 4, ACT, ft(30), 'V, S, M', MIN1, true, r('Salvación de Carisma o la criatura es enviada a un semiplano (o a su plano de origen si es extraplanar y dura todo el minuto).', 'Charisma save or the creature is sent to a demiplane (or to its home plane if it’s extraplanar and the spell lasts the full minute).')),
  s(r('Cono de frío', 'Cone of Cold'), 5, ACT, SELF, 'V, S, M', INST, false, r('Cono de 60 pies: salvación de Constitución o 8d8 de daño de frío (mitad si la supera).', '60-foot Cone: Constitution save or 8d8 Cold damage (half on a success).')),
  s(r('Inmovilizar monstruo', 'Hold Monster'), 5, ACT, ft(90), 'V, S, M', MIN1, true, r('Como Inmovilizar persona, pero afecta a cualquier criatura.', 'Like Hold Person, but affects any creature.')),
];

/** Todos los conjuros: los escritos a mano (con resumen propio) y los generados del SRD 5.2 y del PHB 2024 */
export const SPELLS: SpellInfo[] = [...HAND_SPELLS, ...GEN_SPELLS];

const key = (n: string) => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const byKey = (k: string) => SPELLS.find((sp) => key(sp.name.es) === k || key(sp.name.en) === k);

/** Magos de los nombres del Manual del Jugador 2024 que el SRD quita («Tasha's Hideous Laughter» → «Hideous Laughter») */
const OWNER = /\b(?:de )?(?:tasha|tenser|melf|bigby|otiluke|leomund|mordenkainen|evard|rary|drawmij|nystul|otto)s?\b/g;
/** Los que además cambian de nombre en el SRD */
const OWNER_ALIAS: Record<string, string> = {
  hand: 'Arcane Hand', mano: 'Arcane Hand', sword: 'Arcane Sword', espada: 'Arcane Sword',
  'magic aura': 'Arcanist’s Magic Aura', 'aura magica': 'Arcanist’s Magic Aura', 'choza diminuta': 'Tiny Hut',
};

/** Busca un conjuro por su nombre en español o inglés (también con el mago del nombre: «Risa horrible de Tasha») */
export function findSpell(name: string): SpellInfo | undefined {
  const k = key(name);
  if (!k) return undefined;
  const hit = byKey(k);
  if (hit) return hit;
  const bare = k.replace(OWNER, ' ').replace(/\s+/g, ' ').trim();
  if (!bare || bare === k) return undefined;
  return byKey(bare) ?? (OWNER_ALIAS[bare] ? byKey(key(OWNER_ALIAS[bare])) : undefined);
}

/**
 * Conjuro de la ficha al día con la base de 2024: nivel, tiempo de lanzamiento, alcance, componentes, concentración y
 * ritual salen de la base (así no quedan datos de 2014 de fichas importadas o antiguas). El nombre y las notas no se tocan.
 */
export function refreshSpell<S extends { name: string; level: number; castingTime: string; range: string; concentration: boolean; ritual?: boolean; material?: boolean; components?: string }>(sp: S): S {
  const info = findSpell(sp.name);
  if (!info) return sp;
  return { ...sp, level: info.level, castingTime: L(info.time), range: L(info.range), components: info.components, material: info.components.includes('M'), concentration: info.concentration, ritual: info.ritual };
}

export interface SpellDice {
  /** Hace daño o cura */
  kind: 'damage' | 'heal';
  /** Dados que tirar, ya con el espacio usado, el nivel del personaje (trucos) y el modificador si lo suma: «4d8+3» */
  expr: string;
  /** Pide tirada de ataque de conjuro */
  attack: boolean;
  /** Pide salvación al objetivo */
  save: boolean;
}

const MOD_TEXT = '(\\s*\\+\\s*your spellcasting(?: ability)? modifier|\\s+plus your spellcasting ability modifier)?';
const DAMAGE_RE = new RegExp(`(\\d+)d(\\d+)(?:\\s*\\+\\s*(\\d+))?${MOD_TEXT}\\s+(?:[A-Za-z]+\\s+){0,2}?(?:damage|acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\\b`, 'i');
const HEAL_RE = new RegExp(`regains?\\s+(?:Hit Points equal to\\s+)?(\\d+)d(\\d+)(?:\\s*\\+\\s*(\\d+))?${MOD_TEXT}`, 'i');
const UPCAST_RE = /(?:\+|increases by )(\d+)d(\d+)\s*(?:for each|per)\s*(?:spell )?slot level above (\d)/i;

/**
 * Dados de daño o curación de un conjuro de la base (reglas 2024), para tirarlos en combate: suma los del espacio de
 * nivel superior y, en los trucos, los del nivel del personaje (5, 11 y 17). null si el conjuro no hace ni una cosa ni otra.
 */
/** Qué tirada pide un conjuro: ataque de conjuro o salvación de los objetivos (aunque no haga daño, como Risa horrible) */
export const spellRolls = (info: SpellInfo): { attack: boolean; save: boolean } => ({
  attack: /spell attack/i.test(info.text.en),
  save: /\bsave\b|saving throw/i.test(info.text.en),
});

export function spellDice(info: SpellInfo, o: { charLevel: number; slot?: number; mod?: number }): SpellDice | null {
  const t = info.text.en;
  const dmg = t.match(DAMAGE_RE);
  const heal = dmg ? null : t.match(HEAL_RE);
  const m = dmg ?? heal;
  if (!m) return null;
  let count = Number(m[1]);
  const size = Number(m[2]);
  const flat = Number(m[3] ?? 0);
  const addMod = !!m[4];
  // Trucos: más dados al subir de nivel (salvo los que suman rayos, como Descarga sobrenatural)
  if (info.level === 0 && /level 5|levels 5|scales/i.test(t) && !/\bbeams?\b/i.test(t)) count *= 1 + [5, 11, 17].filter((l) => o.charLevel >= l).length;
  let extra = '';
  const up = t.match(UPCAST_RE);
  if (up && o.slot && o.slot > Number(up[3])) {
    const n = Number(up[1]) * (o.slot - Number(up[3]));
    if (Number(up[2]) === size) count += n; else extra = `+${n}d${up[2]}`;
  }
  const bonus = flat + (addMod ? o.mod ?? 0 : 0);
  return {
    kind: dmg ? 'damage' : 'heal',
    expr: `${count}d${size}${extra}${bonus ? (bonus > 0 ? `+${bonus}` : `${bonus}`) : ''}`,
    ...spellRolls(info),
  };
}

/** Componentes de un conjuro de la ficha: los guardados, los de la base de datos o al menos la M si se marcó material */
export function spellComponents(sp: { name: string; components?: string; material?: boolean }): string {
  if (sp.components?.trim()) return sp.components;
  const info = findSpell(sp.name);
  if (info) return info.components;
  return sp.material ? 'M' : '';
}
