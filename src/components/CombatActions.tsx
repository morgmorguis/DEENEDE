// Turno en el combate compartido con las acciones de las reglas 2024: atacar (con arma, sin armas, agarrar,
// empujar), magia, correr, destrabarse, esquivar, ayudar, esconderse, influir, preparar, buscar, estudiar,
// utilizar, acción adicional, reacción, moverse, hablar… Cada una se anota en el registro del combate.
// El jugador solo actúa en su turno (y una reacción por ronda fuera de él); el DM actúa por cualquiera.
import { useMemo, useState } from 'react';
import { useParty } from '../party/client';
import type { ActKind, CombatantView, RoomView } from '../party/protocol';
import { useStore } from '../store';
import { useSharedChar } from './Treasure';
import { abilityMods, fmt, rollD20, rollExpr, spellAttack, spellSaveDc, weaponAttack, weaponDamageFlat } from '../rules/calc';
import { ACTIONS, COST_NAMES, type ActionCost } from '../rules/srd';
import { findSpell, spellDice, spellRolls } from '../rules/spells';
import { Modal, critDice } from './common';
import { MagicSummary } from './MagicSummary';
import { L, T, type Tr } from '../i18n';
import { attackText, combatAttacks } from '../party/combatAttacks';
import { DAMAGE_TYPES } from '../rules/srd';
import { PortraitImg } from './Portrait';

const r = (es: string, en: string): Tr => ({ es, en });

/** Acciones que se pueden elegir en el combate compartido */
interface TurnAction { id: string; icon: string; name: Tr; cost: ActionCost; text: Tr; flow: 'attack' | 'magic' | 'contest' | 'heal' | 'simple' }
const BASE = new Map(ACTIONS.map((a) => [a.id, a]));
const A = (id: string, icon: string, flow: TurnAction['flow'], extra?: Partial<TurnAction>): TurnAction => {
  const b = BASE.get(id);
  return { id, icon, flow, name: extra?.name ?? b!.name, cost: extra?.cost ?? b!.cost, text: extra?.text ?? b!.text };
};
export const TURN_ACTIONS: TurnAction[] = [
  A('atacar', '⚔️', 'attack'),
  A('magia', '✨', 'magic'),
  A('correr', '🏃', 'simple'),
  A('destrabarse', '🚪', 'simple'),
  A('esquivar', '🛡️', 'simple'),
  A('ayudar', '🤝', 'simple'),
  A('esconderse', '👤', 'contest'),
  A('influir', '🗣️', 'contest'),
  A('preparar', '⏳', 'simple'),
  A('buscar', '🔍', 'contest'),
  A('estudiar', '📖', 'contest'),
  A('utilizar', '🧰', 'simple'),
  A('agarrar', '🤼', 'contest', { name: r('Agarrar', 'Grapple'), cost: 'action', text: r('Ataque sin armas: el objetivo hace una salvación de FUE o DES contra CD 8 + mod. FUE + competencia o queda Agarrado. Necesitas una mano libre.', 'Unarmed Strike: the target makes a STR or DEX save against DC 8 + STR mod + proficiency or has the Grappled condition. You need a free hand.') }),
  A('empujar', '💥', 'contest', { name: r('Empujar', 'Shove'), cost: 'action', text: r('Ataque sin armas: el objetivo hace una salvación de FUE o DES contra CD 8 + mod. FUE + competencia o lo empujas 5 pies o lo derribas.', 'Unarmed Strike: the target makes a STR or DEX save against DC 8 + STR mod + proficiency or you push it 5 ft or knock it Prone.') }),
  A('curar', '💚', 'heal', { name: r('Curar', 'Heal'), cost: 'action', text: r('Un conjuro, un rasgo (Imposición de manos, Tomar aliento…) o un útil de sanador.', 'A spell, a feature (Lay On Hands, Second Wind…) or a Healer’s Kit.') }),
  A('accion_adicional', '➕', 'attack', { name: r('Acción adicional', 'Bonus Action'), cost: 'bonus', text: r('Solo si algo te la da: ataque con la otra arma Ligera, conjuro de acción adicional, Acción astuta, Furia, Inspiración bárdica…', 'Only if something grants it: off-hand Light weapon attack, Bonus Action spell, Cunning Action, Rage, Bardic Inspiration…') }),
  A('pocion', '🧪', 'heal'),
  A('levantarse', '🧍', 'simple'),
  A('interactuar', '🚪', 'simple'),
  A('moverse', '👣', 'simple', { name: r('Moverse', 'Move'), cost: 'movement', text: r('Te mueves hasta tu Velocidad; puedes partir el movimiento antes y después de la acción.', 'Move up to your Speed; you can split it before and after your action.') }),
  A('hablar', '💬', 'simple', { name: r('Hablar', 'Talk'), cost: 'free', text: r('Unas frases son gratis.', 'A few sentences are free.') }),
];
export const REACTIONS: TurnAction[] = [
  A('ataque_oportunidad', '⚔️', 'attack'),
  A('reaccion_conjuro', '✨', 'magic', { name: r('Conjuro de reacción', 'Reaction spell'), cost: 'reaction', text: r('Escudo, Contraconjuro, Represión infernal, Caída de pluma…', 'Shield, Counterspell, Hellish Rebuke, Feather Fall…') }),
  A('reaccion_otra', '⚡', 'simple', { name: r('Otra reacción', 'Other reaction'), cost: 'reaction', text: r('La acción que preparaste, Esquiva asombrosa, Proteger a un aliado…', 'Your readied action, Uncanny Dodge, protecting an ally…') }),
];
const ALL = [...TURN_ACTIONS, ...REACTIONS];
export const actionName = (id?: string) => { const a = ALL.find((x) => x.id === id) ?? (id ? BASE.get(id) : undefined); return a ? L(a.name) : ''; };

