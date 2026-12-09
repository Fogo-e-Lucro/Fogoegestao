const CT_ORIGEM = 'https://fogoegestao.com.br/';
const CT_API = 'https://fogoelucro.com.br/api/contratos';
const CT_PDF_MAXIMO = 3 * 1024 * 1024;
const CT_LIMITE = 100;
const CT_DATA = new Intl.DateTimeFormat('pt-BR', {day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Fortaleza'});
const CT_FILTROS = [
  ['todos', 'Todos', 'file'],
  ['pending', 'Aguardando', 'hourglass-medium'],
  ['signed', 'Assinados', 'check-circle'],
  ['encerrados', 'Encerrados', 'clock']
];
const CT_STATUS = {pending: 'Aguardando assinatura', signed: 'Assinado', expired: 'Expirado', refused: 'Recusado'};
const CT = {lista: [], remotos: [], recentes: new Map(), pagina: 0, temMais: false, faseRemota: 'carregando', teste: false,
  filtro: 'todos', busca: '', fase: 'carregando', cancelar: null, espera: null, sessao: 0};

function contratoStatus(contrato) {
  if (contrato.status === 'signed') return 'signed';
  if (contrato.status === 'refused') return 'refused';
  const validade = tsMs(contrato.expiresAt);
  return contrato.status === 'expired' || (validade && validade <= Date.now()) ? 'expired' : 'pending';
}

function contratosSair() {
  if (!CT.cancelar) return;
  CT.sessao++;
  CT.cancelar();
  clearTimeout(CT.espera);
  CT.recentes.clear();
  Object.assign(CT, {lista: [], remotos: [], pagina: 0, temMais: false, faseRemota: 'carregando', teste: false,
    filtro: 'todos', busca: '', fase: 'carregando', cancelar: null});
  sec('contratos').replaceChildren();
  if (!$('#gav').hidden && $('#gav').classList.contains('ct-gaveta')) fecha(true);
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

async function contratoApi(dados) {
  const usuario = _auth.currentUser;
  if (!usuario) throw new Error('sessao');
  const resposta = await fetch(CT_API, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Authorization: `Bearer ${await usuario.getIdToken()}`},
    body: JSON.stringify(dados)
  });
  if (dados.acao === 'baixar' && resposta.ok && resposta.headers.get('Content-Type')?.startsWith('application/pdf')) return resposta.blob();
  const json = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(json.erro || (resposta.status === 413 ? 'pdf_grande' : 'servico_indisponivel'));
  if (dados.acao === 'baixar') throw new Error('arquivo_invalido');
  return json;
}

async function contratosRemotos(pagina = 1) {
  const sessao = CT.sessao;
  CT.faseRemota = 'carregando';
  contratosPreencher();
  try {
    const retorno = await contratoApi({acao: 'listar', pagina});
    if (sessao !== CT.sessao) return;
    const carregados = new Map(CT.remotos.map(doc => [doc.id, doc]));
    const atualizados = new Map(pagina === 1 ? [] : carregados);
    for (const doc of retorno.contratos) {
      const anterior = carregados.get(doc.id);
      atualizados.set(doc.id, anterior?.status === 'signed' && doc.status === 'pending' ? anterior : doc);
      CT.recentes.delete(doc.id);
    }
    // A lista da ZapSign pode demorar a mostrar um contrato que acabou de ser criado.
    for (const [id, hora] of CT.recentes) {
      if (Date.now() - hora > 120000 || !carregados.has(id)) CT.recentes.delete(id);
      else atualizados.set(id, carregados.get(id));
    }
    CT.remotos = [...atualizados.values()];
    CT.pagina = pagina;
    CT.temMais = retorno.temMais;
    CT.teste = retorno.teste;
    CT.faseRemota = 'pronto';
  } catch (erro) {
    if (sessao !== CT.sessao) return;
    CT.faseRemota = erro.message;
    if (['sem_acesso', 'sessao', 'servico_desligado'].includes(erro.message)) {
      CT.remotos = [];
      CT.temMais = false;
    }
  }
  contratosPreencher();
}

function contratoLinha(contrato, status) {
  const data = tsMs(status === 'signed' ? contrato.signedAt : contrato.createdAt);
  const titulo = esc(contrato.title || 'Contrato sem título');
  const cliente = esc(contrato.clientName || contrato.clientEmail || 'Cliente sem nome');
  const id = esc(contrato.id);
  const antigo = !contrato.assinantes;
  const abreLinha = antigo
    ? `<a class="ct-detalhe" id="ct-detalhe-${id}" href="${CT_ORIGEM}?contrato=${encodeURIComponent(contrato.id)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir ${titulo} em outra aba">`
    : `<button type="button" class="ct-detalhe" data-a="contratoDetalhe" data-v="${id}" aria-label="Abrir ${titulo}">`;
  return `<li class="ct-linha" data-status="${status}">${abreLinha}
      <span class="ct-icone" aria-hidden="true">${ic('file')}</span>
      <span class="ct-nome"><strong>${titulo}</strong><span>${cliente}${antigo ? ' · Fluxo anterior' : ''}</span></span>
      <span class="ct-status">${CT_STATUS[status]}</span>
      ${data ? `<time datetime="${new Date(data).toISOString()}">${CT_DATA.format(data)}</time>` : ''}
      <span class="ct-seta" aria-hidden="true">${ic(antigo ? 'arrow-square-out' : 'caret-right')}</span>
    ${antigo ? '</a>' : '</button>'}</li>`;
}

function contratosPreencher() {
  const painel = $('#ct-painel');
  if (!painel) return;
  const lista = [...CT.remotos, ...CT.lista].sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt))
    .map(contrato => [contrato, contratoStatus(contrato)]);
  const filtroStatus = status => status === 'expired' || status === 'refused' ? 'encerrados' : status;
  const totais = {todos: lista.length, pending: 0, signed: 0, encerrados: 0};
  for (const [, status] of lista) totais[filtroStatus(status)]++;
  const busca = norm(CT.busca.trim());
  const visiveis = lista.filter(([contrato, status]) =>
    (CT.filtro === 'todos' || CT.filtro === filtroStatus(status)) &&
    norm([contrato.title, contrato.clientName, contrato.clientEmail, ...(contrato.assinantes || []).map(p => `${p.nome} ${p.email}`)].join(' ')).includes(busca)
  );

  mantemFoco(sec('contratos'), () => {
    const pronto = CT.faseRemota === 'pronto';
    const carregando = CT.faseRemota === 'carregando';
    $('#ct-novo').disabled = !pronto;
    $('#ct-servico').hidden = pronto && !CT.teste;
    if (pronto && CT.teste) $('#ct-servico').textContent = 'Modo de teste. Os documentos daqui são de demonstração.';
    else if (carregando) $('#ct-servico').textContent = 'Conectando ao serviço de assinatura.';
    else if (!pronto) $('#ct-servico').textContent = CT.faseRemota === 'sem_acesso' ? 'Sua conta ainda não tem acesso às novas assinaturas.' : 'Serviço de assinatura indisponível.';
    $('#ct-atualizar').disabled = carregando;
    $('#ct-mais').hidden = !CT.temMais;
    $('#ct-mais').disabled = carregando;
    $('#ct-filtros').innerHTML = CT_FILTROS.map(([filtro, label, icon]) =>
      `<button type="button" class="ct-filtro" data-a="contratoFiltrar" data-v="${filtro}" aria-pressed="${CT.filtro === filtro}">
        ${ic(icon)}<span>${label}</span><strong>${totais[filtro]}</strong>
      </button>`).join('');
    $('#ct-controles').hidden = !lista.length;
    $('#ct-aviso').textContent = lista.length ? nn(visiveis.length, 'contrato', 'contratos') : '';
    const resultado = $('#ct-resultado');
    const buscando = !lista.length && (CT.fase === 'carregando' || carregando);
    resultado.setAttribute('aria-busy', String(buscando));
    if (buscando) {
      resultado.innerHTML = '<p class="ct-vazio" role="status">Buscando contratos.</p>';
    } else if (!lista.length && CT.fase === 'erro' && !pronto) {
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
      <div class="ct-topo-acoes"><button type="button" id="ct-atualizar" class="bt sec" data-a="contratosAtualizar" aria-label="Atualizar contratos" title="Atualizar contratos">${ic('arrows-clockwise')}</button>
        <button type="button" id="ct-novo" class="bt ct-novo" data-a="contratoNovo" disabled>${ic('plus')}Novo contrato</button></div>
    </div>
    <div id="ct-painel">
      <p id="ct-servico" class="ct-servico" role="status" hidden></p>
      <div id="ct-controles" hidden>
        <div class="ct-filtros" id="ct-filtros" role="group" aria-label="Filtrar contratos por status"></div>
        <div class="ct-busca"><label class="busca">${ic('magnifying-glass')}<input type="search" data-in="contratoBuscar" placeholder="Buscar por título ou cliente" aria-label="Buscar por título ou cliente"></label>
          <span id="ct-aviso" aria-live="polite"></span></div>
      </div>
      <div id="ct-resultado"></div>
      <button type="button" id="ct-mais" class="bt sec" data-a="contratosMais" hidden>Carregar mais contratos</button>
    </div>`;
  contratosOuvir();
  contratosRemotos();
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
A.contratosAtualizar = () => contratosRemotos();
A.contratosMais = () => contratosRemotos(CT.pagina + 1);

A.contratoNovo = () => {
  if (CT.faseRemota !== 'pronto') return;
  const usuario = _auth.currentUser;
  abre(`${gh(ic('file'), 'Novo contrato')}
    ${CT.teste ? '<p class="ct-servico">Modo de teste. Use dados fictícios.</p>' : ''}
    <form class="fm ct-form" data-f="contratoCriar">
      <label>Título do contrato<input name="titulo" maxlength="140" required placeholder="Ex.: Gestão de marketing mensal"></label>
      <label>Restaurante ou empresa do cliente<input name="empresa" maxlength="80" required></label>
      <label class="ct-pdf">PDF do contrato
        <input name="pdf" type="file" accept="application/pdf,.pdf" data-ch="contratoPdf" required>
        <span class="ct-arquivo">${ic('file')}<span id="ct-arquivo-nome">Escolher PDF</span></span>
        <small>Até 3 MB.</small>
      </label>
      <fieldset><legend>Quem assina pelo cliente</legend>
        <label>Nome completo<input name="clienteNome" autocomplete="off" minlength="3" maxlength="120" required></label>
        <label>E-mail da pessoa que vai assinar<input name="clienteEmail" type="email" autocomplete="off" maxlength="254" required></label>
      </fieldset>
      <fieldset><legend>Quem assina pela Fogo &amp; Lucro</legend>
        <label>Nome completo<input name="agenciaNome" autocomplete="name" minlength="3" maxlength="120" value="${esc(usuario?.displayName)}" required></label>
        <label>E-mail da pessoa que vai assinar<input name="agenciaEmail" type="email" autocomplete="email" maxlength="254" value="${esc(usuario?.email)}" required></label>
      </fieldset>
      <p class="ct-orientacao">Cada link fica vinculado ao e-mail de quem assina e vence em 30 dias.</p>
      <p class="ct-form-erro" role="alert" hidden></p>
      <button class="bt ct-novo" type="submit">${ic('link')}Gerar links de assinatura</button>
    </form>`, true, 'ct-gaveta');
  const form = $('#gav .ct-form');
  form.pedido = crypto.randomUUID();
  const inicial = new FormData(form);
  $('#gav').sujo = () => [...new FormData(form)].some(([nome, valor]) => nome === 'pdf' ? valor.size > 0 : valor !== inicial.get(nome));
};

CH.contratoPdf = (_valor, campo) => { $('#ct-arquivo-nome').textContent = campo.files[0]?.name || 'Escolher PDF'; };

function contratoPdfBase64(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(leitor.result.split(',')[1]);
    leitor.onerror = () => reject(new Error('pdf_invalido'));
    leitor.readAsDataURL(arquivo);
  });
}

SUB.contratoCriar = async dados => {
  const form = $('#gav .ct-form');
  const botao = form?.querySelector('button[type="submit"]');
  if (!botao || botao.disabled || CT.faseRemota !== 'pronto') return;
  const erro = form.querySelector('.ct-form-erro');
  const informar = mensagem => { erro.textContent = mensagem; erro.hidden = false; };
  const arquivo = dados.get('pdf');
  const cliente = {nome: dados.get('clienteNome').trim(), email: dados.get('clienteEmail').trim().toLowerCase()};
  const agencia = {nome: dados.get('agenciaNome').trim(), email: dados.get('agenciaEmail').trim().toLowerCase()};
  if (!arquivo?.size) return informar('Escolha o PDF do contrato.');
  if (arquivo.size > CT_PDF_MAXIMO) return informar('O PDF precisa ter até 3 MB.');
  if (cliente.email === agencia.email) return informar('Use o e-mail de cada pessoa que vai assinar.');
  const mensagens = {dados_invalidos: 'Confira o título, a empresa e os dados de quem vai assinar.',
    pdf_invalido: 'Escolha um arquivo PDF válido.', pdf_grande: 'O PDF precisa ter até 3 MB.',
    sem_acesso: 'Sua conta não tem acesso a novas assinaturas.', sessao: 'Entre novamente para gerar os links.'};
  const sessao = CT.sessao;
  erro.hidden = true;
  botao.disabled = true;
  botao.textContent = 'Gerando links';
  try {
    const pdf = await contratoPdfBase64(arquivo);
    if (sessao !== CT.sessao || !form.isConnected) return;
    const {contrato} = await contratoApi({acao: 'criar', pedido: form.pedido, titulo: dados.get('titulo'), empresa: dados.get('empresa'), cliente, agencia, pdf});
    if (sessao !== CT.sessao) return;
    CT.recentes.set(contrato.id, Date.now());
    CT.remotos = [contrato, ...CT.remotos.filter(item => item.id !== contrato.id)];
    contratosPreencher();
    if (form.isConnected && !$('#gav').hidden) A.contratoDetalhe(contrato.id, null, true);
    toast('Contrato criado.');
  } catch (falha) {
    if (sessao !== CT.sessao || !form.isConnected) return;
    const mensagem = mensagens[falha.message];
    if (!mensagem) {
      botao.textContent = 'Criação sem confirmação';
      informar('Confira a lista de contratos antes de gerar os links novamente.');
      return;
    }
    botao.disabled = false;
    botao.textContent = 'Gerar links de assinatura';
    informar(mensagem);
  }
};

function contratoDetalhe(id, novo = false) {
  const contrato = CT.remotos.find(item => item.id === id);
  if (!contrato) return;
  const status = contratoStatus(contrato);
  const assinantes = contrato.assinantes.map((pessoa, i) => `<li>
    <div><strong>${esc(pessoa.nome)}</strong><span>${esc(pessoa.email)}</span></div>
    ${pessoa.assinou ? '<b>Assinou</b>' : ''}
    ${status === 'pending' && pessoa.link ? `<div class="ct-pessoa-acoes">
      <button type="button" class="bt sec" data-a="contratoCopiar" data-v="${i}" aria-label="Copiar link de ${esc(pessoa.nome)}">${ic('link')}Copiar link</button>
      <a class="bt sec" href="${esc(pessoa.link)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir link de ${esc(pessoa.nome)}">${ic('arrow-square-out')}Abrir</a>
    </div>` : ''}
    ${status === 'pending' && !pessoa.assinou && !pessoa.link ? '<span>Link indisponível. Atualize a lista de contratos.</span>' : ''}
  </li>`).join('');
  abre(`${gh(ic('file'), novo ? 'Links de assinatura' : 'Contrato')}
    <div id="ct-detalhe-conteudo" data-id="${esc(id)}" data-status="${status}">
      ${contrato.teste ? '<p class="ct-servico">Documento de teste.</p>' : ''}
      <h3>${esc(contrato.title)}</h3><p>${esc(contrato.clientName)}</p>
      <p class="ct-status">${CT_STATUS[status]}</p>
      ${status === 'pending' ? '<p class="ct-orientacao">Copie o link da pessoa que vai assinar e envie por WhatsApp ou e-mail.</p>' : ''}
      <ul class="ct-pessoas">${assinantes}</ul>
      ${contrato.temPdf ? `<button class="bt ct-novo" type="button" data-a="contratoBaixar" data-v="${esc(id)}">${ic('file')}Baixar PDF assinado e comprovante</button>` : ''}
      ${status === 'signed' && !contrato.temPdf ? '<p class="ct-orientacao">O PDF assinado ainda está sendo preparado. Atualize a lista em instantes.</p>' : ''}
    </div>`, true, 'ct-gaveta');
}

A.contratoDetalhe = async (id, _botao, novo = false) => {
  contratoDetalhe(id, novo);
  if (novo) return;
  const sessao = CT.sessao;
  const aberto = $('#ct-detalhe-conteudo');
  try {
    const {contrato} = await contratoApi({acao: 'detalhar', id});
    if (sessao !== CT.sessao) return;
    const atual = CT.remotos.findIndex(item => item.id === id);
    if (atual < 0) return;
    const mudou = JSON.stringify(CT.remotos[atual]) !== JSON.stringify(contrato);
    if (!mudou) return;
    CT.remotos[atual] = contrato;
    contratosPreencher();
    if (aberto?.isConnected && !$('#gav').hidden) contratoDetalhe(id);
  } catch {
    if (sessao === CT.sessao && aberto?.isConnected && !$('#gav').hidden) toast('Não deu para atualizar a situação deste contrato.', 3500, 'error');
  }
};

A.contratoBaixar = async (id, botao) => {
  if (botao.disabled) return;
  botao.disabled = true;
  const sessao = CT.sessao;
  try {
    const arquivo = await contratoApi({acao: 'baixar', id});
    if (sessao !== CT.sessao) return;
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'contrato-assinado.pdf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch {
    if (sessao === CT.sessao) toast('Não deu para baixar o PDF. Tente de novo.', 4000, 'error');
  } finally {
    if (botao.isConnected) botao.disabled = false;
  }
};

A.contratoCopiar = async posicao => {
  const id = $('#ct-detalhe-conteudo')?.dataset.id;
  const contrato = CT.remotos.find(item => item.id === id);
  const link = contrato?.assinantes[posicao]?.link;
  if (!link || contratoStatus(contrato) !== 'pending') return;
  const sessao = CT.sessao;
  try {
    await navigator.clipboard.writeText(link);
    if (sessao === CT.sessao) toast('Link de assinatura copiado.');
  } catch {
    if (sessao === CT.sessao) toast('Abra o link e copie pelo navegador.', 3800, 'error');
  }
};
