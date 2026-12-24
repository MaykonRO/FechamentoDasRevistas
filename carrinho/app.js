var CHAVE = 'carrinho_v1';
var estado = carrega();

function carrega() {
  try {
    var s = JSON.parse(localStorage.getItem(CHAVE));
    if (s && s.itens) return s;
  } catch (e) {}
  return { itens: [], cliente: '', tel: '', obs: '' };
}
function salva() {
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (e) {}
}

function el(id) { return document.getElementById(id); }
function esc(t) {
  return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}
function num(v) {
  var n = parseFloat(String(v).replace(/\./g, '').replace(',', '.'));
  return isNaN(n) ? 0 : n;
}
function brl(n) {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\u00a0/g, ' ');
}
function total() {
  return estado.itens.reduce(function (t, i) { return t + i.qtd * i.preco; }, 0);
}

function renderItens() {
  var box = el('itens');
  if (!estado.itens.length) {
    box.innerHTML = '<div class="vazio">Carrinho vazio</div>';
  } else {
    box.innerHTML = estado.itens.map(function (i, k) {
      return '<div class="item" data-k="' + k + '"><div><b>' + esc(i.nome) + '</b>' +
        ((i.ref || i.pagina) ? '<br><small>' + [i.ref ? 'Ref. ' + esc(i.ref) : '', i.pagina ? 'Pág. ' + esc(i.pagina) : ''].filter(Boolean).join(' · ') + '</small>' : '') + '</div>' +
        '<button class="lixo" data-a="rm" aria-label="Excluir produto"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg></button>' +
        '<div class="ctrl"><button data-a="menos">−</button><span class="q">' + i.qtd + '</span><button data-a="mais">+</button>' +
        '<input data-a="preco" type="text" inputmode="decimal" value="' + String(i.preco).replace('.', ',') + '" aria-label="Preço unitário">' +
        '<span class="sub">' + brl(i.qtd * i.preco) + '</span></div></div>';
    }).join('');
  }
  el('total').textContent = brl(total());
}

el('add').addEventListener('click', function () {
  var nome = el('nome').value.trim();
  if (!nome) { el('nome').focus(); return; }
  estado.itens.push({
    nome: nome,
    ref: el('ref').value.trim(),
    pagina: el('pagina').value.trim(),
    qtd: Math.max(1, parseInt(el('qtd').value, 10) || 1),
    preco: num(el('preco').value)
  });
  el('nome').value = ''; el('ref').value = ''; el('pagina').value = ''; el('qtd').value = '1'; el('preco').value = '';
  salva(); renderItens(); el('nome').focus();
});

el('itens').addEventListener('click', function (e) {
  var b = e.target.closest('button');
  if (!b) return;
  var k = +b.closest('.item').dataset.k, a = b.dataset.a;
  if (a === 'mais') estado.itens[k].qtd++;
  else if (a === 'menos') estado.itens[k].qtd = Math.max(1, estado.itens[k].qtd - 1);
  else if (a === 'rm') estado.itens.splice(k, 1);
  else return;
  salva(); renderItens();
});

el('itens').addEventListener('input', function (e) {
  if (e.target.dataset.a !== 'preco') return;
  var item = e.target.closest('.item');
  var i = estado.itens[+item.dataset.k];
  i.preco = num(e.target.value);
  item.querySelector('.sub').textContent = brl(i.qtd * i.preco);
  el('total').textContent = brl(total());
  salva();
});

['cliente', 'tel', 'obs'].forEach(function (id) {
  el(id).value = estado[id] || '';
  el(id).addEventListener('input', function () { estado[id] = el(id).value; salva(); });
});

function aviso(t, ok) {
  el('aviso').textContent = t;
  el('aviso').className = 'aviso' + (ok ? ' ok' : '');
  el('aviso').hidden = !t;
}

function telefone() {
  var d = estado.tel.replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return d;
}

function mensagem() {
  var nome = estado.cliente.trim();
  var linhas = ['Olá' + (nome ? ', ' + nome : '') + '! Segue o resumo do seu pedido:', ''];
  estado.itens.forEach(function (i) {
    linhas.push(i.qtd + 'x ' + (i.ref ? '[' + i.ref + '] ' : '') + i.nome + (i.pagina ? ' (pág. ' + i.pagina + ')' : '') + ' - ' + brl(i.qtd * i.preco) +
      (i.qtd > 1 ? ' (' + brl(i.preco) + ' cada)' : ''));
  });
  linhas.push('', 'Total: ' + brl(total()));
  if (estado.obs.trim()) linhas.push('', 'Obs.: ' + estado.obs.trim());
  linhas.push('', 'Pode confirmar o pedido?');
  return linhas.join('\n');
}

el('enviar').addEventListener('click', function () {
  aviso('');
  if (!estado.itens.length) { aviso('Adicione ao menos um item.'); return; }
  var t = telefone();
  if (t.length < 12) { aviso('Informe o WhatsApp do cliente com DDD.'); return; }
  window.location.href = 'https://wa.me/' + t + '?text=' + encodeURIComponent(mensagem());
});

function copiaTexto(t) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(t);
  }
  return new Promise(function (ok, erro) {
    var ta = document.createElement('textarea');
    ta.value = t;
    document.body.appendChild(ta);
    ta.select();
    var deu = document.execCommand('copy');
    document.body.removeChild(ta);
    deu ? ok() : erro();
  });
}

el('copiar').addEventListener('click', function () {
  aviso('');
  if (!estado.itens.length) { aviso('Adicione ao menos um item.'); return; }
  copiaTexto(mensagem())
    .then(function () { aviso('Carrinho copiado!', true); })
    .catch(function () { aviso('Não foi possível copiar.'); });
});

el('limpar').addEventListener('click', function () {
  if (!estado.itens.length || !window.confirm('Limpar todos os itens do carrinho?')) return;
  estado.itens = [];
  salva(); renderItens();
});

renderItens();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
