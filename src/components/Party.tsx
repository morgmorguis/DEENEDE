// Pestaña «Partida»: unirse a la partida del DM, ver la party, jugar el combate compartido por turnos,
// consultar el registro y (si eres el DM) organizarlo todo, incluidos monstruos ocultos.
import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { useChar, useStore } from '../store';
import { DEFAULT_SERVER, ERRORS, addSharedNotes, askLocalStory, downloadAllSheets, fetchSavedSheet, findServer, httpBase, summaryOf, useParty, wakeCloud } from '../party/client';
import type { CarriedLoot, CombatantView, GameMode, HpState, LogEvent, Member, RoomView } from '../party/protocol';
import { mergeLoot, splitLoot } from '../party/encounterImport';
import { NO_COINS, coinsText, hasCoins, itemLine } from '../rules/items';
import { saveBackupFile } from '../backup';
import { MONSTERS, searchMonsters, type MonsterInfo } from '../party/monsters';
import { rollExpr, fmt, initiativeBonus, maxHp } from '../rules/calc';
import { Modal, Pips, Section } from './common';
import { CONDITIONS } from '../rules/srd';
import { encounterDifficulty } from '../party/difficulty';
import { Consumables } from './Consumables';
import { BundleList, LootEditor, MyGifts, useSharedChar } from './Treasure';
import { CondChip, TipChip } from './CondChip';
import { MagicSummary } from './MagicSummary';
import { MemberSheetModal } from './SheetViewer';
import { AttacksEditor, CombatantSheetModal } from './CombatantSheet';
import { PartyKills } from './PartyKills';
import { PortraitImg, PortraitRow } from './Portrait';
import { FxFloat, FxIcon } from './CombatFx';
import { CombatXpButton } from './BattleScenes';
import { TurnPanel, actionName } from './CombatActions';
import { lastCombat, localNarrative, storyTranscript } from '../party/narrative';
import { splitStory } from '../party/storyPrompt';
import { describeError, narrateCombatWithClaude } from '../ai';
import { DmImages, SharedGallery, useImageUrl } from './Images';
import { DmNotes } from './DmNotes';
import { InspireButton } from './DmGroup';
import { DmRollsSection, PendingRolls, RollLog } from './Rolls';
import { CampaignBoard } from './Campaign';
import { PlayerShop } from './Shop';
import { L, T, getLang, locale } from '../i18n';
import { askOk, askText } from './Confirm';
import { randomCombatPhrase } from '../party/phrases';
import { uid } from '../rules/factory';
import { deathSave } from '../rules/engine';
import { openNotesAt } from './Notes';

const STATE_LABEL: Record<HpState, [string, string, string]> = {
  unhurt: ['Ileso', 'Unhurt', 'ok'],
  hurt: ['Herido', 'Hurt', 'hurt'],
  bloodied: ['Ensangrentado', 'Bloodied', 'bloodied'],
  down: ['Derrotado', 'Down', 'down'],
  unknown: ['?', '?', 'unknown'],
};
/** Colores para distinguir enemigos (rojo, naranja, amarillo, verde, azul, morado, rosa, blanco) */
export const ENEMY_COLORS = ['#e5484d', '#f2862d', '#f5c542', '#46b36b', '#3e8ef7', '#9b6bf2', '#e85aa8', '#d9d9d9'];
const kindIcon = (c: { kind: string }) => (c.kind === 'pc' ? '🛡️' : c.kind === 'npc' ? '🤝' : '👹');

/** Qué quiere decir cada estado de la vida (lo que ven los jugadores de un enemigo) */
const STATE_INFO: Record<Exclude<HpState, 'unknown'>, [string, string]> = {
  unhurt: ['Tiene todos sus puntos de golpe: aún no le habéis hecho daño.', 'It has all its Hit Points: you haven’t damaged it yet.'],
  hurt: ['Ha recibido daño, pero le queda más de la mitad de sus puntos de golpe.', 'It has taken damage but still has more than half its Hit Points.'],
  bloodied: ['Le queda la mitad de sus puntos de golpe o menos (reglas 2024: «Ensangrentado»). Algunos rasgos y conjuros dependen de esto.', 'It has half its Hit Points or fewer (2024 rules: “Bloodied”). Some features and spells depend on this.'],
  down: ['Ha llegado a 0 puntos de golpe: está fuera de combate (un monstruo suele morir; un personaje cae inconsciente).', 'It has dropped to 0 Hit Points: it’s out of the fight (a monster usually dies; a character falls Unconscious).'],
};

export function StateBadge({ state }: { state: HpState }) {
  if (state === 'unknown') return null;
  const [es, en, cls] = STATE_LABEL[state];
  const [ies, ien] = STATE_INFO[state];
  return <TipChip info={{ title: T(es, en), short: T(ies, ien), effects: [] }} className={`hp-state ${cls}`}>{state === 'bloodied' ? '🩸 ' : state === 'down' ? '💀 ' : ''}{T(es, en)}</TipChip>;
}

function hpText(c: CombatantView) {
  if (c.hp == null) return '?';
  return `${c.hp}${c.hpMax != null ? `/${c.hpMax}` : ''}${c.temp ? ` +${c.temp}` : ''}`;
}

// ---------- Unirse ----------

/** La app se ha abierto con el enlace del DM (…/dm) */
const DM_ENTRY = typeof window !== 'undefined' && /^\/dm\/?$/.test(window.location.pathname);
export const isDmEntry = () => DM_ENTRY;
const DM_KEY_STORE = 'di-en-di-dm-key';

/** Entrada del DM por su enlace propio: solo pide la clave (se recuerda en este dispositivo) */
export function DmLogin() {
  const connect = useParty((s) => s.connect);
  const conn = useParty((s) => s.conn);
  const status = useParty((s) => s.status);
  const error = useParty((s) => s.error);
  const leave = useParty((s) => s.leave);
  const [key, setKey] = useState(() => { try { return conn?.dmKey ?? localStorage.getItem(DM_KEY_STORE) ?? ''; } catch { return conn?.dmKey ?? ''; } });
  const busy = !!conn?.dmKey && status !== 'off';
  const go = () => {
    const k = key.trim();
    if (!k) return;
    try { localStorage.setItem(DM_KEY_STORE, k); } catch { /* sin almacenamiento */ }
    // Si estaba conectado como jugador en este navegador, se cambia a DM
    if (conn && !conn.dmKey) leave();
    connect({ url: window.location.origin, code: '', name: 'DM', dmKey: k });
  };
  return (
    <div className="tab dm-login">
      <img className="dm-login-icon" src="icon-dm-192.png" alt="" />
      <Section title={T('🎲 Pantalla del DM', '🎲 DM screen')}>
        <p className="small">{T('Este es el enlace del DM. Los jugadores solo usan el código de la partida, que no da acceso a esta pantalla.', 'This is the DM link. Players only use the game code, which gives no access to this screen.')}</p>
        <label className="field">{T('Clave del DM (la muestra el servidor)', 'DM key (shown by the server)')}
          <input value={key} autoCapitalize="off" autoCorrect="off" autoFocus onChange={(e) => setKey(e.target.value.trim())} onKeyDown={(e) => e.key === 'Enter' && go()} />
        </label>
        {error && <p className="error">⚠️ {error}</p>}
        <button className="btn primary full big" disabled={!key || busy} onClick={go}>{busy ? T('Conectando…', 'Connecting…') : `🎲 ${T('Entrar como DM', 'Enter as DM')}`}</button>
        <p className="hint">{T('Guarda este enlace en favoritos: la próxima vez la clave ya estará puesta.', 'Bookmark this link: next time the key will already be filled in.')}</p>
      </Section>
      <Section title={T('🎒 Prepara el botín', '🎒 Prepare the loot')}>
        <p className="small">{T('Prepara antes de la partida, sin conexión, lo que vas a repartir: monedas, objetos del catálogo o creados por ti. Al entrar como DM los tendrás en la pestaña 💰 Tesoro → Botines preparados.', 'Prepare what you’ll hand out before the session, offline: coins and items from the catalog or your own. Once you enter as the DM you’ll find them in 💰 Treasure → Prepared loot.')}</p>
        <BundleList />
      </Section>
      <p className="small muted center"><a href="/">{T('¿Eres jugador? Ir a la app del jugador', 'Are you a player? Go to the player app')}</a></p>
    </div>
  );
}

/** Jugador: lo que te han compartido (mapas e imágenes, crónicas, informes de combate y entregas) queda en el
 *  diario de tu ficha, en este dispositivo, aunque ya no haya partida en marcha */
function SharedWithMe() {
  const c = useChar();
  const folder = c.noteFolders.find((f) => f.key === 'shared');
  const notes = folder ? c.notes.filter((n) => n.folderId === folder.id) : [];
  const imgs = notes.filter((n) => n.image);
  const count = (re: RegExp) => notes.filter((n) => re.test(n.ref ?? '')).length;
  return (
    <Section title={T('🤝 Compartido conmigo', '🤝 Shared with me')}>
      {notes.length ? (
        <>
          <p className="small">{T(
            `${imgs.length} imagen(es) y mapa(s), ${count(/^chr:/)} crónica(s), ${count(/^cmb:/)} informe(s) de combate y ${count(/^gift:/)} entrega(s). Se guardan en el diario de ${c.name} en este dispositivo: siguen aquí aunque la partida haya terminado.`,
            `${imgs.length} image(s) and map(s), ${count(/^chr:/)} chronicle(s), ${count(/^cmb:/)} combat report(s) and ${count(/^gift:/)} gift(s). They’re stored in ${c.name}’s journal on this device: they stay here after the game is over.`)}</p>
          {imgs.length > 0 && <div className="shared-thumbs">{imgs.slice(0, 8).map((n) => <img key={n.id} src={n.image} alt={n.title} title={n.title} onClick={() => openNotesAt('shared')} />)}</div>}
          <button className="btn full" onClick={() => openNotesAt('shared')}>📜 {T('Abrir en el diario', 'Open in the journal')}</button>
        </>
      ) : (
        <p className="small muted">{T('Aquí quedarán los mapas e imágenes que te enseñe el DM, sus crónicas, los informes de tus combates y lo que te den, aunque la partida ya no esté en marcha.', 'The maps and images the DM shows you, their chronicles, your combat reports and what you’re given will stay here, even when the game is no longer running.')}</p>
      )}
    </Section>
  );
}

function JoinForm() {
  const c = useChar();
  const connect = useParty((s) => s.connect);
  const error = useParty((s) => s.error);
  const [code, setCode] = useState('');
  const [name, setName] = useState(c.name);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const clean = code.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const go = async () => {
    setErr(null);
    setBusy(true);
    const found = await findServer(clean);
    setBusy(false);
    if ('error' in found) { setErr(T(...ERRORS[found.error])); return; }
    connect({ url: found.url, code: clean, name: name.trim() || c.name, characterId: c.id });
  };
  return (
    <div className="tab">
      <Section title={T('🎲 Unirse a una partida', '🎲 Join a game')}>
        <p className="small">{T('Escribe el código que te dé el DM y pulsa Unirse. Si la partida es en casa, conéctate antes a la misma Wi-Fi que el PC del DM; si es en la nube, basta con tener Internet. Tu ficha sigue en tu dispositivo; a la partida solo va un resumen (vida, CA, condiciones…).', 'Type the code the DM gives you and press Join. If it’s an at-home game, first join the same Wi-Fi as the DM’s PC; if it’s in the cloud, any Internet connection works. Your sheet stays on your device; only a summary (HP, AC, conditions…) is shared.')}</p>
        <div className="grid2">
          <label className="field">{T('Código de la partida', 'Game code')}
            <input className="join-code" value={code} autoCapitalize="characters" autoCorrect="off" autoComplete="off" maxLength={9} placeholder="ABC123" onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && clean.length >= 6 && void go()} />
          </label>
          <label className="field">{T('Tu nombre', 'Your name')}
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        </div>
        <p className="hint">{T(`Compartirás la ficha de ${c.name}. Cambia de personaje en Ajustes antes de unirte si quieres usar otro.`, `You’ll share ${c.name}’s sheet. Switch characters in Settings before joining to use another one.`)}</p>
        {(err || error) && <p className="error">⚠️ {err ?? error}</p>}
        <button className="btn primary full big" disabled={busy || clean.length < 6} onClick={() => void go()}>
          {busy ? `⏳ ${T('Buscando la partida…', 'Looking for the game…')}` : `🎲 ${T('Unirse', 'Join')}`}
        </button>
      </Section>
      <SharedWithMe />
    </div>
  );
}

// ---------- Registro ----------

export function logLine(ev: LogEvent, dm: boolean): string {
  const line = baseLine(ev, dm);
  return ev.note ? `${line} · 📝 ${ev.note}` : line;
}

function baseLine(ev: LogEvent, dm: boolean): string {
  void dm;
  const roll = ev.roll != null ? T(` (tirada ${ev.roll})`, ` (roll ${ev.roll})`) : '';
  const after = ev.after ? ` → ${ev.after}` : '';
  const how = [ev.reaction ? T('reacción', 'reaction') : '', ev.action && !['atacar'].includes(ev.action) ? actionName(ev.action) : '', ev.weapon ?? '', ev.spell ?? ''].filter(Boolean).join(' · ');
  const w = how ? ` [${how}]` : '';
  const crit = ev.crit ? T(' ¡CRÍTICO!', ' CRITICAL!') : '';
  const note = ev.text ? ` — ${ev.text}` : '';
  switch (ev.kind) {
    case 'hit': return T(`⚔️ ${ev.actor} golpea a ${ev.target}${w}: ${ev.amount} de daño${crit}${roll}${after}${note}`, `⚔️ ${ev.actor} hits ${ev.target}${w}: ${ev.amount} damage${crit}${roll}${after}${note}`);
    case 'miss': return T(`❌ ${ev.actor} falla${ev.target ? ` contra ${ev.target}` : ''}${w}${roll}${note}`, `❌ ${ev.actor} misses${ev.target ? ` ${ev.target}` : ''}${w}${roll}${note}`);
    case 'heal': return T(`💚 ${ev.actor} cura a ${ev.target}${w}: ${ev.amount} PG${roll}${after}`, `💚 ${ev.actor} heals ${ev.target}${w}: ${ev.amount} HP${roll}${after}`);
    case 'hurt': return T(`🩸 ${ev.actor} recibe ${ev.amount} de daño${roll}${after}`, `🩸 ${ev.actor} takes ${ev.amount} damage${roll}${after}`);
    case 'other': return `${ev.action ? '🎬' : '💬'} ${ev.actor}${ev.action ? `: ${actionName(ev.action)}` : ''}${ev.spell ? ` (${ev.spell})` : ''}${ev.target ? ` → ${ev.target}` : ''}${ev.text ? `${ev.action ? ' — ' : ': '}${ev.text}` : ''}${roll}`;
    case 'narrative': return `📖 ${ev.text ?? ''}`;
    case 'down': return T(`💀 ${ev.target} cae${ev.actor ? ` (golpe final de ${ev.actor})` : ''}`, `💀 ${ev.target} is down${ev.actor ? ` (final blow by ${ev.actor})` : ''}`);
    case 'turn': return T(`▶ Turno de ${ev.actor}`, `▶ ${ev.actor}’s turn`);
    case 'round': return T(`— Ronda ${ev.round} —`, `— Round ${ev.round} —`);
    case 'start': return T('⚔️ ¡Combate! Preparación', '⚔️ Combat! Getting ready');
    case 'begin': return T('✅ Todos listos: empiezan los turnos', '✅ Everyone ready: turns begin');
    case 'end': return T('🏁 Fin del combate', '🏁 Combat over');
    case 'undo': return T(`↩️ ${ev.actor} deshace el último turno`, `↩️ ${ev.actor} undoes the last turn`);
    case 'add': return T(`➕ ${ev.target} entra en el combate`, `➕ ${ev.target} joins the combat`);
    case 'reveal': return T(`👁️ ¡Aparece ${ev.target}!`, `👁️ ${ev.target} appears!`);
    default: return ev.text ?? '';
  }
}

