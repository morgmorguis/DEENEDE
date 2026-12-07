// Resumen narrativo de un combate a partir de su registro: sin IA (frases generadas aquí) o con IA
// (se prepara el registro en texto para que Claude lo cuente como un relato).
import type { LogEvent } from './protocol';
import { secretIds } from './room';
import { T } from '../i18n';
import type { StoryScene } from './storyPrompt';

/**
 * Eventos del último combate (desde su «empieza» hasta su «termina»), sin lo deshecho ni las criaturas que
 * siguen ocultas (el resumen se comparte con los jugadores: no debe destapar sorpresas del DM).
 */
export function lastCombat(log: LogEvent[], order: { id: string; hidden?: boolean }[] = []): LogEvent[] {
  const start = log.map((e) => e.kind).lastIndexOf('start');
  const slice = start >= 0 ? log.slice(start) : log;
  const end = slice.findIndex((e, i) => i > 0 && e.kind === 'start');
  const secret = secretIds(log, order);
  return (end > 0 ? slice.slice(0, end) : slice).filter((e) => !e.undone && !(e.actorId && secret.has(e.actorId)) && !(e.targetId && secret.has(e.targetId)));
}

/** El registro en líneas de texto sencillas (para la IA o para guardarlo) */
export function combatTranscript(events: LogEvent[]): string {
  return events.map((e) => {
    const how = [e.reaction ? 'reaction' : '', e.action ?? '', e.weapon ?? '', e.spell ?? ''].filter(Boolean).join(', ');
    const w = how ? ` [${how}]` : '';
    switch (e.kind) {
      case 'hit': return `${e.actor} hits ${e.target}${w} for ${e.amount} damage${e.crit ? ' (critical)' : ''}${e.text ? ` (${e.text})` : ''}`;
      case 'miss': return `${e.actor} misses${e.target ? ` ${e.target}` : ''}${w}${e.text ? ` (${e.text})` : ''}`;
      case 'heal': return `${e.actor} heals ${e.target}${w} for ${e.amount} HP`;
      case 'hurt': return `${e.actor} takes ${e.amount} damage`;
      case 'other': return `${e.actor}${e.action ? ` uses ${e.action}` : ''}${e.spell ? ` (${e.spell})` : ''}${e.target ? ` on ${e.target}` : ''}${e.text ? `: ${e.text}` : ''}`;
      case 'down': return `${e.target} falls${e.actor ? ` (final blow by ${e.actor})` : ''}`;
      case 'round': return `--- Round ${e.round} ---`;
      case 'add': return `${e.target} joins the fight`;
      case 'reveal': return `${e.target} appears from hiding`;
      case 'start': return 'Combat starts';
      case 'end': return 'Combat ends';
      default: return '';
    }
  }).filter(Boolean).join('\n');
}

const pick = <X,>(arr: X[], i: number) => arr[i % arr.length];

/** Dónde y cómo fue el combate: lo pregunta la app antes de escribir el resumen */
export type { StoryScene };

/** Fuerza de un golpe sin números: según la vida máxima del objetivo (si se sabe) o el daño a secas */
export type BlowSize = 'light' | 'solid' | 'heavy' | 'brutal';
export function blowSize(e: Pick<LogEvent, 'amount' | 'after'>): BlowSize {
  const amt = e.amount ?? 0;
  const max = Number(e.after?.match(/\/(\d+)/)?.[1]);
  if (max > 0) {
    const r = amt / max;
    return r >= 0.6 ? 'brutal' : r >= 0.35 ? 'heavy' : r >= 0.12 ? 'solid' : 'light';
  }
  return amt >= 20 ? 'brutal' : amt >= 12 ? 'heavy' : amt >= 5 ? 'solid' : 'light';
}

const ORD_ES = ['primer', 'segund', 'tercer', 'cuart', 'quint', 'sext', 'séptim', 'octav', 'noven', 'décim'];
const ORD_EN = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];

