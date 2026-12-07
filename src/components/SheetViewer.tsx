// DM: ficha de un jugador en solo lectura al tocar su cara. Es la que la app del jugador subió al empezar el último
// combate en el que entró (o en la última sincronización), así el DM la revisa al inicio de cada combate.
import { useEffect, useState } from 'react';
import type { Character } from '../types';
import type { Member } from '../party/protocol';
import { fetchMemberSheet } from '../party/client';
import { armorClass, fmt, initiativeBonus, maxHp, passivePerception, profBonus, saveBonus, skillBonus, speed, weaponAttack, weaponDamageFlat } from '../rules/calc';
import { saveProficient } from '../rules/calc';
import { abilityScores } from '../rules/gear';
import { ABILITIES, SKILLS, abilityShort, classById, conditionByName, damageTypeName, resourceName } from '../rules/srd';
import { classSummary } from '../rules/multiclass';
import { Modal } from './common';
import { CondChip } from './CondChip';
import { MagicSummary } from './MagicSummary';
import { L, T, locale } from '../i18n';

const mod = (n: number) => Math.floor((n - 10) / 2);
/** Tipo de daño escrito a mano o importado que no está en la lista: se enseña tal cual */
const dmgName = (d: string) => { try { return damageTypeName(d as never); } catch { return d; } };

/** Las seis características con su modificador, puntuación y salvación */
export function SheetAbilities({ c }: { c: Character }) {
  const scores = abilityScores(c).scores;
  return (
    <div className="ro-abilities">
      {ABILITIES.map((a) => (
        <div key={a.id} className="ro-ab">
          <span className="small muted">{abilityShort(a.id)}</span>
          <b>{fmt(mod(scores[a.id]))}</b>
          <span className="small">{scores[a.id]}</span>
          <span className={`tiny ${saveProficient(c, a.id) ? 'good' : 'muted'}`}>{T('Salv.', 'Save')} {fmt(saveBonus(c, a.id))}{saveProficient(c, a.id) ? ' ★' : ''}</span>
        </div>
      ))}
    </div>
  );
}