/**
 * Resumen narrativo del último combate, en forma de historia y sin números: primero pregunta dónde fue y qué
 * estaba pasando, y luego lo escribe sin IA o con Claude. El DM lo comparte y el jugador lo guarda.
 */
function NarrativeModal({ view, onClose }: { view: RoomView; onClose: () => void }) {
  const settings = useStore((s) => s.settings);
  const send = useParty((s) => s.send);
  const addNote = useStore((s) => s.addNote);
  const c = useChar();
  const dm = view.you.role === 'dm';
  const events = lastCombat(view.log, view.encounter.order);
  // El nombre del encuentro («Taberna Malandra») sirve de primera idea para el lugar
  const [place, setPlace] = useState(() => events.find((e) => e.kind === 'start')?.text ?? '');
  const [context, setContext] = useState('');
  const [written, setWritten] = useState(false);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<'' | 'local' | 'claude'>('');
  const [err, setErr] = useState('');
  // IA local del PC del DM (Qwen libre en Ollama): gratis; se pregunta al abrir si está encendida
  const [local, setLocal] = useState<'checking' | 'yes' | 'no'>(dm ? 'checking' : 'no');
  useEffect(() => {
    if (!dm) return;
    let alive = true;
    void askLocalStory({ check: true }).then((r) => { if (alive) setLocal(r.ok ? 'yes' : 'no'); });
    return () => { alive = false; };
  }, [dm]);
  const scene = { place, context };
  const withoutAi = () => { const l = localNarrative(events, scene); setTitle(l.title); setText(l.text); setErr(''); setWritten(true); };
  const show = (out: string) => {
    const s = splitStory(out);
    setTitle(s.title || localNarrative(events, scene).title);
    setText(s.text);
    setWritten(true);
  };
  const withLocal = async () => {
    setBusy('local'); setErr('');
    const r = await askLocalStory({ lang: getLang() === 'es' ? 'es' : 'en', transcript: storyTranscript(events), place, context });
    if (r.ok && r.text) show(r.text);
    else {
      if (r.error === 'no-local-ai') setLocal('no');
      setErr(r.error === 'busy' ? T('La IA del PC ya está escribiendo otro resumen. Espera un poco y vuelve a probar.', 'The PC’s AI is already writing another story. Wait a bit and try again.')
        : r.error === 'no-local-ai' ? T('La IA del PC no está encendida. Abre IA Local en el PC del servidor y vuelve a probar.', 'The PC’s AI isn’t on. Open IA Local on the server PC and try again.')
          : T('La IA del PC no ha podido escribirlo. Prueba otra vez o escríbelo sin IA.', 'The PC’s AI couldn’t write it. Try again or write it without AI.'));
    }
    setBusy('');
  };
  const withClaude = async () => {
    setBusy('claude'); setErr('');
    try { show(await narrateCombatWithClaude(settings.apiKey, settings.model, storyTranscript(events), scene)); } catch (e) { setErr(describeError(e)); }
    setBusy('');
  };
  const again = local === 'yes' ? withLocal : withClaude;
  const writing = T('Escribiendo…', 'Writing…');
  return (
    <Modal title={T('📖 Resumen del combate', '📖 Combat story')} onClose={onClose}>
      {!written ? (
        <>
          <p className="small">{T('Antes de escribirlo, cuéntame un par de cosas. Con eso y el registro del combate se escribe una pequeña historia, sin números: los golpes se cuentan por su fuerza y los críticos, como lo que son.', 'Before writing it, tell me a couple of things. With that and the combat log a short story is written, without numbers: blows are told by their strength and critical hits as what they are.')}</p>
          <label className="field">🗺️ {T('¿Dónde fue el combate?', 'Where did the fight happen?')}
            <input value={place} autoFocus placeholder={T('la Taberna Malandra, el puente del molino…', 'the Rascal Tavern, the mill bridge…')} onChange={(e) => setPlace(e.target.value)} />
          </label>
          <label className="field">🌙 {T('¿Qué estaba pasando? (opcional)', 'What was going on? (optional)')}
            <input value={context} placeholder={T('caía la noche y llovía; escoltaban la caravana…', 'night was falling and it rained; they were escorting the caravan…')} onChange={(e) => setContext(e.target.value)} />
          </label>
          <div className="row wrap">
            {local === 'yes' && <button className="btn primary grow" disabled={!!busy} onClick={() => void withLocal()}>🤖 {busy === 'local' ? writing : T('Escribir con la IA del PC', 'Write with the PC’s AI')}</button>}
            {settings.apiKey && <button className={`btn grow ${local === 'yes' ? '' : 'primary'}`} disabled={!!busy} onClick={() => void withClaude()}>✨ {busy === 'claude' ? writing : T('Escribir con Claude', 'Write with Claude')}</button>}
            <button className="btn grow" disabled={!!busy} onClick={withoutAi}>⚙️ {T('Escribir sin IA', 'Write without AI')}</button>
          </div>
          {busy === 'local' && <p className="hint">{T('Lo está escribiendo la IA del PC del DM (Qwen libre). Tarda uno o dos minutos; la primera vez, algo más.', 'The DM’s PC AI (Qwen libre) is writing it. It takes a minute or two; a bit longer the first time.')}</p>}
          {dm && local === 'checking' && <p className="hint">{T('Buscando la IA del PC…', 'Looking for the PC’s AI…')}</p>}
          {dm && local === 'no' && <p className="hint">{T('Para escribirlo con IA gratis, abre IA Local en el PC donde está el servidor de la partida y vuelve a abrir este resumen. La versión sin IA funciona siempre.', 'To write it with AI for free, open IA Local on the PC running the game server and open this story again. The version without AI always works.')}</p>}
          {!dm && !settings.apiKey && <p className="hint">{T('Para la versión con IA pon tu clave de Claude en Ajustes. La versión sin IA funciona siempre.', 'For the AI version add your Claude key in Settings. The version without AI always works.')}</p>}
          {err && <p className="error">⚠️ {err}</p>}
        </>
      ) : (
        <>
          <div className="row wrap">
            <button className="btn small" onClick={() => setWritten(false)}>↩ {T('Cambiar el lugar', 'Change the place')}</button>
            <button className="btn small" disabled={!!busy} onClick={withoutAi}>⚙️ {T('Sin IA', 'Without AI')}</button>
            {(local === 'yes' || settings.apiKey) && <button className="btn small primary" disabled={!!busy} onClick={() => void again()}>{local === 'yes' ? '🤖' : '✨'} {busy ? writing : T('Otra vez con IA', 'Again with AI')}</button>}
          </div>
          {busy === 'local' && <p className="hint">{T('Lo está escribiendo la IA del PC del DM. Tarda uno o dos minutos.', 'The DM’s PC AI is writing it. It takes a minute or two.')}</p>}
          {err && <p className="error">⚠️ {err}</p>}
          <label className="field">{T('Título', 'Title')}<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <textarea className="tall" value={text} onChange={(e) => setText(e.target.value)} />
          {dm ? (
            <button className="btn primary full" disabled={!text.trim()} onClick={() => { send({ t: 'chronicleShare', title, text }); useStore.getState().showToast(T('📤 Crónica compartida', '📤 Chronicle shared'), [T('Se guarda en el diario de cada jugador (Compartido).', 'It’s saved in each player’s journal (Shared).')]); onClose(); }}>📤 {T('Compartir con los jugadores', 'Share with the players')}</button>
          ) : (
            <button className="btn primary full" disabled={!text.trim()} onClick={() => { addNote({ title: `📖 ${title}`, body: text, kind: 'story', folderId: c.noteFolders.find((f) => f.key === 'chronicles')?.id ?? null }); onClose(); }}>📜 {T('Guardar en mi diario', 'Save to my journal')}</button>
          )}
        </>
      )}
    </Modal>
  );
}

/** ¿Puedo añadir una nota a esta entrada del registro? El DM, a cualquier acción; el jugador, a las de su personaje */
function canNote(view: RoomView, ev: LogEvent): boolean {
  if (ev.undone || !['hit', 'miss', 'heal', 'hurt', 'other', 'down'].includes(ev.kind) || !ev.actorId) return false;
  if (view.you.role === 'dm') return true;
  return view.you.role === 'player' && (ev.ownerId === view.you.id || view.encounter.order.some((c) => c.id === ev.actorId && c.kind === 'pc' && c.ownerId === view.you.id));
}

/** Añadir o cambiar la nota de una entrada del registro (sale para todos) */
async function editLogNote(ev: LogEvent) {
  const text = await askText(T('Nota para esta acción (la ve todo el grupo en el registro)', 'Note for this action (the whole group sees it in the log)'), ev.note ?? '', T('El goblin cae por el barranco', 'The goblin falls down the ravine'), true);
  if (text === null) return;
  useParty.getState().send({ t: 'logNote', id: ev.id, text });
}

/** Registro en una ventanita flotante, siempre a la vista durante el combate (se recuerda en este dispositivo) */
const MINI_LOG_KEY = 'di-en-di-registro-flotante';
const useMiniLog = create<{ open: boolean; toggle: () => void }>((set, get) => ({
  open: (() => { try { return localStorage.getItem(MINI_LOG_KEY) === '1'; } catch { return false; } })(),
  toggle: () => {
    const open = !get().open;
    try { localStorage.setItem(MINI_LOG_KEY, open ? '1' : '0'); } catch { /* sin almacenamiento */ }
    set({ open });
  },
}));

