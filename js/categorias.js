// Confere as regras de ano e de modelo do Comfort e do Black. Nunca afirma que um carro é aceito.
var Categorias = (function () {
  'use strict';
  var R = typeof REGRAS_UBER !== 'undefined' ? REGRAS_UBER : require('./categorias-dados.js');
  var MARCAS = ['Citroën', 'Renault', 'Chery', 'Chevrolet', 'Hyundai', 'Toyota', 'Audi', 'Volkswagen', 'Fiat', 'Peugeot', 'JAC', 'Kia'];
  // Nome curto na regra de ano do Black e nome completo nas listas de modelos.
  var COMPLETO = { City: 'Honda City', Dolphin: 'BYD Dolphin', Virtus: 'Volkswagen Virtus', 'Peugeot 2008': 'Peugeot 2008' };

  function ordenar(l) { return l.sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); }); }
  function cidades() { return ordenar(Object.keys(R.comfort.ano_minimo).slice()); }
  function modelos() {
    var m = Object.keys(R.black.retirados).concat(Object.keys(R.comfort.retirados), ['Toyota Etios Sedan', 'Chevrolet Cobalt']);
    Object.keys(COMPLETO).forEach(function (k) { m.push(COMPLETO[k]); });
    return ordenar(m.filter(function (x, i) { return m.indexOf(x) === i; }));
  }

  function palavras(t) {
    return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  }
  // Sugere o modelo da regra a partir do nome da FIPE. O motorista pode trocar.
  function sugerir(nomeFipe) {
    var p = palavras(nomeFipe), melhor = '', tam = 0;
    modelos().forEach(function (m) {
      var q = palavras(m);
      if (MARCAS.concat(['Honda', 'BYD']).some(function (x) { return palavras(x)[0] === q[0]; })) q = q.slice(1);
      if (m === 'Toyota Yaris Hatch') { q = ['yaris']; if (p.indexOf('sedan') >= 0) return; }
      if (q.length > tam && q.every(function (w) { return p.indexOf(w) >= 0; })) { melhor = m; tam = q.length; }
    });
    return melhor;
  }

  function br(d) { return d.split('-').reverse().join('/'); }

  function avaliar(o, hoje) {
    var c = R.comfort.ano_minimo[o.cidade];
    var minC = c ? (/Etios|Cobalt/.test(o.modelo) ? c.etios_sedan_e_cobalt : c.demais_modelos) : null;
    var curto = Object.keys(COMPLETO).filter(function (k) { return COMPLETO[k] === o.modelo; })[0];
    var minB = R.black.ano_minimo_demais_modelos[o.cidade] || null;
    if (minB && curto) minB = R.black.ano_minimo_por_modelo[curto];
    var notaC = R.comfort.avaliacao_minima.excecoes[o.cidade] || R.comfort.avaliacao_minima.padrao;
    return [
      uma('Comfort', o, minC, R.comfort.retirados[o.modelo], notaC, hoje),
      uma('Black', o, minB, R.black.retirados[o.modelo], R.black.avaliacao_minima, hoje)
    ];
  }

  function uma(nome, o, min, sai, nota, hoje) {
    var r = { nome: nome, nota: nota, alerta: false }, ano = Number(o.fabricacao), vig = br(R.vigencia);
    if (!min) {
      r.status = 'Sem regra para a cidade';
      r.texto = 'A publicação da Uber que usamos não traz o ano mínimo do ' + nome + ' nesta cidade.';
      r.semNota = true;
      return r;
    }
    if (sai && (sai <= R.vigencia || !ano || ano >= min)) {
      r.alerta = true;
      r.status = (hoje >= sai ? 'Saiu em ' : 'Sai em ') + br(sai);
      r.texto = 'A Uber retira o ' + o.modelo + ' desta categoria.';
    } else if (!ano) {
      r.status = 'Falta o ano';
      r.texto = 'O mínimo aqui é ' + min + '. Escolha o ano de fabricação para conferir.';
    } else if (ano < min) {
      r.alerta = true;
      r.status = 'Ano abaixo do mínimo';
      r.texto = 'A partir de ' + vig + ', a regra é fabricação em ' + min + ' ou depois.';
    } else if (nome === 'Black' && o.modelo === 'BYD Dolphin') {
      r.alerta = true;
      r.status = 'Fica até ' + br(R.black.dolphin.permanece_ate);
      r.texto = 'Só para carros cadastrados até ' + br(R.black.dolphin.cadastro_ate) + '.';
    } else {
      r.status = 'Confirme na Uber';
      r.texto = 'O ano atende ao mínimo, que é ' + min + '. Falta confirmar se o modelo é aceito.';
    }
    return r;
  }

  return { cidades: cidades, modelos: modelos, sugerir: sugerir, avaliar: avaliar, fonte: R.fonte, consultado: br(R.consultado_em), vigencia: br(R.vigencia) };
})();
if (typeof module !== 'undefined') module.exports = Categorias;
