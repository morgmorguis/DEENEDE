// DM en el combate: resumen de la ficha de un combatiente al tocar su icono (estadísticas, ataques, rasgos, conjuros y objetos), desde el que marca lo gastado, y editor de los ataques de un enemigo.
import { useEffect, useState, type ReactNode } from 'react';
import type { Character } from '../types';
import type { CombatAttack, CombatantView, Member, RoomView, SheetUse } from '../party/protocol';
import { fetchMemberSheet, useParty } from '../party/client';
import { attackText, combatAttacks, damageTypeOf } from '../party/combatAttacks';
import { MONSTERS } from '../party/monsters';
import { WEAPONS } from '../rules/weapons';
import { DAMAGE_TYPES, conditionByName } from '../rules/srd';
import { fmt } from '../rules/calc';
import { Modal, Pips } from './common';
import { CondChip } from './CondChip';
import { MemberSheetModal, SheetAbilities } from './SheetViewer';
import { L, T } from '../i18n';

const newId = () => Math.random().toString(36).slice(2, 10);

/** DM: ataques y armas de un enemigo o aliado, uno por caja (nombre, bonificador, daño y tipo). Se guardan al salir de la caja. */
export function AttacksEditor({ c }: { c: CombatantView }) {
  const send = useParty((s) => s.send);
  const [rows, setRows] = useState<CombatAttack[]>(() => c.attacks ?? []);
  const commit = (list: CombatAttack[]) => {
    setRows(list);
    send({ t: 'update', id: c.id, patch: { attacks: list.filter((a) => a.name.trim() || a.damage.trim()) } });
  };
  const set = (id: string, patch: Partial<CombatAttack>) => setRows((l) => l.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  /** Si el nombre es un arma conocida (Espada larga, Arco corto…), pone su daño y su tipo si aún no los tiene */
  const fromWeapon = (a: CombatAttack): CombatAttack => {
    const w = WEAPONS.find((x) => [x.name.es, x.name.en].some((n) => n.toLowerCase() === a.name.trim().toLowerCase()));
    if (!w) return a;
    return { ...a, damage: a.damage || w.damage, type: a.type || damageTypeOf(L(w.type)) };
  };
  const saveRow = (id: string) => commit(rows.map((a) => (a.id === id ? fromWeapon(a) : a)));
  const others = combatAttacks({ notes: c.notes, monster: c.monster }).filter((x) => !rows.some((a) => a.name.trim().toLowerCase() === x.name.toLowerCase()));
  return (
    <div className="field attacks-editor">
      <span>⚔️ {T('Ataques y armas', 'Attacks & weapons')}</span>
      {rows.map((a) => (
        <div key={a.id} className="catk-row">
          <input className="atk-name" list="dl-weapons" value={a.name} placeholder={T('Nombre (Garra, Espada larga…)', 'Name (Claw, Longsword…)')} aria-label={T('Nombre del ataque', 'Attack name')}
            onChange={(e) => set(a.id, { name: e.target.value })} onBlur={() => saveRow(a.id)} />
          <input className="atk-bonus" type="number" inputMode="numeric" value={a.bonus ?? ''} placeholder="+4" aria-label={T('Bonificador de ataque', 'Attack bonus')}
            onChange={(e) => set(a.id, { bonus: e.target.value === '' ? null : Number(e.target.value) })} onBlur={() => saveRow(a.id)} />
          <input className="atk-dmg" value={a.damage} placeholder="1d6+2" aria-label={T('Daño', 'Damage')}
            onChange={(e) => set(a.id, { damage: e.target.value })} onBlur={() => saveRow(a.id)} />
          <select className="atk-type" value={a.type ?? ''} aria-label={T('Tipo de daño', 'Damage type')} onChange={(e) => commit(rows.map((x) => (x.id === a.id ? { ...x, type: e.target.value || undefined } : x)))}>
            <option value="">{T('Tipo…', 'Type…')}</option>
            {DAMAGE_TYPES.map((d) => <option key={d.id} value={d.id}>{L(d.name)}</option>)}
          </select>
          <button className="link" aria-label={T(`Quitar ${a.name || 'ataque'}`, `Remove ${a.name || 'attack'}`)} onClick={() => commit(rows.filter((x) => x.id !== a.id))}>✕</button>
        </div>
      ))}
      <datalist id="dl-weapons">{WEAPONS.map((w) => <option key={w.id} value={L(w.name)} />)}</datalist>
      <button className="btn small" onClick={() => setRows([...rows, { id: newId(), name: '', bonus: null, damage: '' }])}>＋ {T('Añadir ataque o arma', 'Add attack or weapon')}</button>
      {others.length > 0 && <span className="hint">{T('También tiene (de su ficha o del bestiario):', 'It also has (from its sheet or the bestiary):')} {others.map(attackText).join(' · ')}</span>}
      <span className="hint">{T('Al actuar con él, en «Atacar» podrás elegir cualquiera de sus ataques y se rellenan solos el bonificador, el daño y el tipo.', 'When acting for it, in “Attack” you can pick any of its attacks and the bonus, damage and type fill in by themselves.')}</span>
    </div>
  );
}

/** Línea de algo que se puede gastar: nombre, detalle y botones Gastar / Devolver */
function UseLine({ label, sub, spent, disabled, onUse, onUndo }: { label: ReactNode; sub?: ReactNode; spent: number; disabled?: boolean; onUse?: () => void; onUndo?: () => void }) {
  return (
    <div className={`cs-line ${spent ? 'spent' : ''}`}>
      <span className="grow">{label}{sub ? <span className="small muted"> {sub}</span> : null}{spent > 0 && <span className="cs-spent">✓ {T('gastado', 'used')}{spent > 1 ? ` ×${spent}` : ''}</span>}</span>
      {spent > 0 && onUndo && <button className="btn small" disabled={disabled} aria-label={T('Devolver', 'Give back')} title={T('Devolver (si te has equivocado)', 'Give back (if you made a mistake)')} onClick={onUndo}>↩</button>}
      {onUse && <button className="btn small" disabled={disabled} onClick={onUse}>{T('Gastar', 'Use')}</button>}
    </div>
  );
}

/** Personaje de un jugador: su resumen en vivo y su ficha (la del inicio del combate) con botones para gastar */
function PcSheet({ member }: { member: Member }) {
  const send = useParty((s) => s.send);
  const [sheet, setSheet] = useState<{ c: Character | null; loading: boolean }>({ c: null, loading: true });
  const [spent, setSpent] = useState<Record<string, number>>({});
  const [full, setFull] = useState(false);
  useEffect(() => {
    let alive = true;
    fetchMemberSheet(member.id).then((c) => {
      if (!alive) return;
      setSheet({ c, loading: false });
      // Lo que ya estaba gastado en su ficha
      if (c) setSpent((x) => ({ ...Object.fromEntries([...c.features.filter((f) => f.used).map((f) => [`f${f.id}`, 1]), ...c.consumables.filter((k) => k.used > 0).map((k) => [`k${k.id}`, k.used])]), ...x }));
    }).catch(() => alive && setSheet({ c: null, loading: false }));
    return () => { alive = false; };
  }, [member.id]);
  const s = member.summary;
  const off = !member.online;
  const use = (key: string, u: SheetUse) => {
    send({ t: 'sheetUse', memberId: member.id, use: u });
    setSpent((x) => ({ ...x, [key]: Math.max(0, (x[key] ?? 0) + (u.undo ? -1 : 1)) }));
  };
  const c = sheet.c;
  const lvl = (n: number) => (n === 0 ? T('Truco', 'Cantrip') : `${T('Nv', 'Lv')} ${n}`);
  const spells = c ? [...c.spells].filter((x) => x.level === 0 || x.prepared || x.alwaysPrepared).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)) : [];
  const items = c ? c.items.filter((i) => i.qty > 0) : [];
  const cons = c ? c.consumables.filter((k) => k.qty > 0) : [];
  return (
    <>
      {s && (
        <div className="ro-stats">
          <span>❤️ {s.hpHidden ? '?' : <><b>{s.hp}</b>/{s.hpMax}{s.temp ? ` +${s.temp}` : ''}</>}</span>
          <span>🛡️ {T('CA', 'AC')} <b>{s.ac}</b></span>
          <span>👣 <b>{s.speed}</b> {T('pies', 'ft')}</span>
          <span>👁️ <b>{s.passive}</b></span>
          {s.inspiration && <span>✨ {T('Inspiración', 'Inspiration')}</span>}
        </div>
      )}
      {s && (s.conditions.length > 0 || s.concentration) && (
        <div className="chips">
          {s.concentration && <span className="cond-chip conc">🧠 {s.concentration}</span>}
          {s.conditions.map((x, i) => <CondChip key={i} name={x}>{conditionByName(x)?.title ?? x}</CondChip>)}
        </div>
      )}
      {off && <p className="hint">📴 {T('No está conectado: lo que gastes no le llegaría. Espera a que vuelva a entrar.', 'Not connected: anything you mark wouldn’t reach them. Wait until they’re back.')}</p>}
      {c && <SheetAbilities c={c} />}

      {((s?.slots?.length ?? 0) > 0 || (s?.resources?.length ?? 0) > 0) && (
        <div className="ro-block">
          <h4>🔋 {T('Espacios y recursos (en vivo)', 'Slots & resources (live)')}</h4>
          {s?.slots?.map((x) => (
            <UseLine key={`slot${x.level}${x.pact ? 'p' : ''}`} label={x.pact ? T(`Pacto (nv ${x.level})`, `Pact (lv ${x.level})`) : T(`Espacios de nivel ${x.level}`, `Level ${x.level} slots`)} sub={`${x.left}/${x.max}`}
              spent={spent[`slot${x.level}`] ?? 0} disabled={off}
              onUse={x.left > 0 ? () => use(`slot${x.level}`, { kind: 'slot', name: String(x.level), level: x.level }) : undefined}
              onUndo={() => use(`slot${x.level}`, { kind: 'slot', name: String(x.level), level: x.level, undo: true })} />
          ))}
          {s?.resources?.map((x) => (
            <UseLine key={`res${x.name}`} label={x.name} sub={`${x.left}/${x.max}`} spent={spent[`res${x.name}`] ?? 0} disabled={off}
              onUse={x.left > 0 ? () => use(`res${x.name}`, { kind: 'resource', name: x.name }) : undefined}
              onUndo={() => use(`res${x.name}`, { kind: 'resource', name: x.name, undo: true })} />
          ))}
        </div>
      )}

      {sheet.loading && <p className="muted small">{T('Cargando su ficha…', 'Loading their sheet…')}</p>}
      {!sheet.loading && !c && <p className="hint">{T('Aún no hay ficha guardada de este jugador: se guarda sola al empezar un combate en el que está (o con «Sincronizar fichas»). Puedes gastar sus espacios y recursos igualmente.', 'No saved sheet from this player yet: it’s saved when a combat they’re in starts (or with “Sync sheets”). You can still use their slots and resources.')}</p>}
      {c && (
        <>
          {c.features.length > 0 && (
            <div className="ro-block">
              <h4>📜 {T('Rasgos', 'Features')}</h4>
              {c.features.map((f) => (
                <UseLine key={f.id} label={<b>{f.name}</b>} sub={f.text ? `— ${f.text.length > 90 ? `${f.text.slice(0, 90)}…` : f.text}` : undefined}
                  spent={spent[`f${f.id}`] ?? 0} disabled={off}
                  onUse={() => use(`f${f.id}`, { kind: 'feature', name: f.name, id: f.id })}
                  onUndo={() => use(`f${f.id}`, { kind: 'feature', name: f.name, id: f.id, undo: true })} />
              ))}
            </div>
          )}
          {spells.length > 0 && (
            <div className="ro-block">
              <h4>✨ {T('Conjuros preparados', 'Prepared spells')}</h4>
              {spells.map((x) => (
                <UseLine key={x.id} label={<><span className="muted small">{lvl(x.level)} · </span><b>{x.name}</b>{x.concentration ? ' (C)' : ''}</>}
                  sub={x.level > 0 ? T('(gasta un espacio)', '(uses a slot)') : undefined}
                  spent={spent[`s${x.id}`] ?? 0} disabled={off}
                  onUse={x.level > 0 ? () => use(`s${x.id}`, { kind: 'spell', name: x.name, id: x.id, level: x.level }) : undefined}
                  onUndo={() => use(`s${x.id}`, { kind: 'spell', name: x.name, id: x.id, level: x.level, undo: true })} />
              ))}
            </div>
          )}
          {(items.length > 0 || cons.length > 0) && (
            <div className="ro-block">
              <h4>🎒 {T('Objetos', 'Items')}</h4>
              {cons.map((k) => (
                <UseLine key={k.id} label={<b>{k.name}</b>} sub={`× ${k.qty}`} spent={spent[`k${k.id}`] ?? 0} disabled={off}
                  onUse={() => use(`k${k.id}`, { kind: 'item', name: k.name, id: k.id })}
                  onUndo={() => use(`k${k.id}`, { kind: 'item', name: k.name, id: k.id, undo: true })} />
              ))}
              {items.map((i) => (
                <UseLine key={i.id} label={<b>{i.name}</b>} sub={`${i.qty > 1 ? `× ${i.qty}` : ''}${i.equipped ? ' 🛡️' : ''}`} spent={spent[`i${i.id}`] ?? 0} disabled={off}
                  onUse={() => use(`i${i.id}`, { kind: 'item', name: i.name, id: i.id })}
                  onUndo={() => use(`i${i.id}`, { kind: 'item', name: i.name, id: i.id, undo: true })} />
              ))}
            </div>
          )}
          <p className="hint">{T('Lo que gastas le llega al momento a su ficha (con un aviso). Rasgos, conjuros y objetos son los de su ficha al empezar el combate; los espacios y recursos, en vivo.', 'What you mark reaches their sheet at once (with a notice). Features, spells and items are from their sheet when combat started; slots and resources are live.')}</p>
          <button className="btn small" onClick={() => setFull(true)}>📄 {T('Ver la ficha completa', 'See the full sheet')}</button>
        </>
      )}
      {full && <MemberSheetModal member={member} onClose={() => setFull(false)} />}
    </>
  );
}