/** La ficha entera, sin poder tocar nada */
export function ReadOnlySheet({ c }: { c: Character }) {
  const cls = classById(c.classId);
  const hpMax = maxHp(c);
  const spellsByLevel = [...c.spells].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  const items = (c.items ?? []).filter((i) => i.qty > 0);
  return (
    <div className="ro-sheet">
      <div className="ro-head">
        {(c.portraitThumb ?? c.portrait) && <img className="ro-face" src={c.portraitThumb ?? c.portrait ?? ''} alt="" />}
        <div className="grow">
          <b className="ro-name">{c.name || T('Sin nombre', 'Unnamed')}</b>
          <span className="small muted">{c.species}{c.lineage ? ` (${c.lineage})` : ''} · {c.multiclass?.length ? classSummary(c, (k) => L(k.name)) : `${cls ? L(cls.name) : c.className} ${c.level}`}{c.subclass ? ` · ${c.subclass}` : ''}{c.background ? ` · ${c.background}` : ''}</span>
        </div>
      </div>
      <div className="ro-stats">
        <span>❤️ <b>{c.hp.current}</b>/{hpMax}{c.hp.temp ? ` +${c.hp.temp}` : ''}</span>
        <span>🛡️ {T('CA', 'AC')} <b>{armorClass(c).value}</b></span>
        <span>👣 <b>{speed(c).value}</b> {T('pies', 'ft')}</span>
        <span>🎲 {T('Inic.', 'Init.')} <b>{fmt(initiativeBonus(c))}</b></span>
        <span>⭐ {T('Comp.', 'Prof.')} <b>{fmt(profBonus(c.level))}</b></span>
        <span>👁️ <b>{passivePerception(c)}</b></span>
        {c.heroicInspiration && <span>✨ {T('Inspiración', 'Inspiration')}</span>}
      </div>
      {(c.conditions.length > 0 || c.effects.length > 0 || c.exhaustion > 0 || c.concentratingOn || c.hp.current === 0) && (
        <div className="chips">
          {c.hp.current === 0 && !c.dead && <span className="cond-chip bad">💀 {c.deathSaves.success}✓ {c.deathSaves.fail}✗</span>}
          {c.concentratingOn && <span className="cond-chip conc">🧠 {c.concentratingOn}</span>}
          {c.exhaustion > 0 && <CondChip name={T('Agotamiento', 'Exhaustion')} className="bad">😩 {T('Agotamiento', 'Exhaustion')} {c.exhaustion}</CondChip>}
          {c.conditions.map((x) => <CondChip key={x} name={x}>{conditionByName(x)?.title ?? x}</CondChip>)}
          {c.effects.map((e) => <span key={e.id} className="cond-chip">{e.kind === 'buff' ? '🟢' : '🔴'} {e.name}</span>)}
        </div>
      )}

      <SheetAbilities c={c} />

      <details className="ro-block">
        <summary>🧰 {T('Habilidades', 'Skills')}</summary>
        <div className="ro-skills">
          {SKILLS.map((s) => {
            const p = c.skillProf[s.id] ?? 0;
            return <span key={s.id} className={p ? 'prof' : 'muted'}>{L(s.name)} <b>{fmt(skillBonus(c, s.id))}</b>{p === 2 ? ' ★★' : p ? ' ★' : ''}</span>;
          })}
        </div>
      </details>

      {c.attacks.length > 0 && (
        <div className="ro-block">
          <h4>⚔️ {T('Ataques', 'Attacks')}</h4>
          {c.attacks.map((a) => (
            <div key={a.id} className="ro-line">
              <b className="grow">{a.name || T('Arma', 'Weapon')}</b>
              <span>{fmt(weaponAttack(c, a))} · {a.damage}{weaponDamageFlat(c, a) ? fmt(weaponDamageFlat(c, a)) : ''} {dmgName(a.damageType)}{a.range ? ` · ${a.range}` : ''}</span>
            </div>
          ))}
        </div>
      )}

      {(c.spellAbility || c.spells.length > 0) && (
        <div className="ro-block">
          <h4>✨ {T('Conjuros', 'Spells')}</h4>
          <MagicSummary c={c} />
          {spellsByLevel.map((s) => (
            <div key={s.id} className={`ro-line ${s.level > 0 && !s.prepared && !s.alwaysPrepared ? 'muted' : ''}`}>
              <span className="grow">{s.level ? `${T('Nv', 'Lv')} ${s.level}` : T('Truco', 'Cantrip')} · <b>{s.name}</b>{s.concentration ? ' (C)' : ''}</span>
              <span className="small muted">{s.level > 0 && !s.prepared && !s.alwaysPrepared ? T('sin preparar', 'not prepared') : `${s.castingTime} · ${s.range}`}</span>
            </div>
          ))}
        </div>
      )}

      {c.resources.length > 0 && (
        <div className="ro-block">
          <h4>🔋 {T('Recursos', 'Resources')}</h4>
          <div className="chips">{c.resources.map((r) => <span key={r.id} className="cond-chip">{resourceName(r)} {Math.max(0, r.max - r.used)}/{r.max}</span>)}</div>
        </div>
      )}

      {c.features.length > 0 && (
        <details className="ro-block">
          <summary>📜 {T('Rasgos', 'Features')} ({c.features.length})</summary>
          {c.features.map((f) => <p key={f.id} className="small"><b>{f.name}</b>{f.text ? ` — ${f.text}` : ''}</p>)}
        </details>
      )}

      {(items.length > 0 || c.inventory.trim()) && (
        <details className="ro-block">
          <summary>🎒 {T('Equipo', 'Gear')}</summary>
          {items.map((i) => <div key={i.id} className="small">{i.qty > 1 ? `${i.qty}× ` : ''}{i.name}{i.equipped ? ' 🛡️' : ''}</div>)}
          {c.inventory.trim() && <p className="small pre">{c.inventory}</p>}
        </details>
      )}
      {(c.resistances.length > 0 || c.immunities.length > 0 || c.vulnerabilities.length > 0) && (
        <p className="small">
          {c.resistances.length > 0 && <>🛡️ {T('Resistencias', 'Resistances')}: {c.resistances.map(dmgName).join(', ')}. </>}
          {c.immunities.length > 0 && <>⛔ {T('Inmunidades', 'Immunities')}: {c.immunities.map(dmgName).join(', ')}. </>}
          {c.vulnerabilities.length > 0 && <>⚠️ {T('Vulnerabilidades', 'Vulnerabilities')}: {c.vulnerabilities.map(dmgName).join(', ')}.</>}
        </p>
      )}
    </div>
  );
}

/** DM: ficha de un jugador (la que subió al empezar el último combate), al tocar su cara */
export function MemberSheetModal({ member, onClose }: { member: Member; onClose: () => void }) {
  const [state, setState] = useState<{ c: Character | null; loading: boolean; error: boolean }>({ c: null, loading: true, error: false });
  useEffect(() => {
    let alive = true;
    fetchMemberSheet(member.id)
      .then((c) => { if (alive) setState({ c, loading: false, error: false }); })
      .catch(() => { if (alive) setState({ c: null, loading: false, error: true }); });
    return () => { alive = false; };
  }, [member.id]);
  const who = member.summary?.name ?? member.name;
  return (
    <Modal title={`📄 ${who}`} onClose={onClose}>
      {member.sheetAt && <p className="hint">{T(`Ficha tal como estaba al empezar su último combate (o al sincronizar): ${new Date(member.sheetAt).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}. Se actualiza sola al inicio de cada combate.`, `Sheet as it was when their last combat started (or at the last sync): ${new Date(member.sheetAt).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}. It updates by itself at the start of every combat.`)}</p>}
      {state.loading && <p className="muted">{T('Cargando la ficha…', 'Loading the sheet…')}</p>}
      {!state.loading && state.c && <ReadOnlySheet c={state.c} />}
      {!state.loading && !state.c && (
        <p className="muted">{state.error
          ? T('No se ha podido traer la ficha. Comprueba la conexión y vuelve a probar.', 'Couldn’t fetch the sheet. Check the connection and try again.')
          : T(`Aún no hay ficha de ${who}: se guarda sola cuando empieza un combate en el que está (o al pulsar «Sincronizar fichas»).`, `No sheet from ${who} yet: it’s saved automatically when a combat they’re in starts (or with “Sync sheets”).`)}</p>
      )}
    </Modal>
  );
}
