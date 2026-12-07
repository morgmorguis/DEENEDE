// Instrucciones para que una IA cuente un combate como una historia corta y sin números.
// Las usan la versión con Claude (en la app) y la IA local del PC del DM (en el servidor, con Ollama).

export interface StoryScene { place: string; context?: string }
export type StoryLang = 'es' | 'en';

const SYSTEM: Record<StoryLang, string> = {
  es: `Eres el cronista de una partida de Dungeons & Dragons. Recibes dónde fue el combate, qué estaba pasando y el registro de la lucha (quién ataca a quién, aciertos, fallos, lo fuerte que fue cada golpe, golpes críticos, conjuros, curaciones, acciones como esconderse o correr y quién cae).
Escribe en español de España un resumen corto en forma de historia (3-5 párrafos breves), en pasado y en tercera persona, con frases sencillas y fáciles de entender, con tono de cuento de fantasía:
- Empieza situando la escena en el lugar y con el ambiente que te dan.
- NUNCA escribas números ni cifras: ni daño, ni puntos de golpe, ni rondas, ni tiradas, ni bonificadores. Tampoco palabras de reglas (PG, CA, tirada, ronda, acción, ventaja…).
- Cuenta cuánto daño hizo cada golpe con palabras: un rasguño, un golpe certero, una herida grave, un golpe devastador.
- Un golpe crítico es un ataque excepcional: descríbelo como algo muy poderoso y espectacular.
- Los nombres con número («el segundo Goblin guerrero») son criaturas iguales: llámalas así o con palabras, nunca con cifras.
- No inventes hechos que no estén en el registro; puedes añadir detalles de ambiente del lugar.
Devuelve solo el texto: en la primera línea un título corto y después la historia.`,
  en: `You are the chronicler of a Dungeons & Dragons game. You receive where the fight took place, what was going on, and the log of the fight (who attacks whom, hits, misses, how strong each blow was, critical hits, spells, healing, actions like hiding or dashing, and who falls).
Write in English a short summary in story form (3-5 short paragraphs), past tense, third person, with simple, easy-to-follow sentences and the tone of a fantasy tale:
- Start by setting the scene in the place and mood you’re given.
- NEVER write numbers or digits: no damage, hit points, rounds, rolls or bonuses. No rules words either (HP, AC, roll, round, action, advantage…).
- Describe how much harm each blow did in words: a scratch, a clean hit, a grave wound, a devastating blow.
- A critical hit is an exceptional attack: describe it as something very powerful and spectacular.
- Names with a number (“the second Goblin Warrior”) are identical creatures: call them that or describe them in words, never with digits.
- Don’t invent events that aren’t in the log; you may add atmosphere details about the place.
Return only the text: a short title on the first line, then the story.`,
};

/** Lo que se le manda a la IA: las instrucciones y el mensaje con el lugar y el registro */
export function storyPrompt(lang: StoryLang, transcript: string, scene: StoryScene = { place: '' }): { system: string; user: string } {
  const place = scene.place.trim().slice(0, 200);
  const context = (scene.context ?? '').trim().slice(0, 400);
  const where = [place ? `Place: ${place}` : 'Place: not given (keep it vague)', context ? `What was going on: ${context}` : ''].filter(Boolean).join('\n');
  return { system: SYSTEM[lang], user: `${where}\n\nFight log:\n"""\n${transcript.slice(-20000)}\n"""` };
}

/** Limpia lo que devuelve la IA (sin «pensamientos» ni marcas de formato) y lo separa en título e historia */
export function splitStory(raw: string): { title: string; text: string } {
  const clean = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^[\s\S]*<\/think>/i, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .trim();
  const [first = '', ...rest] = clean.split('\n');
  const title = first.replace(/^#+\s*/, '').replace(/^\*+|\*+$/g, '').replace(/^(título|title)\s*:\s*/i, '').replace(/^["«“]|["»”]$/g, '').trim();
  return { title, text: rest.join('\n').trim() };
}
