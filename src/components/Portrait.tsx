// Retrato de un enemigo en la bolita del combate (normal o herido) y selector del DM: sugeridos, biblioteca por
// raza → papel o criatura, al azar, y retratos propios que el DM sube (se guardan en este dispositivo).
import { useEffect, useMemo, useRef, useState } from 'react';
import { L, T } from '../i18n';
import { Modal, pickFiles } from './common';
import { askOk } from './Confirm';
import {
  MAX_CUSTOM_PORTRAIT, PORTRAIT_GROUPS, PORTRAIT_RACES, PORTRAIT_ROLES, PORTRAIT_KINDS, pickPortrait, portraitLabel,
  portraitParts, portraitSrc, portraitTree, suggestPortraits, woundedState,
} from '../party/portraits';
import { PORTRAIT_IDS } from '../party/portraitIds';
import { uid } from '../rules/factory';

/** Imagen del retrato; los propios del DM no tienen versión herida y se tiñen de rojo */
export function PortraitImg({ portrait, state, className }: { portrait: string; state?: string; className?: string }) {
  const wounded = woundedState(state);
  const custom = portrait.startsWith('data:');
  return <img className={`portrait-img ${custom && wounded ? 'tinted' : ''} ${className ?? ''}`} src={portraitSrc(portrait, wounded && !custom)} alt="" draggable={false} />;
}

// ---------- Retratos propios del DM (en este dispositivo) ----------

export interface CustomPortrait { id: string; name: string; data: string }
const KEY = 'di-en-di-retratos-propios';
const MAX_MINE = 60;

function loadMine(): CustomPortrait[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === 'string' && typeof x.data === 'string') : [];
  } catch { return []; }
}
function saveMine(list: CustomPortrait[]) {
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_MINE)));
}

/** Recorta un cuadrado (centro y zoom) y lo deja en una imagen pequeña para la bolita (cabe en el combate compartido) */
function cropToDataUrl(img: HTMLImageElement, cx: number, cy: number, zoom: number): string {
  const side = Math.min(img.naturalWidth, img.naturalHeight) / zoom;
  const x = Math.min(Math.max(cx * img.naturalWidth - side / 2, 0), img.naturalWidth - side);
  const y = Math.min(Math.max(cy * img.naturalHeight - side / 2, 0), img.naturalHeight - side);
  for (const [size, q] of [[160, 0.82], [128, 0.75], [96, 0.7]] as const) {
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, x, y, side, side, 0, 0, size, size);
    let data = canvas.toDataURL('image/webp', q);
    if (!data.startsWith('data:image/webp')) data = canvas.toDataURL('image/jpeg', q);
    if (data.length <= MAX_CUSTOM_PORTRAIT) return data;
  }
  throw new Error('too-big');
}

/** Encuadre de una imagen subida: zoom y posición, con la vista previa en círculo */
function Cropper({ file, onDone, onCancel }: { file: File; onDone: (p: CustomPortrait) => void; onCancel: () => void }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1.6);
  const [cx, setCx] = useState(0.5);
  const [cy, setCy] = useState(0.35);
  const [name, setName] = useState(file.name.replace(/\.[^.]+$/, '').slice(0, 40));
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    if (!img || !canvas.current) return;
    const ctx = canvas.current.getContext('2d')!;
    const side = Math.min(img.naturalWidth, img.naturalHeight) / zoom;
    const x = Math.min(Math.max(cx * img.naturalWidth - side / 2, 0), img.naturalWidth - side);
    const y = Math.min(Math.max(cy * img.naturalHeight - side / 2, 0), img.naturalHeight - side);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 160, 160);
    ctx.drawImage(img, x, y, side, side, 0, 0, 160, 160);
  }, [img, zoom, cx, cy]);
  const done = () => {
    if (!img) return;
    try { onDone({ id: uid(), name: name.trim() || T('Retrato', 'Portrait'), data: cropToDataUrl(img, cx, cy, zoom) }); }
    catch { onCancel(); }
  };
  return (
    <div className="portrait-crop">
      <canvas ref={canvas} width={160} height={160} className="portrait-crop-view" aria-label={T('Vista previa', 'Preview')} />
      <p className="small muted">{T('Deja la cara en el centro del círculo.', 'Put the face in the middle of the circle.')}</p>
      <label className="field">{T('Zoom', 'Zoom')}<input type="range" min={1} max={5} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
      <label className="field">{T('Izquierda ↔ derecha', 'Left ↔ right')}<input type="range" min={0} max={1} step={0.01} value={cx} onChange={(e) => setCx(Number(e.target.value))} /></label>
      <label className="field">{T('Arriba ↕ abajo', 'Up ↕ down')}<input type="range" min={0} max={1} step={0.01} value={cy} onChange={(e) => setCy(Number(e.target.value))} /></label>
      <label className="field">{T('Nombre', 'Name')}<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
      <div className="row">
        <button className="btn" onClick={onCancel}>{T('Cancelar', 'Cancel')}</button>
        <button className="btn primary grow" disabled={!img} onClick={done}>✓ {T('Guardar y usar', 'Save and use')}</button>
      </div>
    </div>
  );
}

