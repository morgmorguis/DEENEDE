// Resumen del combate con la IA local del PC del DM: el modelo «Qwen libre» de IA Local (Ollama).
// Así no se gasta nada en Claude. Solo funciona en el servidor del PC (no en la nube), y la petición llega
// por la misma conexión de la partida, así que sirve tanto «En casa» como «En la nube».
// Para usar otra dirección u otro modelo: DI_EN_DI_OLLAMA (http://127.0.0.1:11434) y DI_EN_DI_IA (ialocal-libre).
import { storyPrompt, type StoryLang, type StoryScene } from '../src/party/storyPrompt';

const OLLAMA = (process.env.DI_EN_DI_OLLAMA ?? 'http://127.0.0.1:11434').replace(/\/+$/, '');
const MODEL = process.env.DI_EN_DI_IA ?? 'ialocal-libre';
let busy = false;

/** Nombre del modelo en Ollama si está encendido y lo tiene; si no, null */
export async function localAiModel(): Promise<string | null> {
  try {
    const r = await fetch(`${OLLAMA}/api/tags`, { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    const j = await r.json() as { models?: { name?: string }[] };
    return j.models?.find((m) => m.name === MODEL || m.name === `${MODEL}:latest`)?.name ?? null;
  } catch { return null; }
}

export type LocalStoryError = 'no-local-ai' | 'busy' | 'failed';

/** Escribe la historia del combate; de una en una (el modelo ocupa casi toda la gráfica) */
export async function localStory(lang: StoryLang, transcript: string, scene: StoryScene): Promise<{ text: string } | { error: LocalStoryError }> {
  if (busy) return { error: 'busy' };
  busy = true;
  try {
    const model = await localAiModel();
    if (!model) return { error: 'no-local-ai' };
    const { system, user } = storyPrompt(lang, transcript, scene);
    const t0 = Date.now();
    console.log(`→ 📖 Escribiendo el resumen del combate con la IA local (${model})…`);
    const r = await fetch(`${OLLAMA}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: false,
        think: false,
        // Se descarga de la gráfica a los dos minutos sin uso (para no estorbar a Imagia/ComfyUI)
        keep_alive: '2m',
        options: { temperature: 0.8, num_ctx: 8192, num_predict: 1500 },
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
      signal: AbortSignal.timeout(8 * 60_000),
    });
    if (!r.ok) { console.log(`→ La IA local no ha podido escribir el resumen (${r.status}).`); return { error: 'failed' }; }
    const j = await r.json() as { message?: { content?: string } };
    const text = (j.message?.content ?? '').trim();
    if (!text) return { error: 'failed' };
    console.log(`→ 📖 Resumen escrito en ${Math.round((Date.now() - t0) / 1000)} s.`);
    return { text };
  } catch (e) {
    console.log('→ La IA local no ha podido escribir el resumen:', String(e));
    return { error: 'failed' };
  } finally { busy = false; }
}
