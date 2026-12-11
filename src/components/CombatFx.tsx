// Efectos del combate en las bolitas: golpe (tiembla y destello rojo con el daño flotando), crítico (sello, chispas
// y la pantalla tiembla), fallo, curación, ensangrentado (el retrato pasa a su versión herida con una salpicadura),
// derrotado (se agrieta, pierde el color y sale la calavera) y el turno (anillo dorado). Lo ven todos a la vez.
import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { useParty } from '../party/client';
import { diffCombatFx, newCombatFxMemo, type CombatFxEvent, type CombatFxKind } from '../party/combatFx';
import { portraitSrc } from '../party/portraits';
import { useStore, type FxLevel } from '../store';
import { T } from '../i18n';
import { COMBAT_SOUNDS, FX_SOUND, downFor, playCombatSounds, playSound, preloadSounds } from '../sound';
import { PortraitImg } from './Portrait';

interface FxItem { key: number; kind: CombatFxKind; amount?: number }

interface FxState {
  by: Record<string, FxItem[]>;
  /** Golpe a tu propio personaje: borde rojo en la pantalla */
  hurt: number;
  add: (evs: CombatFxEvent[]) => void;
}

/** Cuánto dura cada efecto (ms) */
const LIFE: Record<CombatFxKind, number> = { hit: 1300, crit: 2500, miss: 1200, heal: 1400, bloodied: 1700, down: 3700, turn: 1500 };
let seq = 0;

export const useCombatFx = create<FxState>((set) => ({
  by: {},
  hurt: 0,
  add: (evs) => {
    const added = evs.map((e) => ({ target: e.target, item: { key: ++seq, kind: e.kind, amount: e.amount } }));
    set((s) => {
      const by = { ...s.by };
      for (const { target, item } of added) by[target] = [...(by[target] ?? []), item];
      return { by };
    });
    for (const { target, item } of added) {
      window.setTimeout(() => set((s) => ({ by: { ...s.by, [target]: (s.by[target] ?? []).filter((x) => x.key !== item.key) } })), LIFE[item.kind]);
    }
  },
}));

const NONE: FxItem[] = [];

/** Nivel de animaciones: el del ajuste y, si el móvil pide reducir movimiento, como mucho «sencillas» */
export function useFxLevel(): FxLevel {
  const level = useStore((s) => s.settings.fx ?? 'full');
  const reduced = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return level === 'full' && reduced ? 'simple' : level;
}

function quake() {
  const el = document.documentElement;
  el.classList.remove('fx-quake');
  void el.offsetWidth;
  el.classList.add('fx-quake');
  window.setTimeout(() => el.classList.remove('fx-quake'), 500);
}

/** Escucha la partida y lanza los efectos (va una vez en la app y en la vista de la tele) */
export function CombatFxFeed() {
  const view = useParty((s) => s.view);
  const level = useFxLevel();
  const memo = useRef(newCombatFxMemo());
  const hurt = useCombatFx((s) => s.hurt);
  useEffect(() => {
    const e = view?.encounter;
    if (!view || !e?.active || e.phase === 'prep') { memo.current = newCombatFxMemo(); return; }
    const r = diffCombatFx(memo.current, view.log, e.order, e.phase === 'running' ? e.currentId ?? undefined : undefined);
    memo.current = r.memo;
    preloadSounds(COMBAT_SOUNDS);
    if (!r.events.length) return;
    const mine = e.order.find((c) => c.kind === 'pc' && c.ownerId === view.you.id);
    // El sonido va aparte de las animaciones: con «Animaciones: Ninguna» se sigue oyendo
    // Para «derrotado» se usa el evento del registro: así todos oyen el mismo de los tres
    const downSeed = (t: string) => [...view.log].reverse().find((l) => l.kind === 'down' && l.targetId === t && !l.undone)?.id ?? `${t}:${e.round}`;
    playCombatSounds(r.events, mine?.id, downSeed);
    if (level === 'off') return;
    useCombatFx.getState().add(r.events);
    if (level !== 'full') return;
    if (r.events.some((x) => x.kind === 'crit')) quake();
    if (mine && r.events.some((x) => x.target === mine.id && (x.kind === 'hit' || x.kind === 'crit'))) {
      useCombatFx.setState({ hurt: Date.now() });
      try { navigator.vibrate?.([90, 40, 90]); } catch { /* sin vibración */ }
    }
  }, [view, level]);
  return hurt && Date.now() - hurt < 1200 ? <div key={hurt} className="fx-hurt" aria-hidden /> : null;
}

