(function () {
  'use strict';
  // Para tirar a tela de categorias do app, troque para false.
  var MOSTRAR_CATEGORIAS = true;
  var PREVIA = !!window.PREVIA; // Prévia sem internet: não consulta a FIPE, não instala e não baixa arquivos.
  var CHAVE = 'medidor-lucro-v1', RASCUNHO = 'medidor-lucro-rascunho';
  var CORES = ['#338ced', '#e76624', '#00a888', '#eb6263', '#9887ef', '#0aac23', '#e24d8b', '#7d8796'];
  var TIPOS_GASTO = ['Lavagem', 'Alimentação', 'Pedágio sem reembolso', 'Estacionamento', 'Manutenção', 'Multa', 'Outro gasto'];
  var DESPESAS = { manutencao: 'mes', seguro: 'mes', ipva: 'ano', perda: 'ano', parcela: 'mes' };
  var CAMPOS_DIA = ['uber', 'outros', 'passeUber', 'passe99', 'km1', 'km2', 'horas', 'litros', 'pago'];
  var tela = document.getElementById('tela'), aviso = document.getElementById('aviso');
  var n = Conta.numero, dados = ler(), dataAberta = null, mesAberto = null, diaVisto = null, modo = null, irParaMeta = false, picker = {}, convite = null;

  // ---------- Dados ----------
  function vazio() { return { versao: 1, carro: null, dias: [], ultimaCopia: null, exemplo: false }; }
  function texto(v, max) { return typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, max || 80) : ''; }
  function limpar(d) { // Aceita só o formato esperado, também para arquivos importados.
    if (!d || typeof d !== 'object' || d.versao !== 1 || !Array.isArray(d.dias)) return null;
    var r = vazio(), vistos = {};
    if (d.carro && typeof d.carro === 'object') {
      r.carro = {};
      ['tipo', 'marca', 'modelo', 'ano', 'preco', 'mes', 'anoComparado', 'precoComparado', 'fabricacao', 'cidade', 'modeloRegra', 'consumo', 'precoLitro',
        'diasMes', 'metaDia', 'metaDiaMax'].forEach(function (k) { r.carro[k] = texto(d.carro[k], 120); });
      // Até 26/12/2026 a meta era por hora. Vira meta por dia supondo 8 horas de trabalho.
      if (d.carro.metaDia === undefined && n(d.carro.meta) > 0) {
        r.carro.metaDia = String(Math.round(n(d.carro.meta) * 8));
        r.carro.metaDiaMax = String(Math.round(n(d.carro.meta) * 12));
      }
      r.carro.est = { consumo: !!(d.carro.est && d.carro.est.consumo === true) };
      r.carro.custos = {};
      Object.keys(DESPESAS).forEach(function (k) {
        var c = d.carro.custos && d.carro.custos[k];
        // Cópias da primeira versão guardavam manutencaoAno, seguroAno, ipvaAno, perdaAno e parcelaMes.
        if (!c) c = { valor: d.carro[k + (k === 'parcela' ? 'Mes' : 'Ano')], per: k === 'parcela' ? 'mes' : 'ano' };
        r.carro.custos[k] = { valor: texto(c.valor, 20), per: c.per === 'mes' || c.per === 'ano' ? c.per : DESPESAS[k], est: c.est === true };
      });
      r.carro.extras = (Array.isArray(d.carro.extras) ? d.carro.extras : []).slice(0, 30).map(function (e) {
        return { nome: texto(e && e.nome, 40), valor: texto(e && e.valor, 20), per: e && e.per === 'ano' ? 'ano' : 'mes' };
      });
    }
    d.dias.forEach(function (x) {
      if (!x || !dataValida(x.data) || vistos[x.data]) return;
      vistos[x.data] = 1;
      var y = { data: x.data };
      CAMPOS_DIA.forEach(function (k) { y[k] = texto(x[k], 20); });
      y.gastos = limparGastos(x.gastos);
      r.dias.push(y);
    });
    r.ultimaCopia = dataValida(d.ultimaCopia) ? d.ultimaCopia : null;
    r.exemplo = d.exemplo === true;
    return r;
  }
  function limparGastos(l) {
    return (Array.isArray(l) ? l : []).slice(0, 20).map(function (g) {
      return { tipo: g && TIPOS_GASTO.indexOf(g.tipo) >= 0 ? g.tipo : 'Outro gasto', valor: texto(g && g.valor, 20) };
    }).filter(function (g) { return g.valor; });
  }
  function dataValida(t) {
    if (typeof t !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
    var d = new Date(t + 'T12:00:00');
    return !isNaN(d) && iso(d) === t;
  }
  function ler() {
    try { return limpar(JSON.parse(localStorage.getItem(CHAVE))) || vazio(); } catch (e) { return vazio(); }
  }
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(dados)); return true; } catch (e) {
      avisar('Não foi possível guardar os dados neste aparelho. Libere espaço ou saia do modo anônimo.'); return false;
    }
  }
  function lerRascunho() { try { return JSON.parse(localStorage.getItem(RASCUNHO)); } catch (e) { return null; } }
  function guardarRascunho(r) { try { r ? localStorage.setItem(RASCUNHO, JSON.stringify(r)) : localStorage.removeItem(RASCUNHO); } catch (e) { /* o rascunho é só conforto */ } }

  // ---------- Textos ----------
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function br(v, casas) {
    casas = casas == null ? 0 : casas;
    var f = Math.pow(10, casas); v = Math.round(v * f) / f;
    return (v < 0 ? '-' : '') + 'R$\u00a0' + Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }
  function num(v, casas) { return v.toLocaleString('pt-BR', { maximumFractionDigits: casas || 0 }); }
  function dois(x) { return String(x).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()); }
  function hoje() { return iso(new Date()); }
  function diaCurto(t) { return new Date(t + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(/ de /g, ' '); }
  function mesLongo(m) { var t = new Date(m + '-01T12:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); }
  function mudarMes(m, q) { return iso(new Date(Number(m.slice(0, 4)), Number(m.slice(5)) - 1 + q, 1, 12)).slice(0, 7); }

  // ---------- Peças ----------
  function campo(id, rotulo, unidade, valor, dica, exemplo) {
    return '<label for="' + id + '">' + rotulo + (dica ? '<small>' + dica + '</small>' : '') + '<span class="caixa"><span>' + unidade + '</span><input id="' + id + '" name="' + id +
      '" inputmode="decimal" autocomplete="off" maxlength="14" value="' + esc(valor) + '"' + (exemplo ? ' placeholder="' + exemplo + '"' : '') + '></span></label>';
  }
  function escolha(id, rotulo, opcoes, valor, primeira) {
    return '<label for="' + id + '">' + rotulo + '<select id="' + id + '" name="' + id + '">' + (primeira ? '<option value="">' + primeira + '</option>' : '') +
      opcoes.map(function (o) { var v = o.code == null ? o : o.code, t = o.name == null ? o : o.name;
        return '<option value="' + esc(v) + '"' + (String(v) === String(valor) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></label>';
  }
  // Despesa com a escolha "por mês" ou "por ano" ao lado do valor.
  function despesa(id, rotulo, dica, c) {
    return '<div class="campo"><label for="' + id + '"><span>' + rotulo + (c.est ? ' <span class="etiqueta">estimativa</span>' : '') + '</span>' + (dica ? '<small>' + dica + '</small>' : '') + '</label><div class="com-periodo"><span class="caixa"><span>R$</span><input id="' + id + '" name="' + id +
      '" inputmode="decimal" autocomplete="off" maxlength="14" value="' + esc(c.valor) + '"></span><select id="' + id + '-per" name="' + id + '-per" aria-label="' + rotulo + ': por mês ou por ano"><option value="mes"' + (c.per === 'mes' ? ' selected' : '') + '>por mês</option><option value="ano"' + (c.per === 'ano' ? ' selected' : '') + '>por ano</option></select></div><p class="nota" data-igual="' + id + '">' + igual(c) + '</p></div>';
  }
  function igual(c) { return n(c.valor) > 0 ? 'Dá ' + (c.per === 'ano' ? br(n(c.valor) / 12) + ' por mês.' : br(n(c.valor) * 12) + ' por ano.') : ''; }
  function linha(nome, sub, valor) { return '<li><div>' + '<div><strong>' + nome + '</strong></div>' + (sub ? '<div class="nota">' + sub + '</div>' : '') + '</div><b>' + valor + '</b></li>'; }
  function topo(titulo, extra) { return '<header><div>' + '<h1>' + titulo + '</h1>' + (extra || '') + '</div></header>'; }
  // Traseira de um cupê, desenho próprio do app.
  var CARRO = '<svg class="carro" viewBox="0 0 400 200" aria-hidden="true"><defs><radialGradient id="neon"><stop offset="0" stop-color="#ffe100" stop-opacity=".75"/><stop offset="1" stop-color="#ffe100" stop-opacity="0"/></radialGradient><radialGradient id="freio"><stop offset="0" stop-color="#ff2a1f" stop-opacity=".7"/><stop offset="1" stop-color="#ff2a1f" stop-opacity="0"/></radialGradient><linearGradient id="lata" x2="0" y2="1"><stop offset="0" stop-color="#4a5564"/><stop offset=".35" stop-color="#272e38"/><stop offset="1" stop-color="#12161b"/></linearGradient></defs>' +
    '<ellipse cx="200" cy="180" rx="195" ry="20" fill="url(#neon)"/>' +
    '<path d="M54 140h52v40q0 6-6 6H64q-8 0-9-8zM346 140h-52v40q0 6 6 6h36q8 0 9-8z" fill="#050608"/>' +
    '<path d="M132 34Q200 24 268 34L304 84H96Z" fill="#1c222a" stroke="#5b6675" stroke-width="2"/><path d="M140 41Q200 32 260 41L286 78H114Z" fill="#0a0d11"/><path d="M150 42L132 76H156L172 39Z" fill="#fff" opacity=".09"/>' +
    '<path d="M60 92Q72 80 100 79H300Q328 80 340 92L358 116Q364 142 352 164Q348 170 338 170H62Q52 170 48 164Q36 142 42 116Z" fill="url(#lata)" stroke="#5b6675" stroke-width="2"/>' +
    '<path d="M70 62H330L338 70H62ZM104 70H116L112 82H98ZM296 70H284L288 82H302Z" fill="#39424e"/><path d="M62 70V56L70 58V70ZM338 70V56L330 58V70Z" fill="#4a5564"/>' +
    '<ellipse cx="98" cy="112" rx="66" ry="28" fill="url(#freio)"/><ellipse cx="302" cy="112" rx="66" ry="28" fill="url(#freio)"/>' +
    '<path d="M54 104L142 109L136 121L58 120ZM346 104L258 109L264 121L342 120Z" fill="#ff3b30"/><path d="M62 109L130 112L128 116L64 115ZM338 109L270 112L272 116L336 115Z" fill="#ffd0c9"/>' +
    '<path d="M104 152H296L284 170H116Z" fill="#07090b"/><g fill="#0b0d10" stroke="#9aa5b4" stroke-width="3"><circle cx="86" cy="160" r="8"/><circle cx="314" cy="160" r="8"/></g></svg>';
  function avisar(t, botao, acao) {
    aviso.textContent = '';
    var s = document.createElement('span'); s.textContent = t; aviso.appendChild(s);
    clearTimeout(avisar.t);
    if (botao) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = botao;
      b.onclick = function () { aviso.textContent = ''; acao(); }; aviso.appendChild(b);
    }
    avisar.t = setTimeout(function () { aviso.textContent = ''; }, botao ? 12000 : 5000);
  }
  function perguntar(t, sim, acao) {
    var d = document.getElementById('pergunta');
    document.getElementById('pergunta-texto').textContent = t;
    d.querySelector('[data-r=sim]').textContent = sim;
    d.onclick = function (e) { var r = e.target.dataset.r; if (!r) return; d.close(); if (r === 'sim') acao(); };
    d.showModal();
  }

  // ---------- Carro ----------
  function telaCarro() {
    var c = dados.carro;
    if (!c) {
      tela.innerHTML = topo('Quanto sobra de verdade?', CARRO + '<p>Cadastre o carro, lance seus dias e veja se rodar compensa, já descontando combustível, manutenção, impostos e a perda de valor.</p>') +
        '<main class="estreita"><section><a class="botao forte" href="#carro-escolher">Cadastrar meu carro</a><button type="button" data-acao="exemplo">Ver com dados de exemplo</button>' +
        '<p class="nota">Seus dados ficam só neste aparelho. Ninguém mais recebe o que você digita.</p></section>' + instalar() + copia() + '</main>';
      return;
    }
    var real = Conta.consumoReal(dados.dias), perda = Conta.custoAno(c, 'perda'), ano = function (k) { return Conta.custoAno(c, k); }, est = function (k) { return c.custos[k].est ? 'Estimativa. ' : ''; };
    var extras = c.extras.filter(function (e) { return n(e.valor) > 0; }).map(function (e) { return linha(esc(e.nome || 'Outro custo'), '', br(Conta.anual(e) / 12) + ' por mês'); }).join('');
    var falta = '<span class="nota">Não informado</span>';
    tela.innerHTML = topo('Meu carro', CARRO + '<div class="placa"><div>' + esc(c.modelo) + '</div><div class="num">' + esc(apelido(c)) + '</div></div><a class="botao" href="#carro-escolher">Trocar de carro</a>') +
      '<main class="duas">' + faixaExemplo() +
      '<section><h2>Quanto ele perde de valor</h2><div class="lado"><div>' + (perda ? '<div class="num" style="font-size:38px">' + br(perda) + '</div><p class="nota">por ano, ou ' + br(perda / 12) + ' por mês</p>' : '<p>Ainda não informado.</p>') +
      '</div><a class="botao" href="#carro-custos">Ajustar</a></div>' +
      (c.preco ? '<p class="nota">Preço FIPE de ' + esc(c.mes) + ': ' + br(n(c.preco)) + '.' + (c.precoComparado ? ' O mesmo carro, ano ' + esc(c.anoComparado) + ': ' + br(n(c.precoComparado)) + '.' : '') + ' Carro muito rodado costuma perder mais.</p>' : '') + '</section>' +
      '<section><h2>Uso e custos</h2><ul class="linhas">' +
      linha('Consumo médio', real ? 'Calculado pelos abastecimentos' : c.est.consumo ? 'Estimativa' : 'O que você informou', num(Conta.consumo(c, dados.dias), 1) + ' km/l') +
      linha('Dias de trabalho por mês', 'Usados para dividir as despesas', num(n(c.diasMes) || 22) + ' dias') +
      linha('Manutenção', est('manutencao') + (ano('manutencao') ? br(ano('manutencao')) + ' por ano' : ''), ano('manutencao') ? br(ano('manutencao') / 12) + ' por mês' : falta) +
      linha('Seguro', est('seguro') + (ano('seguro') ? br(ano('seguro')) + ' por ano' : ''), ano('seguro') ? br(ano('seguro') / 12) + ' por mês' : falta) +
      linha('IPVA e licenciamento', est('ipva') + (ano('ipva') ? br(ano('ipva')) + ' por ano' : ''), ano('ipva') ? br(ano('ipva') / 12) + ' por mês' : falta) +
      linha('Parcela ou aluguel', '', ano('parcela') ? br(ano('parcela') / 12) + ' por mês' : 'R$ 0') + extras + '</ul><a class="botao" href="#carro-custos">Editar uso e custos</a>' + reserva() + '</section>' +
      (MOSTRAR_CATEGORIAS && c.tipo !== 'motorcycles' ? '<section><h2>Categorias da Uber</h2><p>Veja se o carro deixa de atender às regras do Comfort ou do Black.</p><a class="botao" href="#categorias">Ver categorias</a></section>' : '') +
      instalar() + copia() + '</main>';
  }
  function reserva() {
    var o = Conta.oficina(dados.carro, dados.dias);
    return o.gasto > 0 && o.reservado > 0 ? '<p class="cartao">Oficina: você já reservou ' + br(o.reservado) + ' nos dias rodados e gastou ' + br(o.gasto) + '.' + (o.gasto > o.reservado ? ' Se isso continuar, aumente o valor da manutenção.' : '') + '</p>' : '';
  }
  function apelido(c) { return (c.modelo.split(' ')[0] || 'Carro').slice(0, 12).toUpperCase() + (c.ano ? ' ' + c.ano : ''); }
  function faixaExemplo() {
    return dados.exemplo ? '<div class="cartao alerta inteira"><strong>Você está vendo dados de exemplo.</strong><button type="button" data-acao="limpar-exemplo">Apagar o exemplo e começar</button></div>' : '';
  }
  function instalar() {
    if (PREVIA || matchMedia('(display-mode: standalone)').matches || navigator.standalone) return '';
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return '<section><h2>Instalar no aparelho</h2>' + (convite ? '<button type="button" data-acao="instalar">Instalar o app</button>' :
      '<p>' + (ios ? 'No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".' : 'Abra o menu do navegador e escolha "Instalar app" ou "Adicionar à tela inicial".') + '</p>') +
      (ios ? '<p class="nota">Instale antes de lançar os dias: no iPhone, o app instalado não enxerga o que foi digitado no Safari.</p>' : '') + '</section>';
  }
  function copia() {
    if (PREVIA) return '';
    return '<section><h2>Cópia dos dados</h2><p class="nota">Tudo fica só neste aparelho. Guarde uma cópia para não perder nada ou para passar os dados a outro aparelho.' +
      (dados.ultimaCopia ? ' Última cópia: ' + diaCurto(dados.ultimaCopia) + '.' : '') + '</p><div class="par">' +
      '<button type="button" data-acao="exportar"' + (dados.carro ? '' : ' disabled') + '>Exportar cópia</button><button type="button" data-acao="importar">Importar cópia</button></div><input type="file" id="arquivo" accept=".json,application/json" hidden></section>';
  }

  // ---------- Escolher carro ----------
  function telaEscolher() {
    picker = { tipo: 'cars', marcas: [], modelos: [], anos: [], filtro: '' };
    if (PREVIA) { picker.manual = true; }
    desenharPicker();
    if (!PREVIA) buscar('marcas', Fipe.marcas(picker.tipo));
  }
  function buscar(chave, promessa) {
    var p = picker; p.ocupado = true; p.erro = '';
    desenharPicker();
    promessa.then(function (r) { if (p !== picker) return; p[chave] = r; p.ocupado = false; desenharPicker(); }).catch(function () {
      if (p !== picker) return;
      p.ocupado = false; p.erro = 'A consulta à FIPE falhou. Confira a internet ou digite os valores.'; desenharPicker();
    });
  }
  function desenharPicker() {
    if (location.hash !== '#carro-escolher') return;
    var p = picker, f = p.filtro.toLowerCase(), foco = document.activeElement && document.activeElement.id;
    var lista = p.modelos.filter(function (m) { return !f || m.name.toLowerCase().indexOf(f) >= 0; });
    var corpo = p.manual ?
      '<form data-form="manual"><p class="nota">' + (PREVIA ? 'Nesta prévia a FIPE não é consultada. ' : '') + 'Digite os valores que você conhece.</p>' +
      '<label for="m-modelo">Modelo<input id="m-modelo" maxlength="60" placeholder="ex.: Onix 1.0" required></label><div class="par">' + campo('m-ano', 'Ano do modelo', '', '', '', '2023') + campo('m-preco', 'Quanto vale hoje', 'R$', '') + '</div>' +
      campo('m-perda', 'Quanto perde por ano', 'R$', '', 'Compare o preço FIPE dele com o do mesmo carro um ano mais velho.') + '<p class="erro" role="alert"></p><button class="forte">Usar este carro</button>' + (PREVIA ? '' : '<button type="button" data-acao="fipe">Consultar a FIPE</button>') + '</form>' :
      '<section>' + escolha('p-tipo', 'Tipo', [{ code: 'cars', name: 'Carro' }, { code: 'motorcycles', name: 'Moto' }], p.tipo) + escolha('p-marca', 'Marca', p.marcas, p.marca, 'Escolha a marca') +
      (p.modelos.length ? '<label for="p-filtro">Procurar modelo<input id="p-filtro" maxlength="30" autocomplete="off" placeholder="ex.: onix 1.0" value="' + esc(p.filtro) + '"></label>' + escolha('p-modelo', 'Modelo', lista, p.modelo, lista.length ? 'Escolha entre ' + lista.length : 'Nenhum com esse nome') : '') +
      (p.anos.length ? escolha('p-ano', 'Ano do modelo', p.anos.map(function (a) { return { code: a.code, name: a.name.replace(/^32000/, 'Zero km') }; }), p.ano, 'Escolha o ano') : '') +
      (p.ocupado ? '<p role="status">Consultando a FIPE…</p>' : '') + (p.erro ? '<p class="erro" role="alert">' + p.erro + '</p>' : '') +
      (p.valor ? '<div class="cartao"><div>' + esc(p.valor.modelo) + '</div><div class="num">' + br(p.valor.preco) + '</div><p>' + (p.valor.perdaAno ? 'Perde cerca de ' + br(p.valor.perdaAno) + ' por ano, comparando com o ano ' + esc(p.valor.comparado.ano) + '.' : 'Não deu para estimar a perda por ano. Você poderá digitar.') + '</p></div><button type="button" class="forte" data-acao="usar">Usar este carro</button>' : '') +
      '<button type="button" data-acao="manual">Digitar sem a FIPE</button></section>';
    tela.innerHTML = topo(dados.carro ? 'Trocar de carro' : 'Qual é o carro?') + '<main class="estreita">' + corpo +
      (dados.dias.length ? '<p class="nota">Os dias já lançados ficam guardados e são recalculados com o carro novo.</p>' : '') + '</main>';
    var el = foco && document.getElementById(foco);
    if (el) { el.focus(); if (foco === 'p-filtro') el.setSelectionRange(el.value.length, el.value.length); }
  }
  function mudouPicker(id, v) {
    var p = picker;
    if (id === 'p-tipo') { picker = p = { tipo: v, marcas: [], modelos: [], anos: [], filtro: '' }; buscar('marcas', Fipe.marcas(v)); }
    if (id === 'p-marca') { picker = { tipo: p.tipo, marcas: p.marcas, marca: v, modelos: [], anos: [], filtro: '' }; if (v) buscar('modelos', Fipe.modelos(p.tipo, v)); else desenharPicker(); }
    if (id === 'p-modelo') { picker = Object.assign({}, p, { modelo: v, anos: [], ano: '', valor: null }); if (v) buscar('anos', Fipe.anos(p.tipo, p.marca, v)); else desenharPicker(); }
    if (id === 'p-ano') { picker = Object.assign({}, p, { ano: v, valor: null }); if (v) buscar('valor', Fipe.valor(p.tipo, p.marca, p.modelo, v, p.anos)); else desenharPicker(); }
  }
  function usarCarro(novo) {
    var velho = dados.carro || { extras: [], diasMes: '22', metaDia: '160', metaDiaMax: '240' };
    var e = Conta.estimativas(novo.tipo, n(novo.preco)), custos = Object.assign({}, velho.custos), perda = novo.perda;
    delete novo.perda;
    // Estimativa só onde o motorista ainda não informou nada.
    ['manutencao', 'seguro', 'ipva'].forEach(function (k) {
      var tem = custos[k] && n(custos[k].valor) > 0 && !custos[k].est;
      if (!tem) custos[k] = e.custos[k] ? Object.assign({ est: true }, e.custos[k]) : { valor: '', per: DESPESAS[k] };
    });
    custos.perda = { valor: perda, per: 'ano' };
    novo.custos = custos;
    novo.est = { consumo: !!e.uso.consumo };
    novo.consumo = e.uso.consumo || '';
    var c = limpar({ versao: 1, dias: [], carro: Object.assign({}, velho, { preco: '', mes: '', anoComparado: '', precoComparado: '', fabricacao: '', modeloRegra: '' }, novo) }).carro;
    if (MOSTRAR_CATEGORIAS && c.tipo === 'cars') c.modeloRegra = Categorias.sugerir(c.modelo);
    dados.carro = c;
    if (salvar()) { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); location.hash = '#carro-custos'; }
  }

  // ---------- Custos ----------
  function telaCustos() {
    var c = dados.carro, k = c.custos, marca = function (e) { return e ? ' <span class="etiqueta">estimativa</span>' : ''; };
    var tem = c.est.consumo || Object.keys(k).some(function (x) { return k[x].est; });
    tela.innerHTML = topo('Uso e custos', '<p>' + esc(c.modelo) + '</p>') + '<main class="estreita"><form data-form="custos">' +
      (tem ? '<p class="cartao">Não sabe algum valor? Deixe a estimativa e corrija quando descobrir. Só o preço do litro é obrigatório.</p>' : '') +
      '<h2>Quanto ele roda e gasta</h2>' + campo('precoLitro', 'Preço do litro', 'R$', c.precoLitro, 'Depois, o app usa o preço do último abastecimento que você lançar.') +
      campo('consumo', '<span>Consumo' + marca(c.est.consumo) + '</span>', 'km/l', c.consumo, 'Depois de três abastecimentos lançados, o app calcula sozinho.') +
      campo('diasMes', 'Dias de trabalho por mês', 'dias', c.diasMes, 'O app divide as despesas do carro por esse número. Um valor por ano é dividido antes por 12.') +
      '<h2>Despesas do carro</h2><p class="nota">Digite o valor e escolha ao lado se ele é por mês ou por ano. O app faz a divisão. Carro alugado: deixe zero em seguro, IPVA e perda de valor.</p>' +
      despesa('manutencao', 'Manutenção', 'Pneus, óleo, freios e revisão', k.manutencao) + despesa('seguro', 'Seguro', '', k.seguro) +
      despesa('ipva', 'IPVA e licenciamento', k.ipva.est ? 'Estimado em 3% da FIPE. Vai de 1,5% a 4%, conforme o estado.' : '', k.ipva) + despesa('perda', 'Perda de valor', c.precoComparado ? 'Calculada pela FIPE' : 'Quanto o carro desvaloriza', k.perda) + despesa('parcela', 'Parcela ou aluguel do carro', '', k.parcela) +
      '<div id="extras"></div><button type="button" data-acao="mais-custo">Adicionar outra despesa fixa</button>' +
      '<p class="cartao">Lavagem, pedágio e alimentação não entram aqui. Lance cada gasto no dia em que ele acontecer, e o app vai somando.</p>' +
      '<h2>Sua meta</h2>' + '<p class="nota">Quanto você quer que sobre por dia de trabalho, já sem os custos. Abaixo do mínimo, o velocímetro fica vermelho. Do mínimo para cima, verde.</p><div class="par">' + campo('metaDia', 'Mínimo por dia', 'R$', c.metaDia) + campo('metaDiaMax', 'Máximo por dia', 'R$', c.metaDiaMax) + '</div>' +
      '<p class="erro" role="alert"></p><button class="forte">Salvar</button></form></main>';
    c.extras.forEach(maisCusto);
    if (irParaMeta) { irParaMeta = false; setTimeout(function () { var m = document.getElementById('metaDia'); if (m) { m.scrollIntoView({ block: 'center' }); m.focus(); } }, 0); }
  }
  function maisCusto(e) {
    var caixa = document.getElementById('extras'), i = (maisCusto.i = (maisCusto.i || 0) + 1), d = document.createElement('div');
    d.className = 'extra';
    d.innerHTML = '<label for="en' + i + '">Nome da despesa<input id="en' + i + '" data-extra="nome" maxlength="40" placeholder="ex.: internet do celular" value="' + esc(e.nome) + '"></label>' + despesa('ev' + i, 'Valor', '', { valor: e.valor, per: e.per || 'mes' });
    caixa.appendChild(d);
    return d;
  }
  function salvarCustos(f) {
    var c = Object.assign({}, dados.carro, { custos: {}, est: Object.assign({}, dados.carro.est) }), erro = f.querySelector('.erro');
    ['consumo', 'precoLitro', 'diasMes', 'metaDia', 'metaDiaMax'].forEach(function (k) {
      var v = f.elements[k].value.trim();
      if (c.est[k] && v !== c[k]) c.est[k] = false;
      c[k] = v;
    });
    Object.keys(DESPESAS).forEach(function (k) {
      var era = dados.carro.custos[k], novo = { valor: f.elements[k].value.trim(), per: f.elements[k + '-per'].value };
      novo.est = era.est && novo.valor === era.valor && novo.per === era.per;
      c.custos[k] = novo;
    });
    var falta = [['precoLitro', 'o preço do litro'], ['consumo', 'o consumo']].filter(function (x) { return !(n(c[x[0]]) > 0); })[0];
    if (falta) { erro.textContent = 'Informe ' + falta[1] + ' para o app calcular.'; f.elements[falta[0]].focus(); return; }
    if (n(c.diasMes) < 1 || n(c.diasMes) > 31) { erro.textContent = 'Os dias de trabalho vão de 1 a 31.'; f.elements.diasMes.focus(); return; }
    if (n(c.metaDiaMax) > 0 && n(c.metaDiaMax) <= n(c.metaDia)) { erro.textContent = 'O máximo da meta precisa ser maior que o mínimo.'; f.elements.metaDiaMax.focus(); return; }
    c.extras = Array.prototype.map.call(f.querySelectorAll('#extras .extra'), function (p) {
      return { nome: p.querySelector('[data-extra=nome]').value.trim(), valor: p.querySelector('.caixa input').value.trim(), per: p.querySelector('select').value };
    }).filter(function (e) { return e.nome || n(e.valor) > 0; });
    dados.carro = c;
    if (salvar()) { avisar('Custos salvos.'); location.hash = dados.dias.length ? '#carro' : '#dia'; }
  }

  // ---------- Dia ----------
  function pegarDia(data) { return dados.dias.filter(function (d) { return d.data === data; })[0]; }
  function novoDia(data) {
    var antes = dados.dias.filter(function (d) { return d.data < data && n(d.km2) > 0; }).sort(function (a, b) { return a.data < b.data ? 1 : -1; })[0];
    var d = { data: data, gastos: [] }; CAMPOS_DIA.forEach(function (k) { d[k] = ''; });
    if (antes) d.km1 = antes.km2;
    return d;
  }
  function telaDia() {
    if (!pronto()) return;
    var r = lerRascunho(), d;
    if (!dataAberta && r && dataValida(r.data)) dataAberta = r.data;
    dataAberta = dataAberta || hoje();
    d = Object.assign({}, pegarDia(dataAberta) || novoDia(dataAberta));
    if (r && r.data === dataAberta) { CAMPOS_DIA.forEach(function (k) { d[k] = texto(r[k], 20); }); d.gastos = limparGastos(r.gastos); }
    var existe = !!pegarDia(dataAberta);
    tela.innerHTML = '<form data-form="dia" style="gap:0"><header><div><div class="lado"><h1>' + (existe ? 'Editar o dia' : 'Lançar o dia') + '</h1><input type="date" id="data" aria-label="Data" max="' + hoje() + '" value="' + dataAberta + '"></div>' +
      '<div><p>Sobrou no dia</p><div class="num" id="lucro" style="font-size:clamp(48px,17vw,68px)"></div><p id="detalhe" style="margin-top:6px"></p></div></div></header><main class="duas">' + faixaExemplo() +
      '<section><h2>Quanto entrou</h2><div class="par">' + campo('uber', 'Uber', 'R$', d.uber) + campo('outros', '99 e outros', 'R$', d.outros) + '</div></section>' +
      '<section><h2>Quanto rodou</h2><div class="par">' + campo('km1', 'Km ao sair', 'km', d.km1) + campo('km2', 'Km ao voltar', 'km', d.km2) + campo('horas', 'Horas', 'h', d.horas) + '</div></section>' +
      '<section><h2>Pagou passe hoje?</h2><div class="par">' + campo('passeUber', 'Passe da Uber', 'R$', d.passeUber) + campo('passe99', 'Passe da 99', 'R$', d.passe99) + '</div><p class="nota">Se a taxa foi por viagem, deixe em branco e digite o ganho que você recebeu, já sem a taxa. Se o passe vale 72 horas, digite um terço do preço em cada dia.</p></section>' +
      '<section><h2>Abasteceu hoje?</h2><div class="par">' + campo('litros', 'Litros', 'l', d.litros) + campo('pago', 'Total pago', 'R$', d.pago) + '</div><p class="nota">O tanque serve para calcular o consumo e o preço do litro. No lucro do dia entra só o combustível gasto nos km rodados.</p></section>' +
      '<section><h2>Outros gastos do dia</h2><p class="nota">Lavagem, alimentação, pedágio, oficina. Lance só quando acontecer: o mês vai somando.</p><div id="gastos"></div><button type="button" data-acao="mais-gasto">Adicionar gasto</button><p class="nota" id="nota-oficina"></p></section>' +
      '<section><h2>O que foi descontado</h2><ul class="linhas" id="descontos"></ul><p class="nota" id="divisao"></p></section>' +
      '<section><p class="erro" role="alert"></p><button class="forte">Salvar o dia</button>' + (existe ? '<button type="button" data-acao="apagar-dia">Apagar este dia</button>' : '') + '</section></main></form>';
    (d.gastos || []).forEach(maisGasto);
    contaDia();
  }
  function maisGasto(g) {
    var i = (maisGasto.i = (maisGasto.i || 0) + 1), d = document.createElement('div');
    d.className = 'gasto';
    d.innerHTML = '<select id="gt' + i + '" aria-label="Tipo do gasto">' + TIPOS_GASTO.map(function (t) { return '<option' + (t === g.tipo ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select><span class="caixa"><span>R$</span><input id="gv' + i + '" aria-label="Valor do gasto" inputmode="decimal" autocomplete="off" maxlength="14" value="' + esc(g.valor) + '"></span><button type="button" data-acao="tirar-gasto" aria-label="Tirar este gasto">×</button>';
    document.getElementById('gastos').appendChild(d);
    return d;
  }
  function lerDia() {
    var f = tela.querySelector('[data-form=dia]'), d = { data: dataAberta };
    CAMPOS_DIA.forEach(function (k) { d[k] = f.elements[k].value.trim(); });
    d.gastos = Array.prototype.map.call(f.querySelectorAll('.gasto'), function (g) { return { tipo: g.querySelector('select').value, valor: g.querySelector('input').value.trim() }; });
    return d;
  }
  function contaDia() {
    var d = lerDia(), todos = dados.dias.filter(function (x) { return x.data !== d.data; }).concat([d]), r = Conta.dia(dados.carro, todos, d);
    document.getElementById('lucro').textContent = br(r.lucro);
    document.getElementById('detalhe').textContent = num(r.km) + ' km rodados' + (r.horas > 0 ? ', ' + br(r.lucro / r.horas, 2) + ' por hora' : '');
    document.getElementById('descontos').innerHTML = r.itens.map(function (i) { return '<li><span class="nome">' + esc(i.nome) + explicar(i) + '</span><b>' + br(i.valor, 2) + '</b></li>'; }).join('') || '<li>Preencha o dia para ver os custos.</li>';
    var usaReserva = Conta.custoAno(dados.carro, 'manutencao') > 0 && d.gastos.some(function (g) { return g.tipo === 'Manutenção'; });
    document.getElementById('nota-oficina').textContent = usaReserva ? 'A manutenção não pesa toda neste dia: ela sai da reserva que cada dia trabalhado já paga.' : '';
    document.getElementById('divisao').textContent = r.itens.length ? 'O número de dias é o que está em Carro, Editar uso e custos.' : '';
  }
  // Mostra a conta de cada custo, para o motorista conferir.
  function explicar(i) {
    var t = '';
    if (i.base) t = br(i.base.valor, 2) + (i.base.per === 'mes' ? ' por mês' : ' por ano ÷ 12 meses') + ' ÷ ' + num(i.div) + (i.div === 1 ? ' dia' : ' dias');
    else if (i.porMes) t = br(i.porMes, 2) + ' por mês, ' + num(Math.round(i.valor / i.porMes * i.div)) + ' de ' + num(i.div) + ' dias';
    else if (i.uso) t = num(i.uso.km) + ' km ÷ ' + num(i.uso.consumo, 1) + ' km/l × ' + br(i.uso.litro, 2);
    return t && '<br><span class="nota">' + t + '</span>';
  }
  function salvarDia(f) {
    var d = lerDia(), erro = f.querySelector('.erro'), p = null;
    d.gastos = d.gastos.filter(function (g) { return n(g.valor) > 0; });
    if (!d.gastos.length && !CAMPOS_DIA.some(function (k) { return k !== 'km1' && n(d[k]) > 0; })) p = ['uber', 'Preencha pelo menos os ganhos ou os km.'];
    else if (CAMPOS_DIA.some(function (k) { return n(d[k]) < 0; })) p = ['uber', 'Use só valores positivos.'];
    else if (n(d.km2) > 0 && !(n(d.km1) > 0)) p = ['km1', 'Informe o km ao sair.'];
    else if (n(d.km2) > 0 && n(d.km2) < n(d.km1)) p = ['km2', 'O km ao voltar está menor que o km ao sair.'];
    else if (Conta.kmDoDia(d) > 1500) p = ['km2', 'São mais de 1.500 km em um dia. Confira os dois números.'];
    else if (n(d.horas) > 24) p = ['horas', 'Um dia tem no máximo 24 horas.'];
    else if ((n(d.litros) > 0) !== (n(d.pago) > 0)) p = [n(d.litros) > 0 ? 'pago' : 'litros', 'Para o abastecimento, informe os litros e o total pago.'];
    if (p) { erro.textContent = p[1]; f.elements[p[0]].focus(); return; }
    if (!(n(d.km2) > 0)) d.km1 = '';
    dados.dias = dados.dias.filter(function (x) { return x.data !== d.data; }).concat([d]);
    if (!salvar()) return;
    guardarRascunho(null); mesAberto = d.data.slice(0, 7); diaVisto = d.data; modo = 'dia'; dataAberta = null;
    avisar('Dia salvo.'); location.hash = '#resultado';
  }
  function pronto() {
    var c = dados.carro;
    if (c && n(c.consumo) > 0 && n(c.precoLitro) > 0) return true;
    tela.innerHTML = topo('Falta o carro') + '<main class="estreita"><section><p>Para calcular o lucro, o app precisa saber qual é o carro e quanto ele gasta.</p><a class="botao forte" href="' + (c ? '#carro-custos' : '#carro') + '">' + (c ? 'Completar os custos' : 'Cadastrar o carro') + '</a></section></main>';
    return false;
  }

  // ---------- Resultado ----------
  function telaResultado() {
    if (!pronto()) return;
    if (!modo) modo = dados.dias.length ? 'dia' : 'mes';
    if (modo === 'dia' && dados.dias.length) resultadoDia(); else resultadoMes();
  }
  function abas(m) {
    return '<div class="abas" role="group" aria-label="Período">' + [['dia', 'Dia'], ['mes', 'Mês']].map(function (x) {
      return '<button type="button" data-acao="modo" data-m="' + x[0] + '" aria-pressed="' + (m === x[0]) + '"' + (x[0] === 'dia' && !dados.dias.length ? ' disabled' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function passos(acao, texto, antes, depois, nome) {
    return '<div class="lado" style="justify-content:flex-start"><button type="button" data-acao="' + acao + '" data-q="-1" aria-label="' + nome + ' anterior"' + (antes ? '' : ' disabled') + '>‹</button><strong>' + texto + '</strong><button type="button" data-acao="' + acao + '" data-q="1" aria-label="Próximo ' + nome.toLowerCase() + '"' + (depois ? '' : ' disabled') + '>›</button></div>';
  }
  function frases(r, periodo) {
    var c = dados.carro, v = Conta.veredito(r, c.metaDia), sobrou = 'Sobraram ' + br(r.lucro) + (r.dias && r.porDia !== null ? ', média de ' + br(r.porDia) + ' por dia trabalhado' : '') + '.' +
      (n(c.metaDia) > 0 ? ' Sua meta é ' + (n(c.metaDiaMax) > 0 ? 'de ' + br(n(c.metaDia)) + ' a ' + br(n(c.metaDiaMax)) : 'pelo menos ' + br(n(c.metaDia))) + ' por dia.' : '');
    return { v: v, titulo: { compensou: 'Compensou', abaixo: 'Abaixo da meta', prejuizo: 'Deu prejuízo', 'sem-dados': 'Nenhum dia lançado' }[v],
      frase: { compensou: sobrou, abaixo: sobrou,
        prejuizo: 'Os custos passaram dos ganhos em ' + br(-r.lucro) + '.', 'sem-dados': 'Lance um dia para ver o resultado ' + periodo + '.' }[v] };
  }
  function cabeca(passo, f, m) {
    return topo('Resultado', abas(m) + passo + '<div><div class="num' + ({ compensou: ' bom', abaixo: ' ruim', prejuizo: ' ruim' }[f.v] || '') + '" style="font-size:54px">' + f.titulo + '</div><p style="margin-top:6px;font-size:17px">' + f.frase + '</p></div>');
  }
  function divisao(r, periodo) {
    var partes = r.itens.slice().sort(function (a, b) { return b.valor - a.valor; }).map(function (i, k) { return { nome: i.nome, valor: i.valor, sub: explicar(i), cor: CORES[k % CORES.length] }; });
    if (r.lucro > 0) partes.unshift({ nome: 'Sobrou para você', valor: r.lucro, cor: '#ffe100', forte: true });
    var falta = Conta.faltando(dados.carro), est = Conta.estimados(dados.carro, dados.dias);
    return '<section><h2>' + (r.lucro > 0 ? 'Para onde foram os ' + br(r.entrou) : 'Custos ' + periodo) + '</h2><div class="barra" aria-hidden="true">' + partes.map(function (p) { return '<div style="flex:' + p.valor.toFixed(2) + ' 1 0;background:' + p.cor + '"></div>'; }).join('') + '</div><ul class="linhas">' +
      partes.map(function (p) { return '<li><span class="cor" style="background:' + p.cor + '"></span><span class="nome">' + (p.forte ? '<strong>' : '') + esc(p.nome) + (p.forte ? '</strong>' : '') + (p.sub || '') + '</span><b>' + br(p.valor, 2) + '</b></li>'; }).join('') + '</ul>' +
      (falta.length ? '<p class="cartao alerta">Ainda não entraram na conta: ' + falta.join(', ') + '. O lucro real pode ser menor.</p>' : '') +
      (est.length ? '<div class="cartao"><p>A conta usa estimativas de: ' + est.join(', ') + '.</p><a class="botao" href="#carro-custos">Colocar meus valores</a></div>' : '') + '</section>';
  }
  // Velocímetro do lucro por dia: vermelho até o mínimo da meta, verde dali para cima.
  function velocimetro(r, titulo) {
    var min = n(dados.carro.metaDia), max = n(dados.carro.metaDiaMax), link = '<a class="botao" href="#carro-custos" data-meta>' + (min > 0 ? 'Mudar a meta' : 'Definir a meta') + '</a>';
    if (r.porDia === null) return '';
    if (!(min > 0)) return '<section><h2>' + titulo + '</h2><p>Defina uma meta para ver o velocímetro.</p>' + link + '</section>';
    // O mostrador dá 270 graus, de baixo à esquerda até baixo à direita.
    var alcance = (max || min * 1.5) * 1.35, passo = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].filter(function (p) { return alcance / p <= 8; })[0] || alcance / 5;
    var topo = Math.ceil(alcance / passo) * passo, f = Conta.faixa(r.porDia, min, max), fracao = function (v) { return Math.min(1, Math.max(0, v / topo)); };
    var ponto = function (v, raio) { var a = (225 - 270 * fracao(v)) * Math.PI / 180; return (150 + raio * Math.cos(a)).toFixed(1) + ' ' + (140 - raio * Math.sin(a)).toFixed(1); };
    var arco = function (de, ate, cor) { return '<path d="M' + ponto(de, 122) + ' A122 122 0 ' + ((ate - de) / topo > 2 / 3 ? 1 : 0) + ' 1 ' + ponto(ate, 122) + '" fill="none" stroke="' + cor + '" stroke-width="14"/>'; };
    var folga = topo * 0.005, riscos = '', numeros = '';
    for (var i = 0; i <= topo / passo * 5; i++) {
      var v = i * passo / 5, grande = i % 5 === 0;
      riscos += '<path d="M' + ponto(v, 110) + ' L' + ponto(v, grande ? 96 : 104) + '" stroke="' + (grande ? '#f4f6f8' : '#6f7a89') + '" stroke-width="' + (grande ? 3 : 1.5) + '"/>';
      if (grande) { var p = ponto(v, 78).split(' '); numeros += '<text x="' + p[0] + '" y="' + (Number(p[1]) + 5).toFixed(1) + '">' + num(v) + '</text>'; }
    }
    var texto = { abaixo: ['▼ Abaixo da meta', 'ruim'], dentro: ['✓ Dentro da meta', 'bom'], acima: ['▲ Acima da meta', 'bom'] }[f];
    return '<section class="velocimetro"><h2>' + titulo + '</h2><svg viewBox="0 0 300 278" role="img" aria-label="' + br(r.porDia) + '">' +
      '<circle cx="150" cy="140" r="134" fill="#161a20" stroke="#2d343e" stroke-width="2"/>' + arco(0, min - folga, '#e5352b') +
      (max ? arco(min + folga, max - folga, '#1fc95b') + arco(max + folga, topo, '#8df0b0') : arco(min + folga, topo, '#1fc95b')) + riscos + numeros +
      '<g class="ponteiro" style="--giro:' + (270 * fracao(r.porDia)).toFixed(1) + 'deg"><path d="M150 134 L150 146 L52 141 L52 139Z" transform="rotate(-45 150 140)" fill="#ffe100"/></g>' +
      '<circle cx="150" cy="140" r="13" fill="#0b0d10" stroke="#ffe100" stroke-width="3"/><text class="valor" x="150" y="252">' + br(r.porDia) + '</text></svg>' +
      '<strong class="' + texto[1] + '">' + texto[0] + '</strong><p class="nota">Meta por dia: ' + (max ? br(min) + ' a ' + br(max) : 'pelo menos ' + br(min)) + '</p>' + link + '</section>';
  }
  // Uma coluna por dia do mês. Com lucro, custo + lucro = o que entrou. Com prejuízo, a parte vermelha é o que faltou.
  function graficoDias(r) {
    var total = new Date(Number(mesAberto.slice(0, 4)), Number(mesAberto.slice(5, 7)), 0).getDate(), maior = 1, por = {};
    r.dias.forEach(function (d) { por[Number(d.data.slice(8))] = d; maior = Math.max(maior, d.entrou, d.custo); });
    var base = Math.pow(10, Math.floor(Math.log(maior) / Math.LN10)), topo = [1, 2, 3, 4, 5, 6, 8, 10].map(function (k) { return k * base; }).filter(function (v) { return v >= maior; })[0];
    var parte = function (v, classe) { return v > 0 ? '<i class="' + classe + '" style="height:' + (v / topo * 100).toFixed(2) + '%"></i>' : ''; }, colunas = '', eixo = '';
    for (var i = 1; i <= total; i++) {
      var d = por[i];
      colunas += '<div' + (d ? ' data-barra="' + d.data + '"' : '') + '>' + (d ? parte(Math.abs(d.lucro), d.lucro >= 0 ? 'lucro' : 'falta') + parte(Math.min(d.custo, d.entrou), 'custo') : '') + '</div>';
      eixo += '<span>' + (i === 1 || (i % 5 === 0 && i < 31) ? i : '') + '</span>';
    }
    return '<section class="inteira"><h2>Dia a dia</h2><p class="legenda"><span><i class="custo"></i>Custo</span><span><i class="lucro"></i>Lucro</span>' + (r.dias.some(function (x) { return x.lucro < 0; }) ? '<span><i class="falta"></i>Prejuízo</span>' : '') + '</p>' +
      '<div class="dias"><div class="escala" aria-hidden="true"><span>' + br(topo) + '</span><span>' + br(topo / 2) + '</span><span>R$ 0</span></div><div class="colunas" role="img" aria-label="Custo e lucro de cada dia. Os valores estão na lista de dias lançados.">' + colunas + '</div><div class="eixo" aria-hidden="true">' + eixo + '</div></div>' +
      '<div class="leitura" id="leitura"><p class="nota">Toque em uma coluna para ver os valores do dia.</p></div>' +
      '<h3>Somatória do mês</h3><div class="tres">' + soma(r) + '</div></section>';
  }
  function soma(r) {
    return [['Entrou', r.entrou], ['Custos', r.custo], [r.lucro < 0 ? 'Prejuízo' : 'Lucro', Math.abs(r.lucro)]].map(function (x) { return '<div><p class="nota">' + x[0] + '</p><div class="num" style="font-size:24px">' + br(x[1]) + '</div></div>'; }).join('');
  }
  // Escolhe a coluna com dados mais próxima do dedo, porque cada uma é estreita no celular.
  function lerColuna(caixa, x) {
    var perto = null, dist = 1e9;
    caixa.querySelectorAll('[data-barra]').forEach(function (c) {
      var q = c.getBoundingClientRect(), t = Math.abs(q.left + q.width / 2 - x);
      if (t < dist) { dist = t; perto = c; }
    });
    if (!perto || perto.classList.contains('ativa')) return;
    var antes = caixa.querySelector('.ativa'), data = perto.dataset.barra;
    if (antes) antes.classList.remove('ativa');
    perto.classList.add('ativa');
    document.getElementById('leitura').innerHTML = '<div class="lado"><strong>' + diaCurto(data) + '</strong><a href="#resultado" data-ver="' + data + '">Abrir este dia</a></div><div class="tres">' + soma(Conta.dia(dados.carro, dados.dias, pegarDia(data))) + '</div>';
  }
  function numeros(r) {
    return '<section class="par">' + [[r.porHora === null ? '-' : br(r.porHora, 2), 'lucro por hora'], [r.porKm === null ? '-' : br(r.porKm, 2), 'lucro por km'], [r.custoKm === null ? '-' : br(r.custoKm, 2), 'custo por km'], [num(r.km), 'km em ' + num(r.horas, 1) + (r.horas === 1 ? ' hora' : ' horas')]].map(function (k) { return '<div><div class="num" style="font-size:28px">' + k[0] + '</div><p class="nota">' + k[1] + '</p></div>'; }).join('') + '</section>';
  }
  function datas() { return dados.dias.map(function (d) { return d.data; }).sort(); }
  function resultadoDia() {
    var l = datas(), i = l.indexOf(diaVisto);
    if (i < 0) { i = l.length - 1; diaVisto = l[i]; }
    var d = pegarDia(diaVisto), r = Conta.dia(dados.carro, dados.dias, d), m = Conta.mes(dados.carro, dados.dias, diaVisto.slice(0, 7)), f = frases(r, 'do dia'), compara = '';
    if (r.porDia !== null && m.trabalhados > 1) {
      var maior = Math.max(Math.abs(r.porDia), Math.abs(m.porDia), 1);
      compara = '<section><h2>Lucro por dia</h2>' + [['Este dia', r.porDia], ['Média do mês', m.porDia]].map(function (x) {
        return '<div class="semana larga"><span>' + x[0] + '</span><i class="' + (x[1] < 0 ? 'neg' : '') + '" style="width:' + Math.max(2, Math.abs(x[1]) / maior * 100).toFixed(0) + '%"></i><b>' + br(x[1]) + '</b></div>'; }).join('') + '</section>';
    }
    tela.innerHTML = cabeca(passos('dia-passo', diaCurto(diaVisto), i > 0, i < l.length - 1, 'Dia'), f, 'dia') + '<main class="duas">' + faixaExemplo() + '<div style="display:grid;gap:28px">' + velocimetro(r, 'Meta do dia') + divisao(r, 'do dia') + '</div>' +
      '<div style="display:grid;gap:28px;align-content:start">' + numeros(r) + compara + '<section><a class="botao" href="#dia" data-dia="' + diaVisto + '">Corrigir este dia</a>' + (pegarDia(hoje()) ? '' : '<a class="botao forte" href="#dia" data-dia="' + hoje() + '">Lançar o dia de hoje</a>') + '</section></div></main>';
  }
  function resultadoMes() {
    var c = dados.carro, atual = hoje().slice(0, 7);
    if (!mesAberto) mesAberto = (datas().pop() || atual).slice(0, 7);
    var r = Conta.mes(c, dados.dias, mesAberto), f = frases(r, 'deste mês'), corpo;
    if (f.v !== 'sem-dados') {
      var maior = Math.max.apply(null, r.semanas.map(function (s) { return Math.abs(s.lucro); }).concat([1]));
      corpo = graficoDias(r) + '<div style="display:grid;gap:28px;align-content:start">' + velocimetro(r, 'Média por dia trabalhado') + divisao(r, 'do mês') + '</div><div style="display:grid;gap:28px;align-content:start">' + numeros(r) +
        '<section><h2>Lucro por semana</h2>' + r.semanas.filter(function (s) { return s.dias; }).map(function (s) { return '<div class="semana"><span>' + s.de + ' a ' + s.ate + '</span><i class="' + (s.lucro < 0 ? 'neg' : '') + '" style="width:' + Math.max(2, Math.abs(s.lucro) / maior * 100).toFixed(0) + '%"></i><b>' + br(s.lucro) + '</b></div>'; }).join('') + '</section></div>' +
        '<section class="inteira"><h2>Dias lançados</h2><p class="nota">' + r.dias.length + (r.dias.length === 1 ? ' dia' : ' dias') + ' no mês. Cada dia paga uma parte do seguro, do IPVA e das outras despesas fixas. Toque em um dia para ver se compensou.</p><ul class="linhas">' +
        r.dias.slice().reverse().map(function (d) { return '<li><a href="#resultado" data-ver="' + d.data + '"><span>' + diaCurto(d.data) + '<br><span class="nota">' + { compensou: 'Compensou', abaixo: 'Abaixo da meta', prejuizo: 'Prejuízo' }[Conta.veredito(d, c.metaDia)] + ', ' + num(d.km) + ' km<br>Entrou ' + br(d.entrou) + ', custo ' + br(d.custo) + '</span></span><b>' + br(d.lucro) + '</b></a></li>'; }).join('') + '</ul></section>';
      var dias = dados.ultimaCopia ? (new Date(hoje()) - new Date(dados.ultimaCopia)) / 864e5 : 99;
      if (!PREVIA && !dados.exemplo && dados.dias.length >= 5 && dias > 30) corpo += '<section class="inteira cartao"><strong>Guarde uma cópia dos seus dados.</strong><p>Eles ficam só neste aparelho e somem se o navegador for limpo.</p><button type="button" data-acao="exportar">Exportar cópia</button></section>';
    } else corpo = '<section><a class="botao forte" href="#dia" data-dia="' + (mesAberto === atual ? hoje() : mesAberto + '-01') + '">Lançar um dia</a></section>';
    tela.innerHTML = cabeca(passos('mes', mesLongo(mesAberto), true, mesAberto < atual, 'Mês'), f, 'mes') + '<main class="duas">' + faixaExemplo() + corpo + '</main>';
  }

  // ---------- Categorias ----------
  function telaCategorias() {
    var c = dados.carro || {}, anos = [], a = new Date().getFullYear() + 1;
    for (; a >= 2008; a--) anos.push(a);
    var pronta = c.cidade;
    tela.innerHTML = topo('Categorias da Uber', '<p>Veja se o carro deixa de atender às regras de ' + Categorias.vigencia + '.</p>') + '<main class="estreita"><section>' +
      escolha('c-modeloRegra', 'Modelo', Categorias.modelos(), c.modeloRegra, 'Outro modelo') + '<p class="nota">A lista traz só os modelos com regra própria. Se o seu não aparece, deixe "Outro modelo".</p><div class="par">' +
      escolha('c-cidade', 'Cidade', Categorias.cidades().concat(['Outra cidade']), c.cidade, 'Escolha') + escolha('c-fabricacao', 'Ano de fabricação', anos, c.fabricacao, 'Escolha') + '</div><p class="nota">O ano de fabricação está no documento e pode ser diferente do ano do modelo.</p></section>' +
      (pronta ? Categorias.avaliar({ modelo: c.modeloRegra, cidade: c.cidade, fabricacao: c.fabricacao }, hoje()).map(function (x) {
        return '<section class="cartao' + (x.alerta ? ' alerta' : '') + '"><h2>' + x.nome + '</h2><div class="num">' + x.status + '</div><p>' + esc(x.texto) + '</p>' + (x.semNota ? '' : '<p class="nota">Também pede mais de 100 viagens e nota mínima de ' + x.nota.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) + '.</p>') + '</section>';
      }).join('') : '') + '<p class="nota">Regras publicadas pela <a href="' + esc(Categorias.fonte) + '" target="_blank" rel="noopener noreferrer">Uber</a>, consultadas em ' + Categorias.consultado + '. O app não confirma se um carro é aceito: a palavra final é da Uber.</p><a class="botao" href="#carro">Voltar ao carro</a></main>';
  }

  // ---------- Cópia ----------
  function exportar() {
    var nome = 'medidor-de-lucro-' + hoje() + '.json', t = JSON.stringify(Object.assign({}, dados, { ultimaCopia: hoje() }), null, 1);
    var arq = new File([t], nome, { type: 'application/json' });
    function feito() { dados.ultimaCopia = hoje(); salvar(); avisar('Cópia exportada.'); rota(); }
    var celular = matchMedia('(pointer: coarse)').matches;
    if (celular && navigator.canShare && navigator.canShare({ files: [arq] })) {
      navigator.share({ files: [arq] }).then(feito).catch(function (e) { if (e.name !== 'AbortError') baixar(); });
    } else baixar();
    function baixar() {
      var u = URL.createObjectURL(arq), l = document.createElement('a');
      l.href = u; l.download = nome; document.body.appendChild(l); l.click(); l.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 30000); feito();
    }
  }
  function importar(arq) {
    if (!arq) return;
    if (arq.size > 5e6) return avisar('Este arquivo é grande demais para ser uma cópia do app.');
    arq.text().then(function (t) {
      var novo; try { novo = limpar(JSON.parse(t)); } catch (e) { novo = null; }
      if (!novo) return avisar('Este arquivo não é uma cópia do app.');
      function trocar() { dados = novo; if (salvar()) { guardarRascunho(null); dataAberta = mesAberto = diaVisto = modo = null; avisar('Cópia importada: ' + novo.dias.length + ' dias.'); location.hash = '#carro'; rota(); } }
      if (dados.carro || dados.dias.length) perguntar('Importar vai trocar os dados deste aparelho (' + dados.dias.length + ' dias) pelos da cópia (' + novo.dias.length + ' dias).', 'Trocar', trocar); else trocar();
    }).catch(function () { avisar('Não foi possível ler o arquivo.'); });
  }

  // ---------- Exemplo ----------
  function exemplo() {
    var d = vazio(), km = 41200, h = new Date();
    d.exemplo = true;
    d.carro = { tipo: 'cars', marca: 'GM - Chevrolet', modelo: 'ONIX HATCH 1.0 12V Flex 5p Mec.', ano: '2023', preco: '64138', mes: 'dezembro de 2026', anoComparado: '2022', precoComparado: '61185', fabricacao: '2022', cidade: 'São Paulo', modeloRegra: '',
      consumo: '12', precoLitro: '6,20', diasMes: '22', metaDia: '160', metaDiaMax: '240', custos: { manutencao: { valor: '480', per: 'mes' }, seguro: { valor: '220', per: 'mes' }, ipva: { valor: '2.760', per: 'ano' }, perda: { valor: '2.953', per: 'ano' }, parcela: { valor: '', per: 'mes' } }, extras: [] };
    for (var i = 45; i >= 0; i--) {
      var x = new Date(h.getFullYear(), h.getMonth(), h.getDate() - i, 12), s = x.getDay();
      if (s === 0 || s === 3) continue;
      var rod = 160 + (i * 37) % 55, horas = 8 + (i % 3), ganho = Math.round(rod * (1.78 + (i % 5) * .08)), y = { data: iso(x), uber: String(Math.round(ganho * .8)), outros: String(Math.round(ganho * .2)), passeUber: '19', passe99: '', km1: String(km), km2: String(km + rod), horas: String(horas), litros: '', pago: '' };
      if (d.dias.length % 2 === 1) { var l = Math.round(((km + rod - (exemplo.km || km)) / 12.1) * 10) / 10 || 30; y.litros = String(l).replace('.', ','); y.pago = (l * 6.2).toFixed(2).replace('.', ','); exemplo.km = km + rod; }
      if (s === 6) y.gastos = [{ tipo: 'Lavagem', valor: '40' }];
      km += rod; d.dias.push(y);
    }
    exemplo.km = 0; dados = limpar(d); diaVisto = mesAberto = modo = null;
    if (salvar()) location.hash = '#resultado';
  }

  // ---------- Eventos ----------
  var acoes = {
    exemplo: exemplo,
    'limpar-exemplo': function () { dados = vazio(); salvar(); guardarRascunho(null); dataAberta = mesAberto = diaVisto = modo = null; location.hash = '#carro'; rota(); },
    exportar: exportar,
    importar: function () { document.getElementById('arquivo').click(); },
    instalar: function () { if (convite) { convite.prompt(); convite = null; } },
    manual: function () { picker = Object.assign({}, picker, { manual: true }); desenharPicker(); },
    fipe: telaEscolher,
    usar: function () {
      var v = picker.valor;
      usarCarro({ tipo: picker.tipo, marca: v.marca, modelo: v.modelo, ano: v.ano === 32000 ? 'zero km' : String(v.ano), preco: String(v.preco), mes: v.mes, perda: v.perdaAno ? num(v.perdaAno) : '',
        anoComparado: v.comparado ? String(v.comparado.ano) : '', precoComparado: v.comparado ? String(v.comparado.preco) : '' });
    },
    'mais-custo': function () { maisCusto({ nome: '', valor: '' }).querySelector('input').focus(); },
    'mais-gasto': function () { maisGasto({ tipo: 'Lavagem', valor: '' }).querySelector('input').focus(); },
    'tirar-gasto': function (b) { b.closest('.gasto').remove(); contaDia(); guardarRascunho(lerDia()); },
    modo: function (b) { modo = b.dataset.m; if (modo === 'mes' && diaVisto) mesAberto = diaVisto.slice(0, 7); telaResultado(); tela.querySelector('[aria-pressed=true]').focus(); },
    'dia-passo': function (b) { var l = datas(); diaVisto = l[l.indexOf(diaVisto) + Number(b.dataset.q)]; telaResultado(); },
    mes: function (b) { mesAberto = mudarMes(mesAberto, Number(b.dataset.q)); telaResultado(); },
    'apagar-dia': function () {
      var d = pegarDia(dataAberta);
      dados.dias = dados.dias.filter(function (x) { return x !== d; });
      if (!salvar()) return;
      guardarRascunho(null); mesAberto = d.data.slice(0, 7); diaVisto = null; modo = 'mes'; dataAberta = null; location.hash = '#resultado';
      avisar('Dia apagado.', 'Desfazer', function () { if (!pegarDia(d.data)) dados.dias.push(d); salvar(); rota(); });
    }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-acao]'), d = e.target.closest('[data-dia]');
    var ver = e.target.closest('[data-ver]');
    if (d) { dataAberta = d.dataset.dia; }
    irParaMeta = !!e.target.closest('[data-meta]');
    if (ver) { e.preventDefault(); diaVisto = ver.dataset.ver; modo = 'dia'; telaResultado(); window.scrollTo(0, 0); }
    if (b && !b.disabled) acoes[b.dataset.acao](b);
  });
  ['pointerdown', 'pointermove'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      var caixa = e.target.closest && e.target.closest('.colunas');
      if (caixa) lerColuna(caixa, e.clientX);
    });
  });
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, t = f.dataset.form;
    if (t === 'custos') salvarCustos(f);
    if (t === 'dia') salvarDia(f);
    if (t === 'manual') {
      var m = f.elements['m-modelo'].value.trim(), a = f.elements['m-ano'].value.trim();
      if (!m) { f.querySelector('.erro').textContent = 'Informe o modelo.'; return; }
      if (a && !/^(19|20)\d\d$/.test(a)) { f.querySelector('.erro').textContent = 'O ano precisa ter quatro números.'; return; }
      var pv = n(f.elements['m-preco'].value);
      usarCarro({ tipo: picker.tipo, marca: '', modelo: m, ano: a, preco: pv ? String(pv) : '', mes: pv ? 'valor digitado' : '', perda: f.elements['m-perda'].value.trim() });
    }
  });
  document.addEventListener('input', function (e) {
    var erro = e.target.form && e.target.form.querySelector('.erro');
    if (erro) erro.textContent = '';
    if (e.target.closest('[data-form=dia]') && e.target.id !== 'data') { contaDia(); guardarRascunho(lerDia()); }
    var campoCusto = e.target.closest('[data-form=custos] .campo, [data-form=custos] label');
    if (campoCusto) {
      var tag = campoCusto.querySelector('.etiqueta'), ig = campoCusto.querySelector('[data-igual]');
      if (tag) tag.remove();
      if (ig) ig.textContent = igual({ valor: campoCusto.querySelector('input').value, per: campoCusto.querySelector('select').value });
    }
    if (e.target.id === 'p-filtro') { picker.filtro = e.target.value; desenharPicker(); }
  });
  document.addEventListener('change', function (e) {
    var id = e.target.id, v = e.target.value;
    if (id === 'data') {
      if (!dataValida(v) || v > hoje()) { avisar('Escolha uma data até hoje.'); e.target.value = dataAberta; return; }
      // Leva junto o que já foi digitado, se for um dia novo.
      var antes = lerDia(), r = lerRascunho();
      if (r && !pegarDia(antes.data) && !pegarDia(v)) guardarRascunho(Object.assign(antes, { data: v })); else guardarRascunho(null);
      dataAberta = v; telaDia();
    }
    if (id === 'arquivo') { importar(e.target.files[0]); e.target.value = ''; }
    if (/^p-(tipo|marca|modelo|ano)$/.test(id)) mudouPicker(id, v);
    if (/^c-/.test(id) && dados.carro) { dados.carro[id.slice(2)] = v; salvar(); telaCategorias(); document.getElementById(id).focus(); }
  });

  // ---------- Navegação ----------
  function rota() {
    var h = location.hash.slice(1) || (dados.carro ? 'resultado' : 'carro');
    var telas = { carro: telaCarro, 'carro-escolher': telaEscolher, 'carro-custos': dados.carro ? telaCustos : telaCarro, dia: telaDia, resultado: telaResultado, categorias: MOSTRAR_CATEGORIAS && dados.carro ? telaCategorias : telaCarro };
    if (h !== 'dia') { var r = lerRascunho(); if (!r) dataAberta = dataAberta && location.hash === '#dia' ? dataAberta : null; }
    (telas[h] || telaCarro)();
    var aba = /^(carro|categorias)/.test(h) || !telas[h] ? 'carro' : h;
    document.querySelectorAll('nav a').forEach(function (a) { if (a.hash === '#' + aba) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
  }
  addEventListener('hashchange', rota);
  addEventListener('storage', function (e) { if (e.key === CHAVE) { dados = ler(); if (location.hash !== '#dia' && location.hash !== '#carro-custos') rota(); } });
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); convite = e; if (/^(#carro)?$/.test(location.hash) && tela.querySelector('h1')) rota(); });
  addEventListener('appinstalled', function () { convite = null; });
  rota();

  // Uso sem internet e atualização do app.
  if (!PREVIA && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
      function oferecer() { if (reg.waiting && navigator.serviceWorker.controller) avisar('Há uma versão nova do app.', 'Atualizar', function () { reg.waiting.postMessage('atualizar'); }); }
      oferecer();
      reg.addEventListener('updatefound', function () { var w = reg.installing; w.addEventListener('statechange', function () { if (w.state === 'installed') oferecer(); }); });
      document.addEventListener('visibilitychange', function () { if (!document.hidden) reg.update().catch(function () {}); });
    }).catch(function () { /* sem service worker, o app só não abre sem internet */ });
    var tinha = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (tinha) location.reload(); tinha = true; });
  }
})();
