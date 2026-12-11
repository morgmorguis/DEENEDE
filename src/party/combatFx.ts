// Efectos del combate: qué hay que animar a partir de lo nuevo del registro y de los cambios de estado de cada
// criatura. Lo calcula cada pantalla (DM, jugadores y tele) con lo que le llega del servidor, así todos lo ven a la vez.
import type { HpState, LogEvent } from './protocol';

export type CombatFxKind = 'hit' | 'crit' | 'miss' | 'heal' | 'bloodied' | 'down' | 'turn';

export interface CombatFxEvent {
  /** Id del combatiente */
  target: string;
  kind: CombatFxKind;
  amount?: number;
}

/** Lo que ya se ha visto: los eventos del registro, el estado de cada uno y de quién era el turno */
export interface CombatFxMemo {
  ready: boolean;
  logIds: Set<string>;
  states: Map<string, HpState | string>;
  current?: string;
}

/** Eventos más viejos que esto (respecto al más nuevo) ya no se animan */
const STALE_MS = 30_000;

export const newCombatFxMemo = (): CombatFxMemo => ({ ready: false, logIds: new Set(), states: new Map() });

/** Eventos nuevos desde la última vez. La primera llamada solo apunta lo que hay (al abrir la app no se repite nada). */
export function diffCombatFx(
  memo: CombatFxMemo, log: LogEvent[], order: { id: string; state: HpState | string }[], currentId?: string,
): { events: CombatFxEvent[]; memo: CombatFxMemo } {
  const events: CombatFxEvent[] = [];
  const next: CombatFxMemo = { ready: true, logIds: new Set(log.map((ev) => ev.id)), states: new Map(order.map((c) => [c.id, c.state])), current: currentId };
  if (!memo.ready) return { events, memo: next };
  // Lo que llega tarde (al revelar a alguien oculto o al reconectar) no se repite: solo lo de los últimos 30 s,
  // contando desde lo más nuevo del registro (así no importa si el reloj del móvil va adelantado o atrasado)
  const newest = log.reduce((m, ev) => Math.max(m, ev.at ?? 0), 0);
  for (const ev of log) {
    if (memo.logIds.has(ev.id) || ev.undone || !ev.targetId) continue;
    if (ev.at != null && newest - ev.at > STALE_MS) continue;
    if (ev.kind === 'hit' || ev.kind === 'hurt') events.push({ target: ev.targetId, kind: ev.kind === 'hit' && ev.crit ? 'crit' : 'hit', amount: ev.amount });
    else if (ev.kind === 'miss') events.push({ target: ev.targetId, kind: 'miss' });
    else if (ev.kind === 'heal') events.push({ target: ev.targetId, kind: 'heal', amount: ev.amount });
  }
  // Ensangrentado y caído salen del cambio de estado (también cuando el DM cambia la vida a mano)
  for (const c of order) {
    const prev = memo.states.get(c.id);
    if (prev == null || prev === c.state) continue;
    if (c.state === 'down') events.push({ target: c.id, kind: 'down' });
    else if (c.state === 'bloodied' && (prev === 'unhurt' || prev === 'hurt')) events.push({ target: c.id, kind: 'bloodied' });
  }
  if (currentId && memo.current !== currentId) events.push({ target: currentId, kind: 'turn' });
  return { events, memo: next };
}