function LogList({ view, events, compact = false }: { view: RoomView; events: LogEvent[]; compact?: boolean }) {
  const dm = view.you.role === 'dm';
  return (
    <ol className={`party-log ${compact ? 'compact' : ''}`}>
      {[...events].reverse().map((ev) => (
        <li key={ev.id} className={`${ev.kind} ${ev.undone ? 'undone' : ''}`}>
          {!compact && <span className="log-time">{new Date(ev.at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}</span>} {logLine(ev, dm)}
          {canNote(view, ev) && <button className="log-note-btn" title={ev.note ? T('Cambiar la nota', 'Edit the note') : T('Añadir una nota', 'Add a note')} aria-label={T('Nota', 'Note')} onClick={() => void editLogNote(ev)}>✏️</button>}
        </li>
      ))}
    </ol>
  );
}

/** Ventanita del registro: las últimas entradas del combate, encima de todo, en cualquier pestaña */
export function MiniLog() {
  const open = useMiniLog((s) => s.open);
  const toggle = useMiniLog((s) => s.toggle);
  const view = useParty((s) => s.view);
  const [small, setSmall] = useState(false);
  if (!open || !view || !view.encounter.active || (view.encounter.phase === 'prep' && view.you.role !== 'dm')) return null;
  const lastStart = view.log.map((e) => e.kind).lastIndexOf('start');
  const events = (lastStart < 0 ? view.log : view.log.slice(lastStart)).slice(-30);
  return (
    <div className={`mini-log ${small ? 'folded' : ''}`} role="log" aria-label={T('Registro del combate', 'Combat log')}>
      <div className="mini-log-head">
        <b className="grow">📜 {T('Registro', 'Log')} · {T('ronda', 'round')} {view.encounter.round}</b>
        <button className="icon-btn" title={small ? T('Abrir', 'Expand') : T('Plegar', 'Fold')} onClick={() => setSmall(!small)}>{small ? '▴' : '▾'}</button>
        <button className="icon-btn" title={T('Cerrar la ventanita', 'Close the window')} aria-label={T('Cerrar', 'Close')} onClick={toggle}>✕</button>
      </div>
      {!small && (events.length ? <LogList view={view} events={events} compact /> : <p className="muted small">{T('Aún no ha pasado nada.', 'Nothing has happened yet.')}</p>)}
    </div>
  );
}

function CombatLog({ view }: { view: RoomView }) {
  const [story, setStory] = useState(false);
  const [all, setAll] = useState(false);
  const mini = useMiniLog((s) => s.open);
  const toggleMini = useMiniLog((s) => s.toggle);
  // El último combate: desde el último «empieza el combate»
  const lastStart = view.log.map((e) => e.kind).lastIndexOf('start');
  const events = all || lastStart < 0 ? view.log : view.log.slice(lastStart);
  const [report, setReport] = useState(false);
  const inCombat = view.encounter.active && (view.encounter.phase !== 'prep' || view.you.role === 'dm');
  return (
    <Section title={T('Registro del combate', 'Combat log')} right={<span className="row">
      {inCombat && <button className={`btn small ${mini ? 'primary' : ''}`} title={T('Ver el registro en una ventanita siempre visible', 'Show the log in a small always-visible window')} onClick={toggleMini}>📺 {T('Ventanita', 'Pop-up')}</button>}
      <button className="btn small" disabled={!events.length} onClick={() => setStory(true)}>📖 {T('Resumen', 'Story')}</button>
      <button className="btn small" disabled={!events.length} onClick={() => setReport(true)}>📜 {T('Informe', 'Report')}</button>
    </span>}>
      {story && <NarrativeModal view={view} onClose={() => setStory(false)} />}
      {report && <CombatReportModal view={view} onClose={() => setReport(false)} />}
      {events.length === 0 && <p className="muted">{T('Aún no ha pasado nada.', 'Nothing has happened yet.')}</p>}
      {events.some((ev) => canNote(view, ev)) && <p className="hint">✏️ {T('Toca el lápiz de una acción tuya para añadirle una nota.', 'Tap the pencil on one of your actions to add a note.')}</p>}
      <LogList view={view} events={events} />
      {lastStart > 0 && <button className="p-link" onClick={() => setAll(!all)}>{all ? T('Ver solo el último combate', 'Show only the last combat') : T('Ver combates anteriores', 'Show earlier combats')}</button>}
    </Section>
  );
}

/** Informe del último combate bien ordenado: cabecera, quién participó, ronda a ronda y totales */
export function combatReport(view: RoomView): { title: string; text: string } {
  const dm = view.you.role === 'dm';
  const events = lastCombat(view.log, dm ? [] : view.encounter.order);
  const start = events.find((e) => e.kind === 'start');
  const name = start?.text || T('Combate', 'Combat');
  const when = new Date(start?.at ?? Date.now());
  const date = when.toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
  const time = (at: number) => new Date(at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  const party = view.encounter.order.filter((c) => c.kind === 'pc').map((c) => c.name);
  const others = [...new Set(events.filter((e) => e.kind === 'add' && e.target).map((e) => e.target!))];
  const begun = events.some((e) => e.kind === 'begin');
  const rounds = begun ? Math.max(1, ...events.map((e) => e.round)) : 0;
  const lines = [`⚔️ ${name.toUpperCase()}`, `${date} · ${time(when.getTime())}${events.length ? `–${time(events[events.length - 1].at)}` : ''}`];
  if (party.length) lines.push(`${T('Party', 'Party')}: ${party.join(', ')}`);
  if (others.length) lines.push(`${T('Enemigos y aliados', 'Enemies and allies')}: ${others.join(', ')}`);
  if (rounds) lines.push(T(`Duración: ${rounds} ronda(s)`, `Length: ${rounds} round(s)`));
  let started = false;
  let lastTurn = -1;
  for (const e of events) {
    if (e.kind === 'begin') started = true;
    // Quién entra ya está en la cabecera; dentro de las rondas solo los refuerzos
    if (e.kind === 'start' || (e.kind === 'add' && !started)) continue;
    if (e.kind === 'begin' || e.kind === 'round') { lines.push('', T(`— RONDA ${e.kind === 'begin' ? 1 : e.round} —`, `— ROUND ${e.kind === 'begin' ? 1 : e.round} —`)); continue; }
    if (e.kind === 'turn') { lines.push(logLine(e, dm)); lastTurn = lines.length - 1; continue; }
    // El turno que empezó justo antes de terminar el combate no llegó a jugarse
    if (e.kind === 'end') { if (lastTurn === lines.length - 1) lines.pop(); lines.push('', logLine(e, dm)); continue; }
    lines.push(`   ${logLine(e, dm)}`);
  }
  // Daño hecho y bajas de cada uno
  const dmg = new Map<string, number>();
  const kills = new Map<string, number>();
  for (const e of events) {
    if (e.kind === 'hit' && e.actor) dmg.set(e.actor, (dmg.get(e.actor) ?? 0) + (e.amount ?? 0));
    if (e.kind === 'down' && e.actor) kills.set(e.actor, (kills.get(e.actor) ?? 0) + 1);
  }
  if (dmg.size) {
    lines.push('', T('— RESUMEN —', '— SUMMARY —'));
    for (const [actor, n] of [...dmg].sort((a, b) => b[1] - a[1])) {
      const k = kills.get(actor);
      lines.push(T(`   ${actor}: ${n} de daño${k ? ` · ${k} baja(s)` : ''}`, `   ${actor}: ${n} damage${k ? ` · ${k} kill(s)` : ''}`));
    }
  }
  return { title: `${name} · ${date}`, text: lines.join('\n').trim() };
}

/** Jugador: al terminar un combate su informe se guarda solo en el diario, en «🤝 Compartido conmigo» */
export function saveCombatReport(view: RoomView) {
  if (view.you.role !== 'player') return;
  const start = [...view.log].reverse().find((e) => e.kind === 'start');
  if (!start) return;
  const { title, text } = combatReport(view);
  addSharedNotes(useParty.getState().conn?.characterId, [{ id: uid(), createdAt: start.at, title: `⚔️ ${title}`, body: text, kind: 'story', ref: `cmb:${start.id}`, sharedTo: 'all' }]);
}

/** Informe del combate: leerlo, guardarlo en el diario, descargarlo o copiarlo */
export function CombatReportModal({ view, onClose, ended }: { view: RoomView; onClose: () => void; ended?: boolean }) {
  const addNote = useStore((s) => s.addNote);
  const c = useChar();
  const dm = view.you.role === 'dm';
  const { title, text } = useMemo(() => combatReport(view), [view]);
  // Al terminar ya se ha guardado solo en «Compartido conmigo»
  const [saved, setSaved] = useState(!!ended);
  const save = () => {
    addNote({ title: `⚔️ ${title}`, body: text, kind: 'note', folderId: c.noteFolders.find((f) => f.key === 'chronicles')?.id ?? null });
    setSaved(true);
    useStore.getState().showToast(T('📜 Guardado en el diario (Crónicas)', '📜 Saved to the journal (Chronicles)'), []);
  };
  const download = () => void saveBackupFile(text, `${title.replace(/[^\p{L}\p{N} _-]+/gu, '').replace(/\s+/g, '-').toLowerCase()}.txt`, 'text/plain');
  return (
    <Modal title={ended ? T('🏁 Fin del combate', '🏁 Combat over') : T('📜 Informe del combate', '📜 Combat report')} onClose={onClose}>
      {ended && <p className="small">{T('El combate ha terminado. Sigues conectado a la partida: vuelves a tu ficha y aquí tienes el registro completo.', 'The combat is over. You’re still connected to the game: you’re back on your sheet and here is the full log.')}</p>}
      {ended && !dm && <div className="row"><CombatXpButton /></div>}
      <pre className="combat-report">{text}</pre>
      <div className="row wrap">
        {!dm && <button className="btn primary grow" disabled={saved} onClick={save}>📜 {saved ? (ended ? T('En tu diario → 🤝 Compartido conmigo', 'In your journal → 🤝 Shared with me') : T('Guardado', 'Saved')) : T('Guardar en mi diario', 'Save to my journal')}</button>}
        <button className="btn" onClick={download}>⬇️ {T('Descargar', 'Download')}</button>
        <button className="btn" onClick={() => void navigator.clipboard?.writeText(text)}>📋 {T('Copiar', 'Copy')}</button>
      </div>
    </Modal>
  );
}

/** Cartel pequeño de «¡Tu turno!» cuando te toca (en cualquier pestaña) */
export function TurnBanner() {
  const view = useParty((s) => s.view);
  const [shown, setShown] = useState<string | null>(null);
  const e = view?.encounter;
  const myPc = e?.order.find((c) => c.kind === 'pc' && c.ownerId === view?.you.id);
  const key = e && e.phase === 'running' && myPc && e.currentId === myPc.id ? `${e.round}:${myPc.id}` : null;
  useEffect(() => {
    if (!key) { setShown(null); return; }
    setShown(key);
    try { navigator.vibrate?.([120, 60, 120]); } catch { /* sin vibración */ }
    const t = window.setTimeout(() => setShown((k) => (k === key ? `${key}:off` : k)), 3500);
    return () => clearTimeout(t);
  }, [key]);
  if (!key || shown !== key) return null;
  const face = view?.members.find((m) => m.id === view.you.id)?.summary?.face;
  return (
    <button className="turn-banner" onClick={() => { setShown(`${key}:off`); window.dispatchEvent(new CustomEvent('dnd-tab', { detail: 'party' })); }}>
      <span className="tb-face">{face ? <img src={face} alt="" /> : '⚔️'}</span>
      <span className="tb-text"><b data-text={T('¡Tu turno!', 'Your turn!')}>{T('¡Tu turno!', 'Your turn!')}</b><span className="small">{myPc?.name}</span></span>
    </button>
  );
}

// ---------- DM ----------

/** «Goblin 3», «Goblin 4»… siguiendo a los que ya hay en el combate */
function nextNames(view: RoomView, name: string, n: number): string[] {
  const taken = view.encounter.order.filter((c) => c.name === name || (c.name.startsWith(`${name} `) && /^\d+$/.test(c.name.slice(name.length + 1))))
    .map((c) => (c.name === name ? 1 : Number(c.name.slice(name.length + 1))));
  if (n === 1 && !taken.length) return [name];
  const start = taken.length ? Math.max(...taken) + 1 : 1;
  return Array.from({ length: n }, (_, i) => `${name} ${start + i}`);
}

function MonsterPicker({ view, onClose }: { view: RoomView; onClose: () => void }) {
  const send = useParty((s) => s.send);
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<MonsterInfo | null>(null);
  const [count, setCount] = useState(1);
  const [hidden, setHidden] = useState(false);
  const [rollHp, setRollHp] = useState(false);
  const [rollInit, setRollInit] = useState(true);
  const [custom, setCustom] = useState({ name: '', hp: '', ac: '', init: '0', kind: 'monster' as 'monster' | 'npc' });
  const list = useMemo(() => searchMonsters(q), [q]);
  const add = (base: { name: string; hp: number; ac: number | null; init: number; kind: 'monster' | 'npc'; dice?: string; monster?: string }) => {
    const names = nextNames(view, base.name, count);
    const combatants = Array.from({ length: count }, (_, i) => {
      const hp = rollHp && base.dice ? Math.max(1, rollExpr(base.dice).total) : base.hp;
      return {
        name: names[i],
        kind: base.kind,
        hpMax: hp,
        hp,
        ac: base.ac,
        initBonus: base.init,
        initiative: rollInit ? rollExpr('1d20').total + base.init : null,
        hidden,
        showHp: base.kind === 'npc',
        monster: base.monster,
        cr: base.monster ? MONSTERS.find((x) => x.id === base.monster)?.cr : undefined,
      };
    });
    send({ t: 'add', combatants });
    onClose();
  };
  return (
    <Modal title={T('Añadir al combate', 'Add to combat')} onClose={onClose}>
      <div className="grid3">
        <label className="field">{T('Cantidad', 'How many')}<input type="number" min={1} max={20} value={count} onChange={(e) => setCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} /></label>
        <label className="check"><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} /> 👁️ {T('Oculto', 'Hidden')}</label>
        <label className="check"><input type="checkbox" checked={rollInit} onChange={(e) => setRollInit(e.target.checked)} /> 🎲 {T('Tirar iniciativa', 'Roll initiative')}</label>
      </div>
      <label className="check"><input type="checkbox" checked={rollHp} onChange={(e) => setRollHp(e.target.checked)} /> {T('Tirar los PG (si no, la media)', 'Roll HP (otherwise average)')}</label>
      <input className="mt" placeholder={T('Buscar monstruo…', 'Search monster…')} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="monster-list">
        {list.map((mo) => (
          <button key={mo.id} className={`monster-row ${pick?.id === mo.id ? 'on' : ''}`} onClick={() => setPick(mo)}>
            <b>{L(mo.name)}</b>
            <span className="muted small">{L(mo.type)} · {T('VD', 'CR')} {mo.cr} · {T('CA', 'AC')} {mo.ac} · {mo.hp} {T('PG', 'HP')} ({mo.dice}) · {T('Ini', 'Init')} {fmt(mo.init)}</span>
          </button>
        ))}
      </div>
      <button className="btn primary full" disabled={!pick} onClick={() => pick && add({ name: L(pick.name), hp: pick.hp, ac: pick.ac, init: pick.init, kind: 'monster', dice: pick.dice, monster: pick.id })}>
        ➕ {pick ? T(`Añadir ${count} × ${L(pick.name)}`, `Add ${count} × ${L(pick.name)}`) : T('Elige un monstruo', 'Pick a monster')}
      </button>
      <details className="mt">
        <summary>{T('Personalizado o PNJ aliado', 'Custom or allied NPC')}</summary>
        <div className="segmented mt">
          <button className={custom.kind === 'monster' ? 'on' : ''} onClick={() => setCustom({ ...custom, kind: 'monster' })}>👹 {T('Enemigo', 'Enemy')}</button>
          <button className={custom.kind === 'npc' ? 'on' : ''} onClick={() => setCustom({ ...custom, kind: 'npc' })}>🤝 {T('PNJ aliado', 'Allied NPC')}</button>
        </div>
        <label className="field">{T('Nombre', 'Name')}<input value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} /></label>
        <div className="grid3">
          <label className="field">{T('PG', 'HP')}<input type="number" value={custom.hp} onChange={(e) => setCustom({ ...custom, hp: e.target.value })} /></label>
          <label className="field">{T('CA', 'AC')}<input type="number" value={custom.ac} onChange={(e) => setCustom({ ...custom, ac: e.target.value })} /></label>
          <label className="field">{T('Bonif. iniciativa', 'Init bonus')}<input type="number" value={custom.init} onChange={(e) => setCustom({ ...custom, init: e.target.value })} /></label>
        </div>
        <button className="btn full" disabled={!custom.name.trim() || !custom.hp} onClick={() => add({ name: custom.name.trim(), hp: Math.max(1, Number(custom.hp)), ac: custom.ac ? Number(custom.ac) : null, init: Number(custom.init) || 0, kind: custom.kind })}>➕ {T('Añadir', 'Add')}</button>
      </details>
      <p className="hint">{T(`Monstruos del SRD 5.2 (${MONSTERS.length}). Los valores se pueden ajustar después tocando al monstruo.`, `SRD 5.2 monsters (${MONSTERS.length}). Values can be adjusted afterwards by tapping the monster.`)}</p>
    </Modal>
  );
}

