// Kill count del grupo a la vista de todos: un apartado por personaje (jugadores y aliados, como Boblin) con su total y sus bajas.
import type { RoomView } from '../party/protocol';
import { killGroups } from '../party/kills';
import { Section } from './common';
import { T } from '../i18n';

/** Tablón de bajas; con `bare` va sin marco de sección (dentro del diario) */
export function PartyKills({ view, bare = false }: { view: RoomView; bare?: boolean }) {
  const groups = killGroups(view.kills ?? [], view.members);
  const total = groups.reduce((n, g) => n + g.total, 0);
  const body = (
    <>
      {groups.length === 0 && <p className="muted small">{T('Aún no hay bajas. Cuando alguien del grupo dé el golpe final a un enemigo, se apunta aquí para todos.', 'No kills yet. When someone in the group lands the final blow on an enemy, it’s noted here for everyone.')}</p>}
      <div className="party-kills">
        {groups.map((g) => {
          const m = g.ownerId ? view.members.find((x) => x.id === g.ownerId) : undefined;
          const mine = !!g.ownerId && g.ownerId === view.you.id;
          return (
            <div key={g.key} className={`pk-card ${g.kind} ${mine ? 'mine' : ''}`}>
              <div className="pk-head">
                <span className="member-face on">{m?.summary?.face ? <img src={m.summary.face} alt="" /> : g.kind === 'npc' ? '🤝' : g.name.trim().charAt(0).toUpperCase() || '?'}</span>
                <b className="grow">{g.name}{mine && <span className="small muted"> {T('(tú)', '(you)')}</span>}{g.kind === 'npc' && <span className="small muted"> · {T('aliado', 'ally')}</span>}</b>
                <b className="kill-total">☠️ {g.total}</b>
              </div>
              <div className="kill-groups">{g.targets.map(([n, count]) => <span key={n} className="kill-chip">💀 {n} <b>×{count}</b></span>)}</div>
            </div>
          );
        })}
      </div>
    </>
  );
  if (bare) return <div className="party-kills-wrap"><h4>☠️ {T('Kill count del grupo', 'Group kill count')} · {total}</h4>{body}</div>;
  return <Section title={`☠️ ${T('Kill count del grupo', 'Group kill count')}${total ? ` · ${total}` : ''}`}>{body}</Section>;
}
