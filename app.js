var revistas = [];
var filtro = 'proximas';
var lista = document.getElementById('lista');
var busca = document.getElementById('busca');

function hoje() {
  var d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseData(s) {
  var p = s.split('-');
  return new Date(+p[0], +p[1] - 1, +p[2]);
}

function fmt(d) {
  return d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
}

function dias(d) {
  return Math.round((d - hoje()) / 86400000);
}

function normaliza(t) {
  return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function achata() {
  var itens = [];
  revistas.forEach(function (r) {
    r.edicoes.forEach(function (e) {
      itens.push({
        nome: r.nome, editora: r.editora, periodicidade: r.periodicidade,
        edicao: e.edicao, fechamento: parseData(e.fechamento),
        material: e.material ? parseData(e.material) : null,
        circulacao: e.circulacao
      });
    });
  });
  return itens;
}

function badge(n) {
  if (n < 0) return '<span class="badge passou">Encerrado</span>';
  if (n === 0) return '<span class="badge urgente">Fecha hoje</span>';
  if (n <= 3) return '<span class="badge urgente">Faltam ' + n + ' dia' + (n > 1 ? 's' : '') + '</span>';
  if (n <= 7) return '<span class="badge atencao">Faltam ' + n + ' dias</span>';
  return '<span class="badge">Faltam ' + n + ' dias</span>';
}

function render() {
  var q = normaliza(busca.value.trim());
  var itens = achata().filter(function (i) {
    var n = dias(i.fechamento);
    if (filtro === 'proximas' && n < 0) return false;
    if (filtro === 'passadas' && n >= 0) return false;
    return !q || normaliza(i.nome + ' ' + i.editora + ' ' + i.edicao).indexOf(q) !== -1;
  });
  itens.sort(function (a, b) {
    return filtro === 'passadas' ? b.fechamento - a.fechamento : a.fechamento - b.fechamento;
  });
  if (!itens.length) {
    lista.innerHTML = '<div class="vazio">Nenhum resultado.</div>';
    return;
  }
  lista.innerHTML = itens.map(function (i) {
    var extra = [];
    if (i.material) extra.push('Material: ' + i.material.toLocaleDateString('pt-BR'));
    if (i.circulacao) extra.push('Circulação: ' + parseData(i.circulacao).toLocaleDateString('pt-BR'));
    return '<article class="card"><div><h2>' + i.nome + ' · ' + i.edicao + '</h2><p>' +
      [i.editora, i.periodicidade].filter(Boolean).join(' · ') + '</p>' +
      (extra.length ? '<p>' + extra.join(' · ') + '</p>' : '') + '</div>' +
      '<div class="data"><strong>' + fmt(i.fechamento) + '</strong>' + badge(dias(i.fechamento)) + '</div></article>';
  }).join('');
}

document.querySelectorAll('.filtros button').forEach(function (b) {
  b.addEventListener('click', function () {
    document.querySelector('.filtros .ativo').classList.remove('ativo');
    b.classList.add('ativo');
    filtro = b.dataset.filtro;
    render();
  });
});
busca.addEventListener('input', render);

fetch('data/revistas.json')
  .then(function (r) { return r.json(); })
  .then(function (d) {
    revistas = d.revistas;
    document.getElementById('atualizado').textContent = 'Dados atualizados em ' + parseData(d.atualizado).toLocaleDateString('pt-BR');
    render();
  })
  .catch(function () {
    lista.innerHTML = '<div class="vazio">Não foi possível carregar os dados.</div>';
  });

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
