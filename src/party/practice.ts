// 🧪 Modo prueba: una partida de mentira que vive en el propio dispositivo, con el combate de verdad (aviso,
// antesala, «VS», acciones, sonidos, victoria…). Hace de servidor: usa la misma lógica que el del PC del DM
// (room.ts) detrás de un «WebSocket» falso, así que se puede mirar como jugador o como DM sin conectarse a nada.
// Al salir, la ficha vuelve a como estaba antes de entrar.
import type { Character } from '../types';
import type { ClientMessage, ServerMessage } from './protocol';
import { apply, createRoom, join, normalizeRoom, routeEffects, setOnline, takePendingSheet, viewFor, type Room } from './room';
import { MONSTERS } from './monsters';
import { L, T } from '../i18n';

/** Dirección de la partida de prueba (no es un servidor: la atiende este archivo) */
export const PRACTICE_URL = 'prueba:';
export const isPractice = (url?: string | null) => url === PRACTICE_URL;

const KEY = 'dnd.practice';
interface Saved { room: Room; playerToken?: string; seeded?: boolean; backup?: { id: string; char: Character } }

let state: Saved | null = (() => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (s?.room) s.room = normalizeRoom(s.room);
    return s;
  } catch { return null; }
})();
const save = () => { try { if (state) localStorage.setItem(KEY, JSON.stringify(state)); else localStorage.removeItem(KEY); } catch { /* sin almacenamiento */ } };

/** Hay una partida de prueba en marcha */
export const practiceActive = () => !!state;
export const practiceInfo = () => (state ? { code: state.room.code, dmKey: state.room.dmKey, playerToken: state.playerToken } : null);
export const practiceBackup = () => state?.backup ?? null;

/** Crea la partida de prueba (abierta) guardando cómo estaba la ficha */
export function startPractice(backup: { id: string; char: Character }) {
  let room = createRoom();
  const dm = join(room, T('DM de prueba', 'Practice DM'), undefined, room.dmKey);
  room = apply(dm.room, dm.member.id, { t: 'openGame', mode: 'cloud' }).room;
  room = setOnline(room, dm.member.id, false);
  state = { room, backup: JSON.parse(JSON.stringify(backup)) };
  save();
  return { code: room.code, dmKey: room.dmKey };
}

/** Borra la partida de prueba (quien la llame devuelve la ficha) */
export function endPractice() {
  for (const s of [...sockets]) s.close();
  state = null;
  save();
}

/** Encuentro de ejemplo en cuanto entra el jugador: dos enemigos del bestiario y el aviso ya lanzado */
function seed(r: Room): Room {
  const dm = r.members.find((m) => m.role === 'dm');
  if (!dm) return r;
  let room = apply(r, dm.id, { t: 'prepare', title: T('Combate de prueba', 'Practice fight') }).room;
  const pick = ['goblin', 'wolf'].map((id) => MONSTERS.find((m) => m.id === id)!).filter(Boolean);
  room = apply(room, dm.id, {
    t: 'add',
    combatants: pick.map((mo) => ({
      name: L(mo.name), kind: 'monster' as const, hpMax: mo.hp, hp: mo.hp, ac: mo.ac, initBonus: mo.init,
      initiative: 1 + Math.floor(Math.random() * 20) + mo.init, hidden: false, showHp: false, monster: mo.id, cr: mo.cr,
    })),
  }).room;
  return apply(room, dm.id, { t: 'launch' }).room;
}

const sockets = new Set<PracticeSocket>();

function broadcast() {
  if (!state) return;
  for (const s of sockets) {
    if (!s.memberId) continue;
    const view = viewFor(state.room, s.memberId);
    if (view) s.deliver({ t: 'state', view });
  }
}

/** Hace de WebSocket hacia la partida de prueba (mismos mensajes que el servidor de verdad) */
export class PracticeSocket {
  readyState: number = WebSocket.CONNECTING;
  memberId: string | null = null;
  onopen: (() => void) | null = null;
  onmessage: ((ev: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor() {
    sockets.add(this);
    setTimeout(() => {
      if (this.readyState !== WebSocket.CONNECTING) return;
      this.readyState = WebSocket.OPEN;
      this.onopen?.();
    }, 0);
  }

  deliver(msg: ServerMessage) {
    if (this.readyState !== WebSocket.OPEN) return;
    // Como por la red: llega después, y como texto
    const data = JSON.stringify(msg);
    setTimeout(() => this.onmessage?.({ data }), 0);
  }

  send(data: string) {
    if (this.readyState !== WebSocket.OPEN) return;
    let msg: ClientMessage;
    try { msg = JSON.parse(data); } catch { return; }
    if (!state) { this.deliver({ t: 'error', message: 'unknown-game' }); return; }
    if (msg.t === 'hello') {
      const j = join(state.room, msg.name ?? '', msg.token, msg.dmKey, !!msg.viewer);
      state.room = j.room;
      this.memberId = j.member.id;
      if (j.member.role === 'player') state.playerToken = j.member.token;
      save();
      this.deliver({ t: 'welcome', id: j.member.id, token: j.member.token, role: j.member.role });
      // Lo que le pasó a su ficha mientras hacía de DM (daño, curas…)
      const pending = takePendingSheet(state.room, j.member.id);
      if (pending.length) this.deliver({ t: 'sheet', ops: pending });
      broadcast();
      return;
    }
    if (!this.memberId) return;
    // Sin el PC del DM no hay IA local para el resumen
    if (msg.t === 'story') { this.deliver({ t: 'story', id: String(msg.id ?? ''), ok: false, error: 'no-local-ai' }); return; }
    if (msg.t !== 'cmd') return;
    const cmd = msg.cmd;
    // Lo que necesita disco del servidor (imágenes, copia de la ficha) o cierra la partida no se hace en la prueba
    if (cmd.t === 'imageAdd') { this.deliver({ t: 'error', message: 'bad-image' }); return; }
    if (cmd.t === 'closeGame' || cmd.t === 'newSession' || cmd.t === 'kick') return;
    if (cmd.t === 'sheetUpload') delete cmd.data;
    const r = apply(state.room, this.memberId, cmd);
    if (r.error) { this.deliver({ t: 'error', message: r.error }); return; }
    state.room = r.room;
    // El primer resumen de la ficha del jugador: ya se puede lanzar el encuentro de ejemplo con su personaje
    if (!state.seeded && cmd.t === 'summary' && !state.room.encounter.active) { state.room = seed(state.room); state.seeded = true; }
    const online = new Set([...sockets].map((s) => s.memberId));
    const now = routeEffects(state.room, r.effects, (mid) => online.has(mid));
    save();
    for (const eff of now) for (const s of sockets) if (s.memberId === eff.to) s.deliver({ t: 'sheet', ops: eff.ops });
    broadcast();
  }

  close() {
    if (this.readyState === WebSocket.CLOSED) return;
    this.readyState = WebSocket.CLOSED;
    sockets.delete(this);
    if (state && this.memberId) { state.room = setOnline(state.room, this.memberId, false); save(); broadcast(); }
    setTimeout(() => this.onclose?.(), 0);
  }
}
