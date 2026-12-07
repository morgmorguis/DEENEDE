// Estado en combate (Aturdido, Incapacitado…): al pasar por encima o tocarlo enseña qué implica según las reglas de 2024.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { conditionByName } from '../rules/srd';
import { T } from '../i18n';

export type TipInfo = { title: string; short: string; effects: string[] };
type Info = TipInfo;
/** Que un toque en la explicación no llegue a lo que hay debajo (la fila del combatiente abre su ficha) */
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

function Tip({ anchor, info, pinned, onClose }: { anchor: DOMRect; info: Info; pinned: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const w = ref.current.offsetWidth;
    const h = ref.current.offsetHeight;
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, anchor.left + anchor.width / 2 - w / 2));
    const above = anchor.top - h - 8;
    setPos({ left, top: above >= 8 ? above : Math.min(window.innerHeight - h - 8, anchor.bottom + 8) });
  }, [anchor]);
  useEffect(() => {
    const close = () => onClose();
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close); };
  }, [onClose]);
  return createPortal(
    <>
      {pinned && <div className="bubble-backdrop" onPointerDown={stop} onClick={(e) => { stop(e); onClose(); }} />}
      <div ref={ref} className="info-bubble cond-tip" role="tooltip" style={pos ? { left: pos.left, top: pos.top } : { visibility: 'hidden', left: 0, top: 0 }} onPointerDown={stop} onClick={(e) => { stop(e); onClose(); }}>
        <div className="ib-head"><b>{info.title}</b><span className="ib-sub">{info.short}</span></div>
        {info.effects.length > 0 && <ul className="cond-tip-list">{info.effects.map((x, i) => <li key={i}>{x}</li>)}</ul>}
        {pinned && <span className="ib-close">{T('Toca para cerrar', 'Tap to close')}</span>}
      </div>
    </>,
    document.body,
  );
}

/** Etiqueta de un estado; si es un estado conocido, su descripción sale al pasar el ratón o al tocarla */
export function CondChip({ name, className = '', children }: { name: string; className?: string; children?: ReactNode }) {
  return <TipChip info={conditionByName(name)} className={`cond-chip ${className}`}>{children ?? name}</TipChip>;
}

/** Etiqueta con explicación: al pasar el ratón por encima (ordenador) o al tocarla (móvil) sale qué significa */
export function TipChip({ info, className = '', children }: { info: TipInfo | null; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const [pinned, setPinned] = useState(false);
  const close = () => { setPinned(false); setAnchor(null); };
  if (!info) return <span className={className}>{children}</span>;
  const open = () => { if (ref.current) setAnchor(ref.current.getBoundingClientRect()); };
  return (
    <>
      <span
        ref={ref}
        className={`has-tip ${className}`}
        role="button"
        tabIndex={0}
        aria-label={`${info.title}: ${info.short}`}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') open(); }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !pinned) setAnchor(null); }}
        onClick={(e) => { e.stopPropagation(); if (pinned) close(); else { setPinned(true); open(); } }}
        onPointerDown={stop}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setPinned(true); open(); } else if (e.key === 'Escape') close(); }}
      >
        {children}
      </span>
      {anchor && <Tip anchor={anchor} info={info} pinned={pinned} onClose={close} />}
    </>
  );
}
