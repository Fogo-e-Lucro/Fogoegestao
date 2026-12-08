const CMP_TIPOS = [
  ['vendedor', 'Vendedor'],
  ['nutricional', 'Consultoria nutricional'],
  ['fornecedor', 'Fornecedor'],
  ['outro', 'Outro']
];
const CMP = {st: 'ini', lista: [], busca: '', tipo: '', erro: '', versao: 0};
const cmParceirosPermitido = () => _auth.currentUser?.email === _ADMIN;
const cmParceirosColecao = () => _db.collection('comercial_parceiros');

function cmParceirosTela() {
  return `<div class="tool cmp-filtros">
<label class="busca">${ic('magnifying-glass')}<input type="search" data-in="cmparceirobusca" value="${esc(CMP.busca)}" placeholder="Buscar nome, empresa ou cidade" aria-label="Buscar parceiro"></label>
<select class="slc" data-ch="cmparceirotipo" aria-label="Tipo de parceiro">${opts([['', 'Todos os tipos'], ...CMP_TIPOS], CMP.tipo)}</select>
<button class="ib" data-a="cmparceiroatual" aria-label="Atualizar parceiros">${ic('arrows-clockwise')}</button>
</div><div id="cmp-lista"></div>`;
}

function cmParceiroCard(p) {
  const tipo = CMP_TIPOS.find(([valor]) => valor === p.tipo)?.[1];
  const detalhes = [tipo, p.empresa, p.cidade].filter(Boolean).join(' · ');
  const telefone = p.whatsapp && /^[1-9]\d{7,14}$/.test(p.whatsapp) ? p.whatsapp : '';
  const email = p.email ? encodeURIComponent(p.email).replace('%40', '@') : '';
  return `<article class="cmp-card"><div class="cmp-cab"><div>
<h3>${esc(p.nome)}</h3><p class="meta">${esc(detalhes)}</p></div>
<button class="ib" data-a="cmparceiroeditar" data-v="${esc(p.id)}" aria-label="Editar ${esc(p.nome)}">${ic('pencil-simple')}</button></div>
${p.notas ? `<p class="cmp-notas">${esc(p.notas)}</p>` : ''}
<div class="cmp-contato">
${telefone ? `<a class="bt tm-wa" href="https://wa.me/${telefone}" target="_blank" rel="noopener noreferrer">${ic('whatsapp-logo')}WhatsApp</a>` : ''}
${email ? `<a class="bt sec" href="mailto:${esc(email)}">${ic('envelope-simple')}E-mail</a>` : ''}
</div></article>`;
}

function cmParceirosPreenche() {
  const el = $('#cmp-lista');
  if (!el) return;
  const atualizar = sec('comercial').querySelector('[data-a="cmparceiroatual"]');
  atualizar.disabled = CMP.st === 'carregando';
  if (CMP.st === 'carregando' && !CMP.lista.length) {
    el.innerHTML = '<p class="vz" role="status">Carregando parceiros.</p>';
    return;
  }
  const erro = CMP.erro ? `<p class="meta" role="alert">${esc(CMP.erro)}</p>` : '';
  if (CMP.st === 'erro' && !CMP.lista.length) {
    el.innerHTML = `<div class="cmlg">${erro}<button class="bt sec" data-a="cmparceiroatual">Tentar de novo</button></div>`;
    return;
  }
  const busca = norm(CMP.busca.trim());
  const lista = CMP.lista.filter(p => (!CMP.tipo || CMP.tipo === p.tipo) &&
    norm([p.nome, p.empresa, p.cidade, p.whatsapp, p.email].join(' ')).includes(busca));
  if (!lista.length) {
    el.innerHTML = erro + (CMP.lista.length
      ? cmVazio('Nenhum parceiro encontrado', 'Ajuste a busca ou o tipo.')
      : cmVazio('Nenhum parceiro cadastrado', 'Use Novo parceiro para adicionar o primeiro contato.'));
    return;
  }
  lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  el.innerHTML = `${erro}<div class="cmp-grade">${lista.map(cmParceiroCard).join('')}</div>`;
}

async function cmParceirosCarrega() {
  if (!cmParceirosPermitido() || CMP.st === 'carregando') return;
  const sessao = CM.g, versao = CMP.versao;
  CMP.st = 'carregando';
  CMP.erro = '';
  cmParceirosPreenche();
  try {
    const dados = await cmParceirosColecao().get({source: 'server'});
    if (sessao !== CM.g) return;
    CMP.st = 'ok';
    if (versao !== CMP.versao) {
      return cmParceirosCarrega();
    }
    CMP.lista = dados.docs.map(doc => ({...doc.data(), id: doc.id}));
  } catch (erro) {
    if (sessao !== CM.g) return;
    CMP.st = 'erro';
    CMP.erro = erro.code === 'permission-denied'
      ? 'Use a conta principal da Fogo & Lucro com o e-mail verificado.'
      : 'Não deu para carregar os parceiros. Tente de novo.';
  }
  cmParceirosPreenche();
}

