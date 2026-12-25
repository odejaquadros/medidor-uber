// Consulta de preços da FIPE em uma API pública não oficial, sem chave (500 consultas por dia).
var Fipe = (function () {
  'use strict';
  var BASE = 'https://fipe.parallelum.com.br/api/v2/';

  function pedir(caminho) {
    var controle = new AbortController();
    var relogio = setTimeout(function () { controle.abort(); }, 12000);
    return fetch(BASE + caminho, { signal: controle.signal, referrerPolicy: 'no-referrer' }).then(function (r) {
      if (!r.ok) throw new Error('FIPE ' + r.status);
      return r.json();
    }).finally(function () { clearTimeout(relogio); });
  }
  function preco(r) { return Conta.numero(r.price); }

  function marcas(tipo) { return pedir(tipo + '/brands'); }
  function modelos(tipo, marca) { return pedir(tipo + '/brands/' + encodeURIComponent(marca) + '/models'); }
  function anos(tipo, marca, modelo) {
    return pedir(tipo + '/brands/' + encodeURIComponent(marca) + '/models/' + encodeURIComponent(modelo) + '/years');
  }

  // Preço de hoje e estimativa de perda em um ano, comparando com o mesmo modelo um ano mais velho.
  // No ano mais antigo da lista, usa a diferença para o ano seguinte.
  function valor(tipo, marca, modelo, ano, lista) {
    var base = tipo + '/brands/' + encodeURIComponent(marca) + '/models/' + encodeURIComponent(modelo) + '/years/';
    var viz = vizinho(ano, lista);
    return Promise.all([pedir(base + encodeURIComponent(ano)), viz ? pedir(base + encodeURIComponent(viz.code)) : null]).then(function (r) {
      var atual = preco(r[0]), outro = r[1] ? preco(r[1]) : 0;
      if (!atual) throw new Error('FIPE sem preço');
      var perda = !outro ? 0 : viz.maisVelho ? atual - outro : outro - atual;
      return { marca: r[0].brand, modelo: r[0].model, ano: r[0].modelYear, preco: atual, mes: r[0].referenceMonth,
        perdaAno: perda > 0 ? Math.round(perda) : 0, comparado: r[1] && perda > 0 ? { ano: r[1].modelYear, preco: outro } : null };
    });
  }

  function vizinho(ano, lista) {
    var p = ano.split('-'), a = Number(p[0]);
    function achar(n) { return lista.filter(function (x) { return x.code === n + '-' + p[1]; })[0]; }
    if (a === 32000) { // Zero km: compara com o ano-modelo mais novo que não seja zero km.
      var usados = lista.filter(function (x) { var q = x.code.split('-'); return q[1] === p[1] && Number(q[0]) < 32000; })
        .sort(function (x, y) { return parseInt(y.code, 10) - parseInt(x.code, 10); });
      return usados[0] ? { code: usados[0].code, maisVelho: true } : null;
    }
    if (achar(a - 1)) return { code: achar(a - 1).code, maisVelho: true };
    if (achar(a + 1)) return { code: achar(a + 1).code, maisVelho: false };
    return null;
  }
  return { marcas: marcas, modelos: modelos, anos: anos, valor: valor, vizinho: vizinho };
})();
if (typeof module !== 'undefined') module.exports = Fipe;
