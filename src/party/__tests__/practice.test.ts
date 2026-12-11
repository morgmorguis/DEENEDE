import { describe, expect, it } from 'vitest';
import type { PcSummary, RoomView, ServerMessage } from '../protocol';
import type { Character } from '../../types';
import { PracticeSocket, endPractice, practiceActive, practiceInfo, startPractice } from '../practice';

const summary: PcSummary = { name: 'Brakka', species: 'Enana', className: 'Bárbara', level: 3, hp: 30, hpMax: 30, temp: 0, ac: 14, speed: 30, passive: 12, conditions: [] };
const tick = () => new Promise((r) => setTimeout(r, 5));

/** Conecta un «cliente» a la partida de prueba y guarda lo que le llega */
async function client(hello: Record<string, unknown>) {
  const s = new PracticeSocket();
  const got: ServerMessage[] = [];
  s.onmessage = (ev) => got.push(JSON.parse(ev.data));
  await tick();
  s.send(JSON.stringify({ t: 'hello', ...hello }));
  await tick();
  const last = () => [...got].reverse().find((m) => m.t === 'state') as { view: RoomView } | undefined;
  return { s, got, last };
}

describe('🧪 modo prueba', () => {
  it('monta una partida en el dispositivo: el jugador recibe el aviso del combate de ejemplo y el DM lo ve todo', async () => {
    const { code } = startPractice({ id: 'c1', char: { id: 'c1', name: 'Brakka' } as Character });
    expect(practiceActive()).toBe(true);
    const p = await client({ code, name: 'Brakka' });
    expect(p.got[0]).toMatchObject({ t: 'welcome', role: 'player' });
    p.s.send(JSON.stringify({ t: 'cmd', cmd: { t: 'summary', summary } }));
    await tick();
    const v = p.last()!.view;
    expect(v.encounter.active).toBe(true);
    expect(v.encounter.phase).toBe('setup');
    expect(v.encounter.order.map((c) => c.kind).sort()).toEqual(['monster', 'monster', 'pc']);
    p.s.close();
    await tick();

    const info = practiceInfo()!;
    const dm = await client({ code: info.code, name: 'DM', dmKey: info.dmKey });
    expect(dm.got[0]).toMatchObject({ t: 'welcome', role: 'dm' });
    // El jugador vuelve con su token y sigue siendo el mismo
    const again = await client({ code: info.code, name: 'Brakka', token: info.playerToken });
    expect(again.got[0]).toMatchObject({ t: 'welcome', role: 'player', token: info.playerToken });
    // El DM hace daño al jugador mientras este no está: le llega al volver (no se pierde)
    again.s.close();
    dm.s.send(JSON.stringify({ t: 'cmd', cmd: { t: 'begin' } }));
    await tick();
    const pc = dm.last()!.view.encounter.order.find((c) => c.kind === 'pc')!;
    dm.s.send(JSON.stringify({ t: 'cmd', cmd: { t: 'act', actorId: dm.last()!.view.encounter.order.find((c) => c.kind === 'monster')!.id, kind: 'hit', targetId: pc.id, amount: 5 } }));
    await tick();
    const back = await client({ code: info.code, name: 'Brakka', token: info.playerToken });
    expect(back.got.find((m) => m.t === 'sheet')).toMatchObject({ t: 'sheet', ops: [{ op: 'damage', amount: 5 }] });
    // Lo que necesita el PC del DM no está: el resumen con IA contesta que no hay
    dm.s.send(JSON.stringify({ t: 'story', id: 'x1', check: true }));
    await tick();
    expect(dm.got.some((m) => m.t === 'story' && !m.ok)).toBe(true);
    endPractice();
    expect(practiceActive()).toBe(false);
  });
});
