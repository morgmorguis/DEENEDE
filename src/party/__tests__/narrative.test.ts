import { beforeAll, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { blowSize, combatTranscript, lastCombat, localNarrative, storyName, storyTranscript } from '../narrative';
import type { LogEvent } from '../protocol';

beforeAll(() => setLang('es'));
let i = 0;
const ev = (e: Partial<LogEvent>): LogEvent => ({ id: String(i++), at: i, round: 1, kind: 'other', ...e });

describe('resumen narrativo del combate', () => {
  const log: LogEvent[] = [
    ev({ kind: 'start' }), ev({ kind: 'end' }),
    ev({ kind: 'start' }),
    ev({ kind: 'add', target: 'Goblin 1' }), ev({ kind: 'add', target: 'Goblin 2' }),
    ev({ kind: 'hit', actor: 'Brakka', target: 'Goblin 1', amount: 12, weapon: 'Gran hacha' }),
    ev({ kind: 'down', actor: 'Brakka', target: 'Goblin 1' }),
    ev({ kind: 'miss', actor: 'Goblin 2', target: 'Brakka' }),
    ev({ kind: 'other', actor: 'Thalia', action: 'esconderse' }),
    ev({ kind: 'hit', actor: 'Thalia', target: 'Goblin 2', amount: 4, undone: true }),
    ev({ kind: 'round', round: 2 }),
  ];
  it('toma solo el último combate y sin lo deshecho', () => {
    const last = lastCombat(log);
    expect(last[0].kind).toBe('start');
    expect(last.some((e) => e.undone)).toBe(false);
    expect(combatTranscript(last)).toContain('Brakka hits Goblin 1 [Gran hacha] for 12 damage');
  });
  it('cuenta golpes, fallos, derrotas y acciones en prosa', () => {
    const { title, text } = localNarrative(lastCombat(log));
    expect(title).toBe('Combate contra el primer Goblin y el segundo Goblin');
    expect(text).toContain('Brakka');
    expect(text).toMatch(/El segundo Goblin intentó golpear a Brakka, pero falló|El ataque del segundo Goblin contra Brakka/);
    expect(text).toContain('Thalia se escondió');
    expect(text).toMatch(/derrotó al primer Goblin|El primer Goblin cayó ante Brakka/);
    // Sin números: ni daño, ni rondas, ni el «1» de «Goblin 1»
    expect(text).not.toMatch(/\d/);
  });

  it('es una historia: empieza en el lugar, cuenta la fuerza de los golpes y los críticos, y no lleva cifras', () => {
    const fight: LogEvent[] = [
      ev({ kind: 'start', text: 'Taberna Malandra' }),
      ev({ kind: 'add', target: 'Ogro', }),
      ev({ kind: 'hit', actor: 'Brakka', target: 'Ogro', amount: 30, after: '29/59', crit: true, weapon: 'Gran hacha' }),
      ev({ kind: 'hit', actor: 'Thalia', target: 'Ogro', amount: 2, after: '27/59' }),
      ev({ kind: 'round', round: 2 }),
      ev({ kind: 'hit', actor: 'Ogro', target: 'Thalia', amount: 18 }),
      ev({ kind: 'heal', actor: 'Thalia', target: 'Thalia', amount: 3, spell: 'Curar heridas' }),
      ev({ kind: 'hit', actor: 'Brakka', target: 'Ogro', amount: 27, after: '0/59' }),
      ev({ kind: 'down', actor: 'Brakka', target: 'Ogro' }),
    ];
    const { title, text } = localNarrative(fight, { place: 'la Taberna Malandra', context: 'caía la noche y llovía' });
    expect(title).toBe('La batalla de la Taberna Malandra');
    expect(text.startsWith('Caía la noche y llovía. En la Taberna Malandra, Brakka y Thalia se enfrentaron a Ogro.')).toBe(true);
    expect(text).toMatch(/crítico/);
    expect(text).toMatch(/rasguño|sin hacerle mucho daño/);
    expect(text).toMatch(/hirió de gravedad|herida profunda/);
    expect(text).toMatch(/no quedaba en pie ninguno de sus enemigos/);
    expect(text).toContain('Brakka fue quien más castigo infligió');
    expect(text).not.toMatch(/\d/);
    // Para la IA, el registro también va sin números
    const t = storyTranscript(fight);
    expect(t).not.toMatch(/\d/);
    expect(t).toContain('CRITICAL HIT');
    expect(t).toContain('barely a scratch');
  });

  it('la fuerza del golpe sale de la vida del objetivo (o del daño si no se sabe) y los nombres numerados van en palabras', () => {
    expect(blowSize({ amount: 3, after: '27/30' })).toBe('light');
    expect(blowSize({ amount: 6, after: '4/10' })).toBe('brutal');
    expect(blowSize({ amount: 8 })).toBe('solid');
    expect(blowSize({ amount: 25 })).toBe('brutal');
    expect(storyName('Goblin guerrero 2')).toBe('el segundo Goblin guerrero');
    expect(storyName('Goblin guerrero 3')).toBe('el tercer Goblin guerrero');
    expect(storyName('Rata gigante 1')).toBe('la primera Rata gigante');
    expect(storyName('Brakka')).toBe('Brakka');
    expect(storyName('Esqueleto 14')).toBe('Esqueleto 14');
  });
});

describe('secretos del DM', () => {
  it('el resumen no menciona a quien sigue oculto y los jugadores no ven su entrada ni tras terminar el combate', async () => {
    const { apply, createRoom, join, viewFor } = await import('../room');
    let room = createRoom();
    const dmJ = join(room, 'DM', undefined, room.dmKey); room = dmJ.room;
    const a = join(room, 'Ana'); room = a.room;
    const run = (cmd: Parameters<typeof apply>[2]) => { const r = apply(room, dmJ.member.id, cmd); if (r.error) throw new Error(r.error); room = r.room; };
    run({ t: 'start' });
    run({ t: 'add', combatants: [{ name: 'Goblin', kind: 'monster', hpMax: 7, ac: 15 }, { name: 'Jefe goblin', kind: 'monster', hpMax: 21, ac: 17, hidden: true }] });
    const dmView = viewFor(room, dmJ.member.id)!;
    const ev = lastCombat(dmView.log, dmView.encounter.order);
    expect(localNarrative(ev).text).not.toContain('Jefe');
    run({ t: 'end' });
    expect(JSON.stringify(viewFor(room, a.member.id)!.log)).not.toContain('Jefe');
    const after = viewFor(room, dmJ.member.id)!;
    expect(localNarrative(lastCombat(after.log, after.encounter.order)).text).not.toContain('Jefe');
  });
});