/** Enemigo o aliado del DM: estadísticas, ataques, usos (contadores) y lo que lleva; se puede gastar lo que lleva */
function NpcSheet({ c }: { c: CombatantView }) {
  const send = useParty((s) => s.send);
  const mo = c.monster ? MONSTERS.find((x) => x.id === c.monster) : undefined;
  const attacks = combatAttacks(c);
  const items = c.loot?.items ?? [];
  const notes = (c.notes ?? '').split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('⚔️')).join('\n');
  const spendItem = (i: number) => {
    const list = items.map((x, j) => (j === i ? { ...x, qty: x.qty - 1 } : x)).filter((x) => x.qty > 0);
    send({ t: 'update', id: c.id, patch: { loot: { coins: c.loot?.coins, items: list } } });
  };
  return (
    <>
      <div className="ro-stats">
        <span>❤️ <b>{c.hp ?? '?'}</b>/{c.hpMax ?? '?'}{c.temp ? ` +${c.temp}` : ''}</span>
        <span>🛡️ {T('CA', 'AC')} <b>{c.ac ?? '?'}</b></span>
        <span>🎲 {T('Inic.', 'Init.')} <b>{c.initiative ?? '–'}</b>{c.initBonus != null ? ` (${fmt(c.initBonus)})` : ''}</span>
        {c.cr && <span>☠️ {T('VD', 'CR')} <b>{c.cr}</b></span>}
        {mo && <span className="muted">{L(mo.type)}</span>}
      </div>
      {(c.conditions ?? []).length > 0 && <div className="chips">{c.conditions!.map((x, i) => <CondChip key={i} name={x.name}>{x.name}{x.rounds != null ? ` · ${x.rounds}r` : ''}</CondChip>)}</div>}
      <div className="ro-block">
        <h4>⚔️ {T('Ataques', 'Attacks')}</h4>
        {attacks.length ? attacks.map((a) => <div key={a.id} className="cs-line"><span className="grow">{attackText(a)}</span></div>)
          : <p className="small muted">{T('Sin ataques apuntados: añádelos con ✏️ Editar.', 'No attacks noted: add them with ✏️ Edit.')}</p>}
      </div>
      {(c.counters ?? []).length > 0 && (
        <div className="ro-block">
          <h4>🔋 {T('Usos y rasgos', 'Uses & features')}</h4>
          {c.counters!.map((ct) => (
            <div key={ct.id} className="cs-line">
              <span className="grow">{ct.label} <span className="small muted">{ct.max - ct.used}/{ct.max}</span></span>
              <Pips max={ct.max} used={ct.used} onChange={(u) => send({ t: 'update', id: c.id, patch: { counters: c.counters!.map((x) => (x.id === ct.id ? { ...x, used: u } : x)) } })} />
            </div>
          ))}
        </div>
      )}
      {items.length > 0 && (
        <div className="ro-block">
          <h4>🎒 {T('Lo que lleva', 'What it carries')}</h4>
          {items.map((it, i) => <UseLine key={i} label={<b>{it.name}</b>} sub={it.qty > 1 ? `× ${it.qty}` : undefined} spent={0} onUse={() => spendItem(i)} />)}
          <p className="hint">{T('«Gastar» lo quita de lo que lleva (por ejemplo, si se bebe la poción): ya no irá al botín.', '“Use” removes it from what it carries (e.g. it drinks the potion): it won’t go to the loot.')}</p>
        </div>
      )}
      {notes && <p className="small pre">📝 {notes}</p>}
    </>
  );
}

/** DM: resumen de la ficha de un combatiente al tocar su icono en el orden del combate */
export function CombatantSheetModal({ view, c, onClose, onEdit }: { view: RoomView; c: CombatantView; onClose: () => void; onEdit: () => void }) {
  const member = c.kind === 'pc' ? view.members.find((m) => m.id === c.ownerId) : undefined;
  const s = member?.summary;
  return (
    <Modal title={`📋 ${c.name}`} onClose={onClose}>
      {s && <p className="small muted cs-sub">{s.species} · {s.className} {s.level}</p>}
      {member ? <PcSheet member={member} /> : <NpcSheet c={c} />}
      <div className="row mt">
        <button className="btn grow" onClick={onEdit}>✏️ {T('Editar (vida, estados, ataques…)', 'Edit (HP, conditions, attacks…)')}</button>
        <button className="btn primary" onClick={onClose}>{T('Cerrar', 'Close')}</button>
      </div>
    </Modal>
  );
}
