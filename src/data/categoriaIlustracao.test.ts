import { describe, expect, it } from 'vitest';
import { inferirCategoriaIlustracao } from './categoriaIlustracao';

describe('inferirCategoriaIlustracao', () => {
  it('mapeia exemplos de produtos para categorias confiantes', () => {
    const casos: [string, string, string][] = [
      ['Bebida Láctea Marajoara Chocotynho', 'Marajoara', 'bebidas-laticinios'],
      ["Sabonete Johnson's Baby", "Johnson's", 'higiene'],
      ['Macarrão instantâneo Nissin', 'Nissin', 'massas'],
      ['Detergente Ypê 500 ml', 'Ypê', 'limpeza'],
      ['Picanha bovina (kg)', '', 'carnes'],
      ['Banana prata (kg)', '', 'hortifruti'],
    ];
    for (const [nome, marca, esperado] of casos) {
      const r = inferirCategoriaIlustracao(nome, marca);
      expect(r.categoria, nome).toBe(esperado);
      expect(r.confiante, nome).toBe(true);
    }
  });

  it('usa ícone neutro quando não há palavras-chave confiáveis', () => {
    const r = inferirCategoriaIlustracao('Item genérico XYZQ-9000', 'MarcaInventada');
    expect(r.categoria).toBe('produto');
    expect(r.confiante).toBe(false);
  });

  it('não usa a cesta de hortifrúti para bebidas e produtos que só citam fruta/palavra parecida', () => {
    expect(inferirCategoriaIlustracao('Ice limão Leonoff (long neck 275 ml)', 'Leonoff').categoria).toBe('bebidas-alcoolicas');
    expect(inferirCategoriaIlustracao('Smirnoff Ice red lata (269 ml)', 'Smirnoff').categoria).toBe('bebidas-alcoolicas');
    expect(inferirCategoriaIlustracao('Refrigerante Coca-Cola original (PET 2 L)', 'Coca-Cola').categoria).toBe('bebidas');
    expect(inferirCategoriaIlustracao('Molho de tomate Heinz (240 g)', 'Heinz').categoria).toBe('produto');
    expect(inferirCategoriaIlustracao('Creme dental Original Colgate (220 g)', 'Colgate').categoria).toBe('higiene');
    expect(inferirCategoriaIlustracao('Tomate-salada (kg)', '').categoria).toBe('hortifruti');
  });
});
