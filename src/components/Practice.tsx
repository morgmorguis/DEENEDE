// 🧪 Modo prueba: botón para entrar (pestaña Combate del jugador, sin partida) y barra para hacer de jugador o de
// DM y para salir. Al salir, la ficha vuelve a como estaba antes de entrar.
import { useEffect } from 'react';
import { create } from 'zustand';
import { useStore } from '../store';
import { useParty } from '../party/client';
import { PRACTICE_URL, endPractice, isPractice, practiceActive, practiceBackup, practiceInfo, startPractice } from '../party/practice';
import { T } from '../i18n';
import { askOk } from './Confirm';

export const usePracticeOn = create<{ on: boolean }>(() => ({ on: practiceActive() }));

/** Entra en el modo prueba como jugador con la ficha activa */
export function enterPractice() {
  const st = useStore.getState();
  const c = st.active();
  const { code } = startPractice({ id: c.id, char: c });
  usePracticeOn.setState({ on: true });
  useParty.getState().connect({ url: PRACTICE_URL, code, name: c.name || T('Jugador', 'Player'), characterId: c.id });
}

function switchTo(role: 'dm' | 'player') {
  const info = practiceInfo();
  const b = practiceBackup();
  if (!info || !b) return;
  const st = useStore.getState();
  if (role === 'dm') useParty.getState().connect({ url: PRACTICE_URL, code: info.code, name: T('DM de prueba', 'Practice DM'), dmKey: info.dmKey });
  else {
    if (st.activeId !== b.id && st.characters.some((c) => c.id === b.id)) st.setActive(b.id);
    useParty.getState().connect({ url: PRACTICE_URL, code: info.code, name: b.char.name || T('Jugador', 'Player'), token: info.playerToken, characterId: b.id });
  }
}

/** Sale del modo prueba: borra la partida de mentira y devuelve la ficha a como estaba */
function finishPractice(disconnect: boolean) {
  if (disconnect) useParty.getState().leave();
  const b = practiceBackup();
  endPractice();
  usePracticeOn.setState({ on: false });
  if (!b) return;
  useStore.setState((s) => ({ characters: s.characters.map((c) => (c.id === b.id ? b.char : c)) }));
  useStore.getState().showToast(T('🧪 Modo prueba terminado', '🧪 Practice mode ended'), [T('Tu ficha vuelve a estar como antes de la prueba.', 'Your sheet is back to how it was before the practice.')]);
}

export function PracticeBar() {
  const on = usePracticeOn((s) => s.on);
  const conn = useParty((s) => s.conn);
  const role = useParty((s) => s.role);
  const inPractice = isPractice(conn?.url);
  // Se ha unido a una partida de verdad sin salir de la prueba: la ficha vuelve a como estaba (sin desconectar)
  useEffect(() => { if (on && conn && !inPractice) finishPractice(false); }, [on, conn, inPractice]);
  if (!on) return null;
  const exit = async () => {
    if (await askOk(T('¿Salir del modo prueba?', 'Leave practice mode?'), { text: T('Se borra el combate de prueba y tu ficha vuelve a como estaba antes de entrar.', 'The practice fight is deleted and your sheet goes back to how it was.'), ok: T('Salir', 'Leave') })) finishPractice(true);
  };
  return (
    <div className="practice-bar" role="status">
      <b>🧪 {T('Modo prueba', 'Practice mode')}</b>
      {inPractice ? (
        <div className="practice-roles">
          <button className={role === 'player' ? 'on' : ''} onClick={() => role !== 'player' && switchTo('player')}>🧝 {T('Jugador', 'Player')}</button>
          <button className={role === 'dm' ? 'on' : ''} onClick={() => role !== 'dm' && switchTo('dm')}>🎲 DM</button>
        </div>
      ) : (
        <button className="link small" onClick={() => switchTo('player')}>{T('Volver', 'Resume')}</button>
      )}
      <button className="link small" onClick={exit}>{T('Salir', 'Leave')}</button>
    </div>
  );
}