/**
 * Nombre para contarlo sin cifras: «Goblin guerrero 2» → «el segundo Goblin guerrero», «Rata gigante 3» →
 * «la tercera Rata gigante» (los demás nombres, tal cual). Más allá del décimo se queda el número.
 */
export function storyName(name: string): string {
  const m = name.match(/^(.+?)\s+(\d{1,2})$/);
  const n = m ? Number(m[2]) : 0;
  if (!m || n < 1 || n > 10) return name;
  const base = m[1];
  const fem = /a$/i.test(base.split(/\s+/)[0]);
  // «el primer», «el tercer» (delante del nombre), «el segundo», «la primera»…
  const es = fem ? `la ${ORD_ES[n - 1]}a` : `el ${ORD_ES[n - 1]}${n === 1 || n === 3 ? '' : 'o'}`;
  return T(`${es} ${base}`, `the ${ORD_EN[n - 1]} ${base}`);
}

/** «A, B y C» */
const listNames = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${T('y', 'and')} ${xs[xs.length - 1]}`);
/** Mayúscula al principio de la frase (también tras «¡» o ««») y «de el» → «del», «a el» → «al» */
const sentence = (x: string) => x.replace(/\b([Dd])e el\b/g, '$1el').replace(/\b([Aa]) el\b/g, '$1l').replace(/^([¡«“"]?)(\p{L})/u, (_, p: string, l: string) => p + l.toUpperCase());
const endDot = (x: string) => (/[.!?…»”]$/.test(x.trim()) ? x.trim() : `${x.trim()}.`);

/** El registro contado para la IA, sin números: cuánto daño se describe con palabras (golpe ligero, devastador…) */
export function storyTranscript(events: LogEvent[]): string {
  const size: Record<BlowSize, string> = {
    light: 'a light blow, barely a scratch',
    solid: 'a solid, painful blow',
    heavy: 'a heavy blow that badly wounded them',
    brutal: 'a devastating blow that almost broke them',
  };
  const n = storyName;
  return events.map((e) => {
    const how = [e.reaction ? 'as a reaction' : '', e.weapon ? `with ${e.weapon}` : '', e.spell ? `casting ${e.spell}` : ''].filter(Boolean).join(', ');
    const w = how ? ` (${how})` : '';
    const note = e.text ? ` — note: ${e.text}` : '';
    switch (e.kind) {
      case 'hit': return `${n(e.actor ?? '')} hits ${n(e.target ?? '')}${w}: ${e.crit ? 'CRITICAL HIT, an exceptionally powerful and precise strike — ' : ''}${size[blowSize(e)]}${note}`;
      case 'miss': return `${n(e.actor ?? '')} attacks${e.target ? ` ${n(e.target)}` : ''}${w} but misses${note}`;
      case 'heal': return `${n(e.actor ?? '')} heals ${n(e.target ?? '')}${w}: ${blowSize(e) === 'light' ? 'closes a few wounds' : 'restores much of their strength'}`;
      case 'hurt': return `${n(e.actor ?? '')} gets hurt${note}`;
      case 'other': return `${n(e.actor ?? '')}${e.action ? ` does: ${e.action}` : ''}${e.spell ? ` (${e.spell})` : ''}${e.target ? ` on ${n(e.target)}` : ''}${e.text ? `: ${e.text}` : ''}`;
      case 'down': return `${n(e.target ?? '')} falls${e.actor ? ` (final blow by ${n(e.actor)})` : ''}`;
      case 'round': return '--- the fight goes on ---';
      case 'add': return `${n(e.target ?? '')} joins the fight`;
      case 'reveal': return `${n(e.target ?? '')} appears from hiding`;
      case 'start': return 'The fight starts';
      case 'end': return 'The fight ends';
      default: return '';
    }
  }).filter(Boolean).join('\n');
}

/** Resumen sin IA, en forma de historia y sin números: dónde fue, los golpes (con su fuerza), las curaciones y quién cayó */
export function localNarrative(events: LogEvent[], scene: StoryScene = { place: '' }): { title: string; text: string } {
  const paras: string[][] = [[]];
  const say = (x: string) => { if (x.trim()) paras[paras.length - 1].push(sentence(endDot(x))); };
  const n = storyName;
  const enemiesRaw = [...new Set(events.filter((e) => e.kind === 'add' || e.kind === 'reveal').map((e) => e.target!).filter(Boolean))];
  // Los héroes: quien actúa sin ser enemigo y quien recibe los golpes de los enemigos (aunque no llegue a actuar)
  const heroesRaw = [...new Set(events.flatMap((e) => [
    ...(['hit', 'miss', 'heal', 'other'].includes(e.kind) && e.actor && !enemiesRaw.includes(e.actor) ? [e.actor] : []),
    ...(['hit', 'miss'].includes(e.kind) && e.actor && enemiesRaw.includes(e.actor) && e.target && !enemiesRaw.includes(e.target) ? [e.target] : []),
  ]))];
  const place = scene.place.trim();
  const context = scene.context?.trim();
  // Comienzo: el ambiente, el lugar y quién se enfrentó a quién
  if (context) say(context);
  const who = heroesRaw.length ? listNames(heroesRaw.map(n)) : T('el grupo', 'the party');
  // «se enfrentaron al primer Goblin y al segundo Goblin»: la «a» delante de cada uno
  const foes = listNames(enemiesRaw.map((x) => T(`a ${n(x)}`, n(x))));
  const faced = heroesRaw.length > 1 ? T('se enfrentaron', 'faced') : T('se enfrentó', 'faced');
  if (foes) say(place ? T(`En ${place}, ${who} ${faced} ${foes}`, `At ${place}, ${who} ${faced} ${foes}`) : `${who} ${faced} ${foes}`);
  else if (place) say(T(`La lucha estalló en ${place}`, `The fight broke out at ${place}`));
  let i = 0;
  const missStreak = new Map<string, number>();
  for (const e of events) {
    i++;
    const actor = n(e.actor ?? '');
    const target = n(e.target ?? '');
    if (e.kind === 'round' && paras[paras.length - 1].length) {
      paras.push([]);
      say(pick([T('La batalla continuó', 'The battle went on'), T('Nadie bajó la guardia', 'Nobody lowered their guard'), T('El choque siguió sin tregua', 'The clash went on without respite'), T('Los dos bandos volvieron a la carga', 'Both sides charged again')], i));
    } else if (e.kind === 'hit') {
      const with_ = e.spell ? T(` con ${e.spell}`, ` with ${e.spell}`) : e.weapon ? T(` con su ${e.weapon.toLowerCase()}`, ` with their ${e.weapon.toLowerCase()}`) : '';
      const saved = /salv|saved/i.test(e.text ?? '') ? T(`, aunque ${target} logró esquivar parte del golpe`, `, though ${target} managed to avoid part of it`) : '';
      const size = blowSize(e);
      // Si el golpe lo deja a 0, la frase siguiente («cayó ante…») ya lo cuenta
      const killed = /^0(\/|\s|$)/.test(e.after ?? '');
      if (e.crit) {
        say(pick([
          T(`${actor} encontró un hueco en la defensa de ${target} y le asestó${with_} un golpe crítico, de una fuerza descomunal${saved}`, `${actor} found a gap in ${target}’s guard and landed${with_} a critical blow of tremendous force${saved}`),
          T(`Con un ataque perfecto, ${actor} golpeó a ${target}${with_} donde más dolía: un impacto crítico que hizo temblar el suelo${saved}`, `With a perfect strike, ${actor} hit ${target}${with_} where it hurt most: a critical impact that shook the ground${saved}`),
        ], i));
      } else if (size === 'brutal') {
        say(pick([(killed ? T(`${actor} descargó${with_} un golpe devastador sobre ${target}${saved}`, `${actor} brought down${with_} a devastating blow on ${target}${saved}`) : T(`${actor} descargó${with_} un golpe devastador sobre ${target}, que estuvo a punto de desplomarse${saved}`, `${actor} brought down${with_} a devastating blow on ${target}, who nearly collapsed${saved}`)), T(`${actor} castigó a ${target}${with_} con una violencia terrible${saved}`, `${actor} battered ${target}${with_} with terrible violence${saved}`)], i));
      } else if (size === 'heavy') {
        say(pick([T(`${actor} hirió de gravedad a ${target}${with_}${saved}`, `${actor} badly wounded ${target}${with_}${saved}`), T(`${actor} abrió una herida profunda a ${target}${with_}${saved}`, `${actor} opened a deep wound on ${target}${with_}${saved}`)], i));
      } else if (size === 'solid') {
        say(pick([T(`${actor} acertó de lleno a ${target}${with_}${saved}`, `${actor} struck ${target} cleanly${with_}${saved}`), T(`${actor} hirió a ${target}${with_}${saved}`, `${actor} wounded ${target}${with_}${saved}`)], i));
      } else {
        say(pick([T(`${actor} apenas rozó a ${target}${with_}: poco más que un rasguño${saved}`, `${actor} barely grazed ${target}${with_}: little more than a scratch${saved}`), T(`${actor} arañó a ${target}${with_}, sin hacerle mucho daño${saved}`, `${actor} nicked ${target}${with_} without doing much harm${saved}`)], i));
      }
      missStreak.delete(`${e.actor}>${e.target}`);
    } else if (e.kind === 'miss') {
      const k = `${e.actor}>${e.target}`;
      const c = (missStreak.get(k) ?? 0) + 1;
      missStreak.set(k, c);
      if (c === 1) say(e.target ? pick([T(`${actor} intentó golpear a ${target}, pero falló`, `${actor} tried to hit ${target}, but missed`), T(`El ataque de ${actor} contra ${target} solo encontró el aire`, `${actor}’s attack on ${target} found nothing but air`)], i) : T(`${actor} lo intentó, sin suerte`, `${actor} tried, without luck`));
      else if (c === 2) say(T(`${actor} volvió a fallar contra ${e.target ? target : 'su enemigo'}`, `${actor} missed ${e.target ? target : 'the enemy'} again`));
    } else if (e.kind === 'heal') {
      const big = blowSize(e) !== 'light';
      const with_ = e.spell ? T(` con ${e.spell}`, ` with ${e.spell}`) : '';
      say(e.actor === e.target
        ? (big ? T(`${actor} recuperó buena parte de sus fuerzas${with_}`, `${actor} regained much of their strength${with_}`) : T(`${actor} cerró algunas de sus heridas${with_}`, `${actor} closed some of their wounds${with_}`))
        : (big ? T(`${actor} devolvió las fuerzas a ${target}${with_}`, `${actor} restored ${target}’s strength${with_}`) : T(`${actor} curó algunas heridas de ${target}${with_}`, `${actor} tended some of ${target}’s wounds${with_}`)));
    } else if (e.kind === 'hurt') {
      say(T(`${actor} sufrió heridas${e.text ? ` (${e.text})` : ''}`, `${actor} got hurt${e.text ? ` (${e.text})` : ''}`));
    } else if (e.kind === 'down') {
      say(e.actor ? pick([T(`¡${actor} derrotó a ${target}!`, `${actor} defeated ${target}!`), T(`${target} cayó ante ${actor}`, `${target} fell before ${actor}`)], i) : T(`${target} cayó`, `${target} fell`));
    } else if (e.kind === 'other' && e.action) {
      const a = e.action;
      const s = a === 'esconderse' ? T(`${actor} se escondió entre las sombras${e.text ? ` (${e.text})` : ''}`, `${actor} hid in the shadows${e.text ? ` (${e.text})` : ''}`)
        : a === 'correr' ? T(`${actor} echó a correr`, `${actor} dashed`)
        : a === 'destrabarse' ? T(`${actor} se apartó con cuidado del combate`, `${actor} carefully disengaged`)
        : a === 'esquivar' ? T(`${actor} se concentró en esquivar`, `${actor} focused on dodging`)
        : a === 'ayudar' ? T(`${actor} ayudó a ${e.target ? target : 'un aliado'}`, `${actor} helped ${e.target ? target : 'an ally'}`)
        : a === 'influir' ? T(`${actor} intentó convencer a ${e.target ? target : 'sus enemigos'}${e.text ? `: «${e.text}»` : ''}`, `${actor} tried to sway ${e.target ? target : 'the enemies'}${e.text ? `: “${e.text}”` : ''}`)
        : a === 'magia' || a === 'reaccion_conjuro' ? T(`${actor} lanzó ${e.spell ?? 'un conjuro'}${e.target ? ` sobre ${target}` : ''}`, `${actor} cast ${e.spell ?? 'a spell'}${e.target ? ` on ${target}` : ''}`)
        : a === 'agarrar' ? T(`${actor} agarró a ${target}`, `${actor} grappled ${target}`)
        : a === 'empujar' ? T(`${actor} empujó a ${target}`, `${actor} shoved ${target}`)
        : a === 'hablar' && e.text ? T(`${actor} gritó: «${e.text}»`, `${actor} shouted: “${e.text}”`)
        : e.text ? `${actor}: ${e.text}` : '';
      say(s);
    } else if (e.kind === 'other' && e.text) {
      say(`${actor}: ${e.text}`);
    } else if (e.kind === 'reveal') {
      say(T(`De repente, ¡apareció ${target}!`, `Suddenly, ${target} appeared!`));
    }
  }
  // Desenlace, sin cifras
  const dealt = new Map<string, number>();
  for (const e of events) if (e.kind === 'hit' && e.actor) dealt.set(e.actor, (dealt.get(e.actor) ?? 0) + (e.amount ?? 0));
  const best = [...dealt.entries()].sort((a, b) => b[1] - a[1])[0];
  const fallen = new Set(events.filter((e) => e.kind === 'down' && e.target).map((e) => e.target!));
  const fallenEnemies = enemiesRaw.filter((x) => fallen.has(x)).length;
  const fallenHeroes = heroesRaw.filter((x) => fallen.has(x)).map(n);
  paras.push([]);
  say(!enemiesRaw.length ? '' : fallenEnemies === enemiesRaw.length
    ? T('Cuando el polvo se asentó, no quedaba en pie ninguno de sus enemigos', 'When the dust settled, none of their enemies was left standing')
    : fallenEnemies ? T('Cuando terminó la lucha, parte de los enemigos yacía en el suelo', 'When the fight ended, some of the enemies lay on the ground')
      : T('La lucha terminó sin que cayera ninguno de sus enemigos', 'The fight ended without any of their enemies falling'));
  if (fallenHeroes.length) say(T(`${listNames(fallenHeroes)} ${fallenHeroes.length > 1 ? 'acabaron' : 'acabó'} malherido${fallenHeroes.length > 1 ? 's' : ''} en el suelo`, `${listNames(fallenHeroes)} ended up badly wounded on the ground`));
  if (best && dealt.size > 1) say(T(`${n(best[0])} fue quien más castigo infligió`, `${n(best[0])} was the one who dealt the most punishment`));
  const title = place ? T(`La batalla de ${place}`, `The battle of ${place}`)
    : enemiesRaw.length ? T(`Combate contra ${listNames(enemiesRaw.slice(0, 3).map(n))}${enemiesRaw.length > 3 ? '…' : ''}`, `Fight against ${listNames(enemiesRaw.slice(0, 3).map(n))}${enemiesRaw.length > 3 ? '…' : ''}`) : T('Crónica del combate', 'Combat chronicle');
  return { title: sentence(title), text: paras.filter((p) => p.length).map((p) => p.join(' ')).join('\n\n') };
}
