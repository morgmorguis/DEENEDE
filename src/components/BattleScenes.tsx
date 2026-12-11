// Pantallas grandes del combate compartido: la presentación «VS» cuando empiezan los turnos (el grupo a un lado,
// los enemigos al otro y el nombre del encuentro) y la de «¡VICTORIA!» al terminar (bajas y, para el DM, botín).
// Las ve todo el mundo (DM, jugadores y la tele); salen del registro del combate, como los efectos de las bolitas.
import { useEffect, useRef } from 'react';
import { create } from 'zustand';
import { useParty } from '../party/client';
import type { CombatantView, RoomView } from '../party/protocol';
import { coinsText, hasCoins, itemLine } from '../rules/items';
import { T } from '../i18n';
import { PortraitImg } from './Portrait';
import { useFxLevel } from './CombatFx';
import { playSound, preloadSounds, presentationFor, victoryFor } from '../sound';

interface Fighter { id: string; name: string; face?: string; portrait?: string; icon: string; color?: string }
interface Kill { id: string; name: string; portrait?: string; by?: string }
export type BattleScene =
  | { kind: 'versus'; key: number; title: string | null; party: Fighter[]; foes: Fighter[] }
  | { kind: 'victory'; key: number; outcome: 'win' | 'lose' | 'end'; title: string | null; kills: Kill[]; loot: string[] };

export const useBattleScene = create<{ scene: BattleScene | null; show: (s: BattleScene) => void; close: () => void }>((set) => ({
  scene: null,
  show: (scene) => set({ scene }),
  close: () => set({ scene: null }),
}));

const icon = (c: { kind: string }) => (c.kind === 'pc' ? '🛡️' : c.kind === 'npc' ? '🤝' : '👹');
const fighter = (view: RoomView, c: CombatantView): Fighter => ({
  id: c.id, name: c.name, portrait: c.portrait, color: c.color, icon: icon(c),
  face: c.kind === 'pc' ? view.members.find((m) => m.id === c.ownerId)?.summary?.face : undefined,
});

/** Presentación: el grupo (personajes y aliados) frente a los enemigos que se ven */
export function versusScene(view: RoomView): BattleScene {
  const seen = view.encounter.order.filter((c) => !c.hidden);
  return {
    kind: 'versus', key: Date.now(), title: view.encounter.title,
    party: seen.filter((c) => c.kind !== 'monster').map((c) => fighter(view, c)),
    foes: seen.filter((c) => c.kind === 'monster').map((c) => fighter(view, c)),
  };
}

/** Victoria (o derrota, o fin sin más) a partir de cómo estaba el combate justo antes de terminar */
export function victoryScene(before: RoomView, now: RoomView): BattleScene {
  const order = before.encounter.order.filter((c) => !c.hidden);
  const foes = order.filter((c) => c.kind === 'monster');
  const pcs = order.filter((c) => c.kind === 'pc');
  const down = (c: CombatantView) => c.state === 'down' || c.hp === 0;
  const outcome = foes.length && foes.every(down) ? 'win' : pcs.length && pcs.every(down) ? 'lose' : 'end';
  const kills = foes.filter(down).map((c): Kill => {
    const ev = [...before.log].reverse().find((e) => e.kind === 'down' && e.targetId === c.id && !e.undone);
    const k = ev ? now.kills.find((x) => x.id === ev.id) : undefined;
    return { id: c.id, name: c.name, portrait: c.portrait, by: k?.by };
  });
  // El botín solo lo ve el DM
  const loot = foes.filter((c) => c.loot).map((c) => `${c.name}: ${[hasCoins(c.loot!.coins ?? {}) ? coinsText(c.loot!.coins ?? {}) : '', ...(c.loot!.items ?? []).map(itemLine)].filter(Boolean).join(', ')}`);
  return {
    kind: 'victory', key: Date.now(), outcome, title: before.encounter.title, kills, loot,
  };
}

