var CORES = [
  { c: '#cdeed5', d: '#1e7a3c' },
  { c: '#d3e4fa', d: '#2160b5' },
  { c: '#fde3c4', d: '#c2640a' },
  { c: '#e6d8f7', d: '#7a3fb8' }
];
var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

var ciclos = [];
var ref = inicioMes(new Date());

function inicioMes(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function hoje() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function iso(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function br(d, curto) {
  var t = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
  return curto ? t : t + '/' + d.getFullYear();
}
function difDias(a, b) { return Math.round((a - b) / 86400000); }

function cicloDe(d) {
  for (var i = 0; i < ciclos.length; i++) {
    if (d >= ciclos[i].ab && d <= ciclos[i].fe) return i;
  }
  return -1;
}

function estilo(i) {
  var k = CORES[i % CORES.length];
  return '--c:' + k.c + ';--d:' + k.d;
}

function faltam(fe) {
  var n = difDias(fe, hoje());
  if (n === 0) return { t: 'Fecha hoje', u: true };
  if (n === 1) return { t: 'Fecha amanhã', u: true };
  return { t: 'Faltam ' + n + ' dias', u: n <= 3 };
}

function renderAtual() {
  var i = cicloDe(hoje());
  var el = document.getElementById('atual');
  if (i < 0) { el.innerHTML = ''; return; }
  var c = ciclos[i], f = faltam(c.fe);
  el.innerHTML = '<div class="resumo" style="' + estilo(i) + '"><div><b>Ciclo ' + c.ciclo +
    '</b><small>Abriu ' + br(c.ab) + ' · fecha ' + br(c.fe) + '</small></div>' +
    '<span class="badge' + (f.u ? ' urgente' : '') + '">' + f.t + '</span></div>';
}

function renderCal() {
  var ano = ref.getFullYear(), mes = ref.getMonth();
  document.getElementById('mes').textContent = MESES[mes] + ' ' + ano;
  var primeiro = new Date(ano, mes, 1).getDay();
  var total = new Date(ano, mes + 1, 0).getDate();
  var h = hoje(), html = '', i;
  for (i = 0; i < primeiro; i++) html += '<div></div>';
  for (var dia = 1; dia <= total; dia++) {
    var d = new Date(ano, mes, dia), dow = d.getDay();
    var k = cicloDe(d), cls = 'dia', st = '', rot = '';
    if (k >= 0) {
      cls += ' faixa';
      st = ' style="' + estilo(k) + '"';
      if (d.getTime() === ciclos[k].ab.getTime()) { cls += ' ini'; rot = '<span class="rot">ABRE</span>'; }
      if (d.getTime() === ciclos[k].fe.getTime()) { cls += ' fim'; rot = '<span class="rot">FECHA</span>'; }
      if (dow === 0) cls += ' sem-ini';
      if (dow === 6) cls += ' sem-fim';
    }
    if (d.getTime() === h.getTime()) cls += ' hoje';
    html += '<div class="' + cls + '"' + st + '><span class="num">' + dia + '</span></div>';
  }
  document.getElementById('grade').innerHTML = html;
  renderLegenda(ano, mes, total);
}

function renderLegenda(ano, mes, total) {
  var ini = new Date(ano, mes, 1), fim = new Date(ano, mes, total);
  var html = '<h2>Ciclos deste mês</h2>', achou = false;
  ciclos.forEach(function (c, i) {
    if (c.fe < ini || c.ab > fim) return;
    achou = true;
    html += '<div class="item" style="' + estilo(i) + '"><span class="pt"></span><b>' + c.ciclo +
      '</b><span class="d">abre ' + br(c.ab, true) + ' · fecha ' + br(c.fe, true) + '</span></div>';
  });
  document.getElementById('legenda').innerHTML = achou ? html : '<h2>Nenhum ciclo cadastrado neste mês</h2>';
}

function mudaMes(n) {
  ref = new Date(ref.getFullYear(), ref.getMonth() + n, 1);
  renderCal();
}

document.getElementById('ant').addEventListener('click', function () { mudaMes(-1); });
document.getElementById('prox').addEventListener('click', function () { mudaMes(1); });
document.getElementById('hoje').addEventListener('click', function () { ref = inicioMes(new Date()); renderCal(); });

var x0 = null;
var calEl = document.querySelector('.cal');
calEl.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
calEl.addEventListener('touchend', function (e) {
  if (x0 === null) return;
  var dx = e.changedTouches[0].clientX - x0;
  x0 = null;
  if (Math.abs(dx) > 50) mudaMes(dx < 0 ? 1 : -1);
}, { passive: true });

fetch('data/ciclos.json')
  .then(function (r) { return r.json(); })
  .then(function (d) {
    ciclos = d.ciclos.map(function (c) {
      return { ciclo: c.ciclo, ab: parse(c.abertura), fe: parse(c.fechamento) };
    });
    document.getElementById('atualizado').textContent = 'Dados atualizados em ' + br(parse(d.atualizado));
    renderAtual();
    renderCal();
  })
  .catch(function () {
    document.getElementById('grade').innerHTML = '<p>Não foi possível carregar os dados.</p>';
  });

var promptInstalar = null;
var btnInstalar = document.getElementById('instalar');
var dica = document.getElementById('dica');
var jaInstalado = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
var ehIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault();
  promptInstalar = e;
  if (!jaInstalado) btnInstalar.hidden = false;
});

window.addEventListener('appinstalled', function () {
  btnInstalar.hidden = true;
  dica.hidden = true;
});

if (ehIos && !jaInstalado) btnInstalar.hidden = false;

btnInstalar.addEventListener('click', function () {
  if (promptInstalar) {
    promptInstalar.prompt();
    promptInstalar.userChoice.then(function () {
      promptInstalar = null;
      btnInstalar.hidden = true;
    });
  } else {
    dica.textContent = 'No iPhone: toque em Compartilhar e depois em "Adicionar à Tela de Início".';
    dica.hidden = false;
  }
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