function DmCombatantModal({ c, onClose, onSheet }: { c: CombatantView; onClose: () => void; onSheet?: () => void }) {
  const send = useParty((s) => s.send);
  const [f, setF] = useState({ name: c.name, hp: String(c.hp ?? ''), hpMax: String(c.hpMax ?? ''), temp: String(c.temp ?? 0), ac: String(c.ac ?? ''), initiative: String(c.initiative ?? ''), notes: c.notes ?? '' });
  const num = (s: string) => (s.trim() === '' ? null : Number(s));
  const save = () => {
    send({ t: 'update', id: c.id, patch: { name: f.name.trim() || c.name, hp: num(f.hp), hpMax: num(f.hpMax), temp: Math.max(0, Number(f.temp) || 0), ac: num(f.ac), initiative: num(f.initiative), notes: f.notes } });
    onClose();
  };
  return (
    <Modal title={`${kindIcon(c)} ${c.name}`} onClose={onClose}>
      {onSheet && <button className="btn small full" onClick={onSheet}>📋 {T('Ver el resumen de su ficha', 'See their sheet summary')}</button>}
      {c.kind !== 'pc' && (
        <div className="row wrap">
          <button className={`btn small ${c.hidden ? 'primary' : ''}`} onClick={() => send({ t: 'update', id: c.id, patch: { hidden: !c.hidden } })}>{c.hidden ? `👁️ ${T('Revelar a los jugadores', 'Reveal to players')}` : `🙈 ${T('Ocultar', 'Hide')}`}</button>
          <button className="btn small" onClick={() => send({ t: 'update', id: c.id, patch: { showHp: !c.showHp } })}>{c.showHp ? T('Ocultar su vida a los jugadores', 'Hide its HP from players') : T('Mostrar su vida exacta', 'Show its exact HP')}</button>
        </div>
      )}
      <label className="field">{T('Nombre', 'Name')}<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      {c.kind !== 'pc' && <PortraitRow portrait={c.portrait} state={c.state} monster={c.monster} name={f.name.trim() || c.name} onChange={(p) => send({ t: 'update', id: c.id, patch: { portrait: p ?? '' } })} />}
      {c.kind !== 'pc' && (
        <div className="color-row">
          <span className="small muted">{T('Color (lo ven los jugadores)', 'Color (players see it)')}</span>
          {ENEMY_COLORS.map((col) => <button key={col} className={`color-dot ${c.color === col ? 'on' : ''}`} style={{ background: col }} aria-label={col} onClick={() => send({ t: 'update', id: c.id, patch: { color: col } })} />)}
          <button className="color-dot none" aria-label={T('Sin color', 'No color')} onClick={() => send({ t: 'update', id: c.id, patch: { color: '' } })}>✕</button>
        </div>
      )}
      <div className="grid3">
        <label className="field">{T('PG', 'HP')}<input type="number" value={f.hp} onChange={(e) => setF({ ...f, hp: e.target.value })} /></label>
        <label className="field">{T('Máx.', 'Max')}<input type="number" value={f.hpMax} onChange={(e) => setF({ ...f, hpMax: e.target.value })} /></label>
        <label className="field">{T('Temp.', 'Temp')}<input type="number" value={f.temp} onChange={(e) => setF({ ...f, temp: e.target.value })} /></label>
        <label className="field">{T('CA', 'AC')}<input type="number" value={f.ac} onChange={(e) => setF({ ...f, ac: e.target.value })} /></label>
        <label className="field">{T('Iniciativa', 'Initiative')}<input type="number" value={f.initiative} onChange={(e) => setF({ ...f, initiative: e.target.value })} /></label>
      </div>
      <TimedConditions c={c} />
      {c.kind !== 'pc' && <AttacksEditor c={c} />}
      {c.kind !== 'pc' && <CountersEditor c={c} />}
      {c.kind !== 'pc' && (
        <label className="field">{T('Valor de desafío (VD)', 'Challenge Rating (CR)')}
          <input value={c.cr ?? ''} placeholder="1/4, 2, 5…" onChange={(e) => send({ t: 'update', id: c.id, patch: { cr: e.target.value.trim() || undefined } })} />
        </label>
      )}
      {c.kind !== 'pc' && <label className="field">{T('Notas privadas del DM', 'Private DM notes')}<textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>}
      {c.kind !== 'pc' && (
        <details className="mt carried" open={!!c.loot}>
          <summary>💰 {T('Lo que lleva encima', 'What it carries')}{c.loot ? `: ${lootText(c.loot)}` : ''}</summary>
          <p className="small muted">{T('Solo lo ves tú. Al terminar el combate pasa al botín para repartirlo.', 'Only you see this. When the combat ends it goes to the loot to hand out.')}</p>
          <LootEditor loot={{ coins: { ...NO_COINS, ...c.loot?.coins }, items: c.loot?.items ?? [], note: '' }} noNote
            onChange={(l) => send({ t: 'update', id: c.id, patch: { loot: { coins: l.coins, items: l.items } } })} />
        </details>
      )}
      {c.kind === 'pc' && <p className="hint">{T('Si cambias la vida de un jugador, se actualiza también en su ficha.', 'If you change a player’s HP, their sheet is updated too.')}</p>}
      <div className="row">
        <button className="btn danger" onClick={async () => { if (await askOk(T(`¿Quitar a ${c.name} del combate?`, `Remove ${c.name} from combat?`))) { send({ t: 'remove', id: c.id }); onClose(); } }}>{T('Quitar', 'Remove')}</button>
        <button className="btn primary grow" onClick={save}>{T('Guardar', 'Save')}</button>
      </div>
    </Modal>
  );
}

/** Condiciones con duración en rondas: bajan solas al terminar el turno de la criatura */
function TimedConditions({ c }: { c: CombatantView }) {
  const send = useParty((s) => s.send);
  const [name, setName] = useState('');
  const [rounds, setRounds] = useState('');
  const list = c.conditions ?? [];
  const setList = (conditions: NonNullable<CombatantView['conditions']>) => send({ t: 'update', id: c.id, patch: { conditions } });
  return (
    <div className="field">
      <span>{T('Condiciones y efectos', 'Conditions & effects')}</span>
      <div className="target-chips">
        {list.map((x, i) => (
          <span key={i} className="cond-wrap"><CondChip name={x.name}>{x.name}{x.rounds != null ? ` · ${x.rounds}r` : ''}</CondChip> <button className="link" aria-label={T('Quitar', 'Remove')} onClick={() => setList(list.filter((_, j) => j !== i))}>✕</button></span>
        ))}
        {!list.length && <span className="muted small">{T('Ninguna', 'None')}</span>}
      </div>
      <div className="row wrap">
        <input className="grow" list="dl-conds" value={name} placeholder={T('Derribado, Bendición…', 'Prone, Bless…')} onChange={(e) => setName(e.target.value)} />
        <input style={{ width: 80 }} type="number" min={1} value={rounds} placeholder={T('rondas', 'rounds')} onChange={(e) => setRounds(e.target.value)} />
        <button className="btn small" disabled={!name.trim()} onClick={() => { setList([...list, { name: name.trim(), rounds: rounds ? Math.max(1, Number(rounds)) : null }]); setName(''); setRounds(''); }}>＋</button>
      </div>
      <datalist id="dl-conds">{CONDITIONS.map((x) => <option key={x.id} value={L(x.name)} />)}</datalist>
      <span className="hint">{T('Con rondas, la duración baja al terminar su turno y se quita sola. Las ven también los jugadores (si la criatura es visible).', 'With rounds, the duration goes down at the end of its turn and is removed automatically. Players see them too (if the creature is visible).')}</span>
    </div>
  );
}

/** Contadores del DM: acciones legendarias (vuelven al empezar su turno), resistencias legendarias… */
function CountersEditor({ c }: { c: CombatantView }) {
  const send = useParty((s) => s.send);
  const list = c.counters ?? [];
  const setList = (counters: NonNullable<CombatantView['counters']>) => send({ t: 'update', id: c.id, patch: { counters } });
  const add = (label: string, max: number, reset: 'turn' | 'never') => setList([...list, { id: Math.random().toString(36).slice(2, 8), label, max, used: 0, reset }]);
  return (
    <div className="field">
      <span>{T('Contadores (solo los ves tú)', 'Counters (only you see them)')}</span>
      {list.map((ct) => (
        <div key={ct.id} className="row counter-row">
          <span className="grow">{ct.label} <span className="muted small">{ct.reset === 'turn' ? T('(vuelven en su turno)', '(refresh on its turn)') : ''}</span></span>
          <Pips max={ct.max} used={ct.used} onChange={(u) => setList(list.map((x) => (x.id === ct.id ? { ...x, used: u } : x)))} />
          <button className="link" aria-label={T('Quitar', 'Remove')} onClick={() => setList(list.filter((x) => x.id !== ct.id))}>✕</button>
        </div>
      ))}
      <div className="row wrap">
        <button className="btn small" onClick={() => add(T('Acciones legendarias', 'Legendary actions'), 3, 'turn')}>＋ {T('Acciones legendarias (3)', 'Legendary actions (3)')}</button>
        <button className="btn small" onClick={() => add(T('Resistencias legendarias', 'Legendary resistances'), 3, 'never')}>＋ {T('Resistencias legendarias (3)', 'Legendary resistances (3)')}</button>
        <button className="btn small" onClick={async () => { const l = await askText(T('Nombre del contador', 'Counter name')); if (!l?.trim()) return; const m = Number(await askText(T('¿Cuántos usos?', 'How many uses?'), '1')); if (m > 0) add(l.trim(), Math.min(10, m), 'never'); }}>＋ {T('Otro', 'Other')}</button>
      </div>
    </div>
  );
}

/** Dificultad del encuentro según las reglas 2024 (solo el DM) */
function DifficultyBar({ view }: { view: RoomView }) {
  const pcs = view.members.filter((m) => m.role === 'player' && m.summary && view.encounter.order.some((c) => c.ownerId === m.id));
  const monsters = view.encounter.order.filter((c) => c.kind === 'monster' && c.state !== 'down');
  if (!pcs.length || !monsters.length) return null;
  const crs = monsters.map((m) => m.cr ?? MONSTERS.find((x) => x.id === m.monster)?.cr);
  const d = encounterDifficulty(pcs.map((m) => m.summary!.level), crs);
  const label = { trivial: T('Trivial', 'Trivial'), low: T('Baja', 'Low'), moderate: T('Moderada', 'Moderate'), high: T('Alta', 'High'), deadly: T('¡Mortal!', 'Deadly!') }[d.level];
  return (
    <div className={`difficulty ${d.level}`}>
      <b>⚖️ {T('Dificultad', 'Difficulty')}: {label}</b>
      <span className="small">{d.xp} PX · {T('presupuesto', 'budget')} {T('baja', 'low')} {d.budget[0]} / {T('moderada', 'moderate')} {d.budget[1]} / {T('alta', 'high')} {d.budget[2]}</span>
      {d.unknown > 0 && <span className="small muted">{T(`${d.unknown} criatura(s) sin VD: ponlo tocándolas.`, `${d.unknown} creature(s) without CR: set it by tapping them.`)}</span>}
    </div>
  );
}

// ---------- Combate compartido ----------

/** Preparación: cada jugador introduce sus datos, ve los de sus aliados y marca «Listo» */
/** Antesala del jugador: su estado actual (solo el suyo), su iniciativa y «Listo» */
function Lobby({ view }: { view: RoomView }) {
  const send = useParty((s) => s.send);
  const c = useChar();
  const update = useStore((s) => s.update);
  const e = view.encounter;
  const myPc = e.order.find((x) => x.kind === 'pc' && x.ownerId === view.you.id);
  const [init, setInit] = useState(myPc?.initiative != null ? String(myPc.initiative) : '');
  const meReady = e.ready.includes(view.you.id);
  const dex = initiativeBonus(c);
  const s = summaryOf(c);
  const pcs = e.order.filter((x) => x.kind === 'pc');
  const waiting = pcs.filter((p) => p.ownerId && e.needed.includes(p.ownerId) && !e.ready.includes(p.ownerId));
  if (!myPc) return null;
  const roll = () => { const v = rollExpr('1d20').total + dex; setInit(String(v)); send({ t: 'setInitiative', id: myPc.id, value: v }); };
  return (
    <Section title={T('🏰 Antesala del combate', '🏰 Combat antechamber')} className="setup-panel lobby">
      {e.title && <p className="lobby-title">⚔️ {e.title}</p>}
      <p className="small muted">{T('Revisa cómo llegas al combate. Esto solo lo ves tú.', 'Check how you arrive at the fight. Only you can see this.')}</p>
      <div className="lobby-me">
        <div className="lobby-hp">
          <span className="lobby-big">❤️ {s.hp}<small>/{s.hpMax}</small>{s.temp ? <small> +{s.temp}</small> : null}</span>
          <span className="lobby-big">🛡️ {s.ac}<small> {T('CA', 'AC')}</small></span>
          <span className="lobby-big">👣 {s.speed}<small> {T('pies', 'ft')}</small></span>
        </div>
        {(s.conditions.length > 0 || s.concentration || (s.exhaustion ?? 0) > 0) && (
          <div className="chips">
            {s.concentration && <span className="cond-chip conc">🧠 {s.concentration}</span>}
            {(s.exhaustion ?? 0) > 0 && <CondChip name={T('Agotamiento', 'Exhaustion')} className="bad">😩 {T('Agotamiento', 'Exhaustion')} {s.exhaustion}</CondChip>}
            {s.conditions.map((x, i) => <CondChip key={i} name={x} />)}
          </div>
        )}
        {(s.items?.length ?? 0) > 0 && <p className="small"><b>🎒 {T('Equipo', 'Gear')}:</b> {s.items!.join(' · ')}</p>}
        {(s.slots?.length ?? 0) > 0 && <p className="small"><b>✨ {T('Espacios', 'Slots')}:</b> {s.slots!.map((x) => `${x.pact ? T('pacto ', 'pact ') : ''}${x.level}º ${x.left}/${x.max}`).join(' · ')}</p>}
        {(s.resources?.length ?? 0) > 0 && <p className="small"><b>🔋 {T('Recursos', 'Resources')}:</b> {s.resources!.map((x) => `${x.name} ${x.left}/${x.max}`).join(' · ')}</p>}
        <details className="mt">
          <summary className="small">✏️ {T('Corregir vida antes de empezar', 'Fix HP before starting')}</summary>
          <div className="grid2">
            <label className="field">{T('PG actuales', 'Current HP')}
              <input type="number" inputMode="numeric" value={c.hp.current} disabled={meReady} onChange={(ev) => update((x) => { x.hp.current = Math.max(0, Math.min(maxHp(x), Number(ev.target.value) || 0)); })} />
            </label>
            <label className="field">{T('PG temporales', 'Temp HP')}
              <input type="number" inputMode="numeric" value={c.hp.temp} disabled={meReady} onChange={(ev) => update((x) => { x.hp.temp = Math.max(0, Number(ev.target.value) || 0); })} />
            </label>
          </div>
        </details>
      </div>
      <div className="row lobby-init">
        <label className="field grow">{T('Iniciativa (total)', 'Initiative (total)')}
          <input type="number" inputMode="numeric" value={init} disabled={meReady} placeholder={`1d20 ${fmt(dex)}`}
            onChange={(ev) => setInit(ev.target.value)}
            onBlur={() => init !== '' && send({ t: 'setInitiative', id: myPc.id, value: Number(init) })} />
        </label>
        <button className="btn" disabled={meReady} onClick={roll}>🎲 {T('Tirar', 'Roll')} {fmt(dex)}</button>
      </div>
      {!meReady
        ? <button className="btn primary full big ready-btn" disabled={init === ''} onClick={() => { send({ t: 'setInitiative', id: myPc.id, value: Number(init) }); send({ t: 'ready', value: true }); }}>✅ {T('¡Listo!', 'Ready!')}</button>
        : <button className="btn full ready-btn on" onClick={() => send({ t: 'ready', value: false })}>✅ {T('Listo · tocar para quitar', 'Ready · tap to undo')}</button>}
      <h3 className="mt">{T('Tus compañeros', 'Your companions')}</h3>
      <ul className="setup-list">
        {pcs.map((p) => {
          const ready = !!p.ownerId && e.ready.includes(p.ownerId);
          return (
            <li key={p.id} className={ready ? 'ready' : ''}>
              <span className="grow"><b>{p.name}</b>{p.id === myPc.id && <span className="small muted"> {T('(tú)', '(you)')}</span>}</span>
              <span className="ready-mark">{ready ? '✅' : '⏳'}</span>
            </li>
          );
        })}
      </ul>
      {waiting.length > 0 && <p className="hint">{T('Esperando a', 'Waiting for')}: {waiting.map((p) => p.name).join(', ')}</p>}
    </Section>
  );
}

