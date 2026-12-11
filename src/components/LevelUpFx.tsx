// Subida de nivel a pantalla completa, con el color y el símbolo de la clase: el número de nivel sube contando,
// y debajo salen tarjetas con lo que se gana (PG, competencia, rasgos y conjuros nuevos).
// Si hay un fondo pintado para la clase (public/fondos-clase/<clase>.webp) se ve detrás.
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { T } from '../i18n';
import { useFxLevel } from './CombatFx';
import { playSound } from '../sound';

export interface LevelUpCard { icon: string; title: string; lines: string[] }
export interface LevelUpShow { key: number; classId?: string; className?: string; classLevel?: number; name: string; level: number; cards: LevelUpCard[] }

export const useLevelUpFx = create<{ show: LevelUpShow | null; play: (s: Omit<LevelUpShow, 'key'>) => void; close: () => void }>((set) => ({
  show: null,
  play: (s) => { playSound('nivel'); set({ show: { ...s, key: Date.now() } }); },
  close: () => set({ show: null }),
}));

/** Color y símbolo de cada clase */
export const CLASS_LOOK: Record<string, { color: string; glow: string; icon: string }> = {
  barbaro: { color: '#c0392b', glow: '#ff6b4a', icon: '🪓' },
  bardo: { color: '#b43a8f', glow: '#ff7fd0', icon: '🎵' },
  clerigo: { color: '#c9a23a', glow: '#ffe28a', icon: '✨' },
  druida: { color: '#3f8a34', glow: '#9be07a', icon: '🌿' },
  guerrero: { color: '#6f7c8c', glow: '#d6e2f0', icon: '⚔️' },
  monje: { color: '#c8701d', glow: '#ffb35c', icon: '👊' },
  paladin: { color: '#c9a84a', glow: '#fff1b0', icon: '🛡️' },
  explorador: { color: '#2f6b40', glow: '#7fd39a', icon: '🏹' },
  picaro: { color: '#4b4f63', glow: '#a9b2d6', icon: '🗡️' },
  hechicero: { color: '#c2381f', glow: '#ff9a3c', icon: '🔥' },
  brujo: { color: '#6a2fa3', glow: '#c08cff', icon: '👁️' },
  mago: { color: '#2f5fc4', glow: '#8fb8ff', icon: '🔮' },
};
const DEFAULT_LOOK = { color: '#a07a2c', glow: '#ffd34a', icon: '⬆️' };

/** El número sube contando hasta el nivel nuevo (más deprisa cuanto más alto) */
function useCount(to: number, delay: number, ms: number) {
  const [n, setN] = useState(1);
  useEffect(() => {
    // Con temporizadores normales (no requestAnimationFrame, que se para con la ventana en segundo plano)
    const start = Date.now() + delay;
    const tick = () => {
      const t = Math.min(1, Math.max(0, (Date.now() - start) / ms));
      setN(Math.max(1, Math.round(1 + (to - 1) * (1 - (1 - t) ** 3))));
      if (t >= 1) clearInterval(id);
    };
    const id = setInterval(tick, 40);
    // Pase lo que pase, al final se ve el nivel nuevo
    const end = setTimeout(() => setN(to), delay + ms + 200);
    return () => { clearInterval(id); clearTimeout(end); };
  }, [to, delay, ms]);
  return n;
}

export function LevelUpFx() {
  const show = useLevelUpFx((s) => s.show);
  const close = useLevelUpFx((s) => s.close);
  const level = useFxLevel();
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(close, 20_000);
    try { navigator.vibrate?.([40, 30, 40, 30, 120]); } catch { /* sin vibración */ }
    return () => clearTimeout(t);
  }, [show, close]);
  if (!show || level === 'off') return null;
  return <LevelUpScreen key={show.key} show={show} level={level} close={close} />;
}

function LevelUpScreen({ show, level, close }: { show: LevelUpShow; level: string; close: () => void }) {
  const look = (show.classId && CLASS_LOOK[show.classId]) || DEFAULT_LOOK;
  const n = useCount(show.level, 650, Math.min(1400, 350 + show.level * 60));
  const [bg, setBg] = useState(!!show.classId);
  const landed = n === show.level;
  return (
    <div className={`lvf fx-${level}`} onClick={close} role="alert" aria-label={T(`¡Nivel ${show.level}!`, `Level ${show.level}!`)}
      style={{ ['--cls' as string]: look.color, ['--glow' as string]: look.glow }}>
      {bg && <img className="lvf-bg" src={`fondos-clase/${show.classId}.webp`} alt="" onError={() => setBg(false)} />}
      <div className="lvf-shade" />
      {level === 'full' && <div className="lvf-motes">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${(i * 41) % 100}%`, animationDelay: `${0.4 + (i % 8) * 0.22}s` }} />)}</div>}
      <div className="lvf-body" onClick={(e) => e.stopPropagation()}>
        <div className="lvf-emblem">
          <span className="lvf-ring" />
          <span className="lvf-ring two" />
          <span className="lvf-icon">{look.icon}</span>
        </div>
        <div className={`lvf-level ${landed ? 'landed' : ''}`}>
          <small>{T('NIVEL', 'LEVEL')}</small>
          <b data-text={n}>{n}</b>
        </div>
        <p className="lvf-who">{show.name}{show.className ? ` · ${show.className}${show.classLevel ? ` ${show.classLevel}` : ''}` : ''}</p>
        <div className="lvf-cards">
          {show.cards.map((c, i) => (
            <div key={i} className="lvf-card" style={{ animationDelay: `${1.5 + i * 0.22}s` }}>
              <span className="lvf-card-icon">{c.icon}</span>
              <div><b>{c.title}</b>{c.lines.map((l, j) => <span key={j}>{l}</span>)}</div>
            </div>
          ))}
        </div>
        <button className="btn primary lvf-go" style={{ animationDelay: `${1.6 + show.cards.length * 0.22}s` }} onClick={close}>{T('¡Genial!', 'Awesome!')}</button>
      </div>
    </div>
  );
}

/** Ejemplo para Ajustes → Animaciones */
export function demoLevelUp(classId = 'mago', className = T('Mago', 'Wizard'), magic = true) {
  useLevelUpFx.getState().play({
    classId, className, classLevel: 5, name: 'Elora', level: 5,
    cards: [
      { icon: '❤️', title: T('PG máximos', 'Max HP'), lines: ['22 → 27'] },
      { icon: '⭐', title: T('Bonificador por competencia', 'Proficiency Bonus'), lines: ['+2 → +3'] },
      ...(magic ? [
        { icon: '📜', title: T('Rasgos nuevos', 'New features'), lines: [T('Memorizar conjuro', 'Memorize Spell')] },
        { icon: '✨', title: T('Conjuros nuevos', 'New spells'), lines: [T('Bola de fuego', 'Fireball'), T('Contraconjuro', 'Counterspell')] },
      ] : [
        { icon: '📜', title: T('Rasgos nuevos', 'New features'), lines: [T('Ataque adicional', 'Extra Attack'), T('Movimiento rápido', 'Fast Movement')] },
      ]),
    ],
  });
}