/** Mira el registro de la partida y lanza la presentación al empezar los turnos y la victoria al terminar */
export function BattleFeed() {
  const view = useParty((s) => s.view);
  const level = useFxLevel();
  const show = useBattleScene((s) => s.show);
  const memo = useRef<{ code?: string; ready: boolean; seen: Set<string>; last?: RoomView }>({ ready: false, seen: new Set() });
  useEffect(() => {
    if (!view) return;
    const m = memo.current;
    // Otra partida: se empieza de cero (sin repetir lo que ya pasó en ella)
    if (m.code !== view.code) { m.code = view.code; m.ready = false; m.seen = new Set(); m.last = undefined; }
    const fresh = view.log.filter((ev) => !m.seen.has(ev.id) && Date.now() - ev.at < 30_000);
    for (const ev of view.log) m.seen.add(ev.id);
    const before = m.last;
    if (view.encounter.active && view.encounter.phase !== 'prep') m.last = view;
    const first = !m.ready;
    m.ready = true;
    if (view.encounter.active) preloadSounds(['presentacion-1', 'presentacion-2', 'presentacion-3']);
    if (first) return;
    // Sonido de la presentación: uno de tres al azar, el mismo para todos (sale del id del evento)
    const begin = fresh.find((ev) => ev.kind === 'begin' && !ev.undone);
    if (begin && view.encounter.active) playSound(presentationFor(begin.id));
    const end = fresh.find((ev) => ev.kind === 'end');
    if (end && before) {
      const scene = victoryScene(before, view);
      if (scene.kind === 'victory' && scene.outcome === 'win') playSound(victoryFor(end.id));
      if (level !== 'off') show(scene);
      return;
    }
    if (level === 'off') return;
    // Quien aún no ha aceptado el aviso del encuentro no ve la presentación (lo tapa el aviso)
    const waiting = view.you.role === 'player' && !view.encounter.accepted.includes(view.you.id) && !view.encounter.ready.includes(view.you.id)
      && view.encounter.order.some((c) => c.kind === 'pc' && c.ownerId === view.you.id);
    if (fresh.some((ev) => ev.kind === 'begin' && !ev.undone) && view.encounter.active && !waiting) show(versusScene(view));
  }, [view, level, show]);
  return null;
}

function Face({ f, i, side }: { f: Fighter; i: number; side: 'party' | 'foes' }) {
  return (
    <span className={`bs-face ${side}`} style={{ animationDelay: `${0.35 + i * 0.09}s`, ...(f.color ? { borderColor: f.color } : {}) }}>
      <span className="bs-img">{f.portrait ? <PortraitImg portrait={f.portrait} /> : f.face ? <img src={f.face} alt="" /> : <span className="bs-icon">{f.icon}</span>}</span>
      <small>{f.name}</small>
    </span>
  );
}

const MAX_FACES = 6;
function Side({ list, side }: { list: Fighter[]; side: 'party' | 'foes' }) {
  const shown = list.slice(0, MAX_FACES);
  return (
    <div className={`bs-side ${side}`}>
      <div className="bs-faces">
        {shown.map((f, i) => <Face key={f.id} f={f} i={i} side={side} />)}
        {list.length > MAX_FACES && <span className="bs-more">+{list.length - MAX_FACES}</span>}
        {!list.length && <span className="bs-more">?</span>}
      </div>
    </div>
  );
}

/** La pantalla que toque (se monta junto a las transiciones en App) */
export function BattleSceneFx() {
  const scene = useBattleScene((s) => s.scene);
  const close = useBattleScene((s) => s.close);
  const level = useFxLevel();
  useEffect(() => {
    if (!scene) return;
    // La presentación se va sola; la victoria se queda un rato para leerla (o hasta que se toque)
    const t = setTimeout(close, scene.kind === 'versus' ? 3600 : 12_000);
    try { navigator.vibrate?.(scene.kind === 'versus' ? [80, 60, 140] : scene.outcome === 'win' ? [40, 40, 40, 40, 160] : [200]); } catch { /* sin vibración */ }
    return () => clearTimeout(t);
  }, [scene, close]);
  if (!scene) return null;
  if (scene.kind === 'versus') {
    return (
      <div key={scene.key} className={`bs bs-versus fx-${level}`} onClick={close} role="alert" aria-label={scene.title ?? T('¡A luchar!', 'Fight!')}>
        <div className="fx-scene bs-scene" />
        <Side list={scene.party} side="party" />
        <Side list={scene.foes} side="foes" />
        <div className="bs-vs"><b data-text="VS">VS</b></div>
        <div className="bs-title">
          <b data-text={scene.title ?? T('¡A LUCHAR!', 'FIGHT!')}>{scene.title ?? T('¡A LUCHAR!', 'FIGHT!')}</b>
          {scene.title && <small>{T('¡A luchar!', 'Fight!')}</small>}
        </div>
      </div>
    );
  }
  return <Victory scene={scene} level={level} close={close} />;
}

