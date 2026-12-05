import assert from 'node:assert/strict';
import test from 'node:test';
import { inferirCategoriaIlustracao } from './categoriaIlustracao';

test('mapeamento de ilustração por nome do produto', () => {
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
    assert.equal(r.categoria, esperado, `${nome} deveria ser ${esperado}, veio ${r.categoria}`);
    assert.equal(r.confiante, true, `${nome} deveria ser match confiante`);
  }
});

test('produto desconhecido cai no ícone neutro', () => {
  const r = inferirCategoriaIlustracao('Item genérico XYZQ-9000', 'MarcaInventada');
  assert.equal(r.categoria, 'produto');
  assert.equal(r.confiante, false);
});