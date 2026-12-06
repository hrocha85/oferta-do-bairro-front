import { describe, expect, it } from 'vitest';
import { rotuloAtualizadoEm } from './metaDados';

describe('rotuloAtualizadoEm', () => {
  it('diz hoje com hora de São Paulo', () => {
    const agora = new Date('2026-12-06T15:00:00-03:00');
    expect(rotuloAtualizadoEm('2026-12-06T10:02:00.478Z', agora)).toBe('Atualizado hoje às 07:02');
  });

  it('diz ontem ou a data quando não é o mesmo dia', () => {
    const agora = new Date('2026-12-06T15:00:00-03:00');
    expect(rotuloAtualizadoEm('2026-12-05T10:02:00.478Z', agora)).toBe('Atualizado ontem às 07:02');
    expect(rotuloAtualizadoEm('2026-12-01T10:02:00.478Z', agora)).toBe('Atualizado em 01/12 às 07:02');
  });
});