/** Uso de la acción, acción adicional, reacción y movimiento en este turno (solo para orientarse) */
const ECONOMY: ActionCost[] = ['action', 'bonus', 'reaction', 'movement'];
const used = new Map<string, Set<ActionCost>>();

const enemyOf = (actor: CombatantView | undefined, c: CombatantView) => (actor?.kind === 'monster') !== (c.kind === 'monster');

const STATE_SHORT: Record<string, Tr> = {
  unhurt: r('ileso', 'unhurt'), hurt: r('herido', 'hurt'), bloodied: r('🩸 ensangrentado', '🩸 bloodied'), down: r('💀 caído', '💀 down'),
};

/** Botón de objetivo con el color que haya puesto el DM y cómo está (la vida solo si se puede ver) */
export function TargetChip({ c, on, onClick, children }: { c: CombatantView; on: boolean; onClick: () => void; children?: React.ReactNode }) {
  return (
    <button className={`target-chip ${c.kind === 'monster' ? 'enemy' : 'ally'} ${on ? 'on' : ''} ${c.state === 'down' ? 'down' : ''}`} style={c.color ? { borderColor: c.color, color: c.color } : undefined} onClick={onClick}>
      {c.portrait ? <span className="chip-portrait" style={c.color ? { borderColor: c.color } : undefined}><PortraitImg portrait={c.portrait} state={c.state} /></span> : c.color && <span className="po-color" style={{ background: c.color }} />}{c.kind === 'pc' ? '🛡️ ' : c.kind === 'npc' && !c.portrait ? '🤝 ' : ''}{c.name}
      <small>{c.hp != null ? ` ${c.hp}/${c.hpMax ?? '?'}` : STATE_SHORT[c.state] ? ` · ${L(STATE_SHORT[c.state])}` : ''}</small>{children}
    </button>
  );
}

/** Objetivos en dos grupos siempre a la vista: enemigos y aliados (al curar, los aliados primero, también los caídos) */
function Targets({ view, actor, multi, value, onChange, heal }: { view: RoomView; actor?: CombatantView; multi?: boolean; value: string[]; onChange: (ids: string[]) => void; heal?: boolean }) {
  const order = view.encounter.order.filter((c) => !c.hidden || view.you.role === 'dm');
  const friends = order.filter((c) => !enemyOf(actor, c));
  const foes = order.filter((c) => enemyOf(actor, c) && c.state !== 'down');
  const fallen = order.filter((c) => enemyOf(actor, c) && c.state === 'down');
  const toggle = (id: string) => onChange(multi ? (value.includes(id) ? value.filter((x) => x !== id) : [...value, id]) : [id]);
  const chips = (list: CombatantView[]) => list.map((c) => <TargetChip key={c.id} c={c} on={value.includes(c.id)} onClick={() => toggle(c.id)}>{c.id === actor?.id ? <small> {T('(tú)', '(you)')}</small> : null}</TargetChip>);
  const allies = friends.length > 0 && <div className="target-group allies"><span className="tg-title">🛡️ {T('Aliados', 'Allies')}</span><div className="target-chips">{chips(friends)}</div></div>;
  const enemies = foes.length > 0 && <div className="target-group foes"><span className="tg-title">👹 {T('Enemigos', 'Enemies')}</span><div className="target-chips">{chips(foes)}</div></div>;
  return (
    <>
      {heal ? <>{allies}{enemies}</> : <>{enemies}{allies}</>}
      {fallen.length > 0 && <details><summary className="small muted">💀 {T('Caídos', 'Down')}</summary><div className="target-chips">{chips(fallen)}</div></details>}
    </>
  );
}