// ---------- Selector ----------

type Tab = 'suggested' | 'library' | 'mine';

/** Ventana para elegir el retrato de un enemigo o aliado */
export function PortraitPicker({ current, monster, name, onPick, onClose }: {
  current?: string; monster?: string; name: string; onPick: (p: string | undefined) => void; onClose: () => void;
}) {
  const suggested = useMemo(() => suggestPortraits(monster, name), [monster, name]);
  const tree = useMemo(portraitTree, []);
  const start = current && !current.startsWith('data:') ? portraitParts(current) : suggested[0] ? portraitParts(suggested[0]) : null;
  const [tab, setTab] = useState<Tab>(current?.startsWith('data:') ? 'mine' : suggested.length ? 'suggested' : 'library');
  const [group, setGroup] = useState(start?.group ?? 'humano');
  const [sub, setSub] = useState(start?.sub ?? '');
  const [gender, setGender] = useState<'' | 'h' | 'm'>('');
  const [mine, setMine] = useState(loadMine);
  const [file, setFile] = useState<File | null>(null);
  const subs = tree.find((g) => g.group === group)?.subs ?? [];
  const isRace = group in PORTRAIT_RACES;
  const list = useMemo(() => PORTRAIT_IDS.filter((id) => {
    const p = portraitParts(id);
    return p.group === group && (!sub || p.sub === sub) && (!isRace || !gender || p.gender === gender);
  }), [group, sub, gender, isRace]);
  const pick = (p: string | undefined) => { onPick(p); onClose(); };
  const shown = tab === 'suggested' ? suggested : list;
  const subLabel = (s: string) => L(isRace ? PORTRAIT_ROLES[s] ?? { es: s, en: s } : PORTRAIT_KINDS[`${group}-${s}`] ?? { es: s, en: s });

  const upload = async () => {
    const [f] = await pickFiles('image/*', false);
    if (f) setFile(f);
  };
  const addMine = (p: CustomPortrait) => {
    const next = [p, ...mine].slice(0, MAX_MINE);
    saveMine(next); setMine(next); setFile(null);
    pick(p.data);
  };
  const removeMine = async (p: CustomPortrait) => {
    if (!(await askOk(T(`¿Borrar el retrato «${p.name}» de tus retratos? Los combates que ya lo llevan no cambian.`, `Delete the portrait “${p.name}” from your portraits? Combats already using it don’t change.`)))) return;
    const next = mine.filter((x) => x.id !== p.id);
    saveMine(next); setMine(next);
  };

  return (
    <Modal title={`🖼️ ${T('Retrato de', 'Portrait of')} ${name}`} onClose={onClose}>
      {file ? <Cropper file={file} onDone={addMine} onCancel={() => setFile(null)} /> : (
        <>
          <div className="segmented three">
            <button className={tab === 'suggested' ? 'on' : ''} disabled={!suggested.length} onClick={() => setTab('suggested')}>✨ {T('Sugeridos', 'Suggested')}</button>
            <button className={tab === 'library' ? 'on' : ''} onClick={() => setTab('library')}>📚 {T('Biblioteca', 'Library')}</button>
            <button className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>📤 {T('Míos', 'Mine')}</button>
          </div>
          {tab === 'library' && (
            <div className="portrait-filters">
              <label className="field">{T('Raza o criatura', 'Race or creature')}
                <select value={group} onChange={(e) => { setGroup(e.target.value); setSub(''); }}>
                  <optgroup label={T('Razas (por papel)', 'Races (by role)')}>
                    {tree.filter((g) => g.race).map((g) => <option key={g.group} value={g.group}>{L(PORTRAIT_RACES[g.group])}</option>)}
                  </optgroup>
                  <optgroup label={T('Criaturas', 'Creatures')}>
                    {tree.filter((g) => !g.race).map((g) => <option key={g.group} value={g.group}>{L(PORTRAIT_GROUPS[g.group] ?? { es: g.group, en: g.group })}</option>)}
                  </optgroup>
                </select>
              </label>
              {subs.length > 1 && (
                <label className="field">{isRace ? T('Papel', 'Role') : T('Tipo', 'Kind')}
                  <select value={sub} onChange={(e) => setSub(e.target.value)}>
                    <option value="">{T('Todos', 'All')}</option>
                    {subs.map((s) => <option key={s} value={s}>{subLabel(s)}</option>)}
                  </select>
                </label>
              )}
              {isRace && (
                <div className="segmented three">
                  <button className={gender === '' ? 'on' : ''} onClick={() => setGender('')}>{T('Todos', 'All')}</button>
                  <button className={gender === 'h' ? 'on' : ''} onClick={() => setGender('h')}>{T('Hombres', 'Men')}</button>
                  <button className={gender === 'm' ? 'on' : ''} onClick={() => setGender('m')}>{T('Mujeres', 'Women')}</button>
                </div>
              )}
            </div>
          )}
          {tab !== 'mine' && (
            <>
              <button className="btn full mt" disabled={!shown.length} onClick={() => pick(pickPortrait(shown, current ? [current] : []))}>🎲 {T(`Uno al azar (${shown.length})`, `A random one (${shown.length})`)}</button>
              <div className="portrait-grid">
                {shown.map((id) => (
                  <button key={id} className={`portrait-cell ${id === current ? 'on' : ''}`} title={L(portraitLabel(id))} onClick={() => pick(id)}>
                    <img src={portraitSrc(id)} alt={L(portraitLabel(id))} loading="lazy" draggable={false} />
                  </button>
                ))}
              </div>
              {tab === 'suggested' && <p className="hint">{T('Retratos que encajan con su monstruo o su nombre. En «Biblioteca» están todos.', 'Portraits that fit its monster or name. “Library” has them all.')}</p>}
            </>
          )}
          {tab === 'mine' && (
            <>
              <button className="btn primary full mt" onClick={() => void upload()}>📤 {T('Subir una imagen', 'Upload an image')}</button>
              {mine.length ? (
                <div className="portrait-grid">
                  {mine.map((p) => (
                    <div key={p.id} className={`portrait-cell mine ${p.data === current ? 'on' : ''}`}>
                      <button className="portrait-pick" title={p.name} onClick={() => pick(p.data)}><img src={p.data} alt={p.name} draggable={false} /></button>
                      <button className="portrait-del" aria-label={T(`Borrar ${p.name}`, `Delete ${p.name}`)} onClick={() => void removeMine(p)}>✕</button>
                    </div>
                  ))}
                </div>
              ) : <p className="small muted">{T('Aún no has subido ninguno. Se guardan en este dispositivo para usarlos en otros combates.', 'You haven’t uploaded any yet. They’re kept on this device to use in other combats.')}</p>}
              <p className="hint">{T('Los retratos propios no tienen versión herida: cuando el enemigo está ensangrentado se tiñen de rojo.', 'Your own portraits have no wounded version: when the enemy is bloodied they get a red tint.')}</p>
            </>
          )}
          {current && <button className="btn small full mt" onClick={() => pick(undefined)}>✕ {T('Sin retrato', 'No portrait')}</button>}
        </>
      )}
    </Modal>
  );
}