/** DM en la antesala: quién ha aceptado y quién está listo, con todos los datos */
function DmLobby({ view }: { view: RoomView }) {
  const send = useParty((s) => s.send);
  const e = view.encounter;
  const pcs = e.order.filter((x) => x.kind === 'pc');
  const member = (id?: string) => view.members.find((m) => m.id === id);
  return (
    <Section title={T('🏰 Antesala · esperando a los jugadores', '🏰 Antechamber · waiting for players')} className="setup-panel">
      {e.title && <p className="lobby-title">⚔️ {e.title}</p>}
      <ul className="setup-list">
        {pcs.map((p) => {
          const m = member(p.ownerId);
          const ready = !!p.ownerId && e.ready.includes(p.ownerId);
          const accepted = ready || (!!p.ownerId && e.accepted.includes(p.ownerId));
          return (
            <li key={p.id} className={ready ? 'ready' : ''}>
              <span className="grow"><b>{m?.online ? '🟢' : '⚪'} {p.name}</b>{m && m.name !== p.name && <span className="small muted"> {m.name}</span>}</span>
              <span className="small">🎲 {p.initiative ?? '—'} · ❤️ {hpText(p)} · {T('CA', 'AC')} {p.ac ?? '—'}</span>
              <span className="ready-mark" title={ready ? T('Listo', 'Ready') : accepted ? T('Ha aceptado', 'Accepted') : T('Aún no ha aceptado', 'Not accepted yet')}>{ready ? '✅' : accepted ? '👀' : '📨'}</span>
            </li>
          );
        })}
      </ul>
      <p className="small muted">📨 {T('aviso enviado', 'invite sent')} · 👀 {T('en la antesala', 'in the antechamber')} · ✅ {T('listo', 'ready')}</p>
      <div className="row wrap">
        <button className="btn primary grow" onClick={async () => { if (await askOk(T('¿Empezar ya, sin esperar a que estén todos listos? A quien no tenga iniciativa se le tira sola (1d20 + su Destreza).', 'Start now without waiting for everyone? Anyone without initiative gets it rolled for them (1d20 + their Dexterity).'))) send({ t: 'begin' }); }}>⏩ {T('Empezar ya', 'Start now')}</button>
        <button className="btn" onClick={() => e.order.filter((c) => c.kind !== 'pc' && c.initiative == null).forEach((c) => send({ t: 'setInitiative', id: c.id, value: rollExpr('1d20').total + (c.initBonus ?? 0) }))}>🎲 {T('Iniciativa de monstruos', 'Monster initiative')}</button>
      </div>
    </Section>
  );
}

/** Jugador fuera de su turno: mira, y puede usar una reacción por ronda */
/** Salvaciones contra la muerte ya tiradas en este turno (ronda:id) */
const deathRolled = new Set<string>();

/**
 * Turno de un personaje a 0 PG: en vez de las acciones, la salvación contra la muerte (queda en el registro
 * para que la vean el DM y el grupo). Estable o muerto: solo se avisa.
 */
function DyingPanel({ view, me }: { view: RoomView; me: CombatantView }) {
  const c = useSharedChar();
  const send = useParty((s) => s.send);
  const run = useStore((s) => s.runCommands);
  const key = `${view.encounter.round}:${me.id}`;
  const [, redraw] = useState(0);
  if (c.hp.current > 0) return null;
  if (c.dead) return <p className="warn">☠️ {T('Tu personaje ha muerto. Termina tu turno; el DM sabrá qué hacer.', 'Your character is dead. End your turn; the DM will know what to do.')}</p>;
  if (c.stable) return <p className="hint">😮‍💨 {T('Estás Estable: a 0 PG e inconsciente, pero ya no tiras salvaciones. Termina tu turno.', 'You are Stable: unconscious at 0 HP, but you no longer roll saves. End your turn.')}</p>;
  const rolled = deathRolled.has(key);
  const roll = () => {
    const r = 1 + Math.floor(Math.random() * 20);
    const text = deathSave(c, r).lines.join(' ');
    run(null, [{ type: 'deathSave', roll: r }]);
    send({ t: 'act', actorId: me.id, kind: 'other', text });
    deathRolled.add(key);
    redraw((n) => n + 1);
  };
  return (
    <div className="dying-panel">
      <p className="warn">💀 {T(`Estás inconsciente a 0 PG (${c.deathSaves.success}✓ ${c.deathSaves.fail}✗). En tu turno solo puedes tirar la salvación contra la muerte: 10 o más es un éxito; con 3 éxitos te estabilizas y con 3 fallos mueres.`, `You are unconscious at 0 HP (${c.deathSaves.success}✓ ${c.deathSaves.fail}✗). On your turn you can only roll your Death Saving Throw: 10 or more is a success; 3 successes stabilize you and 3 failures kill you.`)}</p>
      <button className="btn primary full big" disabled={rolled} onClick={roll}>💀 {rolled ? T('Salvación tirada: termina tu turno', 'Save rolled: end your turn') : T('Tirar salvación contra la muerte', 'Roll Death Saving Throw')}</button>
    </div>
  );
}

function Spectator({ view, me }: { view: RoomView; me: CombatantView }) {
  const [react, setReact] = useState(false);
  const usedReaction = me.reactionRound === view.encounter.round;
  return (
    <>
      <p className="spectator">👀 {T('Eres espectador hasta que te toque. Fuera de tu turno solo puedes usar tu reacción (ataque de oportunidad, Escudo…).', 'You’re a spectator until your turn. Off-turn you can only use your reaction (opportunity attack, Shield…).')}</p>
      <button className="btn" disabled={usedReaction} onClick={() => setReact(!react)}>⚡ {usedReaction ? T('Reacción ya usada esta ronda', 'Reaction already used this round') : react ? T('Cerrar reacción', 'Close reaction') : T('Usar mi reacción', 'Use my reaction')}</button>
      {react && !usedReaction && <TurnPanel view={view} actor={me} reaction />}
    </>
  );
}

/** DM: actúa por la criatura del turno (o por cualquiera) */
function DmTurn({ view }: { view: RoomView }) {
  const e = view.encounter;
  const [actorId, setActorId] = useState<string | null>(null);
  const id = actorId && e.order.some((c) => c.id === actorId) ? actorId : e.currentId;
  const actor = e.order.find((c) => c.id === id);
  return (
    <>
      <label className="field">{T('Actúa', 'Acting')}
        <select value={id ?? ''} onChange={(ev) => setActorId(ev.target.value || null)}>
          {e.order.map((c) => <option key={c.id} value={c.id}>{c.id === e.currentId ? '▶ ' : ''}{kindIcon(c)} {c.name}{c.hidden ? ` (${T('oculto', 'hidden')})` : ''}</option>)}
        </select>
      </label>
      {actor && <TurnPanel view={view} actor={actor} />}
      {actor && actor.kind === 'pc' && <p className="hint">{T('Estás actuando por un jugador (lo normal es que lo haga él desde su móvil).', 'You’re acting for a player (normally they do it from their phone).')}</p>}
    </>
  );
}

/** Lista del orden de combate (burbujas): el DM la ve con todo; los jugadores, la iniciativa y los estados */
function OrderList({ view, onEdit, onSheet }: { view: RoomView; onEdit?: (c: CombatantView) => void; onSheet?: (c: CombatantView) => void }) {
  const dm = view.you.role === 'dm';
  const e = view.encounter;
  return (
    <ol className={`party-order ${dm ? '' : 'bubbles'}`}>
      {e.order.map((c) => {
        const active = c.id === e.currentId;
        const mine = c.kind === 'pc' && c.ownerId === view.you.id;
        return (
          <li key={c.id} className={`${c.kind} ${active ? 'active' : ''} ${mine ? 'mine' : ''} ${c.state === 'down' ? 'down' : ''} ${c.hidden ? 'hidden' : ''}`} style={c.color ? { borderLeft: `6px solid ${c.color}` } : undefined} onClick={() => dm && onEdit?.(c)}>
            <span className="po-init">{c.initiative ?? '–'}</span>
            <span className="po-name" style={c.color ? { color: c.color } : undefined}>{dm && onSheet ? (
              <button className={`po-icon ${c.portrait ? 'has-portrait' : ''}`} style={c.portrait && c.color ? { borderColor: c.color } : undefined} title={T('Resumen de su ficha', 'Sheet summary')} aria-label={T(`Resumen de la ficha de ${c.name}`, `${c.name}’s sheet summary`)} onClick={(ev) => { ev.stopPropagation(); onSheet(c); }}>
                {c.portrait ? <PortraitImg portrait={c.portrait} state={c.state} /> : c.kind === 'pc' && view.members.find((m) => m.id === c.ownerId)?.summary?.face ? <img src={view.members.find((m) => m.id === c.ownerId)!.summary!.face} alt="" /> : kindIcon(c)}
                <FxIcon id={c.id} portrait={c.portrait} />
              </button>
            ) : c.portrait ? (
              <span className="po-icon has-portrait" style={c.color ? { borderColor: c.color } : undefined}><PortraitImg portrait={c.portrait} state={c.state} /><FxIcon id={c.id} portrait={c.portrait} /></span>
            ) : kindIcon(c)} {c.name}<FxFloat id={c.id} />{c.hidden && <span className="hidden-tag">🙈 {T('oculto', 'hidden')}</span>}{active && <span className="bubble-turn">{T('turno', 'turn')}</span>}</span>
            <span className="po-hp">
              {c.hp != null && <b>❤️ {hpText(c)}</b>}
              {c.state !== 'unknown' && (c.kind !== 'pc' || c.hp == null) && <StateBadge state={c.state} />}
              {dm && c.ac != null && <span className="muted small"> · {T('CA', 'AC')} {c.ac}</span>}
              {dm && c.loot && <span className="muted small" title={lootText(c.loot)}> · 💰</span>}
            </span>
            {(() => {
              // Condiciones de la criatura, y de los jugadores las de su ficha, concentración y salvaciones de muerte
              const sum = c.kind === 'pc' ? view.members.find((m) => m.id === c.ownerId)?.summary : undefined;
              const conds = [...(c.conditions ?? []).map((x) => ({ name: x.name, label: `${x.name}${x.rounds != null ? ` ${x.rounds}r` : ''}` })), ...(sum?.conditions ?? []).map((x) => ({ name: x, label: x }))];
              if (!conds.length && !sum?.concentration && !sum?.deathSaves && !(dm && c.counters?.length)) return null;
              return (
                <span className="po-extra">
                  {sum?.deathSaves && <span className="cond-chip bad">💀 {sum.hpHidden ? T('salvaciones de muerte', 'death saves') : `${sum.deathSaves.success}✓ ${sum.deathSaves.fail}✗`}</span>}
                  {sum?.concentration && <span className="cond-chip conc">🧠 {sum.concentration}</span>}
                  {conds.map((x, i) => <CondChip key={i} name={x.name}>{x.label}</CondChip>)}
                  {dm && c.counters?.map((ct) => <span key={ct.id} className="cond-chip counter" title={ct.label}>{ct.label.split(' ')[0]} {ct.max - ct.used}/{ct.max}</span>)}
                </span>
              );
            })()}
            {dm && c.notes && <span className="po-notes">📝 {c.notes}</span>}
          </li>
        );
      })}
    </ol>
  );
}

const lootText = (l: CarriedLoot) => [hasCoins(l.coins) ? coinsText(l.coins!) : '', ...(l.items ?? []).map(itemLine)].filter(Boolean).join(' · ');

/** Lugar que se abre al preparar el combate desde «Encuentros y lugares» */
let prepFocus = '';
export const setPrepFocus = (id: string) => { prepFocus = id; };

/** DM: lugares y encuentros guardados para sacar de ellos los enemigos que quiera */
function PrepLibrary({ view }: { view: RoomView }) {
  const send = useParty((s) => s.send);
  const [encId, setEncId] = useState(() => (view.encounters.some((x) => x.id === prepFocus) ? prepFocus : view.encounters[0]?.id ?? ''));
  const [counts, setCounts] = useState<Record<string, number>>({});
  const enc = view.encounters.find((x) => x.id === encId) ?? view.encounters[0];
  if (!view.encounters.length) return (
    <p className="hint">📚 {T('Aún no tienes lugares ni encuentros guardados. Créalos (o impórtalos de Excel) en 📜 Personajes → Encuentros y lugares, y aquí podrás sacar de ellos a los enemigos.', 'No saved places or encounters yet. Create them (or import from Excel) in 📜 Characters → Encounters and places, and you can pick enemies from them here.')}</p>
  );
  const inCombat = (name: string) => view.encounter.order.filter((c) => c.name === name || c.name.startsWith(`${name} `)).length;
  return (
    <div className="prep-library">
      <label className="field">📚 {T('Sacar enemigos de…', 'Take enemies from…')}
        <select value={enc?.id ?? ''} onChange={(ev) => setEncId(ev.target.value)}>
          {view.encounters.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.entries.reduce((s, y) => s + y.count, 0)})</option>)}
        </select>
      </label>
      {enc?.notes && <p className="small muted">📝 {enc.notes}</p>}
      <ul className="prep-entries">
        {enc?.entries.map((x) => {
          const n = counts[x.id] ?? 1;
          const there = inCombat(x.name);
          return (
            <li key={x.id} style={x.color ? { borderLeft: `5px solid ${x.color}` } : undefined}>
              <span className="grow">
                <b>{x.kind === 'npc' ? '🤝' : '👹'} {x.name}</b> {x.hidden && <span className="hidden-tag">🙈</span>}
                <span className="small muted"> · {x.hpMax ?? '?'} {T('PG', 'HP')} · {T('CA', 'AC')} {x.ac ?? '?'}{x.cr ? ` · ${T('VD', 'CR')} ${x.cr}` : ''}{x.loot ? ` · 💰 ${lootText(x.loot)}` : ''}</span>
                {there > 0 && <span className="small"> · ⚔️ {there} {T('en el combate', 'in combat')}</span>}
              </span>
              <span className="row prep-count">
                <button className="btn small" aria-label="-" onClick={() => setCounts({ ...counts, [x.id]: Math.max(1, n - 1) })}>−</button>
                <b>{n}</b>
                <button className="btn small" aria-label="+" onClick={() => setCounts({ ...counts, [x.id]: Math.min(20, n + 1) })}>+</button>
                <button className="btn small primary" onClick={() => send({ t: 'entryToCombat', encounterId: enc.id, entryId: x.id, count: n })}>➕</button>
              </span>
            </li>
          );
        })}
      </ul>
      <button className="btn small" onClick={() => enc && send({ t: 'encounterLoad', id: enc.id })}>⤵️ {T('Añadir todos los de la lista', 'Add everyone on the list')}</button>
    </div>
  );
}