function cmParceirosSair() {
  Object.assign(CMP, {st: 'ini', lista: [], busca: '', tipo: '', erro: '', versao: 0});
  const gaveta = $('#gav');
  if (gaveta.querySelector('#cmp-form')) {
    gaveta.sujo = null;
    if (!gaveta.hidden) fecha(true);
    gaveta.replaceChildren();
  }
}

function cmParceiroForm(p) {
  if (!cmParceirosPermitido()) return;
  const editando = Boolean(p);
  const campo = (nome, rotulo, attrs) => `<label>${rotulo}<input name="${nome}" value="${esc(p?.[nome] || '')}" ${attrs}></label>`;
  abre(`${gh(ic('handshake'), 'Parceiros')}<h3>${editando ? 'Editar parceiro' : 'Novo parceiro'}</h3>
<form class="fm" id="cmp-form" data-f="cmparceirosalva" data-v="${esc(p?.id || '')}">
${campo('nome', 'Nome', 'required maxlength="160"')}
<div class="two"><label>Tipo<select name="tipo" required>${opts([['', 'Selecione'], ...CMP_TIPOS], p?.tipo || '')}</select></label>
${campo('empresa', 'Empresa', 'maxlength="160"')}</div>
${campo('cidade', 'Cidade', 'maxlength="120"')}
<p class="meta">Preencha o WhatsApp ou o e-mail.</p>
<div class="two">${campo('whatsapp', 'WhatsApp', 'type="tel" maxlength="30" placeholder="(85) 99999-9999"')}
${campo('email', 'E-mail', 'type="email" maxlength="254"')}</div>
<label>Observações<textarea name="notas" rows="3" maxlength="2000">${esc(p?.notas || '')}</textarea></label>
<button class="bt pri w" type="submit">Salvar parceiro</button></form>`);
  const form = $('#gav #cmp-form');
  form.parceiro = p;
  const inicial = JSON.stringify([...new FormData(form)]);
  $('#gav').sujo = () => JSON.stringify([...new FormData(form)]) !== inicial;
}

SUB.cmparceirosalva = async fd => {
  const form = $('#gav #cmp-form'), botao = form.querySelector('[type="submit"]');
  if (botao.disabled || !cmParceirosPermitido()) return;
  const p = Object.fromEntries([...fd].map(([k, valor]) => [k, valor.trim()]));
  if (!p.nome) return toast('Preencha o nome do parceiro.', 3500, 'error');
  if (!p.whatsapp && !p.email) return toast('Preencha o WhatsApp ou o e-mail.', 3500, 'error');
  if (p.whatsapp) {
    const numeros = p.whatsapp.replace(/\D/g, '');
    const internacional = p.whatsapp.startsWith('+') || numeros.length > 11;
    if (!(internacional ? /^[1-9]\d{7,14}$/ : /^[1-9]\d{9,10}$/).test(numeros)) {
      return toast('Confira o WhatsApp. Inclua o DDD ou use + com o código do país.', 4000, 'error');
    }
    p.whatsapp = internacional ? numeros : '55' + numeros;
  }
  const anterior = form.parceiro;
  if (anterior) {
    for (const k of Object.keys(p)) if (p[k] === (anterior[k] || '')) delete p[k];
    if (!Object.keys(p).length) { fecha(); return; }
  }
  botao.disabled = true;
  botao.textContent = 'Salvando';
  const sessao = CM.g;
  // Um novo cadastro mantém o mesmo ID se precisar repetir o envio após perder a conexão.
  const ref = anterior ? cmParceirosColecao().doc(anterior.id) : (form.novoRef ||= cmParceirosColecao().doc());
  try {
    if (anterior) await ref.update(p);
    else await ref.set(p);
  } catch {
    if (sessao !== CM.g) return;
    botao.disabled = false;
    botao.textContent = 'Salvar parceiro';
    return toast('Não deu para salvar o parceiro. Tente de novo.', 3500, 'error');
  }
  if (sessao !== CM.g) return;
  const atual = CMP.lista.find(item => item.id === ref.id);
  CMP.versao++;
  CMP.lista = [...CMP.lista.filter(item => item.id !== ref.id), {...atual, ...p, id: ref.id}];
  if ($('#gav #cmp-form') === form && !$('#gav').hidden) fecha();
  cmParceirosPreenche();
  cmParceirosCarrega();
  toast('Parceiro salvo.');
};

A.cmparceiroatual = cmParceirosCarrega;
A.cmparceironovo = () => cmParceiroForm();
A.cmparceiroeditar = id => {
  const parceiro = CMP.lista.find(p => p.id === id);
  if (parceiro) cmParceiroForm(parceiro);
};
IN.cmparceirobusca = v => { CMP.busca = v; cmParceirosPreenche(); };
CH.cmparceirotipo = v => { CMP.tipo = v; cmParceirosPreenche(); };
