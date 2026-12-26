// Rode com: node --test testes/testes.js
const test = require('node:test'), assert = require('node:assert');
const C = require('../js/conta.js'), K = require('../js/categorias.js'), F = require('../js/fipe.js');
const perto = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) < e, a + ' != ' + b);
const carro = { consumo: '12', precoLitro: '6,20', diasMes: '22', custos: { manutencao: { valor: '480', per: 'mes' }, perda: { valor: 2953, per: 'ano' }, seguro: { valor: '2.640', per: 'ano' }, ipva: { valor: '230', per: 'mes' }, parcela: { valor: '', per: 'mes' } } };
const d17 = { data: '2026-12-17', uber: '282', outros: '70', passeUber: '19', passe99: '', km1: '48.212', km2: '48.398', horas: '9', litros: '30', pago: '186' };

test('lê números escritos à brasileira', () => {
  assert.equal(C.numero('1.234,56'), 1234.56); assert.equal(C.numero('48.212'), 48212);
  assert.equal(C.numero('6.2'), 6.2); assert.equal(C.numero('R$ 64.138,00'), 64138); assert.equal(C.numero(''), 0);
});
test('dia igual ao do mockup: sobram R$ 183,44', () => {
  const r = C.dia(carro, [d17], d17);
  assert.equal(r.km, 186); perto(r.lucro, 183.44); perto(r.custo, 168.56);
});
test('lucro mais custo é igual ao que entrou, no mês e nas semanas', () => {
  const dias = Array.from({ length: 28 }, (_, i) => ({ ...d17, data: '2026-11-' + String(i + 1).padStart(2, '0'), litros: '', pago: '' }));
  const r = C.mes(carro, dias, '2026-11');
  perto(r.lucro + r.custo, 28 * 352); perto(r.itens.reduce((t, i) => t + i.valor, 0), r.custo);
  perto(r.semanas.reduce((t, s) => t + s.lucro, 0), r.lucro); assert.equal(r.semanas.length, 5);
  perto(r.itens.find(i => i.nome === 'Seguro').valor, 220);
});
test('com menos dias que o previsto, só uma parte do custo fixo entra', () => {
  perto(C.mes(carro, [d17], '2026-12').itens.find(i => i.nome === 'Seguro').valor, 10);
});
test('rateio: por ano divide por 12 e pelos dias; por mês, só pelos dias', () => {
  const c = (per, diasMes) => ({ consumo: '10', precoLitro: '6', diasMes, custos: { ipva: { valor: '800', per }, manutencao: { valor: '500', per: 'mes' } }, extras: [{ nome: 'Internet', valor: '120', per: 'ano' }] });
  const v = (x, nome) => C.dia(x, [d17], d17).itens.find(i => i.nome === nome).valor;
  perto(v(c('ano', '22'), 'IPVA e licenciamento'), 800 / 12 / 22); perto(v(c('mes', '22'), 'IPVA e licenciamento'), 800 / 22);
  perto(v(c('ano', '26'), 'IPVA e licenciamento'), 800 / 12 / 26); perto(v(c('ano', '22'), 'Manutenção'), 500 / 22); perto(v(c('ano', '22'), 'Internet'), 120 / 12 / 22);
  const cheio = Array.from({ length: 22 }, (_, i) => ({ ...d17, data: '2026-11-' + String(i + 1).padStart(2, '0') }));
  const m = C.mes(c('ano', '22'), cheio, '2026-11').itens; perto(m.find(i => i.nome === 'Manutenção').valor, 500); perto(m.find(i => i.nome === 'IPVA e licenciamento').valor, 66.67);
});
test('gasto do dia entra inteiro; oficina sai da reserva', () => {
  const g = { ...d17, gastos: [{ tipo: 'Lavagem', valor: '40' }, { tipo: 'Lavagem', valor: '10' }, { tipo: 'Manutenção', valor: '1.800' }] };
  const r = C.dia(carro, [g], g); perto(r.lucro, 133.44); perto(r.itens.find(i => i.nome === 'Lavagem').valor, 50);
  const o = C.oficina(carro, [g]); perto(o.reservado, 21.82); assert.equal(o.gasto, 1800);
  const sem = { ...carro, custos: { ...carro.custos, manutencao: { valor: '', per: 'mes' } } };
  perto(C.dia(sem, [g], g).itens.find(i => i.nome === 'Manutenção').valor, 1800);
});
test('estimativas são avisadas até serem trocadas', () => {
  const e = C.estimativas('cars', 64138); assert.equal(e.custos.ipva.valor, '1924');
  assert.deepEqual(C.estimados({ est: { consumo: true }, custos: { seguro: { valor: '300', per: 'mes', est: true }, ipva: { valor: '1', per: 'ano' } } }, []), ['consumo', 'seguro']);
});
test('faixa da meta por dia', () => {
  assert.equal(C.faixa(159.4, '160', '240'), 'abaixo'); assert.equal(C.faixa(159.6, '160', '240'), 'dentro');
  assert.equal(C.faixa(240, '160', '240'), 'dentro'); assert.equal(C.faixa(241, '160', '240'), 'acima');
  assert.equal(C.faixa(999, '160', ''), 'dentro'); assert.equal(C.faixa(-5, '160', '240'), 'abaixo');
});
test('média por dia não conta dia só de gasto', () => {
  const so = { data: '2026-12-18', gastos: [{ tipo: 'Lavagem', valor: '40' }] };
  const r = C.mes(carro, [d17, so], '2026-12'); assert.equal(r.trabalhados, 1); perto(r.porDia, 143.44); assert.equal(r.dias[1].porDia, null);
});
test('dia só de abastecimento não paga custo fixo', () => {
  assert.equal(C.dia(carro, [], { data: '2026-12-01', litros: '30', pago: '180' }).custo, 0);
});
test('consumo real exige três abastecimentos', () => {
  const ab = (data, km2, litros) => ({ data, km1: km2, km2, litros, pago: litros * 6 });
  assert.equal(C.consumoReal([ab('2026-01-01', 1000, 30), ab('2026-01-03', 1300, 30)]), null);
  perto(C.consumoReal([ab('2026-01-05', 1600, 30), ab('2026-01-01', 1000, 40), ab('2026-01-03', 1300, 30)]), 10);
});
test('preço do litro não usa abastecimento futuro', () => {
  assert.equal(C.precoLitro(carro, [{ data: '2026-12-10', litros: 10, pago: 70 }], '2026-12-09'), 6.2);
  assert.equal(C.precoLitro(carro, [{ data: '2026-12-10', litros: 10, pago: 70 }], '2026-12-10'), 7);
});
test('veredito', () => {
  const v = (lucro, porDia) => C.veredito({ dias: [1], lucro, porDia }, '160');
  assert.equal(v(320, 160), 'compensou'); assert.equal(v(300, 150), 'abaixo'); assert.equal(v(-1, -1), 'prejuizo');
  assert.equal(C.veredito({ dias: [] }, 20), 'sem-dados');
});
test('categorias', () => {
  const a = (modelo, cidade, fabricacao, hoje = '2026-12-25') => K.avaliar({ modelo, cidade, fabricacao }, hoje).map(x => x.status);
  assert.deepEqual(a('Volkswagen Polo', 'São Paulo', '2022'), ['Sai em 11/01/2027', 'Confirme na Uber']);
  assert.equal(a('Volkswagen Polo', 'São Paulo', '2022', '2027-02-01')[0], 'Saiu em 11/01/2027');
  assert.equal(a('Volkswagen Virtus', 'São Paulo', '2025')[1], 'Sai em 05/07/2027');
  assert.equal(a('Volkswagen Virtus', 'São Paulo', '2024')[1], 'Ano abaixo do mínimo');
  assert.equal(a('', 'Curitiba', '2019')[0], 'Ano abaixo do mínimo');
  assert.equal(a('', 'Bauru', '2020')[1], 'Sem regra para a cidade');
  assert.equal(a('', 'Outra', '2020')[0], 'Sem regra para a cidade');
});
test('sugere o modelo pelo nome da FIPE', () => {
  assert.equal(K.sugerir('Polo 1.0 Flex 12V 5p'), 'Volkswagen Polo'); assert.equal(K.sugerir('2008 Allure 1.6 Flex'), 'Peugeot 2008');
  assert.equal(K.sugerir('YARIS XL Sedan 1.5 Flex 16V 4p Aut.'), ''); assert.equal(K.sugerir('YARIS XL 1.3 Flex 16V 5p Aut.'), 'Toyota Yaris Hatch');
  assert.equal(K.sugerir('ONIX HATCH 1.0 12V Flex 5p Mec.'), '');
});
test('ano vizinho na FIPE', () => {
  const l = ['32000-5', '2024-5', '2023-5', '2022-5', '2021-1'].map(code => ({ code }));
  assert.deepEqual(F.vizinho('2023-5', l), { code: '2022-5', maisVelho: true });
  assert.deepEqual(F.vizinho('2022-5', l), { code: '2023-5', maisVelho: false });
  assert.deepEqual(F.vizinho('32000-5', l), { code: '2024-5', maisVelho: true });
  assert.equal(F.vizinho('2021-1', l), null);
});
