// Conta de lucro. Funções puras: não leem a tela nem o armazenamento.
var Conta = (function () {
  'use strict';

  // Aceita "1.234,56", "1234,56", "48.212" e "6.2".
  function numero(texto) {
    if (typeof texto === 'number') return isFinite(texto) ? texto : 0;
    var t = String(texto == null ? '' : texto).replace(/[^\d.,-]/g, '');
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    var n = parseFloat(t);
    return isFinite(n) ? n : 0;
  }

  function kmDoDia(d) { return Math.max(0, numero(d.km2) - numero(d.km1)); }
  function entrouNoDia(d) { return numero(d.uber) + numero(d.outros); }
  function trabalhou(d) { return entrouNoDia(d) > 0 || kmDoDia(d) > 0 || numero(d.horas) > 0; }
  function porData(a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; }

  // Consumo real: km entre o primeiro e o último abastecimento, dividido pelos litros
  // postos depois do primeiro. Só vale com três abastecimentos ou mais.
  function consumoReal(dias) {
    var ab = dias.filter(function (d) { return numero(d.litros) > 0 && numero(d.km2) > 0; }).sort(porData);
    if (ab.length < 3) return null;
    var km = numero(ab[ab.length - 1].km2) - numero(ab[0].km2);
    var litros = ab.slice(1).reduce(function (t, d) { return t + numero(d.litros); }, 0);
    var c = km / litros;
    return c >= 3 && c <= 60 ? c : null;
  }

  function consumo(carro, dias) { return consumoReal(dias) || numero(carro.consumo); }

  // Preço do litro no dia: o do último abastecimento até aquela data, ou o do cadastro.
  function precoLitro(carro, dias, data) {
    var ab = dias.filter(function (d) {
      return d.data <= data && numero(d.litros) > 0 && numero(d.pago) > 0;
    }).sort(porData);
    if (!ab.length) return numero(carro.precoLitro);
    var u = ab[ab.length - 1];
    return numero(u.pago) / numero(u.litros);
  }

  // Cada despesa guarda o valor e se ele é por mês ou por ano.
  function anual(custo) { return custo ? numero(custo.valor) * (custo.per === 'mes' ? 12 : 1) : 0; }
  function custoAno(carro, nome) { return anual(carro.custos && carro.custos[nome]); }

  // Oficina: cada dia trabalhado paga uma parte da manutenção, que forma uma reserva. O gasto lançado sai dessa reserva, para um jogo
  // de pneus não transformar um dia bom em prejuízo. Sem reserva, o gasto pesa no dia.
  function gastosDoDia(carro, d) {
    var reserva = custoAno(carro, 'manutencao') > 0;
    return (d.gastos || []).filter(function (g) { return numero(g.valor) > 0 && !(reserva && g.tipo === 'Manutenção'); });
  }
  function oficina(carro, dias) {
    return dias.reduce(function (r, d) {
      if (trabalhou(d)) r.reservado += custoAno(carro, 'manutencao') / 12 / divisorFixos(carro, dias, d.data);
      (d.gastos || []).forEach(function (g) { if (g.tipo === 'Manutenção') r.gasto += numero(g.valor); });
      return r;
    }, { reservado: 0, gasto: 0 });
  }

  // Despesas do carro. 'valor' é por mês; 'base' guarda o que o motorista digitou, para a tela explicar a conta.
  function fixos(carro) {
    var custos = carro.custos || {};
    var lista = [['Manutenção', custos.manutencao], ['Perda de valor do carro', custos.perda], ['Seguro', custos.seguro],
      ['IPVA e licenciamento', custos.ipva], ['Parcela ou aluguel', custos.parcela]];
    (carro.extras || []).forEach(function (e) { lista.push([e.nome || 'Outro custo', e]); });
    return lista.map(function (x) {
      return { nome: x[0], valor: anual(x[1]) / 12, base: x[1] && { valor: numero(x[1].valor), per: x[1].per } };
    }).filter(function (f) { return f.valor > 0; });
  }

  // Cada dia trabalhado paga uma parte das despesas do mês: valor por mês ÷ dias de trabalho. Quem roda mais dias que o
  // previsto divide pelo número real, para o mês nunca cobrar mais que o custo cheio.
  function divisorFixos(carro, dias, data) {
    var mes = data.slice(0, 7);
    var n = dias.filter(function (d) { return d.data.slice(0, 7) === mes && trabalhou(d); }).length;
    return Math.max(numero(carro.diasMes) || 22, n, 1);
  }

  function dia(carro, dias, d) {
    var km = kmDoDia(d), horas = numero(d.horas), entrou = entrouNoDia(d), c = consumo(carro, dias);
    var litro = precoLitro(carro, dias, d.data);
    var itens = [
      { nome: 'Passe da Uber e da 99', valor: numero(d.passeUber) + numero(d.passe99) },
      { nome: 'Combustível', valor: c > 0 ? km / c * litro : 0, uso: { km: km, consumo: c, litro: litro } }
    ];
    gastosDoDia(carro, d).forEach(function (g) {
      var j = itens.filter(function (i) { return i.nome === g.tipo; })[0];
      if (j) j.valor += numero(g.valor); else itens.push({ nome: g.tipo, valor: numero(g.valor) });
    });
    if (trabalhou(d)) {
      var div = divisorFixos(carro, dias, d.data);
      fixos(carro).forEach(function (f) { itens.push({ nome: f.nome, valor: f.valor / div, base: f.base, porMes: f.valor, div: div }); });
    }
    itens = itens.filter(function (i) { return i.valor > 0; });
    var custo = itens.reduce(function (t, i) { return t + i.valor; }, 0);
    return medias({ data: d.data, km: km, horas: horas, entrou: entrou, itens: itens, custo: custo, lucro: entrou - custo, trabalhados: trabalhou(d) ? 1 : 0 });
  }

  function medias(r) {
    r.porDia = r.trabalhados > 0 ? r.lucro / r.trabalhados : null;
    r.porHora = r.horas > 0 ? r.lucro / r.horas : null;
    r.porKm = r.km > 0 ? r.lucro / r.km : null;
    r.custoKm = r.km > 0 ? r.custo / r.km : null;
    return r;
  }

  function semana(data) { return Math.min(4, Math.floor((Number(data.slice(8, 10)) - 1) / 7)); }

  function mes(carro, dias, aaaamm) {
    var r = { km: 0, horas: 0, entrou: 0, custo: 0, lucro: 0, itens: [], semanas: [], dias: [], trabalhados: 0 };
    var ultimo = new Date(Number(aaaamm.slice(0, 4)), Number(aaaamm.slice(5, 7)), 0).getDate();
    for (var i = 0; i * 7 < ultimo; i++) {
      r.semanas.push({ de: i * 7 + 1, ate: Math.min(ultimo, i * 7 + 7), lucro: 0, dias: 0 });
    }
    dias.filter(function (d) { return d.data.slice(0, 7) === aaaamm; }).sort(porData).forEach(function (d) {
      var x = dia(carro, dias, d);
      ['km', 'horas', 'entrou', 'custo', 'lucro'].forEach(function (k) { r[k] += x[k]; });
      x.itens.forEach(function (it) {
        var j = r.itens.filter(function (o) { return o.nome === it.nome; })[0];
        if (j) j.valor += it.valor; else r.itens.push({ nome: it.nome, valor: it.valor, porMes: it.porMes, div: it.div });
      });
      var s = r.semanas[semana(d.data)];
      s.lucro += x.lucro; s.dias++;
      r.dias.push(x); r.trabalhados += x.trabalhados;
    });
    r.itens.sort(function (a, b) { return b.valor - a.valor; });
    return medias(r);
  }

  // 'sem-dados', 'prejuizo', 'abaixo' ou 'compensou'. No mês, vale a média por dia trabalhado.
  function veredito(r, meta) {
    if (r.dias && !r.dias.length) return 'sem-dados';
    if (r.lucro <= 0) return 'prejuizo';
    return faixa(r.porDia, meta) === 'abaixo' ? 'abaixo' : 'compensou';
  }

  // Posição do lucro por dia na meta, em reais inteiros para bater com o valor mostrado na tela. O máximo é opcional.
  function faixa(porDia, min, max) {
    var c = function (v) { return Math.round(numero(v)); }, v = Math.round(porDia);
    return v < c(min) ? 'abaixo' : c(max) > 0 && v > c(max) ? 'acima' : 'dentro';
  }

  function faltando(carro) {
    var f = [];
    if (!custoAno(carro, 'manutencao')) f.push('manutenção');
    if (custoAno(carro, 'parcela')) return f; // Alugado: seguro, IPVA e perda ficam com a locadora.
    if (!custoAno(carro, 'perda')) f.push('perda de valor');
    if (!custoAno(carro, 'seguro')) f.push('seguro');
    if (!custoAno(carro, 'ipva')) f.push('IPVA');
    return f;
  }

  // Pontos de partida para quem ainda não sabe os valores. Faixas publicadas em 2026: manutenção com pneus de
  // R$ 320 a R$ 750 por mês, seguro para aplicativo de R$ 220 a R$ 500 por mês, IPVA de 1,5% a 4% da FIPE.
  function estimativas(tipo, preco) {
    if (tipo !== 'cars') return { uso: {}, custos: {} };
    return { uso: { consumo: '10' }, custos: {
      manutencao: { valor: '500', per: 'mes' }, seguro: { valor: '300', per: 'mes' },
      ipva: preco > 0 ? { valor: String(Math.round(preco * 0.03)), per: 'ano' } : null } };
  }
  function estimados(carro, dias) {
    var nomes = { manutencao: 'manutenção', seguro: 'seguro', ipva: 'IPVA' }, f = [];
    if (carro.est && carro.est.consumo && !consumoReal(dias)) f.push('consumo');
    Object.keys(nomes).forEach(function (k) { var c = carro.custos && carro.custos[k]; if (c && c.est && numero(c.valor) > 0) f.push(nomes[k]); });
    return f;
  }

  return { numero: numero, kmDoDia: kmDoDia, consumoReal: consumoReal, consumo: consumo, precoLitro: precoLitro,
    anual: anual, faixa: faixa, custoAno: custoAno, oficina: oficina, estimativas: estimativas, estimados: estimados, dia: dia, mes: mes, veredito: veredito, faltando: faltando };
})();
if (typeof module !== 'undefined') module.exports = Conta;