interface Weapon { name: string; bonus: number; dice: string; flat: number; type?: string }
const PRONE = /derribad|prone/i;
/** Resultado en cada objetivo: impacta, salva (mitad) o falla; y la cantidad si es distinta de la común */
interface PerTarget { res: 'hit' | 'half' | 'miss'; amount: string }

/** Flujo de una acción: elegir con qué y contra quién (uno o varios), tirar, y anotar acierto, fallo, daño o curación de cada uno */
function ActionFlow({ view, actor, action, reaction, onClose }: { view: RoomView; actor: CombatantView; action: TurnAction; reaction: boolean; onClose: () => void }) {
  const send = useParty((s) => s.send);
  const dm = view.you.role === 'dm';
  const c = useSharedChar();
  const st = useStore.getState();
  const isPc = actor.kind === 'pc' && actor.ownerId === view.you.id;
  const weapons: Weapon[] = useMemo(() => isPc ? [
    ...c.attacks.map((a) => ({ name: a.name || T('Arma', 'Weapon'), bonus: weaponAttack(c, a), dice: a.damage, flat: weaponDamageFlat(c, a), type: a.damageType })),
    { name: T('Ataque sin armas', 'Unarmed Strike'), bonus: weaponAttack(c, { id: 'u', name: '', ability: 'str', proficient: true, damage: '0', damageType: 'contundente', range: '', extraBonus: 0 }), dice: '', flat: 1 + Math.floor((c.abilities.str - 10) / 2) },
  ] : [], [c, isPc]);
  const spells = isPc ? c.spells.filter((s) => s.name && (s.level === 0 || s.prepared || s.alwaysPrepared)) : [];
  const spellMod = isPc && c.spellAbility ? abilityMods(c)[c.spellAbility] : 0;
  const [wi, setWi] = useState(0);
  // Enemigos y aliados del DM: sus ataques (los añadidos, los de su ficha y el del bestiario); el primero ya viene puesto
  const npcAttacks = useMemo(() => (!isPc && action.flow === 'attack' ? combatAttacks(actor) : []), [isPc, action.flow, actor]);
  const mAtk = npcAttacks[0];
  const [wName, setWName] = useState(mAtk?.name ?? '');
  const [bonus, setBonus] = useState(mAtk?.bonus != null ? String(mAtk.bonus) : '');
  const [dice, setDice] = useState(mAtk?.damage ?? '');
  const [dtype, setDtype] = useState(mAtk?.type ?? '');
  const pickAttack = (id: string) => {
    const a = npcAttacks.find((x) => x.id === id);
    setWName(a?.name ?? ''); setBonus(a?.bonus != null ? String(a.bonus) : ''); setDice(a?.damage ?? ''); setDtype(a?.type ?? '');
  };
  const [spell, setSpell] = useState('');
  const [slot, setSlot] = useState(1);
  const [spellExpr, setSpellExpr] = useState('');
  const [multi, setMulti] = useState(action.flow === 'magic' || action.flow === 'heal');
  const [targets, setTargets] = useState<string[]>([]);
  const [roll, setRoll] = useState('');
  const [natural, setNatural] = useState<number | null>(null);
  /** «20 natural» marcado a mano (dados de verdad): no se borra al escribir el total */
  const [nat20, setNat20] = useState(false);
  const [rollLines, setRollLines] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<'hit' | 'miss' | 'heal' | 'effect' | null>(action.flow === 'heal' ? 'heal' : null);
  const [amount, setAmount] = useState('');
  const [per, setPer] = useState<Record<string, PerTarget>>({});
  const [text, setText] = useState('');
  const flow = action.flow;
  const w = weapons[wi];
  const info = flow === 'magic' && spell ? findSpell(spell) : undefined;
  const sd = info ? spellDice(info, { charLevel: c.level, slot: info.level > 0 ? slot : undefined, mod: spellMod }) : null;
  // Conjuro de salvación (Manos ardientes, Bola de fuego…): no hay tirada de ataque, tiran los objetivos
  const rolls = info ? spellRolls(info) : null;
  const saveOnly = flow === 'magic' && !!rolls?.save && !rolls.attack;
  const weaponLabel = isPc ? (flow === 'attack' ? w?.name : undefined) : wName.trim() || undefined;
  const atkBonus = isPc ? (flow === 'magic' ? spellAttack(c) ?? 0 : w?.bonus ?? 0) : Number(bonus) || 0;
  // Dados: los del conjuro (Magia) o los del arma (Atacar); al curar sin conjuro no hay dados propuestos
  const dmgDice = isPc ? (flow === 'magic' ? spellExpr.trim() : flow === 'attack' && w ? `${w.dice}${w.flat ? fmt(w.flat) : ''}` : '') : dice;
  const canRollAtk = flow === 'attack' || (flow === 'magic' && isPc && !!c.spellAbility && (!sd || sd.attack));

  // Al elegir conjuro: sus dados (con el espacio y tu modificador) y, si cura, a curar aliados
  const pickSpell = (name: string, lvl?: number) => {
    setSpell(name);
    const s = c.spells.find((x) => x.name === name);
    const inf = findSpell(name);
    const level = lvl ?? Math.max(1, s?.level ?? inf?.level ?? 1);
    setSlot(level);
    const d = inf ? spellDice(inf, { charLevel: c.level, slot: inf.level > 0 ? level : undefined, mod: spellMod }) : null;
    setSpellExpr(d?.expr ?? '');
    if (d?.kind === 'heal') { setOutcome('heal'); setMulti(true); }
  };

  const rollAttack = () => {
    setNat20(false);
    if (isPc) {
      const res = rollD20(c, { kind: 'attack' }, atkBonus, weaponLabel ?? spell ?? '');
      setRoll(String(res.total)); setNatural(res.natural); setRollLines(res.lines);
      if (res.natural === 1) setOutcome('miss');
    } else {
      const res = rollExpr(`1d20${fmt(atkBonus)}`);
      setRoll(String(res.total)); setNatural(res.total - atkBonus); setRollLines([res.text]);
    }
  };
  const crit = natural === 20 || nat20;
  const rollDice = () => { if (!dmgDice || dmgDice === '+0') return null; const res = rollExpr(crit && outcome !== 'heal' ? critDice(dmgDice) : dmgDice); return { total: Math.max(0, res.total), text: res.text }; };
  const rollDamage = () => { const res = rollDice(); if (!res) return; setAmount(String(res.total)); setRollLines((l) => [...l, `${outcome === 'heal' ? T('Curación', 'Healing') : T('Daño', 'Damage')}: ${res.text} = ${res.total}`]); };
  const target = (id: string) => view.encounter.order.find((x) => x.id === id);
  const perOf = (id: string): PerTarget => per[id] ?? { res: 'hit', amount: '' };
  const setOne = (id: string, patch: Partial<PerTarget>) => setPer((p) => ({ ...p, [id]: { ...perOf(id), ...p[id], ...patch } }));
  const rollFor = (id: string) => { const res = rollDice(); if (!res) return; setOne(id, { amount: String(res.total) }); setRollLines((l) => [...l, `${target(id)?.name ?? ''}: ${res.text} = ${res.total}`]); };
  const common = amount === '' ? null : Math.max(0, Math.floor(Number(amount) || 0));
  /** Cantidad para un objetivo: la suya, o la común (la mitad si salvó); null si aún no hay ninguna */
  const amountFor = (id: string): number | null => {
    const p = perOf(id);
    if (p.amount !== '') return Math.max(0, Math.floor(Number(p.amount) || 0));
    if (common == null) return null;
    return outcome === 'hit' && p.res === 'half' ? Math.floor(common / 2) : common;
  };
  const label = `${action.icon} ${L(action.name)}`;

  const spendSlot = () => {
    if (!isPc || !spell) return;
    const s = c.spells.find((x) => x.name === spell);
    if (s && s.level > 0) st.runCommands(null, [{ type: 'useSlot', level: Math.max(s.level, slot) }], [], true);
  };
  // Tipo de daño del golpe: la ficha del jugador que lo recibe aplica sus resistencias
  const damageType = flow === 'attack' ? (isPc ? w?.type : dtype) || undefined : undefined;
  const base = { action: action.id, reaction, ...(weaponLabel ? { weapon: weaponLabel } : {}), ...(spell ? { spell } : {}) };
  const note = text.trim();
  const sendAct = (kind: ActKind, targetId?: string, amt?: number, extra: Record<string, unknown> = {}) =>
    send({ t: 'act', actorId: actor.id, kind, targetId, amount: amt, roll: roll ? Number(roll) : null, text: note || undefined, ...base, ...extra });

  const finish = () => {
    if (flow === 'magic' && spell) spendSlot();
    if (outcome === 'miss') { (targets.length ? targets : [undefined]).forEach((t) => sendAct('miss', t)); }
    else if (outcome === 'hit') targets.forEach((t) => {
      const p = perOf(t);
      if (p.res === 'miss') { sendAct('miss', t); return; }
      const half = p.res === 'half' ? T('salvó: mitad de daño', 'saved: half damage') : '';
      sendAct('hit', t, amountFor(t) ?? 0, { crit, ...(damageType ? { damageType } : {}), ...(half ? { text: [note, half].filter(Boolean).join(' · ') } : {}) });
    });
    else if (outcome === 'heal') targets.forEach((t) => sendAct('heal', t, amountFor(t) ?? 0));
    else (targets.length ? targets : [undefined]).forEach((t) => sendAct('other', t));
    // Levantarse quita «Derribado»: del personaje en su ficha; de un enemigo o aliado, en el combate
    if (action.id === 'levantarse') {
      if (isPc) st.runCommands(null, [{ type: 'removeCondition', condition: 'derribado' }], [], true);
      else if (actor.conditions?.some((x) => PRONE.test(x.name))) send({ t: 'update', id: actor.id, patch: { conditions: actor.conditions.filter((x) => !PRONE.test(x.name)) } });
    }
    const key = `${view.encounter.round}:${actor.id}`;
    const set = used.get(key) ?? new Set<ActionCost>();
    set.add(reaction ? 'reaction' : action.cost);
    used.set(key, set);
    onClose();
  };

  const canFinish = outcome === 'hit' || outcome === 'heal'
    ? targets.length > 0 && targets.every((t) => (outcome === 'hit' && perOf(t).res === 'miss') || amountFor(t) != null)
    : outcome != null || flow === 'simple' || flow === 'contest';
  const showTargets = flow !== 'simple' || ['ayudar', 'preparar', 'reaccion_otra'].includes(action.id);
  const healing = flow === 'heal' || outcome === 'heal' || action.id === 'ayudar';
  const perRows = (outcome === 'hit' || outcome === 'heal') && targets.length > 0 && (targets.length > 1 || flow === 'magic');

  return (
    <Modal title={`${actor.name}: ${label}`} onClose={onClose}>
      <p className="hint">{L(action.text)} <i>({L(COST_NAMES[reaction ? 'reaction' : action.cost])})</i></p>
      {flow === 'magic' && isPc && <MagicSummary c={c} compact />}

      {(flow === 'attack') && (isPc ? (
        <label className="field">{T('Con', 'With')}
          <select value={wi} onChange={(e) => setWi(Number(e.target.value))}>
            {weapons.map((x, i) => <option key={i} value={i}>{x.name} ({fmt(x.bonus)}{x.dice ? `, ${x.dice}${x.flat ? fmt(x.flat) : ''}` : ''})</option>)}
          </select>
        </label>
      ) : (
        <>
          {npcAttacks.length > 1 && (
            <label className="field">{T('Con', 'With')}
              <select value={npcAttacks.find((a) => a.name === wName)?.id ?? ''} onChange={(e) => pickAttack(e.target.value)}>
                {npcAttacks.map((a) => <option key={a.id} value={a.id}>{attackText(a)}</option>)}
                <option value="">{T('Otro (escríbelo)', 'Other (type it)')}</option>
              </select>
            </label>
          )}
          <div className="grid3">
            <label className="field">{T('Ataque', 'Attack')}<input value={wName} placeholder={T('Garras, cimitarra…', 'Claws, scimitar…')} onChange={(e) => setWName(e.target.value)} /></label>
            <label className="field">{T('Bonif.', 'Bonus')}<input type="number" value={bonus} placeholder="+4" onChange={(e) => setBonus(e.target.value)} /></label>
            <label className="field">{T('Daño', 'Damage')}<input value={dice} placeholder="1d6+2" onChange={(e) => setDice(e.target.value)} /></label>
          </div>
          <label className="field">{T('Tipo de daño', 'Damage type')}
            <select value={dtype} onChange={(e) => setDtype(e.target.value)}>
              <option value="">—</option>
              {DAMAGE_TYPES.map((d) => <option key={d.id} value={d.id}>{L(d.name)}</option>)}
            </select>
          </label>
        </>
      ))}

      {flow === 'magic' && (
        <div className="grid2">
          {spells.length > 0 ? (
            <label className="field">{T('Conjuro', 'Spell')}
              <select value={spell} onChange={(e) => pickSpell(e.target.value)}>
                <option value="">—</option>
                {spells.map((s) => <option key={s.id} value={s.name}>{s.level === 0 ? T('Truco', 'Cantrip') : `${T('Nv', 'Lv')} ${s.level}`} · {s.name}</option>)}
              </select>
            </label>
          ) : <label className="field">{T('Conjuro', 'Spell')}<input value={spell} placeholder={T('Bola de fuego…', 'Fireball…')} onChange={(e) => setSpell(e.target.value)} /></label>}
          {isPc && spell && (c.spells.find((s) => s.name === spell)?.level ?? 0) > 0 && (
            <label className="field">{T('Espacio de nivel', 'Slot level')}<input type="number" min={1} max={9} value={slot} onChange={(e) => pickSpell(spell, Math.max(1, Math.min(9, Number(e.target.value) || 1)))} /></label>
          )}
          {isPc && spell && (
            <label className="field">{sd?.kind === 'heal' ? T('Dados de curación', 'Healing dice') : T('Dados de daño', 'Damage dice')}
              <input value={spellExpr} placeholder="2d8+3" onChange={(e) => setSpellExpr(e.target.value)} />
            </label>
          )}
        </div>
      )}
      {info && <p className="small muted spell-rule">📖 {L(info.text)}</p>}

      {showTargets && (
        <>
          <div className="row target-head">
            <span className="p-mini grow">{healing ? T('¿A quién?', 'Who?') : T('Objetivo', 'Target')}{multi ? T(' (puedes elegir varios)', ' (you can pick several)') : ''}</span>
            {flow !== 'heal' && (
              <button className={`btn small ${multi ? 'primary' : ''}`} onClick={() => { if (multi && targets.length > 1) setTargets(targets.slice(0, 1)); setMulti(!multi); }}>
                {multi ? T('👥 Varios objetivos', '👥 Several targets') : T('👤 Un objetivo', '👤 One target')}
              </button>
            )}
          </div>
          <Targets view={view} actor={actor} multi={multi} value={targets} onChange={setTargets} heal={healing} />
        </>
      )}

      {saveOnly && (
        <p className="hint">🛡️ {isPc && c.spellAbility
          ? T(`Sin tirada de ataque: cada objetivo hace una salvación contra tu CD ${spellSaveDc(c)}.`, `No attack roll: each target makes a saving throw against your DC ${spellSaveDc(c)}.`)
          : T('Sin tirada de ataque: cada objetivo hace una salvación.', 'No attack roll: each target makes a saving throw.')}
        {' '}{sd ? T('Marca ½ en los que la superen.', 'Mark ½ on those who succeed.') : T('Si la supera, no le afecta: anótalo como «Solo efecto» o «He fallado».', 'If it succeeds, it isn’t affected: log it as “Effect only” or “Missed”.')}</p>
      )}
      {(flow === 'attack' || (flow === 'magic' && !saveOnly) || flow === 'contest') && (
        <div className="row wrap">
          <input className="grow" type="number" inputMode="numeric" placeholder={flow === 'contest' ? T('Tirada (opcional)', 'Roll (optional)') : T('Tirada de ataque (total)', 'Attack roll (total)')} value={roll} onChange={(e) => { setRoll(e.target.value); setNatural(null); }} />
          {canRollAtk && <button className="btn" onClick={rollAttack}>🎲 {flow === 'magic' ? T('Ataque de conjuro', 'Spell attack') : T('Tirar', 'Roll')} {fmt(atkBonus)}</button>}
          {flow !== 'contest' && (
            <button className={`btn ${crit ? 'primary' : ''}`} aria-pressed={crit} title={T('Con dados de verdad: márcalo si en el d20 salió un 20', 'With real dice: mark it if the d20 showed a 20')}
              onClick={() => { if (crit) { setNat20(false); setNatural(null); } else { setNat20(true); if (outcome !== 'heal') setOutcome('hit'); } }}>💥 {T('20 natural', 'Natural 20')}</button>
          )}
        </div>
      )}
      {rollLines.length > 0 && <div className="roll-lines">{rollLines.map((l, i) => <div key={i} className="small">{l}</div>)}</div>}
      {crit && <p className="good small">💥 {T('¡20 natural: crítico! Se tiran el doble de dados de daño.', 'Natural 20: critical hit! Roll double damage dice.')}</p>}

      {(flow === 'attack' || flow === 'magic') && (
        <div className="outcome-row">
          <button className={`btn grow ${outcome === 'hit' ? 'primary' : ''}`} onClick={() => setOutcome('hit')}>✅ {flow === 'magic' ? T('Daña', 'Damages') : T('Impacta', 'Hits')}</button>
          <button className={`btn grow ${outcome === 'miss' ? 'danger' : ''}`} onClick={() => setOutcome('miss')}>❌ {T('He fallado', 'I missed')}</button>
          {flow === 'magic' && <button className={`btn grow ${outcome === 'heal' ? 'primary' : ''}`} onClick={() => setOutcome('heal')}>💚 {T('Cura', 'Heals')}</button>}
          {flow === 'magic' && <button className={`btn grow ${outcome === 'effect' ? 'primary' : ''}`} onClick={() => setOutcome('effect')}>🌀 {T('Solo efecto', 'Effect only')}</button>}
        </div>
      )}
      {flow === 'contest' && (
        <div className="outcome-row">
          <button className={`btn grow ${outcome === 'effect' ? 'primary' : ''}`} onClick={() => setOutcome('effect')}>✅ {T('Lo consigue', 'Succeeds')}</button>
          <button className={`btn grow ${outcome === 'miss' ? 'danger' : ''}`} onClick={() => setOutcome('miss')}>❌ {T('Falla', 'Fails')}</button>
        </div>
      )}

      {(outcome === 'hit' || outcome === 'heal') && (
        <>
          <div className="row">
            <input className="grow big-input" type="number" inputMode="numeric" placeholder={outcome === 'heal' ? (targets.length > 1 ? T('PG para todos', 'HP for all') : T('PG curados', 'HP healed')) : (targets.length > 1 ? T('Daño para todos', 'Damage for all') : T('Daño', 'Damage'))} value={amount} onChange={(e) => setAmount(e.target.value)} />
            {dmgDice && dmgDice !== '+0' && <button className="btn" onClick={rollDamage}>🎲 {crit && outcome !== 'heal' ? critDice(dmgDice) : dmgDice}</button>}
          </div>
          {perRows && (
            <div className="per-targets">
              <span className="p-mini">{outcome === 'heal' ? T('💚 Vida que suma cada uno', '💚 HP each one gets') : T('💥 Daño en cada objetivo', '💥 Damage on each target')}</span>
              {targets.map((id) => {
                const t = target(id);
                if (!t) return null;
                const p = perOf(id);
                const auto = amountFor(id);
                return (
                  <div key={id} className={`per-row ${outcome === 'hit' ? p.res : 'heal'}`}>
                    <span className="per-name" style={t.color ? { color: t.color } : undefined}>{t.name}</span>
                    {outcome === 'hit' && (
                      <span className="per-res">
                        <button className={p.res === 'hit' ? 'on' : ''} title={T('Impacta: daño entero', 'Hit: full damage')} onClick={() => setOne(id, { res: 'hit' })}>✅</button>
                        <button className={p.res === 'half' ? 'on' : ''} title={T('Supera la salvación: mitad de daño', 'Saves: half damage')} onClick={() => setOne(id, { res: 'half' })}>½</button>
                        <button className={p.res === 'miss' ? 'on' : ''} title={T('Falla: sin daño', 'Miss: no damage')} onClick={() => setOne(id, { res: 'miss' })}>❌</button>
                      </span>
                    )}
                    <input className="per-amount" type="number" inputMode="numeric" disabled={outcome === 'hit' && p.res === 'miss'} placeholder={auto != null && p.amount === '' ? String(auto) : '—'} value={p.amount} onChange={(e) => setOne(id, { amount: e.target.value })} aria-label={T(`Cantidad para ${t.name}`, `Amount for ${t.name}`)} />
                    {dmgDice && dmgDice !== '+0' && !(outcome === 'hit' && p.res === 'miss') && <button className="btn small" title={T('Tirar solo para este', 'Roll just for this one')} onClick={() => rollFor(id)}>🎲</button>}
                  </div>
                );
              })}
              <p className="hint">{T('Si dejas una casilla vacía se usa la cantidad de arriba (la mitad con ½).', 'Empty boxes use the amount above (half with ½).')}</p>
            </div>
          )}
        </>
      )}

      <label className="field">{T('Detalle (opcional)', 'Detail (optional)')}<input value={text} placeholder={action.id === 'preparar' ? T('Si el ogro cruza la puerta, le ataco', 'If the ogre crosses the door, I attack it') : action.id === 'hablar' ? T('¡Rendíos!', 'Surrender!') : T('Lo que quieras contar (también luego, desde el registro)', 'Anything you want to add (also later, from the log)')} onChange={(e) => setText(e.target.value)} /></label>
      <button className="btn primary full" disabled={!canFinish} onClick={finish}>{T('Anotar', 'Log it')}</button>
      {dm && !isPc && <p className="hint">{T('El daño a un jugador se aplica en su ficha (con sus resistencias).', 'Damage to a player is applied on their sheet (with their resistances).')}</p>}
    </Modal>
  );
}

