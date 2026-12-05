import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo ESM do script
import { avaliarMatchOff } from '../../scripts/lib/validar-off-match.mjs';

describe('validação OFF v5 (exemplos do spot-check)', () => {
  it('rejeita matches incorretos reportados', () => {
    const casos = [
      {
        oferta: { nome: 'Coca-Cola Zero lata 350ml', marca: 'Coca-Cola', unidade: '' },
        off: { product_name: 'Matte Leão original zero', quantity: '350 ml', brands: 'Matte Leão' },
      },
      {
        oferta: { nome: 'Coca-Cola Original PET 2L', marca: 'Coca-Cola', unidade: '' },
        off: { product_name: 'Coca Cola Sem Açúcar', quantity: '2 L', brands: 'Coca-Cola' },
      },
      {
        oferta: { nome: 'Postas de tilápia', marca: 'Copacol', unidade: '' },
        off: { product_name: 'Tulipas de Frango', quantity: '1 kg', brands: 'Copacol' },
      },
    ];
    for (const c of casos) {
      const r = avaliarMatchOff(c.oferta, c.off);
      expect(r.motivo && !r.revisar).toBeFalsy();
    }
  });
});