/** DM: botín de los combates terminados, para repartirlo entre los jugadores */
function LootPanel({ view }: { view: RoomView }) {
  const send = useParty((s) => s.send);
  const showToast = useStore((s) => s.showToast);
  const players = view.members.filter((m) => m.role === 'player');
  const [sel, setSel] = useState<string[]>(() => view.loot.map((x) => x.id));
  const [to, setTo] = useState<string[]>(() => players.filter((m) => m.online).map((m) => m.id));
  if (!view.loot.length) return null;
  const chosen = view.loot.filter((x) => sel.includes(x.id));
  const total = mergeLoot(chosen);
  const parts = splitLoot(total, to.length || 1);
  const empty = !hasCoins(total.coins) && !total.items.length;
  const give = () => {
    if (!to.length || !chosen.length) return;
    to.forEach((id, i) => {
      const part = parts[i];
      if (!hasCoins(part.coins) && !part.items.length) return;
      send({ t: 'give', toId: id, coins: part.coins, items: part.items, note: T(`Botín: ${chosen[0].combat ?? 'combate'}`, `Loot: ${chosen[0].combat ?? 'combat'}`) });
    });
    send({ t: 'lootDone', ids: chosen.map((x) => x.id) });
    showToast(T('🎁 Botín repartido', '🎁 Loot handed out'), to.map((id, i) => `${players.find((m) => m.id === id)?.summary?.name ?? players.find((m) => m.id === id)?.name}: ${lootText(parts[i]) || T('nada', 'nothing')}`));
  };
  return (
    <Section title={T('💰 Botín pendiente de repartir', '💰 Loot waiting to be handed out')}>
      <p className="small muted">{T('Lo que llevaban encima los enemigos. Elige qué repartir y entre quién: las monedas se dividen a partes iguales y los objetos por turnos.', 'What the enemies were carrying. Pick what to hand out and to whom: coins are split evenly and items in turns.')}</p>
      <ul className="loot-drops">
        {view.loot.map((x) => (
          <li key={x.id}>
            <label className="check">
              <input type="checkbox" checked={sel.includes(x.id)} onChange={(ev) => setSel(ev.target.checked ? [...sel, x.id] : sel.filter((y) => y !== x.id))} />
              <b>{x.defeated ? '💀' : '🏃'} {x.from}</b> <span className="small muted">{x.combat ? `· ${x.combat}` : ''}</span>
            </label>
            <span className="small">{lootText(x)}</span>
          </li>
        ))}
      </ul>
      <span className="p-mini">{T('Repartir entre', 'Split between')}</span>
      <div className="chips">
        {players.map((m) => (
          <button key={m.id} className={`chip ${to.includes(m.id) ? 'on' : ''}`} onClick={() => setTo(to.includes(m.id) ? to.filter((y) => y !== m.id) : [...to, m.id])}>{m.online ? '🟢' : '⚪'} {m.summary?.name ?? m.name}</button>
        ))}
      </div>
      {!empty && to.length > 0 && (
        <ul className="small loot-preview">
          {to.map((id, i) => <li key={id}><b>{players.find((m) => m.id === id)?.summary?.name ?? players.find((m) => m.id === id)?.name}</b>: {lootText(parts[i]) || T('nada', 'nothing')}</li>)}
        </ul>
      )}
      <div className="row">
        <button className="btn" disabled={!chosen.length} onClick={async () => { if (await askOk(T('¿Descartar el botín elegido sin darlo?', 'Discard the chosen loot without giving it?'))) send({ t: 'lootDone', ids: chosen.map((x) => x.id) }); }}>🗑️ {T('Descartar', 'Discard')}</button>
        <button className="btn primary grow" disabled={empty || !to.length} onClick={give}>🎁 {T('Repartir', 'Hand out')}</button>
      </div>
    </Section>
  );
}

/** Jugador con el combate lanzado que aún no ha aceptado el aviso */
export function EncounterInvite({ view, onAccept }: { view: RoomView; onAccept?: () => void }) {
  const send = useParty((s) => s.send);
  const e = view.encounter;
  // Una frase de la lista al azar cada vez que sale el aviso
  const [phrase] = useState(() => randomCombatPhrase());
  return (
    <div className="encounter-invite">
      <span className="ei-icon" aria-hidden>⚔️</span>
      <b className="ei-phrase">«{L(phrase)}»</b>
      <span className="small">{T('¡Comienza un encuentro!', 'An encounter begins!')}</span>
      {e.title && <span className="ei-title">{e.title}</span>}
      <span className="small muted">{T('El DM ha lanzado un combate. Acepta para entrar en la antesala.', 'The DM has launched a combat. Accept to enter the antechamber.')}</span>
      <button className="btn primary big" onClick={() => { send({ t: 'accept' }); onAccept?.(); }}>✅ {T('Aceptar', 'Accept')}</button>
    </div>
  );
}

function SharedCombat({ view }: { view: RoomView }) {
  const send = useParty((s) => s.send);
  const dm = view.you.role === 'dm';
  const [edit, setEdit] = useState<CombatantView | null>(null);
  const [sheet, setSheet] = useState<CombatantView | null>(null);
  const [adding, setAdding] = useState(false);
  const e = view.encounter;
  const myPc = e.order.find((c) => c.kind === 'pc' && c.ownerId === view.you.id);
  const cur = e.order.find((c) => c.id === e.currentId);
  const myTurn = !!cur && !!myPc && cur.id === myPc.id;
  const myChar = useSharedChar();
  // A 0 PG, en su turno solo tira la salvación contra la muerte
  const dying = !dm && !!myPc && myChar.hp.current === 0;
  const accepted = e.accepted.includes(view.you.id) || e.ready.includes(view.you.id);
  const prepare = async () => {
    const title = await askText(T('Nombre del encuentro (lo verán los jugadores al lanzarlo; puedes dejarlo vacío)', 'Encounter name (players see it when it’s launched; can be empty)'), '', T('Taberna Malandra', 'Rascal Tavern'), true);
    if (title === null) return;
    send({ t: 'prepare', title });
  };

  // ---- Sin combate ----
  if (!e.active) {
    if (!dm) return <Section title={T('Combate', 'Combat')}><p className="muted">{T('Cuando el DM lance un combate te llegará un aviso.', 'When the DM launches a combat you’ll get a notice.')}</p></Section>;
    return (
      <>
        <Section title={T('Combate', 'Combat')}>
          <p className="small">{T('Prepara el combate a solas: añade enemigos (de tus lugares guardados, de Excel o del bestiario), ajústalos y decide qué llevan encima. Los jugadores no ven nada hasta que pulses «Lanzar combate».', 'Prepare the combat on your own: add enemies (from your saved places, Excel or the bestiary), tweak them and decide what they carry. Players see nothing until you press “Launch combat”.')}</p>
          <button className="btn primary full big" onClick={() => void prepare()}>🛠️ {T('Preparar combate', 'Prepare combat')}</button>
        </Section>
        <LootPanel view={view} />
      </>
    );
  }

  // ---- Jugador que aún no ha aceptado ----
  if (!dm && myPc && !accepted) return <Section title={T('Combate', 'Combat')}><EncounterInvite view={view} /></Section>;

  const prep = e.phase === 'prep';
  return (
    <>
      {prep && dm && (
        <Section title={T('🛠️ Preparando el combate', '🛠️ Preparing the combat')} className="prep-panel">
          <label className="field">{T('Nombre del encuentro (lo ven los jugadores)', 'Encounter name (players see it)')}
            <input key={e.title ?? ''} defaultValue={e.title ?? ''} placeholder={T('Taberna Malandra', 'Rascal Tavern')} onBlur={(ev) => ev.target.value !== (e.title ?? '') && send({ t: 'encounterTitle', title: ev.target.value })} />
          </label>
          <p className="hint">🙈 {T('Los jugadores no ven nada todavía. Los que marques como ocultos seguirán ocultos al lanzarlo hasta que los reveles.', 'Players can’t see anything yet. The ones marked hidden stay hidden after launch until you reveal them.')}</p>
          <PrepLibrary view={view} />
        </Section>
      )}
      {e.phase === 'setup' && (dm ? <DmLobby view={view} /> : <Lobby view={view} />)}
      {(dm || e.phase === 'running') && (
        <Section title={prep ? T(`Enemigos y aliados (${e.order.length})`, `Enemies and allies (${e.order.length})`) : e.phase === 'setup' ? T('Combatientes', 'Combatants') : `${e.title ? `${e.title} · ` : ''}${T('Ronda', 'Round')} ${e.round}`}
          right={dm ? <button className="btn small danger" onClick={async () => {
            if (prep) { if (await askOk(T('¿Descartar la preparación? Se quitan los enemigos preparados.', 'Discard the preparation? Prepared enemies are removed.'))) send({ t: 'end' }); return; }
            if (await askOk(T('¿Terminar el combate? Los jugadores vuelven a su ficha y lo que llevaban los enemigos pasa al botín.', 'End combat? Players go back to their sheet and what the enemies carried goes to the loot.'))) send({ t: 'end' });
          }}>{prep ? `🗑️ ${T('Descartar', 'Discard')}` : `🏁 ${T('Terminar', 'End')}`}</button> : undefined}>
          {e.order.length === 0 && prep && <p className="muted small">{T('Aún no hay nadie. Añade enemigos de tu lista o del bestiario.', 'Nobody yet. Add enemies from your list or the bestiary.')}</p>}
          <OrderList view={view} onEdit={setEdit} onSheet={setSheet} />
          {dm && e.order.length > 0 && <p className="hint small">📋 {T('Toca el icono de un combatiente para ver el resumen de su ficha (y gastar rasgos, conjuros u objetos); toca su fila para editarlo.', 'Tap a combatant’s icon to see their sheet summary (and use up features, spells or items); tap their row to edit them.')}</p>}
          {dm && <DifficultyBar view={view} />}
          {e.hiddenTurn && <p className="hint">{T('Está actuando algo que aún no veis…', 'Something you can’t see yet is acting…')}</p>}
          {dm && (
            <div className="row wrap mt">
              <button className="btn small" onClick={() => setAdding(true)}>➕ {T('Bestiario / PNJ', 'Bestiary / NPCs')}</button>
              {!prep && <button className="btn small" onClick={() => send({ t: 'sort' })}>↕️ {T('Ordenar por iniciativa', 'Sort by initiative')}</button>}
            </div>
          )}
          {prep && dm && (
            <button className="btn primary full big mt launch-btn" disabled={!e.order.length} onClick={async () => {
              const players = view.members.filter((m) => m.role === 'player' && m.summary);
              if (await askOk(T(`¿Lanzar el combate? A ${players.length} jugador(es) les llegará el aviso${e.title ? ` «${e.title}»` : ''}.`, `Launch the combat? ${players.length} player(s) will get the notice${e.title ? ` “${e.title}”` : ''}.`))) send({ t: 'launch' });
            }}>🚀 {T('Lanzar combate', 'Launch combat')}</button>
          )}
        </Section>
      )}

      {e.phase === 'running' && (
        <Section className="turn-section" title={cur ? (myTurn ? T('⚔️ ¡Tu turno!', '⚔️ Your turn!') : T(`Turno de ${cur.name}`, `${cur.name}’s turn`)) : T('Turno', 'Turn')}>
          {dm && <DmTurn view={view} />}
          {!dm && myPc && myTurn && <DyingPanel view={view} me={myPc} />}
          {!dm && myPc && myTurn && !dying && (
            <>
              <TurnPanel view={view} actor={myPc} />
              <details className="mt cons-details">
                <summary>🏹 {T('Munición y consumibles', 'Ammo & consumables')}</summary>
                <Consumables mode="combat" />
              </details>
            </>
          )}
          {!dm && myPc && !myTurn && <Spectator view={view} me={myPc} />}
          {!dm && myPc && myPc.initiative == null && <p className="hint">🎲 {T('No tienes iniciativa: pídesela al DM o díctasela para entrar en el orden.', 'You have no initiative: ask the DM to set it so you join the order.')}</p>}
          {!myPc && !dm && <p className="muted">{T('Tu ficha aún no está en el combate: pide al DM que te añada.', 'Your sheet isn’t in this combat yet: ask the DM to add you.')}</p>}
          <div className="row wrap mt">
            {view.canEndTurn && <button className="btn primary grow" onClick={() => send({ t: 'nextTurn' })}>⏭️ {dm ? T('Siguiente turno', 'Next turn') : T('Terminar mi turno', 'End my turn')}</button>}
            {dm && view.canUndo && <button className="btn" onClick={async () => { if (await askOk(T('¿Deshacer el último turno? Se revierten sus daños y curaciones.', 'Undo the last turn? Its damage and healing are reverted.'))) send({ t: 'undo' }); }}>↩️ {T('Deshacer último turno', 'Undo last turn')}</button>}
          </div>
        </Section>
      )}
      {edit && <DmCombatantModal c={view.encounter.order.find((x) => x.id === edit.id) ?? edit} onClose={() => setEdit(null)} onSheet={() => { setSheet(edit); setEdit(null); }} />}
      {sheet && <CombatantSheetModal view={view} c={view.encounter.order.find((x) => x.id === sheet.id) ?? sheet} onClose={() => setSheet(null)} onEdit={() => { setEdit(sheet); setSheet(null); }} />}
      {adding && <MonsterPicker view={view} onClose={() => setAdding(false)} />}
    </>
  );
}

