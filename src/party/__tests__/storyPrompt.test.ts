import { describe, expect, it } from 'vitest';
import { splitStory, storyPrompt } from '../storyPrompt';

describe('resumen con IA (instrucciones compartidas)', () => {
  it('manda el lugar, lo que pasaba y el registro', () => {
    const p = storyPrompt('es', 'Brakka hits the goblin', { place: 'el puente del molino', context: 'llovía' });
    expect(p.system).toContain('NUNCA escribas números');
    expect(p.user).toContain('Place: el puente del molino');
    expect(p.user).toContain('What was going on: llovía');
    expect(p.user).toContain('Brakka hits the goblin');
    expect(storyPrompt('en', 'x').user).toContain('not given');
  });
  it('separa título e historia y quita pensamientos y marcas', () => {
    const s = splitStory('<think>a ver…</think>\n**Título: «La batalla del puente»**\n\nLlovía sobre el puente.\nBrakka golpeó.');
    expect(s.title).toBe('La batalla del puente');
    expect(s.text).toBe('Llovía sobre el puente.\nBrakka golpeó.');
    expect(splitStory('# El vado\nTexto').title).toBe('El vado');
  });
});
