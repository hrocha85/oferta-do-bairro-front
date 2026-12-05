import { avaliarMatchOff } from './lib/validar-off-match.mjs';

const casosRejeitar = [
  {
    nome: 'Coca-Cola Zero lata 350ml',
    marca: 'Coca-Cola',
    off: { product_name: 'Matte Leão original zero', quantity: '350 ml', brands: 'Matte Leão' },
  },
  {
    nome: 'Coca-Cola Original PET 2L',
    marca: 'Coca-Cola',
    off: { product_name: 'Coca Cola Sem Açúcar', quantity: '2 L', brands: 'Coca-Cola' },
  },
  {
    nome: 'Coca-Cola Original lata 350ml',
    marca: 'Coca-Cola',
    off: { product_name: 'Coca Cola Sem Açúcar 6 unidades', quantity: '350 ml', brands: 'Coca-Cola' },
  },
  {
    nome: 'Postas de tilápia',
    marca: 'Copacol',
    off: { product_name: 'Tulipas de Frango', quantity: '1 kg', brands: 'Copacol' },
  },
  {
    nome: 'Panelinhas Seara',
    marca: 'Seara',
    off: { product_name: 'Empanado de frango', quantity: '400 g', brands: 'Seara' },
  },
  {
    nome: 'TNT Original',
    marca: 'TNT',
    off: { product_name: 'Maçã Verde', quantity: '269 ml', brands: 'TNT' },
  },
  {
    nome: 'Linguiça toscana',
    marca: 'Aurora',
    off: { product_name: 'Calabresa enroladinha', quantity: '500 g', brands: 'Aurora' },
  },
  {
    nome: 'Cracker Adria',
    marca: 'Adria',
    off: { product_name: 'Plugados recheado chocolate', quantity: '100 g', brands: 'Adria' },
  },
  {
    nome: 'Biscoito recheado Bauducco',
    marca: 'Bauducco',
    off: { product_name: 'Biscoito Maizena', quantity: '170 g', brands: 'Bauducco' },
  },
  {
    nome: 'Yopro',
    marca: 'Yopro',
    off: { product_name: 'Protein Havanna', quantity: '260 g', brands: 'Danone' },
  },
];

let falhas = 0;
for (const c of casosRejeitar) {
  const r = avaliarMatchOff(
    { nome: c.nome, marca: c.marca, unidade: '' },
    c.off,
  );
  if (r.motivo && !r.revisar) {
    console.error('Deveria rejeitar:', c.nome, '->', c.off.product_name, r);
    falhas += 1;
  }
}

if (falhas) {
  console.error(`${falhas} casos falharam`);
  process.exit(1);
}
console.log('OK: exemplos incorretos rejeitados');