/** DM en «Partida»: resumen del combate con acceso a su pestaña */
function DmCombatCard({ view }: { view: RoomView }) {
  const e = view.encounter;
  const send = useParty((s) => s.send);
  return (
    <Section title={T('Combate', 'Combat')}>
      <p className="small">{!e.active ? T('No hay combate en marcha. Prepáralo y llévalo desde la pestaña ⚔️ Combate.', 'No combat running. Prepare and run it from the ⚔️ Combat tab.') : e.phase === 'prep' ? T(`🛠️ Preparando${e.title ? ` «${e.title}»` : ''} · ${e.order.length} combatientes (los jugadores aún no lo ven)`, `🛠️ Preparing${e.title ? ` “${e.title}”` : ''} · ${e.order.length} combatants (players can’t see it yet)`) : e.phase === 'setup' ? T('🏰 En la antesala: esperando a que los jugadores estén listos', '🏰 In the antechamber: waiting for the players to be ready') : T(`⚔️ En marcha · ronda ${e.round} · ${e.order.length} combatientes`, `⚔️ Running · round ${e.round} · ${e.order.length} combatants`)}</p>
      <div className="row wrap">
        <button className="btn primary" onClick={() => window.dispatchEvent(new CustomEvent('dnd-tab', { detail: 'dmcombat' }))}>⚔️ {T('Ir a la pestaña Combate', 'Go to the Combat tab')}</button>
        {!e.active && <button className="btn" onClick={() => { send({ t: 'prepare' }); window.dispatchEvent(new CustomEvent('dnd-tab', { detail: 'dmcombat' })); }}>🛠️ {T('Preparar combate', 'Prepare combat')}</button>}
      </div>
    </Section>
  );
}

/** Pestaña «Combate» del DM: orden de turnos, acciones y registro a la vez (en pantalla ancha, en dos columnas) */
export function DmCombatTab() {
  const view = useParty((s) => s.view);
  if (!view) return <div className="tab"><p className="muted">{T('Conectando con la partida…', 'Connecting to the game…')}</p></div>;
  return (
    <div className="tab dm-combat">
      <div className="dm-combat-main"><SharedCombat view={view} /></div>
      <div className="dm-combat-side"><DmRollsSection view={view} /><CombatLog view={view} /></div>
    </div>
  );
}

/** Pestaña «Combate» del jugador con un combate compartido: antesala o turnos, tus tiradas pendientes, tu magia y el registro */
export function PlayerCombatTab() {
  const view = useParty((s) => s.view);
  const c = useSharedChar();
  if (!view) return <div className="tab"><p className="muted">{T('Conectando con la partida…', 'Connecting to the game…')}</p></div>;
  const caster = !!c.spellAbility || c.spells.length > 0;
  return (
    <div className="tab dm-combat player-combat">
      <div className="dm-combat-main">
        <PendingRolls view={view} />
        <SharedCombat view={view} />
        {caster && view.encounter.phase === 'running' && <Section title={T('✨ Tu magia', '✨ Your magic')}><MagicSummary c={c} /></Section>}
      </div>
      <div className="dm-combat-side"><CombatLog view={view} /></div>
    </div>
  );
}

/** Jugador en «Partida» con un combate lanzado: el combate se juega en su pestaña */
function PlayerCombatCard({ view }: { view: RoomView }) {
  const e = view.encounter;
  return (
    <Section title={T('⚔️ Combate en marcha', '⚔️ Combat in progress')} className="combat-card">
      <p className="small">{e.phase === 'setup' ? T('El DM ha lanzado un combate: revisa tu estado y marca «Listo» en la pestaña Combate.', 'The DM launched a combat: check your status and tap “Ready” in the Combat tab.') : T(`${e.title ? `${e.title} · ` : ''}Ronda ${e.round}. Ataca, lanza conjuros y sigue el registro en la pestaña Combate.`, `${e.title ? `${e.title} · ` : ''}Round ${e.round}. Attack, cast spells and follow the log in the Combat tab.`)}</p>
      <button className="btn primary" onClick={() => window.dispatchEvent(new CustomEvent('dnd-tab', { detail: 'combat' }))}>⚔️ {T('Ir a la pestaña Combate', 'Go to the Combat tab')}</button>
    </Section>
  );
}

// ---------- Pestaña ----------

export function PartyTab() {
  const conn = useParty((s) => s.conn);
  const status = useParty((s) => s.status);
  const view = useParty((s) => s.view);
  const error = useParty((s) => s.error);
  const leave = useParty((s) => s.leave);
  useEffect(() => {
    if (conn && status === 'off') useParty.getState().connect(conn);
  }, [conn, status]);
  const [sheetOf, setSheetOf] = useState<Member | null>(null);
  if (!conn) return <JoinForm />;
  const dm = view?.you.role === 'dm';
  return (
    <div className="tab">
      <div className="party-head">
        <span className={`party-status ${status}`}>{status === 'online' ? '🟢' : status === 'off' ? '⚪' : '🟡'} {status === 'online' ? T('Conectado', 'Connected') : status === 'retrying' ? T('Reconectando…', 'Reconnecting…') : T('Conectando…', 'Connecting…')}</span>
        {view && <span className="small muted">{T('Partida', 'Game')} <b>{view.open ? view.code : T('sin abrir', 'not open')}</b> · {dm ? T('eres el DM', 'you’re the DM') : T('jugador', 'player')}</span>}
        <button className="btn small" onClick={async () => { if (await askOk(T('¿Salir de la partida?', 'Leave the game?'))) leave(); }}>{T('Salir', 'Leave')}</button>
      </div>
      {error && <p className="error">⚠️ {error}</p>}
      {view && dm && <GamePanel view={view} />}
      {view && dm && view.open && <TvLink view={view} />}
      {view && !dm && <PendingRolls view={view} />}
      {/* Jugador en combate: se juega en la pestaña Combate; aquí, el acceso directo */}
      {view && !dm && view.encounter.active && <PlayerCombatCard view={view} />}
      {sheetOf && <MemberSheetModal member={view?.members.find((m) => m.id === sheetOf.id) ?? sheetOf} onClose={() => setSheetOf(null)} />}
      {view && (
        <>
          <Section title={T('Party', 'Party')}>
            {dm && (
              <label className="check party-hp-toggle">
                <input type="checkbox" checked={!!view.settings?.showPartyHp} onChange={(ev) => useParty.getState().send({ t: 'roomSettings', patch: { showPartyHp: ev.target.checked } })} />
                ❤️ {T('Los jugadores ven la vida de sus compañeros', 'Players see their allies’ HP')}
              </label>
            )}
            {!dm && view.you.role === 'player' && !view.settings?.showPartyHp && <p className="hint">{T('El DM no muestra la vida de tus compañeros: solo ves si están heridos o ensangrentados.', 'The DM doesn’t show your allies’ HP: you only see if they’re hurt or bloodied.')}</p>}
            {dm && view.members.some((m) => m.role === 'player') && <p className="hint">📄 {T('Toca la cara de un jugador para ver su ficha tal como entró en su último combate.', 'Tap a player’s face to see their sheet as it was when they entered their last combat.')}</p>}
            <div className="party-members">
              {view.members.filter((m) => m.role === 'player').map((m) => (
                <div key={m.id} className={`member ${m.online ? '' : 'offline'}`}>
                  <b className="member-head">
                    {dm ? (
                      <button className={`member-face face-btn ${m.online ? 'on' : 'off'}`} title={T('Ver su ficha (la del inicio de su último combate)', 'See their sheet (as of the start of their last combat)')} aria-label={T(`Ficha de ${m.summary?.name ?? m.name}`, `${m.summary?.name ?? m.name}’s sheet`)} onClick={() => setSheetOf(m)}>
                        {m.summary?.face ? <img src={m.summary.face} alt="" /> : (m.summary?.name ?? m.name).trim().charAt(0).toUpperCase() || '?'}
                      </button>
                    ) : (
                      <span className={`member-face ${m.online ? 'on' : 'off'}`} title={m.online ? T('Conectado', 'Online') : T('Desconectado', 'Offline')}>
                        {m.summary?.face ? <img src={m.summary.face} alt="" /> : (m.summary?.name ?? m.name).trim().charAt(0).toUpperCase() || '?'}
                      </span>
                    )}
                    <span className="grow">{m.summary?.name ?? m.name}</span>
                    {m.summary?.inspiration && !dm && <span title={T('Inspiración heroica', 'Heroic Inspiration')}>✨</span>}
                    {dm && <InspireButton m={m} />}
                    {dm && (
                      <button className="btn small member-kick" title={T('Sacar de la partida', 'Remove from the game')} onClick={async () => {
                        const who = m.summary?.name ?? m.name;
                        if (await askOk(T(`¿Sacar a ${who} de la partida?`, `Remove ${who} from the game?`), { text: T('Desaparece de la lista y su personaje sale del combate. Si la partida sigue abierta, puede volver a entrar con el código. Su ficha (en su dispositivo) no se toca.', 'They disappear from the list and their character leaves combat. If the game is still open, they can rejoin with the code. Their sheet (on their device) isn’t touched.'), ok: T('👋 Sacar', '👋 Remove'), danger: true })) useParty.getState().send({ t: 'kick', id: m.id });
                      }}>👋</button>
                    )}
                  </b>
                  {m.summary ? (
                    <span className="small">
                      {m.summary.species} {m.summary.className} {m.summary.level}{!m.summary.hpHidden && <> · ❤️ {m.summary.hp}/{m.summary.hpMax}{m.summary.temp ? ` +${m.summary.temp}` : ''}</>} · {T('CA', 'AC')} {m.summary.ac} · 👁️ {m.summary.passive}
                      {m.summary.conditions.length > 0 && <> · {m.summary.conditions.map((x, i) => <CondChip key={i} name={x} className="warn" />)}</>}
                    </span>
                  ) : <span className="small muted">{T('Sin ficha', 'No sheet')}</span>}
                  {m.summary && m.summary.name !== m.name && <span className="tiny muted">{m.name}</span>}
                </div>
              ))}
              {view.members.filter((m) => m.role === 'player').length === 0 && <p className="muted">{view.open ? T(`Aún no hay jugadores. Código: ${view.code}`, `No players yet. Code: ${view.code}`) : T('Aún no hay jugadores: crea la partida para tener el código.', 'No players yet: create the game to get the code.')}</p>}
            </div>
          </Section>
          {view.you.role !== 'viewer' && !(!dm && view.encounter.active) && <SheetSync view={view} />}
          {dm ? <DmCombatCard view={view} /> : !view.encounter.active && <SharedCombat view={view} />}
          {dm && !view.encounter.active && <LootPanel view={view} />}
          {dm && <DmRollsSection view={view} />}
          <CampaignBoard view={view} />
          <PlayerShop view={view} />
          {dm && <DmImages view={view} />}
          {dm && <DmNotes view={view} />}
          <SharedGallery view={view} />
          <MyGifts view={view} />
          {view.you.role === 'player' && <SharedWithMe />}
          {view.you.role !== 'viewer' && <PartyKills view={view} />}
          <RollLog view={view} />
          {!dm && !view.encounter.active && <CombatLog view={view} />}
        </>
      )}
    </div>
  );
}

/** Fichas en el servidor: el DM pide a todos que suban su ficha completa (p. ej. al acabar la sesión) y puede
 *  descargarlas todas; cada jugador puede subir la suya cuando quiera o recuperar la última que se guardó */
function SheetSync({ view }: { view: RoomView }) {
  const dm = view.you.role === 'dm';
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const when = (ms?: number) => (ms ? new Date(ms).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null);
  const players = view.members.filter((m) => m.role === 'player');
  const me = view.members.find((m) => m.id === view.you.id);
  const run = async (job: () => Promise<string>) => {
    setBusy(true);
    setMsg(null);
    try { setMsg(await job()); } catch { setMsg(T('⚠️ No se ha podido hablar con el servidor.', '⚠️ Couldn’t reach the server.')); }
    setBusy(false);
  };
  if (dm) {
    const pending = view.syncRequest ? players.filter((m) => (m.sheetAt ?? 0) < view.syncRequest!) : [];
    return (
      <Section title={T('☁️ Fichas en el servidor', '☁️ Sheets on the server')}>
        <p className="hint">{T('Al acabar la sesión, guarda una copia de la ficha completa de cada jugador conectado. Los que no estén conectados la subirán al volver a entrar.', 'At the end of the session, save a copy of each connected player’s full sheet. Players who are offline upload theirs when they come back.')}</p>
        <div className="row">
          <button className="btn primary" onClick={() => useParty.getState().send({ t: 'syncSheets' })}>☁️ {T('Sincronizar todas las fichas', 'Sync all sheets')}</button>
          <button className="btn" disabled={busy || !players.some((m) => m.sheetAt)} onClick={() => run(async () => {
            const n = await downloadAllSheets();
            return n ? T(`💾 ${n} fichas en un archivo de copia (se abre en Ajustes → Copia de seguridad).`, `💾 ${n} sheets in a backup file (open it in Settings → Backup).`) : T('Aún no hay fichas guardadas.', 'No saved sheets yet.');
          })}>💾 {T('Descargar todas', 'Download all')}</button>
        </div>
        <ul className="small sheet-sync">
          {players.map((m) => (
            <li key={m.id}>{m.sheetAt && (!view.syncRequest || m.sheetAt >= view.syncRequest) ? '✅' : view.syncRequest ? '⏳' : '▫️'} {m.summary?.name ?? m.name} · <span className="muted">{when(m.sheetAt) ?? T('sin copia', 'no copy')}</span></li>
          ))}
        </ul>
        {view.syncRequest && pending.length > 0 && <p className="hint">{T(`Esperando a: ${pending.map((m) => m.summary?.name ?? m.name).join(', ')}`, `Waiting for: ${pending.map((m) => m.summary?.name ?? m.name).join(', ')}`)}</p>}
        {msg && <p className="small">{msg}</p>}
      </Section>
    );
  }
  return (
    <Section title={T('☁️ Tu ficha en el servidor', '☁️ Your sheet on the server')}>
      <p className="small muted">{me?.sheetAt ? T(`Última copia: ${when(me.sheetAt)}`, `Last copy: ${when(me.sheetAt)}`) : T('Aún no hay copia de tu ficha.', 'There’s no copy of your sheet yet.')}</p>
      <div className="row">
        <button className="btn" disabled={busy} onClick={() => setMsg(useParty.getState().uploadSheet() ? T('☁️ Ficha enviada.', '☁️ Sheet sent.') : T('⚠️ Sin conexión con la partida.', '⚠️ Not connected to the game.'))}>☁️ {T('Guardar mi ficha', 'Save my sheet')}</button>
        <button className="btn" disabled={busy || !me?.sheetAt} onClick={() => run(async () => {
          const chars = await fetchSavedSheet();
          if (!chars) return T('No hay ninguna ficha tuya guardada.', 'There’s no saved sheet of yours.');
          const names = chars.map((c) => c.name).join(', ');
          if (!(await askOk(T(`¿Recuperar «${names}» tal como se guardó en el servidor? Sustituye a la ficha que tienes con el mismo personaje.`, `Restore “${names}” as saved on the server? It replaces your sheet of the same character.`)))) return '';
          useStore.getState().importCharacters(chars, 'merge');
          return T(`✅ Recuperada: ${names}`, `✅ Restored: ${names}`);
        })}>⤵️ {T('Recuperar la guardada', 'Restore saved copy')}</button>
      </div>
      {msg && <p className="small">{msg}</p>}
    </Section>
  );
}

