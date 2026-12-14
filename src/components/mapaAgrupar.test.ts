import { describe, expect, it } from 'vitest';
import { agruparPorProximidade } from './mapaAgrupar';

describe('agruparPorProximidade', () => {
  it('junta pinos próximos e mantém os distantes separados', () => {
    const g = agruparPorProximidade(
      [{ id: 'a', x: 100, y: 100 }, { id: 'b', x: 110, y: 105 }, { id: 'c', x: 400, y: 300 }],
      40,
    );
    expect(g).toHaveLength(2);
    expect(g[0].ids).toEqual(['a', 'b']);
    expect(g[1].ids).toEqual(['c']);
  });

  it('nunca agrupa a loja selecionada', () => {
    const g = agruparPorProximidade(
      [{ id: 'a', x: 100, y: 100 }, { id: 'b', x: 105, y: 100 }, { id: 'c', x: 108, y: 100 }],
      40,
      new Set(['b']),
    );
    const grupoB = g.find((x) => x.ids.includes('b'));
    expect(grupoB?.ids).toEqual(['b']);
    expect(g.find((x) => x.ids.includes('a'))?.ids).toEqual(['a', 'c']);
  });

  it('não perde nem repete lojas', () => {
    const pts = Array.from({ length: 43 }, (_, i) => ({ id: 'l' + i, x: (i * 37) % 300, y: (i * 53) % 500 }));
    const ids = agruparPorProximidade(pts, 44).flatMap((g) => g.ids).sort();
    expect(ids).toEqual(pts.map((p) => p.id).sort());
  });
});
