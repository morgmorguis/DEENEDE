// Resumen de tu magia en combate: característica con la que lanzas conjuros y su modificador, ataque de conjuro,
// CD de salvación, espacios que te quedan y en qué te concentras.
import type { Character } from '../types';
import { abilityMods, fmt, spellAttack, spellSaveDc } from '../rules/calc';
import { abilityName, abilityShort } from '../rules/srd';
import { T } from '../i18n';

/** compact: una línea (dentro de «Magia» al lanzar); si no, la tarjeta entera. slots=false oculta los espacios (cuando ya se ven al lado) */
export function MagicSummary({ c, compact = false, slots: showSlots = true }: { c: Character; compact?: boolean; slots?: boolean }) {
  const ab = c.spellAbility;
  if (!ab && !c.spells.length) return null;
  const m = ab ? abilityMods(c)[ab] : null;
  const atk = spellAttack(c);
  const dc = spellSaveDc(c);
  const slots = [
    ...c.slots.map((s, i) => ({ key: `n${i}`, label: T(`Nv ${i + 1}`, `Lv ${i + 1}`), left: Math.max(0, s.max - s.used), max: s.max })).filter((s) => s.max > 0),
    ...(c.pactSlots && c.pactSlots.max > 0 ? [{ key: 'pact', label: T(`Pacto nv ${c.pactSlots.level}`, `Pact lv ${c.pactSlots.level}`), left: Math.max(0, c.pactSlots.max - c.pactSlots.used), max: c.pactSlots.max }] : []),
  ];
  const head = ab ? (
    <>
      <span className="ms-ab">✨ {abilityName(ab)} <b>{abilityShort(ab)} {fmt(m!)}</b></span>
      <span className="ms-num">🎲 {T('Ataque', 'Attack')} <b>{fmt(atk!)}</b></span>
      <span className="ms-num">🛡️ {T('CD', 'DC')} <b>{dc}</b></span>
    </>
  ) : <span className="muted small">{T('Elige tu característica para lanzar conjuros en la hoja (Conjuros).', 'Pick your spellcasting ability on the sheet (Spells).')}</span>;
  if (compact) {
    return (
      <div className="magic-summary compact">
        {head}
        {showSlots && slots.length > 0 && <span className="ms-slots">{slots.map((s) => <span key={s.key} className={s.left ? '' : 'none'}>{s.label} {s.left}/{s.max}</span>)}</span>}
      </div>
    );
  }
  return (
    <div className="magic-summary">
      <div className="ms-head">{head}</div>
      {ab && <p className="small muted">{T(`Ataque de conjuro: 1d20 ${fmt(atk!)}. Quien haga una salvación contra tus conjuros necesita ${dc} o más.`, `Spell attack: 1d20 ${fmt(atk!)}. Anyone saving against your spells needs ${dc} or higher.`)}</p>}
      {slots.length > 0 && (
        <div className="ms-slots">
          {slots.map((s) => (
            <span key={s.key} className={s.left ? '' : 'none'}>
              {s.label} <i className="ms-pips">{'●'.repeat(s.left)}{'○'.repeat(Math.max(0, s.max - s.left))}</i>
            </span>
          ))}
        </div>
      )}
      {c.concentratingOn && <p className="small">🧠 {T('Concentrado en', 'Concentrating on')} <b>{c.concentratingOn}</b></p>}
    </div>
  );
}
