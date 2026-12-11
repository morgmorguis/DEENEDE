/**
 * Sonidos de la app (0.36.0). Los archivos están en public/sonidos/ y los eligió el usuario escuchando muestras
 * (scripts/sonido/: los de golpe, crítico, cura y ensangrentado son sintetizados; el resto, Stable Audio 3).
 * Ajustes → Sonido: todo el sonido sí/no, sonidos del combate sí/no y volumen.
 * Los navegadores no dejan sonar nada hasta que se toca la pantalla una vez: `installAudioUnlock` lo despierta.
 */
import { useStore } from './store';
import type { CombatFxEvent } from './party/combatFx';

export type SoundId = 'golpe' | 'critico' | 'fallo' | 'cura' | 'ensangrentado' | 'turno' | 'nivel'
  | 'victoria-1' | 'victoria-2' | 'victoria-3' | 'derrotado-1' | 'derrotado-2' | 'derrotado-3' | 'presentacion-1' | 'presentacion-2' | 'presentacion-3';

/** Sonidos del combate: se callan con «Sonidos del combate» desactivado (de momento todos lo son) */
export const COMBAT_SOUNDS: SoundId[] = ['golpe', 'critico', 'fallo', 'cura', 'ensangrentado', 'turno',
  'victoria-1', 'victoria-2', 'victoria-3', 'derrotado-1', 'derrotado-2', 'derrotado-3', 'presentacion-1', 'presentacion-2', 'presentacion-3'];
const COMBAT: ReadonlySet<SoundId> = new Set(COMBAT_SOUNDS);

export const DEFAULT_VOLUME = 0.8;

let ctx: AudioContext | null = null;
const cache = new Map<SoundId, Promise<AudioBuffer | null>>();

function audio(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); } catch { return null; }
  return ctx;
}

function load(id: SoundId): Promise<AudioBuffer | null> {
  let p = cache.get(id);
  if (!p) {
    const c = audio();
    p = !c ? Promise.resolve(null)
      : fetch(`sonidos/${id}.mp3`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((b) => c.decodeAudioData(b))
        .catch(() => { cache.delete(id); return null; });
    cache.set(id, p);
  }
  return p;
}

/** ¿Suena este sonido con los ajustes actuales? */
export function soundAllowed(id: SoundId): boolean {
  const s = useStore.getState().settings;
  if (s.sound === false) return false;
  if (COMBAT.has(id) && s.combatSound === false) return false;
  return (s.volume ?? DEFAULT_VOLUME) > 0;
}

/** Deja los sonidos listos (descargados y descodificados) para que el primero no llegue tarde */
export function preloadSounds(ids: SoundId[]): void {
  if (useStore.getState().settings.sound === false) return;
  for (const id of ids) void load(id);
}

/** Toca un sonido, opcionalmente con retraso (ms). No hace nada si está apagado en Ajustes. */
export function playSound(id: SoundId, delayMs = 0): void {
  if (!soundAllowed(id)) return;
  const c = audio();
  if (!c) return;
  if (c.state === 'suspended') void c.resume().catch(() => undefined);
  const at = c.currentTime + delayMs / 1000;
  const vol = Math.min(1, useStore.getState().settings.volume ?? DEFAULT_VOLUME);
  void load(id).then((buf) => {
    if (!buf) return;
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(g).connect(c.destination);
    src.start(Math.max(at, c.currentTime));
  });
}

/** El navegador solo deja sonar después de tocar la pantalla: al primer toque o tecla se despierta el audio */
export function installAudioUnlock(): () => void {
  const wake = () => {
    const c = audio();
    if (!c) return;
    if (c.state !== 'running') void c.resume().catch(() => undefined);
    if (c.state === 'running') off();
  };
  const off = () => { for (const ev of EVENTS) window.removeEventListener(ev, wake, true); };
  const EVENTS = ['pointerdown', 'keydown', 'touchend'] as const;
  for (const ev of EVENTS) window.addEventListener(ev, wake, true);
  return off;
}

/** Un número de 1 a n que sale siempre igual del mismo texto: así todos los dispositivos eligen el mismo sonido */
function pick(seed: string, n: number): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return (h % n) + 1;
}

/** Presentación «VS»: una de las tres, la misma en todos los dispositivos (sale del id del evento «begin») */
export function presentationFor(eventId: string): SoundId {
  return `presentacion-${pick(eventId, 3)}` as SoundId;
}

/** Victoria: una de las tres, la misma en todos los dispositivos (sale del id del evento «end») */
export function victoryFor(eventId: string): SoundId {
  return `victoria-${pick(eventId, 3)}` as SoundId;
}

/** Derrotado: uno de los tres, el mismo en todos los dispositivos (sale del id del evento «down» del registro) */
export function downFor(seed: string): SoundId {
  return `derrotado-${pick(seed, 3)}` as SoundId;
}

export const FX_SOUND: Record<CombatFxEvent['kind'], SoundId> = {
  hit: 'golpe', crit: 'critico', miss: 'fallo', heal: 'cura', bloodied: 'ensangrentado', down: 'derrotado-1', turn: 'turno',
};

/**
 * Sonidos de una tanda de efectos del combate: cada tipo suena una vez aunque afecte a varios (una bola de fuego no
 * suena cinco veces), y en orden: el golpe, luego «ensangrentado» y luego «derrotado». «Tu turno» solo en el
 * dispositivo del jugador al que le toca.
 */
export function playCombatSounds(events: CombatFxEvent[], myPcId?: string, downSeed: (target: string) => string = (t) => t): void {
  const has = (k: CombatFxEvent['kind']) => events.some((e) => e.kind === k);
  const crit = has('crit');
  const hit = crit || has('hit');
  if (crit) playSound('critico');
  else if (hit) playSound('golpe');
  if (has('miss')) playSound('fallo', hit ? 150 : 0);
  if (has('heal')) playSound('cura');
  if (has('bloodied')) playSound('ensangrentado', hit ? 350 : 0);
  const down = events.find((e) => e.kind === 'down');
  if (down) playSound(downFor(downSeed(down.target)), crit ? 1100 : hit ? 700 : 0);
  if (myPcId && events.some((e) => e.kind === 'turn' && e.target === myPcId)) playSound('turno', down ? 1600 : hit || has('miss') ? 900 : 0);
}