/** Pantalla para la tele o un portátil en la mesa: orden de turnos, estados y lo último que ha pasado, sin secretos */
export function TvView() {
  const view = useParty((s) => s.view);
  const status = useParty((s) => s.status);
  const leave = useParty((s) => s.leave);
  const imgUrl = useImageUrl();
  if (!view) return <div className="tv"><p className="tv-wait">🎲 {T('Conectando con la partida…', 'Connecting to the game…')}</p></div>;
  const e = view.encounter;
  const last = view.log.filter((ev) => !ev.undone && ev.kind !== 'turn').slice(-6).reverse();
  // La última imagen compartida con todos se ve en grande
  const latestImage = [...view.images].filter((im) => im.shared).sort((a, b) => (b.sharedAt ?? 0) - (a.sharedAt ?? 0))[0];
  return (
    <div className="tv">
      <header className="tv-head">
        <b>🎲 Di en Di</b>
        <span>{e.active ? (e.phase === 'setup' ? T('⚔️ Preparando el combate…', '⚔️ Getting ready…') : `${T('Ronda', 'Round')} ${e.round}`) : T('Fuera de combate', 'Out of combat')}</span>
        <span className="muted small">{status === 'online' ? '🟢' : '🟡'} {view.code}</span>
        <button className="btn small" onClick={leave}>✕</button>
      </header>
      {e.active ? (
        <ol className="tv-order">
          {e.order.map((c) => {
            const sum = c.kind === 'pc' ? view.members.find((m) => m.id === c.ownerId)?.summary : undefined;
            return (
              <li key={c.id} className={`${c.kind} ${c.id === e.currentId ? 'active' : ''} ${c.state === 'down' ? 'down' : ''}`}>
                <span className="tv-init">{c.initiative ?? '–'}</span>
                <span className="tv-name">{c.portrait ? <span className="tv-portrait" style={c.color ? { borderColor: c.color } : undefined}><PortraitImg portrait={c.portrait} state={c.state} /><FxIcon id={c.id} portrait={c.portrait} /></span> : kindIcon(c)} {c.name}<FxFloat id={c.id} /></span>
                <span className="tv-hp">{c.hp != null ? `❤️ ${hpText(c)}` : <StateBadge state={c.state} />}</span>
                <span className="tv-conds">
                  {sum?.concentration && <span className="cond-chip conc">🧠 {sum.concentration}</span>}
                  {[...(c.conditions ?? []).map((x) => x.name), ...(sum?.conditions ?? [])].map((x, i) => <CondChip key={i} name={x} />)}
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="tv-party">
          {view.members.filter((m) => m.role === 'player' && m.summary).map((m) => (
            <div key={m.id} className="member"><b>{m.summary!.name}</b><span>{m.summary!.className} {m.summary!.level}{m.summary!.hpHidden ? '' : ` · ❤️ ${m.summary!.hp}/${m.summary!.hpMax}`} · {T('CA', 'AC')} {m.summary!.ac}</span></div>
          ))}
        </div>
      )}
      {e.hiddenTurn && <p className="tv-hidden">{T('Algo acecha en las sombras…', 'Something lurks in the shadows…')}</p>}
      {latestImage && <figure className="tv-figure"><img className="tv-image" src={imgUrl(latestImage.id)} alt={latestImage.title} /><figcaption>{latestImage.title}</figcaption></figure>}
      <ul className="tv-log">{last.map((ev) => <li key={ev.id}>{logLine(ev, false)}</li>)}</ul>
    </div>
  );
}

/**
 * DM: la partida empieza cerrada mientras la preparas (lugares, personajes, tesoro, imágenes…). Al pulsar
 * «Crear partida» se genera el código que das a los jugadores; con él se unen desde su app. Luego puedes
 * cambiar el código o cerrarla (para la próxima sesión se vuelve a crear con un código nuevo).
 */
function GamePanel({ view }: { view: RoomView }) {
  const send = useParty((s) => s.send);
  const [removePlayers, setRemovePlayers] = useState(true);
  const [clearLog, setClearLog] = useState(false);
  const [closing, setClosing] = useState(false);
  const [copied, setCopied] = useState(false);
  const players = view.members.filter((m) => m.role === 'player').length;
  const toast = (title: string, line: string) => useStore.getState().showToast(title, [line]);
  const create = (mode?: GameMode) => {
    send({ t: 'openGame', removePlayers: players > 0 && removePlayers, clearLog, ...(mode ? { mode } : {}) });
    toast(mode === 'local' ? T('🏠 Partida en casa creada', '🏠 At-home game created') : mode === 'cloud' ? T('🌍 Partida en la nube creada', '🌍 Cloud game created') : T('🎲 Partida creada', '🎲 Game created'),
      T('Da el código a los jugadores: lo escriben en su app y se unen.', 'Give the code to the players: they type it in their app and join.'));
  };
  if (!view.open) {
    return (
      <Section title={`🛠️ ${T('Preparando la sesión', 'Preparing the session')}`} className="game-panel closed">
        <p className="small">{T('La partida aún no está abierta: nadie puede unirse. Prepara con calma tus lugares y encuentros, personajes, tesoro e imágenes (también puedes cargar una copia de la campaña en Personajes). Cuando lo tengas listo, crea la partida y da el código a los jugadores.', 'The game isn’t open yet: nobody can join. Prepare your places and encounters, characters, treasure and images (you can also load a campaign backup in Characters). When you’re ready, create the game and give the code to the players.')}</p>
        {players > 0 && <label className="check"><input type="checkbox" checked={removePlayers} onChange={(e) => setRemovePlayers(e.target.checked)} /> 👋 {T(`Empezar sin los jugadores de la sesión anterior (${players}): se unen con el código nuevo`, `Start without the previous session’s players (${players}): they join with the new code`)}</label>}
        {view.log.length > 0 && <label className="check"><input type="checkbox" checked={clearLog} onChange={(e) => setClearLog(e.target.checked)} /> 🗑️ {T('Borrar el registro de los combates anteriores', 'Clear the log of previous combats')}</label>}
        {clearLog && <p className="hint">💾 {T('Si quieres conservarlo, antes haz una copia en Personajes → Copia de la campaña.', 'To keep it, first make a copy in Characters → Campaign backup.')}</p>}
        {view.net ? (
          <>
            <span className="p-mini">🎲 {T('Crear partida: ¿dónde jugáis?', 'Create game: where are you playing?')}</span>
            <div className="game-modes">
              <button className="btn game-mode" disabled={!view.net.lan} onClick={() => create('local')}>
                <b>🏠 {T('En casa', 'At home')}</b>
                <span className="small">{view.net.lan ? T('Todos en la misma Wi-Fi que este PC. No hace falta Internet.', 'Everyone on the same Wi-Fi as this PC. No Internet needed.') : T('Este PC no está conectado a ninguna Wi-Fi o red de casa.', 'This PC isn’t connected to any Wi-Fi or home network.')}</span>
              </button>
              <button className="btn game-mode" onClick={() => create('cloud')}>
                <b>🌍 {T('En la nube', 'In the cloud')}</b>
                <span className="small">{T('Cada uno desde donde quiera, con Internet.', 'Everyone from wherever they are, with Internet.')}</span>
              </button>
            </div>
          </>
        ) : (
          <button className="btn primary full big" onClick={() => create()}>🎲 {T('Crear partida', 'Create game')}</button>
        )}
      </Section>
    );
  }
  const copy = () => { void navigator.clipboard?.writeText(view.code); setCopied(true); window.setTimeout(() => setCopied(false), 1500); };
  return (
    <Section title={`🟢 ${T('Partida abierta', 'Game open')}`} className="game-panel open">
      <div className="game-code-row">
        <span className="small muted">{T('Código para los jugadores', 'Code for the players')}</span>
        <button className="game-code" title={T('Copiar', 'Copy')} onClick={copy}>{view.code}</button>
        <span className="tiny muted">{copied ? T('✅ Copiado', '✅ Copied') : T('Toca para copiar', 'Tap to copy')}</span>
      </div>
      {view.net && <NetStatus view={view} />}
      <p className="small">{T('En su app: pestaña Partida → escriben el código → Unirse. Nada más: ni direcciones ni claves.', 'In their app: Game tab → type the code → Join. That’s all: no addresses or keys.')}</p>
      <div className="row wrap">
        <button className="btn small" onClick={async () => {
          if (await askOk(T('¿Cambiar el código de la partida?', 'Change the game code?'), { text: T('Quien ya está dentro sigue conectado; para entrar de nuevo hará falta el código nuevo.', 'Anyone already in stays connected; joining again will need the new code.') })) { send({ t: 'newCode' }); toast(T('🔁 Código nuevo', '🔁 New code'), T('Pasa el código nuevo a los jugadores.', 'Give the new code to the players.')); }
        }}>🔁 {T('Cambiar el código', 'Change the code')}</button>
        <button className="btn small" onClick={() => setClosing(true)}>🔒 {T('Cerrar la partida', 'Close the game')}</button>
      </div>
      {closing && (
        <Modal title={T('🔒 Cerrar la partida', '🔒 Close the game')} onClose={() => setClosing(false)}>
          <p className="small">{T('Todos los jugadores salen de la partida y nadie podrá unirse con el código. Antes, cada uno guarda su ficha en su dispositivo y te la manda: quedan juntas en este PC, en la carpeta «di-en-di-fichas». Todo lo preparado (lugares, personajes, tesoro, imágenes, registro) se conserva; para la próxima sesión vuelves a pulsar «Crear partida» y tendrás un código nuevo.', 'All players leave the game and nobody can join with the code. First, each one saves their sheet on their device and sends it to you: they’re kept together on this PC, in the «di-en-di-fichas» folder. Everything you prepared (places, characters, treasure, images, log) is kept; for the next session press “Create game” again to get a new code.')}</p>
          <button className="btn primary full" onClick={() => { send({ t: 'closeGame' }); setClosing(false); toast(T('🔒 Partida cerrada', '🔒 Game closed'), players ? T('Guardando las fichas y sacando a los jugadores…', 'Saving the sheets and removing the players…') : T('Pulsa «Crear partida» cuando quieras volver a jugar.', 'Press “Create game” whenever you want to play again.')); }}>🔒 {T('Cerrar la partida', 'Close the game')}</button>
        </Modal>
      )}
    </Section>
  );
}

/** DM en el servidor de su PC: dónde se juega y si los jugadores ya pueden entrar */
function NetStatus({ view }: { view: RoomView }) {
  const net = view.net!;
  if (view.mode === 'local') {
    return <p className="net-status on small">🏠 <b>{T('Partida en casa', 'At-home game')}</b> · {T('los jugadores tienen que estar en la misma Wi-Fi que este PC.', 'players must be on the same Wi-Fi as this PC.')}{!net.lan && <> ⚠️ {T('Ahora mismo este PC no está en ninguna red de casa.', 'Right now this PC isn’t on any home network.')}</>}</p>;
  }
  const text: Record<typeof net.cloud, string> = {
    on: T('lista: cualquiera con Internet entra con el código.', 'ready: anyone with Internet joins with the code.'),
    connecting: T('⏳ conectando con la nube…', '⏳ connecting to the cloud…'),
    off: T('⏳ conectando con la nube…', '⏳ connecting to the cloud…'),
    unreachable: T('⚠️ no consigo conectar con la nube. Comprueba la conexión a Internet de este PC; lo sigo intentando solo.', '⚠️ can’t reach the cloud. Check this PC’s Internet connection; I keep trying on my own.'),
    asleep: T('🌙 en reposo: nadie ha entrado por la nube en un rato y la he desconectado para que no gaste. Nadie puede entrar hasta que la despiertes.', '🌙 asleep: nobody joined through the cloud for a while, so I disconnected it to save money. Nobody can join until you wake it.'),
  };
  return (
    <div className={`net-status ${net.cloud} small`}>
      🌍 <b>{T('Partida en la nube', 'Cloud game')}</b> · {text[net.cloud] ?? text.connecting}
      {net.cloud === 'asleep' && (
        <button className="btn primary full" style={{ marginTop: 6 }} onClick={() => { if (!wakeCloud()) useStore.getState().showToast(T('Sin conexión', 'Offline'), [T('No hay conexión con el servidor de este PC.', 'No connection to this PC’s server.')]); }}>⚡ {T('Despertar la partida en la nube', 'Wake the cloud game')}</button>
      )}
    </div>
  );
}

/** Enlace para abrir la vista de la tele en un navegador (en casa, de la misma Wi-Fi) */
function TvLink({ view }: { view: RoomView }) {
  const conn = useParty((s) => s.conn);
  const base = view.net ? (view.mode === 'local' ? view.net.lan : DEFAULT_SERVER) : httpBase(conn?.url);
  if (!base) return null;
  const url = `${base}/?view=${view.code}`;
  return (
    <details className="tv-link">
      <summary>📺 {T('Vista para la tele / pantalla de la mesa', 'TV / table screen view')}</summary>
      <p className="small">{T('Ábrelo en el navegador de una tele, portátil o tablet: muestra el orden de turnos, los estados y lo último que ha pasado, sin nada oculto.', 'Open it in the browser of a TV, laptop or tablet: it shows the turn order, states and latest events, with nothing hidden revealed.')}</p>
      <div className="row"><code className="grow">{url}</code><button className="btn small" onClick={() => void navigator.clipboard?.writeText(url)}>{T('Copiar', 'Copy')}</button></div>
    </details>
  );
}
