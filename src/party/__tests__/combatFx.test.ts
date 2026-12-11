import { describe, expect, it } from 'vitest';
import { diffCombatFx, newCombatFxMemo } from '../combatFx';
import type { LogEvent } from '../protocol';

const ev = (id: string, kind: LogEvent['kind'], extra: Partial<LogEvent> = {}): LogEvent => ({ id, at: 0, round: 1, kind, ...extra });

describe('efectos del combate', () => {
  it('la primera vez no anima nada (lo que ya estaba en el registro no se repite)', () => {
    const r = diffCombatFx(newCombatFxMemo(), [ev('a', 'hit', { targetId: 'g1', amount: 5 })], [{ id: 'g1', state: 'hurt' }], 'g1');
    expect(r.events).toEqual([]);
    expect(r.memo.ready).toBe(true);
  });

  it('golpes, críticos, fallos y curas nuevos; lo deshecho no', () => {
    const order = [{ id: 'g1', state: 'unhurt' }, { id: 'pc', state: 'hurt' }];
    let m = diffCombatFx(newCombatFxMemo(), [ev('a', 'turn')], order, 'pc').memo;
    const log = [ev('a', 'turn'), ev('b', 'hit', { targetId: 'g1', amount: 4 }), ev('c', 'hit', { targetId: 'g1', amount: 12, crit: true }),
      ev('d', 'miss', { targetId: 'g1' }), ev('e', 'heal', { targetId: 'pc', amount: 6 }), ev('f', 'hit', { targetId: 'g1', amount: 3, undone: true }),
      ev('g', 'hurt', { targetId: 'pc', amount: 2 })];
    const r = diffCombatFx(m, log, order, 'pc');
    expect(r.events).toEqual([
      { target: 'g1', kind: 'hit', amount: 4 }, { target: 'g1', kind: 'crit', amount: 12 }, { target: 'g1', kind: 'miss' },
      { target: 'pc', kind: 'heal', amount: 6 }, { target: 'pc', kind: 'hit', amount: 2 },
    ]);
    m = r.memo;
    expect(diffCombatFx(m, log, order, 'pc').events).toEqual([]);
  });

  it('ensangrentado, caído y cambio de turno por el estado', () => {
    const m = diffCombatFx(newCombatFxMemo(), [], [{ id: 'g1', state: 'unhurt' }, { id: 'g2', state: 'bloodied' }, { id: 'g3', state: 'hurt' }], 'g1').memo;
    const r = diffCombatFx(m, [], [{ id: 'g1', state: 'bloodied' }, { id: 'g2', state: 'down' }, { id: 'g3', state: 'hurt' }, { id: 'g4', state: 'down' }], 'g3');
    expect(r.events).toEqual([{ target: 'g1', kind: 'bloodied' }, { target: 'g2', kind: 'down' }, { target: 'g3', kind: 'turn' }]);
    // curarse de ensangrentado a herido no anima «ensangrentado»
    expect(diffCombatFx(r.memo, [], [{ id: 'g1', state: 'hurt' }, { id: 'g2', state: 'down' }], 'g3').events).toEqual([]);
  });
});

describe('efectos que llegan tarde', () => {
  it('no se repite lo que pasó más de 30 s antes que lo último del registro (al revelar o reconectar)', () => {
    const old: LogEvent = { id: 'h', at: 1_000, round: 1, kind: 'hit', targetId: 'pc', amount: 7 };
    const reveal: LogEvent = { id: 'r', at: 130_000, round: 2, kind: 'reveal', targetId: 'lobo' };
    const now: LogEvent = { id: 'h2', at: 125_000, round: 2, kind: 'hit', targetId: 'pc', amount: 3 };
    const first = diffCombatFx(newCombatFxMemo(), [], [{ id: 'pc', state: 'hurt' }]);
    const r = diffCombatFx(first.memo, [old, now, reveal], [{ id: 'pc', state: 'hurt' }]);
    expect(r.events).toEqual([{ target: 'pc', kind: 'hit', amount: 3 }]);
  });
});
