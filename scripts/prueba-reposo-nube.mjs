// Prueba a mano del reposo de la partida en la nube: una «nube» y un «PC» locales, el PC suelta el enlace sin jugadores y el DM lo despierta
// Uso: npm run server:build && node scripts/prueba-reposo-nube.mjs [carpeta-temporal]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';

const dir = process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(), 'reposo-'));
const NUBE = 3120, PC = 3121;
const SERVER = path.resolve('server/build/server.cjs');
const procs = [];
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function start(name, args, env) {
  fs.mkdirSync(path.join(dir, name), { recursive: true });
  const p = spawn(process.execPath, [SERVER, ...args, '--data', path.join(dir, name, 'partida.json')], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  const out = fs.createWriteStream(path.join(dir, `${name}.log`));
  p.stdout.pipe(out); p.stderr.pipe(out);
  procs.push(p);
  return p;
}
async function waitHttp(port) {
  for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${port}/api/info`); return; } catch { await sleep(250); } }
  throw new Error(`no arranca el ${port}`);
}
function client(port, hello) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  const c = { ws, msgs: [], last: null };
  ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', ...hello })));
  ws.on('message', (d) => { const m = JSON.parse(String(d)); c.msgs.push(m); if (m.t === 'state') c.last = m.view; });
  return c;
}
async function until(fn, ms, what) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await sleep(200); }
  throw new Error(`FALLO: ${what} (no llega en ${ms} ms)`);
}
const ok = (what) => log('✔', what);

try {
  start('nube', ['--port', String(NUBE)], { K_SERVICE: 'prueba', PORT: String(NUBE) });
  start('pc', ['--port', String(PC), '--nube', `http://127.0.0.1:${NUBE}`], { DI_EN_DI_REPOSO_MIN: '0.15' });
  await waitHttp(NUBE); await waitHttp(PC);
  await sleep(800);
  const dmKey = JSON.parse(fs.readFileSync(path.join(dir, 'pc', 'partida.json'), 'utf8')).dmKey;

  const dm = client(PC, { code: '', name: 'DM', dmKey });
  await until(() => dm.last, 5000, 'estado del DM');
  dm.ws.send(JSON.stringify({ t: 'cmd', cmd: { t: 'openGame', mode: 'cloud' } }));
  await until(() => dm.last?.net?.cloud === 'on', 20000, 'nube conectada');
  ok(`partida en la nube lista, código ${dm.last.code}`);

  const ana = client(NUBE, { code: dm.last.code, name: 'Ana' });
  const welcome = await until(() => ana.msgs.find((m) => m.t === 'welcome'), 15000, 'Ana entra por la nube');
  ok('Ana entra por la nube');
  await sleep(14000);
  if (dm.last.net.cloud !== 'on') throw new Error(`FALLO: con Ana dentro la nube no debe dormirse (${dm.last.net.cloud})`);
  ok('con Ana conectada 14 s (más que el reposo de 9 s) la nube sigue despierta');

  ana.ws.close();
  await until(() => dm.last?.net?.cloud === 'asleep', 30000, 'reposo sin jugadores');
  ok('sin nadie por la nube, queda en reposo');

  const ana2 = client(NUBE, { code: '', name: 'Ana', token: welcome.token });
  const err = await until(() => ana2.msgs.find((m) => m.t === 'error' || m.t === 'welcome'), 15000, 'respuesta a Ana en reposo');
  if (err.t !== 'error' || err.message !== 'bad-code') throw new Error(`FALLO: en reposo Ana debería recibir bad-code y recibe ${JSON.stringify(err)}`);
  ok('en reposo, la nube no encuentra la partida (bad-code: la app reintenta cada minuto)');
  ana2.ws.close();

  dm.ws.send(JSON.stringify({ t: 'wake' }));
  await until(() => dm.last?.net?.cloud === 'on', 20000, 'despertar');
  ok('el DM la despierta');

  const ana3 = client(NUBE, { code: '', name: 'Ana', token: welcome.token });
  const w3 = await until(() => ana3.msgs.find((m) => m.t === 'welcome' || m.t === 'error'), 15000, 'Ana vuelve');
  if (w3.t !== 'welcome' || w3.id !== welcome.id) throw new Error(`FALLO: Ana debería volver como la misma jugadora (${JSON.stringify(w3)})`);
  ok('Ana vuelve a entrar sola con su token, como la misma jugadora');
  ana3.ws.close();

  // Un DM que solo prepara en el PC (sin jugadores) no la mantiene despierta
  await until(() => dm.last?.net?.cloud === 'asleep', 30000, 'reposo con el DM preparando en el PC');
  ok('con el DM solo en el PC, vuelve al reposo');
  dm.ws.send(JSON.stringify({ t: 'cmd', cmd: { t: 'newCode' } }));
  await until(() => dm.last?.net?.cloud === 'on', 20000, 'código nuevo despierta');
  ok('pedir código nuevo la despierta');
  log('TODO BIEN. Registros en', dir);
} catch (e) {
  log(String(e?.message ?? e));
  log('Registros en', dir);
  process.exitCode = 1;
} finally {
  for (const p of procs) p.kill();
  setTimeout(() => process.exit(), 300);
}
