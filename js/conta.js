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

  function porKm(valorAno, carro) {
    var kmAno = numero(carro.kmMes) * 12;
    return kmAno > 0 ? numero(valorAno) / kmAno : 0;
  }

  // Custos fixos, por mês.
  function fixos(carro) {
    var lista = [
      { nome: 'Seguro', valor: numero(carro.seguroAno) / 12 },
      { nome: 'IPVA e licenciamento', valor: numero(carro.ipvaAno) / 12 },
      { nome: 'Parcela ou aluguel', valor: numero(carro.parcelaMes) }
    ];
    (carro.extras || []).forEach(function (e) {
      lista.push({ nome: e.nome || 'Outro custo', valor: numero(e.valor) });
    });
    return lista.filter(function (f) { return f.valor > 0; });
  }

  // Cada dia trabalhado paga uma parte dos custos fixos do mês. Quem roda mais dias que o
  // previsto divide pelo número real, para o mês nunca cobrar mais que o custo cheio.
  function divisorFixos(carro, dias, data) {
    var mes = data.slice(0, 7);
    var n = dias.filter(function (d) { return d.data.slice(0, 7) === mes && trabalhou(d); }).length;
    return Math.max(numero(carro.diasMes) || 22, n, 1);
  }

  function dia(carro, dias, d) {
    var km = kmDoDia(d), horas = numero(d.horas), entrou = entrouNoDia(d), c = consumo(carro, dias);
    var itens = [
      { nome: 'Passe da Uber e da 99', valor: numero(d.passeUber) + numero(d.passe99) },
      { nome: 'Combustível', valor: c > 0 ? km / c * precoLitro(carro, dias, d.data) : 0 },
      { nome: 'Manutenção', valor: km * porKm(carro.manutencaoAno, carro) },
      { nome: 'Perda de valor do carro', valor: km * porKm(carro.perdaAno, carro) }
    ];
    if (trabalhou(d)) {
      var div = divisorFixos(carro, dias, d.data);
      fixos(carro).forEach(function (f) { itens.push({ nome: f.nome, valor: f.valor / div }); });
    }
    itens = itens.filter(function (i) { return i.valor > 0; });
    var custo = itens.reduce(function (t, i) { return t + i.valor; }, 0);
    return { data: d.data, km: km, horas: horas, entrou: entrou, itens: itens, custo: custo, lucro: entrou - custo };
  }

  function semana(data) { return Math.min(4, Math.floor((Number(data.slice(8, 10)) - 1) / 7)); }

  function mes(carro, dias, aaaamm) {
    var r = { km: 0, horas: 0, entrou: 0, custo: 0, lucro: 0, itens: [], semanas: [], dias: [] };
    var ultimo = new Date(Number(aaaamm.slice(0, 4)), Number(aaaamm.slice(5, 7)), 0).getDate();
    for (var i = 0; i * 7 < ultimo; i++) {
      r.semanas.push({ de: i * 7 + 1, ate: Math.min(ultimo, i * 7 + 7), lucro: 0, dias: 0 });
    }
    dias.filter(function (d) { return d.data.slice(0, 7) === aaaamm; }).sort(porData).forEach(function (d) {
      var x = dia(carro, dias, d);
      ['km', 'horas', 'entrou', 'custo', 'lucro'].forEach(function (k) { r[k] += x[k]; });
      x.itens.forEach(function (it) {
        var j = r.itens.filter(function (o) { return o.nome === it.nome; })[0];
        if (j) j.valor += it.valor; else r.itens.push({ nome: it.nome, valor: it.valor });
      });
      var s = r.semanas[semana(d.data)];
      s.lucro += x.lucro; s.dias++;
      r.dias.push(x);
    });
    r.itens.sort(function (a, b) { return b.valor - a.valor; });
    r.porHora = r.horas > 0 ? r.lucro / r.horas : null;
    r.porKm = r.km > 0 ? r.lucro / r.km : null;
    r.custoKm = r.km > 0 ? r.custo / r.km : null;
    return r;
  }

  // 'sem-dados', 'prejuizo', 'abaixo' (lucro menor que a meta), 'sem-horas' ou 'compensou'.
  function veredito(r, meta) {
    if (!r.dias.length) return 'sem-dados';
    if (r.lucro <= 0) return 'prejuizo';
    if (r.porHora === null) return 'sem-horas';
    return r.porHora >= numero(meta) ? 'compensou' : 'abaixo';
  }

  function faltando(carro) {
    var f = [];
    if (!numero(carro.manutencaoAno)) f.push('manutenção');
    if (!numero(carro.perdaAno)) f.push('perda de valor');
    if (!numero(carro.seguroAno)) f.push('seguro');
    if (!numero(carro.ipvaAno)) f.push('IPVA');
    return f;
  }

  return { numero: numero, kmDoDia: kmDoDia, consumoReal: consumoReal, consumo: consumo, precoLitro: precoLitro,
    porKm: porKm, dia: dia, mes: mes, veredito: veredito, faltando: faltando };
})();
if (typeof module !== 'undefined') module.exports = Conta;