function Victory({ scene, level, close }: { scene: Extract<BattleScene, { kind: 'victory' }>; level: string; close: () => void }) {
  const big = scene.outcome === 'win' ? T('¡VICTORIA!', 'VICTORY!') : scene.outcome === 'lose' ? T('DERROTA…', 'DEFEAT…') : T('FIN DEL COMBATE', 'COMBAT OVER');
  return (
    <div key={scene.key} className={`bs bs-victory ${scene.outcome} fx-${level}`} onClick={close} role="alert" aria-label={big}>
      {scene.outcome === 'win' && <div className="bs-rays" />}
      {scene.outcome === 'win' && level === 'full' && <div className="bs-confetti">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${0.4 + (i % 9) * 0.13}s`, ['--h' as string]: `${(i * 47) % 360}` }} />)}</div>}
      <div className="bs-card" onClick={(e) => e.stopPropagation()}>
        <b className="bs-big" data-text={big}>{big}</b>
        {scene.title && <p className="bs-sub">{scene.title}</p>}
        {scene.kills.length > 0 && (
          <section className="bs-row" style={{ animationDelay: '.7s' }}>
            <h4>💀 {T(`Bajas (${scene.kills.length})`, `Defeated (${scene.kills.length})`)}</h4>
            <div className="bs-kills">
              {scene.kills.map((k, i) => (
                <span key={k.id} className="bs-kill" style={{ animationDelay: `${0.85 + i * 0.12}s` }}>
                  <span className="bs-img">{k.portrait ? <PortraitImg portrait={k.portrait} state="down" /> : <span className="bs-icon">👹</span>}</span>
                  <small>{k.name}{k.by && <em>{T(` por ${k.by}`, ` by ${k.by}`)}</em>}</small>
                </span>
              ))}
            </div>
          </section>
        )}
        {scene.loot.length > 0 && (
          <section className="bs-row" style={{ animationDelay: '1.4s' }}>
            <h4>💰 {T('Botín', 'Loot')}</h4>
            {scene.loot.map((l, i) => <p key={i} className="small">{l}</p>)}
          </section>
        )}
        <button className="btn primary bs-go" onClick={close}>{T('Continuar', 'Continue')}</button>
      </div>
    </div>
  );
}

/** Ejemplos para Ajustes → Animaciones */
const DEMO_FOES: Fighter[] = [
  { id: 'd1', name: 'Boblin', portrait: 'boblin-goblin-1', icon: '👹' },
  { id: 'd2', name: 'Goblin', portrait: 'goblin-guerrero-1', icon: '👹' },
  { id: 'd3', name: 'Chamán', portrait: 'goblin-chaman-1', icon: '👹' },
];
export function demoVersus(face?: string, name?: string): BattleScene {
  return {
    kind: 'versus', key: Date.now(), title: T('Emboscada en el puente', 'Ambush at the bridge'),
    party: [
      { id: 'p0', name: name || T('Tu personaje', 'Your character'), face, portrait: face ? undefined : 'humano-guerrero-h1', icon: '🛡️' },
      { id: 'p1', name: 'Elora', portrait: 'elfo-mago-h1', icon: '🛡️' },
    ],
    foes: DEMO_FOES,
  };
}
export function demoVictory(): BattleScene {
  return {
    kind: 'victory', key: Date.now(), outcome: 'win', title: T('Emboscada en el puente', 'Ambush at the bridge'),
    kills: DEMO_FOES.map((f, i) => ({ id: f.id, name: f.name, portrait: f.portrait, by: i === 1 ? 'Elora' : undefined })),
    loot: [],
  };
}