/** Efectos dentro del círculo del retrato (va dentro de .po-icon o .tv-portrait) */
export function FxIcon({ id, portrait }: { id: string; portrait?: string }) {
  const items = useCombatFx((s) => s.by[id]) ?? NONE;
  const level = useFxLevel();
  if (!items.length) return null;
  return (
    <>
      {items.map((it) => (
        <span key={it.key} className={`fx-ic fx-ic-${it.kind}`} aria-hidden>
          {it.kind === 'bloodied' && portrait && <img className="fx-unwound" src={portraitSrc(portrait, false)} alt="" />}
          {(it.kind === 'bloodied' || it.kind === 'crit') && <i className="fx-splat" />}
          {it.kind === 'down' && <svg className="fx-crack" viewBox="0 0 100 100"><path d="M52 0 L46 22 L58 34 L44 52 L56 66 L47 100 M46 22 L30 30 M58 34 L76 40 M44 52 L24 60 M56 66 L74 78" /></svg>}
          {it.kind === 'down' && <b className="fx-skull">💀</b>}
          {it.kind === 'heal' && level === 'full' && <span className="fx-motes">{Array.from({ length: 5 }, (_, i) => <i key={i} style={{ left: `${15 + i * 17}%`, animationDelay: `${i * 0.12}s` }} />)}</span>}
        </span>
      ))}
    </>
  );
}

/** Números y sellos que salen por encima de la bolita (va dentro de .po-name o .tv-name) */
export function FxFloat({ id }: { id: string }) {
  const items = useCombatFx((s) => s.by[id]) ?? NONE;
  const level = useFxLevel();
  const shown = items.filter((it) => it.kind !== 'turn' && it.kind !== 'bloodied');
  if (!shown.length) return null;
  return (
    <span className="fx-float" aria-hidden>
      {level === 'full' && shown.filter((it) => it.kind === 'crit').map((it) => (
        <span key={`s${it.key}`} className="fx-crit-burst"><span className="fx-glow" /><span className="fx-ring" /><span className="fx-ring late" />
          <span className="fx-sparks">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ ['--a' as string]: `${i * 22.5}deg`, animationDelay: `${(i % 3) * 0.05}s` }} />)}</span></span>
      ))}
      {shown.map((it) => (
        <b key={it.key} className={`fx-num fx-num-${it.kind}`}>
          {it.kind === 'hit' ? (it.amount != null ? `−${it.amount}` : '✶')
            : it.kind === 'crit' ? <><span className="fx-crit-label">{T('¡CRÍTICO!', 'CRITICAL!')}</span>{it.amount != null && <span className="fx-crit-dmg">−{it.amount}</span>}</>
              : it.kind === 'miss' ? T('¡Fallo!', 'Miss!')
                : it.kind === 'heal' ? `+${it.amount ?? ''}`
                  : T('¡Derrotado!', 'Defeated!')}
        </b>
      ))}
    </span>
  );
}

/** Vista previa en Ajustes: una bolita de prueba con un botón por efecto */
export function CombatFxPreview() {
  const [state, setState] = useState<'unhurt' | 'bloodied' | 'down'>('unhurt');
  const level = useFxLevel();
  const fire = (kind: CombatFxKind, amount?: number) => {
    if (kind === 'bloodied') setState('bloodied');
    if (kind === 'down') setState('down');
    if (kind === 'heal') setState('unhurt');
    if (level !== 'off') useCombatFx.getState().add([{ target: 'fx-demo', kind, amount }]);
    playSound(kind === 'down' ? downFor(String(Date.now())) : FX_SOUND[kind]);
    if (kind === 'crit' && level === 'full') quake();
  };
  useEffect(() => () => useCombatFx.setState((s) => ({ by: { ...s.by, 'fx-demo': [] } })), []);
  return (
    <div className="fx-preview">
      <ol className="party-order bubbles">
        <li className={`monster ${state === 'down' ? 'down' : ''}`}>
          <span className="po-init">12</span>
          <span className="po-name"><FxFloat id="fx-demo" /><span className="po-icon has-portrait"><PortraitImg portrait="boblin-goblin-1" state={state} /><FxIcon id="fx-demo" portrait="boblin-goblin-1" /></span> Boblin</span>
          <span className="po-hp" />
        </li>
      </ol>
      <div className="row wrap">
        <button className="btn small" onClick={() => fire('hit', 6)}>🗡️ {T('Golpe', 'Hit')}</button>
        <button className="btn small" onClick={() => fire('crit', 14)}>💥 {T('Crítico', 'Critical')}</button>
        <button className="btn small" onClick={() => fire('miss')}>💨 {T('Fallo', 'Miss')}</button>
        <button className="btn small" onClick={() => fire('heal', 5)}>💚 {T('Curación', 'Heal')}</button>
        <button className="btn small" onClick={() => fire('bloodied')}>🩸 {T('Ensangrentado', 'Bloodied')}</button>
        <button className="btn small" onClick={() => fire('down')}>💀 {T('Derrotado', 'Defeated')}</button>
        <button className="btn small" onClick={() => fire('turn')}>⭐ {T('Su turno', 'Its turn')}</button>
      </div>
    </div>
  );
}
