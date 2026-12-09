const CT_ORIGEM = 'https://fogoegestao.com.br/';
const CT_LIMITE = 100;
const CT_DATA = new Intl.DateTimeFormat('pt-BR', {day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Fortaleza'});
const CT_FILTROS = [
  ['todos', 'Todos', 'file'],
  ['pending', 'Aguardando', 'hourglass-medium'],
  ['signed', 'Assinados', 'check-circle'],
  ['expired', 'Expirados', 'clock']
];
const CT_STATUS = {pending: 'Aguardando assinatura', signed: 'Assinado', expired: 'Expirado'};
const CT = {lista: [], filtro: 'todos', busca: '', fase: 'carregando', cancelar: null, espera: null, sessao: 0};

function contratoStatus(contrato) {
  if (contrato.status === 'signed') return 'signed';
  const validade = tsMs(contrato.expiresAt);
  return contrato.status === 'expired' || (validade && validade <= Date.now()) ? 'expired' : 'pending';
}

function contratosSair() {
  if (!CT.cancelar) return;
  CT.sessao++;
  CT.cancelar();
  clearTimeout(CT.espera);
  Object.assign(CT, {lista: [], filtro: 'todos', busca: '', fase: 'carregando', cancelar: null});
  sec('contratos').replaceChildren();
}

function contratosOuvir() {
  const sessao = ++CT.sessao;
  const erro = () => {
    if (sessao !== CT.sessao) return;
    clearTimeout(CT.espera);
    CT.lista = [];
    CT.fase = 'erro';
    contratosPreencher();
  };
  CT.espera = setTimeout(erro, 12000);
  CT.cancelar = _db.collection('contratos').orderBy('createdAt', 'desc').limit(CT_LIMITE)
    .onSnapshot({includeMetadataChanges: true}, snap => {
      if (sessao !== CT.sessao || snap.metadata.fromCache) return;
      clearTimeout(CT.espera);
      CT.lista = snap.docs.map(doc => {
        const {title, clientName, clientEmail, status, createdAt, signedAt, expiresAt} = doc.data();
        return {id: doc.id, title, clientName, clientEmail, status, createdAt, signedAt, expiresAt};
      });
      CT.fase = 'pronto';
      contratosPreencher();
    }, erro);
}

function contratoLinha(contrato, status) {
  const id = encodeURIComponent(contrato.id);
  const data = tsMs(status === 'signed' ? contrato.signedAt : contrato.createdAt);
  const titulo = esc(contrato.title || 'Contrato sem título');
  const cliente = esc(contrato.clientName || contrato.clientEmail || 'Cliente sem nome');
  return `<li class="ct-linha" data-status="${status}">
    <a class="ct-detalhe" id="ct-detalhe-${esc(contrato.id)}" href="${CT_ORIGEM}?contrato=${id}" target="_blank" rel="noopener noreferrer" aria-label="Abrir ${titulo} em outra aba">
      <span class="ct-icone" aria-hidden="true">${ic('file')}</span>
      <span class="ct-nome"><strong>${titulo}</strong><span>${cliente}</span></span>
      <span class="ct-status">${CT_STATUS[status]}</span>
      ${data ? `<time datetime="${new Date(data).toISOString()}">${CT_DATA.format(data)}</time>` : ''}
      <span class="ct-seta" aria-hidden="true">${ic('arrow-square-out')}</span>
    </a>
    ${status === 'pending' ? `<button type="button" class="ct-copiar" data-a="contratoCopiar" data-v="${esc(contrato.id)}" aria-label="Copiar link de assinatura de ${titulo}" title="Copiar link de assinatura">${ic('link')}<span>Copiar link</span></button>` : ''}
  </li>`;
}

function contratosPreencher() {
  const painel = $('#ct-painel');
  if (!painel) return;
  const lista = CT.lista.map(contrato => [contrato, contratoStatus(contrato)]);
  const totais = {todos: lista.length, pending: 0, signed: 0, expired: 0};
  for (const [, status] of lista) totais[status]++;
  const busca = norm(CT.busca.trim());
  const visiveis = lista.filter(([contrato, status]) =>
    (CT.filtro === 'todos' || CT.filtro === status) &&
    norm([contrato.title, contrato.clientName, contrato.clientEmail].join(' ')).includes(busca)
  );

  mantemFoco(painel, () => {
    $('#ct-filtros').innerHTML = CT_FILTROS.map(([filtro, label, icon]) =>
      `<button type="button" class="ct-filtro" data-a="contratoFiltrar" data-v="${filtro}" aria-pressed="${CT.filtro === filtro}">
        ${ic(icon)}<span>${label}</span><strong>${totais[filtro]}</strong>
      </button>`).join('');
    $('#ct-controles').hidden = CT.fase !== 'pronto' || !lista.length;
    $('#ct-aviso').textContent = CT.fase === 'pronto' && lista.length ? nn(visiveis.length, 'contrato', 'contratos') : '';
    const resultado = $('#ct-resultado');
    resultado.setAttribute('aria-busy', String(CT.fase === 'carregando'));
    if (CT.fase === 'carregando') {
      resultado.innerHTML = '<p class="ct-vazio" role="status">Buscando contratos.</p>';
    } else if (CT.fase === 'erro') {
      resultado.innerHTML = `<div class="ct-vazio" role="status">${ic('warning-circle')}<strong>Não deu para carregar os contratos.</strong><button type="button" class="bt sec" data-a="contratoTentar">Tentar de novo</button></div>`;
    } else if (visiveis.length) {
      resultado.innerHTML = `<ul class="ct-lista">${visiveis.map(([contrato, status]) => contratoLinha(contrato, status)).join('')}</ul>`;
    } else {
      resultado.innerHTML = `<div class="ct-vazio">${ic('file')}<strong>${lista.length ? 'Nenhum contrato encontrado' : 'Nenhum contrato ainda'}</strong>
        <p>${lista.length ? 'Tente outro termo ou filtro.' : 'Envie um PDF e gere um link para o cliente assinar.'}</p></div>`;
    }
  });
}

R.contratos = () => {
  if (CT.cancelar) return;
  sec('contratos').innerHTML = `
    <div class="ct-topo">
      <div><h2>Contratos</h2><p>Envie PDFs para assinatura e acompanhe os retornos.</p></div>
      <a class="bt ct-novo" href="${CT_ORIGEM}?contrato=novo" target="_blank" rel="noopener noreferrer" aria-label="Novo contrato em outra aba">${ic('plus')}Novo contrato</a>
    </div>
    <div id="ct-painel">
      <div id="ct-controles" hidden>
        <div class="ct-filtros" id="ct-filtros" role="group" aria-label="Filtrar contratos por status"></div>
        <div class="ct-busca"><label class="busca">${ic('magnifying-glass')}<input type="search" data-in="contratoBuscar" placeholder="Buscar por título ou cliente" aria-label="Buscar por título ou cliente"></label>
          <span id="ct-aviso" aria-live="polite"></span></div>
      </div>
      <div id="ct-resultado"></div>
    </div>`;
  contratosPreencher();
  contratosOuvir();
};

IN.contratoBuscar = valor => {
  CT.busca = valor;
  contratosPreencher();
};
A.contratoFiltrar = filtro => {
  CT.filtro = filtro;
  contratosPreencher();
};
A.contratoTentar = () => {
  contratosSair();
  R.contratos();
};
A.contratoCopiar = async id => {
  const contrato = CT.lista.find(item => item.id === id);
  if (!contrato || contratoStatus(contrato) !== 'pending') return;
  const sessao = CT.sessao;
  try {
    await navigator.clipboard.writeText(`${CT_ORIGEM}#assinar?id=${encodeURIComponent(id)}`);
    if (sessao === CT.sessao) toast('Link de assinatura copiado.');
  } catch {
    if (sessao === CT.sessao) toast('Abra o contrato para copiar o link.', 3800, 'error');
  }
};