/** Botón pequeño con el retrato (o 🖼️ si se elegirá solo): para las entradas de los encuentros preparados */
export function PortraitButton({ portrait, monster, name, onChange }: { portrait?: string; monster?: string; name: string; onChange: (p: string | undefined) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="portrait-mini" onClick={() => setOpen(true)}
        title={portrait ? T('Retrato (toca para cambiarlo)', 'Portrait (tap to change it)') : T('Retrato: se elige uno solo al meterlo en el combate (toca para elegirlo tú)', 'Portrait: one is picked automatically when it enters combat (tap to choose it yourself)')}
        aria-label={T('Retrato', 'Portrait')}>
        {portrait ? <PortraitImg portrait={portrait} /> : '🖼️'}
      </button>
      {open && <PortraitPicker current={portrait} monster={monster} name={name} onPick={onChange} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Fila del editor del DM: el retrato actual, cambiarlo, uno al azar de los sugeridos o quitarlo */
export function PortraitRow({ portrait, state, monster, name, onChange, auto }: {
  portrait?: string; state?: string; monster?: string; name: string; onChange: (p: string | undefined) => void; auto?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const suggested = useMemo(() => suggestPortraits(monster, name), [monster, name]);
  return (
    <div className="portrait-row">
      <button className="portrait-big" onClick={() => setOpen(true)} aria-label={T('Cambiar el retrato', 'Change the portrait')}>
        {portrait ? <PortraitImg portrait={portrait} state={state} /> : <span className="muted">🖼️</span>}
      </button>
      <div className="portrait-row-btns">
        <span className="small muted">{T('Retrato (lo ven los jugadores)', 'Portrait (players see it)')}</span>
        {auto && !portrait && <span className="tiny muted">{T('Si no eliges ninguno, se pone uno que encaje al meterlo en el combate.', 'If you don’t choose one, a fitting one is used when it enters combat.')}</span>}
        <div className="row wrap">
          <button className="btn small" onClick={() => setOpen(true)}>🖼️ {portrait ? T('Cambiar', 'Change') : T('Elegir', 'Choose')}</button>
          {suggested.length > 1 && <button className="btn small" onClick={() => onChange(pickPortrait(suggested, portrait ? [portrait] : []))}>🎲 {T('Otro parecido', 'Another similar one')}</button>}
        </div>
      </div>
      {open && <PortraitPicker current={portrait} monster={monster} name={name} onPick={onChange} onClose={() => setOpen(false)} />}
    </div>
  );
}
