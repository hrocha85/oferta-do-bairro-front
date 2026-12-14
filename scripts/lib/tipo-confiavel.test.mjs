import { describe, expect, it } from 'vitest';
import { slugConfiavel } from './tipo-confiavel.mjs';

describe('slugConfiavel (ilustração por tipo só quando o produto combina)', () => {
  it('não troca cerveja por limpador, achocolatado por refrigerante nem macarrão por ovos', () => {
    expect(slugConfiavel('multiuso-spray', 'Cerveja Heineken Ultimate sem Glúten', 'bebidas')).toBe('cat-bebida');
    expect(slugConfiavel('refrigerante-lata-350ml', 'Achocolatado em Pó Nescau', 'mercearia')).toBe('produto-generico');
    expect(slugConfiavel('ovo-cartela', 'Macarrão Adria com Ovos 500g', 'mercearia')).toBe('produto-generico');
    expect(slugConfiavel('oleo-soja-pet', 'Sardinha com Óleo Coqueiro', 'mercearia')).toBe('produto-generico');
  });

  it('mantém o tipo quando a primeira palavra do nome combina', () => {
    expect(slugConfiavel('cerveja-lata', 'Cerveja Skol 269ml Beats Lata', 'bebidas')).toBe('cerveja-lata');
    expect(slugConfiavel('iogurte-pote', 'Iogurte Vigor Grego 90g', 'mercearia')).toBe('iogurte-pote');
    expect(slugConfiavel('suco-pet', 'Suco Tial Goiaba 1L', 'bebidas')).toBe('suco-pet');
  });

  it('ilustração de categoria só vale se a categoria da oferta é a mesma', () => {
    expect(slugConfiavel('cat-acougue', 'Caldo Maggi Galinha/Carne', 'acougue')).toBe('produto-generico');
    expect(slugConfiavel('cat-bebida', 'Água Mineral Petrópolis', 'limpeza')).toBe('produto-generico');
    expect(slugConfiavel('cat-bebida', 'Água Mineral Petrópolis', 'mercearia')).toBe('produto-generico');
    expect(slugConfiavel('cat-bebida', 'Água Mineral Petrópolis', 'bebidas')).toBe('cat-bebida');
  });
});