/** Panel del turno: el jugador en su turno (o una reacción fuera de él) y el DM por cualquier criatura */
export function TurnPanel({ view, actor, reaction = false }: { view: RoomView; actor: CombatantView; reaction?: boolean }) {
  const [open, setOpen] = useState<TurnAction | null>(null);
  const [showAll, setShowAll] = useState(false);
  const key = `${view.encounter.round}:${actor.id}`;
  const spent = used.get(key) ?? new Set<ActionCost>();
  const list = reaction ? REACTIONS : TURN_ACTIONS;
  const main = list.filter((a) => reaction || showAll || ['atacar', 'magia', 'correr', 'destrabarse', 'esquivar', 'ayudar', 'esconderse', 'curar', 'accion_adicional', 'moverse'].includes(a.id));
  return (
    <div className="turn-panel">
      {!reaction && (
        <div className="economy-chips">
          {ECONOMY.map((k) => <span key={k} className={`eco-chip ${spent.has(k) ? 'used' : ''}`}>{spent.has(k) ? '✅' : '○'} {L(COST_NAMES[k])}</span>)}
        </div>
      )}
      <div className="action-grid">
        {main.map((a) => (
          <button key={a.id} className={`action-btn ${spent.has(reaction ? 'reaction' : a.cost) && a.cost !== 'free' && a.cost !== 'movement' ? 'spent' : ''}`} onClick={() => setOpen(a)} title={L(a.text)}>
            <span className="action-icon">{a.icon}</span><b>{L(a.name)}</b><small>{L(COST_NAMES[reaction ? 'reaction' : a.cost])}</small>
          </button>
        ))}
      </div>
      {!reaction && <button className="p-link" onClick={() => setShowAll(!showAll)}>{showAll ? T('Menos acciones', 'Fewer actions') : T('Todas las acciones (influir, preparar, buscar, estudiar, utilizar, agarrar, empujar, poción…)', 'All actions (influence, ready, search, study, utilize, grapple, shove, potion…)')}</button>}
      {open && <ActionFlow view={view} actor={actor} action={open} reaction={reaction} onClose={() => setOpen(null)} />}
    </div>
  );
}
