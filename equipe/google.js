/* Google: lista de perfis, avaliações, posts, números, perfil e análise.
   As chamadas ao Google e as contas (google_dados.js) vêm do app de hoje, sem mudar.
   Aqui moram só a tela e o estado dela. Todo nome novo começa com gm/GM.
   Nada é lido ou gravado antes de abrir a tela ou tocar num botão. */

/* estado: undefined = ainda não leu, null = lendo, false = falhou */
const GM = {ger: 0, st: undefined, erro: '', perfis: [], resumo: undefined, revs: undefined, pt: undefined, posts: {}, fotos: {}, d: {}, cur: null};
const GM_ESTR = {ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5};
const GM_CORES = ['#0d9488', '#2563eb', '#7c3aed', '#b45309', '#be185d', '#475569'];

const gmId = l => String(l?.name || '').split('/').pop();
const gmLoc = id => GM.perfis.find(l => gmId(l) === id) || null;
const gmD = id => GM.d[id] || (GM.d[id] = {});
const gmNota = v => Number(v).toFixed(1).replace('.', ',');
const gmMil = n => Number(n || 0).toLocaleString('pt-BR');
const gmEst = v => `<span class="est" role="img" aria-label="${gmNota(v)} de 5"><span style="width:${v * 20}%">★★★★★</span>★★★★★</span>`;
const gmHa = n => n <= 0 ? 'hoje' : n === 1 ? 'ontem' : `há ${n} dias`;
const gmIdade = t => Math.max(0, Math.ceil((new Date().setHours(0, 0, 0, 0) - new Date(t)) / 864e5));
const gmJunta = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l.join('');
/* foto de perfil do Google primeiro; sem ela, logo do cliente ou a letra */
const gmAv = (l, s) => { const f = GM.fotos[gmId(l)];
  return f ? `<img class="av" referrerpolicy="no-referrer" src="${esc(f)}" style="width:${s}px;height:${s}px" alt="">` : avC(cliPorNome(l?.title) || {nome: l?.title || 'Perfil'}, s); };
const gmK = (a, b, d, c = '') => `<div class="kpi"><div><span>${a}</span><b>${b}</b><small${c ? ` class="${c}"` : ''}>${d}</small></div></div>`;
const gmCarr = '<i class="carr" role="img" aria-label="Carregando"></i>';
const gmLi = ([ok, t, d]) => `<li class="${ok ? 'ok' : ''}">${ic(ok ? 'check-circle' : 'warning-circle')}<div><b>${esc(t)}</b>${!ok && d ? `<small>${esc(d)}</small>` : ''}</div></li>`;
const gmRevLoc = r => String(r.name || '').split('/locations/')[1]?.split('/')[0] || '';
const gmVolta = (t, extra = '') => `<div class="volta"><a class="vb" href="#google" aria-label="Voltar">${ic('caret-left')}</a><h2>${esc(t)}</h2>${extra}</div>`;

/* uma leitura por vez: guarda o resultado em d[k] e o erro em d[k+'E'], e redesenha no fim */
function gmLe(d, k, fn) {
  if (d[k] !== undefined) return;
  d[k] = null;
  fn().then(v => { d[k] = v; }, e => { d[k] = false; d[k + 'E'] = gmbErroTexto(e); }).then(pjScheduleRender);
}

/* o robô da VPS troca a janela do cartão de crédito por este aviso (a tela velha usava uma caixa escura com emoji) */
function gmbShowBillingAlert(servico) {
  toast(servico === 'dataforseo' ? 'Os créditos da DataForSEO acabaram. Recarregue em app.dataforseo.com/billing pra continuar.'
    : 'Os créditos do Google Cloud acabaram. Recarregue em console.cloud.google.com/billing pra continuar.', 9000, 'error');
}

/* conectar a conta Google: o servidor devolve o endereço de autorização, igual ao app de hoje */
async function gmConectar() {
  toast('Abrindo o Google', 2500, 'info');
  try {
    const {authorizeUrl} = await _cwFetch('gmb-oauth-start', {method: 'POST', body: '{}'});
    window.location.href = authorizeUrl;
  } catch (e) { showToast('warn', GMB_ERROS[e.code] || e.message); }
}
A.gconectar = gmConectar;

/* perfis da conta: as mesmas duas chamadas do app de hoje */
async function gmCarregaPerfis() {
  const ger = GM.ger;
  GM.st = null; GM.erro = '';
  try {
    const d = await gmbApi('https://mybusinessaccountmanagement.googleapis.com/v1/accounts');
    const locs = [];
    let falha = null;
    for (const acc of d.accounts || []) {
      try {
        // ponytail: só a primeira página (20 contas, 100 perfis cada); seguir o nextPageToken se a agência passar disso
        // o telefone vem dentro de phoneNumbers; pedir primaryPhone direto faz o Google recusar a lista inteira (400)
        const ld = await gmbApi(`https://mybusinessbusinessinformation.googleapis.com/v1/${acc.name}/locations?pageSize=100&readMask=name,title,storefrontAddress,regularHours,phoneNumbers,websiteUri,metadata,profile`);
        locs.push(...(ld.locations || []).map(l => ({...l, primaryPhone: l.phoneNumbers?.primaryPhone, _account: acc.name})));
      } catch (e) { falha = e; }
    }
    // sem nenhum perfil, mostra o que o Google disse em vez de "0 perfis"
    if (!locs.length && falha) throw falha;
    if (ger !== GM.ger) return;
    GM.perfis = locs; GM.st = true;
    gmCarregaResumo(); gmCarregaRevs(); gmCarregaPosts(); gmCarregaFotos();
  } catch (e) {
    if (ger !== GM.ger) return;
    GM.st = false; GM.erro = GMB_ERROS[e.code] || e.message;
    if (GM.perfis.length) showToast('error', GM.erro);
  }
  pjScheduleRender();
}

/* resumo que o robô grava em gmb_locations/{id}: nota no Google e as avaliações mais recentes
   (cada uma "updateTime|updateTime da resposta"; sem resposta termina em "|") */
async function gmCarregaResumo() {
  const ger = GM.ger;
  GM.resumo = null;
  try {
    const snap = await _db.collection('gmb_locations').get();
    if (ger !== GM.ger) return;
    GM.resumo = Object.fromEntries(snap.docs.map(d => [d.id, {
      reviews: Object.values(d.get('vistos') || {}).map(a => ({reviewReply: a.split('|')[1] || null})),
      media: d.get('averageRating'), total: d.get('totalReviewCount')}]));
  } catch (e) { console.warn('gmb_locations', e); if (ger === GM.ger) GM.resumo = false; }
  pjScheduleRender();
}

/* avaliações de todos os perfis: o robô grava em gmb_reviews a cada 30 minutos */
async function gmCarregaRevs() {
  const ger = GM.ger;
  GM.revs = null;
  try {
    // ponytail: as 100 mais recentes de todos os perfis; paginar se a agência passar disso
    const snap = await _db.collection('gmb_reviews').orderBy('updateTime', 'desc').limit(100).get();
    if (ger !== GM.ger) return;
    GM.revs = snap.docs.map(d => d.data());
  } catch (e) { console.warn('gmb_reviews', e); if (ger === GM.ger) GM.revs = false; }
  pjScheduleRender();
}

/* último post de cada perfil */
/* foto de perfil (ou logo) de cada perfil, pra trocar a letra nos cartões */
async function gmCarregaFotos() {
  const ger = GM.ger;
  // ponytail: a 1ª página de fotos (100); se a de perfil estiver além disso fica a letra
  await Promise.all(GM.perfis.map(async l => {
    try {
      const f = (await gmbApi(`${gmbV4(l)}/media?pageSize=100`)).mediaItems || [], cat = c => f.find(x => x.locationAssociation?.category === c);
      const x = cat('PROFILE') || cat('LOGO');
      if (x && ger === GM.ger) GM.fotos[gmId(l)] = x.thumbnailUrl || x.googleUrl;
    } catch {}
  }));
  if (ger === GM.ger) pjScheduleRender();
}
async function gmCarregaPosts() {
  const ger = GM.ger;
  GM.pt = null; GM.posts = {};
  // ponytail: um pedido por perfil, todos juntos, e só a 1ª página (100 posts); em lotes se a cota por minuto apertar
  const res = await Promise.all(GM.perfis.map(async l => {
    try { return {l, ps: (await gmbApi(`${gmbV4(l)}/localPosts?pageSize=100`)).localPosts || []}; }
    catch (e) { return {l, e}; }
  }));
  if (ger !== GM.ger) return;
  const agora = Date.now();
  res.forEach(({l, ps, e}) => {
    if (e) { GM.posts[gmId(l)] = {erro: gmbErroTexto(e)}; return; }
    const u = ps.reduce((a, x) => String(x.createTime || '') > String(a?.createTime || '') ? x : a, null);
    GM.posts[gmId(l)] = {ult: u?.createTime || null, tipo: u ? GMB_POST_TIPO[u.topicType] || 'post' : '', estado: u?.state || '',
      n30: ps.filter(x => agora - new Date(x.createTime) < 30 * 864e5).length};
  });
  GM.pt = true;
  pjScheduleRender();
}
/* depois de publicar ou apagar um post, a lista de "último post" e a de cada perfil são lidas de novo */
function gmLimpaPosts() { GM.pt = undefined; GM.posts = {}; Object.values(GM.d).forEach(d => { d.ps = undefined; }); if (GM.st === true) gmCarregaPosts(); }

A.gatu = () => {
  GM.ger++;
  GM.st = GM.resumo = GM.revs = GM.pt = undefined; GM.posts = {}; GM.d = {};
  _gmbNumCache = {};
  pjScheduleRender();
};

/* números de um perfil na lista: vêm do que o robô gravou, então valem pras avaliações mais recentes */
function gmRes(l) {
  const id = gmId(l), r = GM.resumo?.[id], rv = (GM.revs || []).filter(x => gmRevLoc(x) === id || (!gmRevLoc(x) && x.locTitle === l.title));
  const sem = rv.filter(x => !x.reviewReply);
  return {n: sem.length, ng: sem.filter(x => GM_ESTR[x.starRating] <= 2).length,
    mes: rv.filter(x => Date.now() - new Date(x.createTime) < 30 * 864e5).length, media: r?.media || 0, total: r?.total || 0, rv: r?.reviews || null};
}

/* histórico da nota: um ponto por dia, guardado neste navegador, igual ao app de hoje */
const gmHistKey = l => 'gmbHistory_' + (l.name || '').replace(/\//g, '_');
function gmHist(l) { try { return JSON.parse(localStorage.getItem(gmHistKey(l)) || '[]'); } catch (e) { return []; } }
function gmGravaHist(l, rv) {
  try {
    const h = gmHist(l), ns = rv.filter(r => r.starRating).map(r => GM_ESTR[r.starRating] || 0);
    const media = l._nota ? +l._nota.media.toFixed(2) : ns.length ? +(ns.reduce((a, b) => a + b, 0) / ns.length).toFixed(2) : null;
    const hoje = new Date().toISOString().slice(0, 10), i = h.findIndex(x => x.date === hoje), e = {date: hoje, rating: media, score: gmbCalcScore(l, rv)};
    if (i >= 0) h[i] = e; else h.push(e);
    h.sort((a, b) => a.date.localeCompare(b.date));
    while (h.length > 90) h.shift();
    localStorage.setItem(gmHistKey(l), JSON.stringify(h));
  } catch (e) {}
}

/* avaliações de um perfil: as 50 mais recentes, direto do Google; a nota e o total vêm à parte */
async function gmRevsGet(l) {
  try {
    const rd = await gmbApi(`${gmbV4(l)}/reviews?pageSize=50`);
    const rv = (rd.reviews || []).slice().sort((a, b) => String(b.createTime).localeCompare(String(a.createTime)));
    l._nota = rd.totalReviewCount && rd.averageRating ? {media: rd.averageRating, total: rd.totalReviewCount} : null;
    gmGravaHist(l, rv); // só com a lista lida: sem isso o histórico gravava nota vazia no dia
    return rv;
  } catch (e) { l._nota = null; throw e; }
}

/* ---------- lista de perfis ---------- */
function gmTopo(sub) {
  return `<div class="topo"><div><h2>Perfil no Google</h2><p>${sub}</p></div><button class="bt sec" data-a="gatu">${ic('arrows-clockwise')}Atualizar</button><a class="bt sec" href="#google-pre">${ic('magnifying-glass')}Pré-análise</a><button class="bt pri" data-a="gpost">${ic('plus')}Novo post</button></div>`;
}

function gmConexao() {
  if (GM.st !== false) return `<div class="topo"><div><h2>Perfil no Google</h2><p>Buscando os perfis da conta Google</p></div></div><p class="vz spn">Carregando.</p>`;
  return `<div class="topo"><div><h2>Perfil no Google</h2><p>Avaliações, posts e números dos perfis dos clientes</p></div></div>
<div class="card gcx"><span class="ajc" style="--c:#2563eb">${ic('google-logo')}</span><div><h3>Conta Google</h3><p>${esc(GM.erro || 'Conecte a conta Google que administra os perfis.')}</p></div><button class="bt sec" data-a="gatu">${ic('arrows-clockwise')}Tentar de novo</button><button class="bt pri" data-a="gconectar">${ic('plug')}Conectar conta Google</button></div>`;
}

function gmLista() {
  const rs = GM.perfis.map(l => ({l, id: gmId(l), r: gmRes(l)})), pronto = GM.revs && GM.revs !== null;
  const sem = rs.reduce((s, x) => s + x.r.n, 0), nP = rs.filter(x => x.r.n).length;
  const nt = rs.filter(x => x.r.media > 0), media = nt.length ? nt.reduce((s, x) => s + x.r.media, 0) / nt.length : 0;
  const somaT = rs.reduce((s, x) => s + (x.r.total || 0), 0);
  const parados = GM.pt === true ? rs.filter(x => GM.posts[x.id] && !GM.posts[x.id].erro && (GM.posts[x.id].ult == null || gmIdade(GM.posts[x.id].ult) >= 7)) : [];
  const mes = rs.reduce((s, x) => s + x.r.mes, 0), tot = (GM.revs || []).length;
  const ord = rs.slice().sort((a, b) => b.r.ng - a.r.ng || b.r.n - a.r.n || gmIdade(GM.posts[b.id]?.ult || new Date()) - gmIdade(GM.posts[a.id]?.ult || new Date()));
  const card = ({l, id, r}, k) => {
    const p = GM.posts[id], d = p?.ult ? gmIdade(p.ult) : 0, ok = GM.pt === true && !p?.erro;
    const ult = GM.pt !== true ? gmCarr : p?.erro ? 'Sem dados' : p?.ult ? cap(gmHa(d)) : 'Nenhum post';
    const qd = ok && (!p?.ult || d >= 10) ? 'ruim' : ok && d >= 7 ? 'meh' : '';
    const pill = !pronto ? '' : r.n ? `<span class="gpill ${r.ng ? 'risco' : 'atencao'}">${r.n} sem resposta</span>` : `<span class="gpill ok">${ic('check')}Em dia</span>`;
    return `<a class="gcard" style="--i:${k}" href="#google-${esc(id)}"><div class="gc1">${gmAv(l, 46)}<b>${esc(l.title || 'Perfil')}</b>${pill}</div>
<div class="gc2"><strong${r.media ? ` data-n="${r.media.toFixed(1)}"` : ''}>${r.media ? gmNota(r.media) : '-'}</strong><div>${r.media ? gmEst(r.media) : ''}<small>${r.total ? gmMil(r.total) + (r.total === 1 ? ' avaliação' : ' avaliações') : 'Sem nota no Google'}</small></div></div>
<div class="gc3">${ic('megaphone')}<span>Último post</span><em class="${qd}">${ult}</em>${ic('caret-right')}</div></a>`;
  };
  const st = ([a, b, c], k) => `<div style="--i:${k}"><span>${a}</span><b${typeof b === 'number' ? ` data-n="${b}"` : ''}>${b}</b><small>${c}</small></div>`;
  const hero = `<div class="ghero"><div class="gh1"><span class="ggl">${ic('google-logo')}</span><div><span class="gmk">Nota média dos perfis</span><div class="gmn"><strong${media ? ` data-n="${media.toFixed(1)}"` : ''}>${media ? gmNota(media) : '-'}</strong>${media ? gmEst(media) : ''}</div><small>${somaT ? `<span data-n="${somaT}">${gmMil(somaT)}</span> avaliações no Google, ` : ''}${nn(nt.length, 'perfil', 'perfis')} com nota</small></div></div>
<div class="gh2">${[['Sem resposta', pronto ? sem : gmCarr, pronto ? (nP ? `em ${nn(nP, 'perfil', 'perfis')}` : 'tudo respondido') : ''],
    ['Sem post há 7 dias', GM.pt === true ? parados.length : gmCarr, parados.length ? (parados.length > 3 ? nn(parados.length, 'perfil', 'perfis') : esc(gmJunta(parados.map(x => x.l.title || 'Perfil')))) : GM.pt === true ? 'todos em dia' : ''],
    ['Avaliações no mês', pronto ? (tot >= 100 && mes === tot ? mes + '+' : mes) : gmCarr, 'nos últimos 30 dias']].map(st).join('')}</div></div>`;
  return gmTopo(`${nn(rs.length, 'perfil', 'perfis')}${pronto ? ', ' + nn(sem, 'avaliação sem resposta', 'avaliações sem resposta') : ''}`)
    + hero + `<div class="gcards">${ord.map(card).join('')}</div>
<p class="fnota">Os números de avaliações contam as ${pronto ? tot : 100} mais recentes de todos os perfis, que o robô puxa do Google a cada 30 minutos. Dentro de cada perfil a lista vem direto do Google. <button class="u" data-a="gconectar">Conectar outra conta Google</button></p>`;
}

/* nota grande e as estrelas das avaliações lidas, no topo de um perfil */
function gmPerfHero(n, d, ult) {
  const rv = Array.isArray(d.rv) ? d.rv : [], dist = [5, 4, 3, 2, 1].map(s => rv.filter(r => gmEstR(r) === s).length), mx = Math.max(1, ...dist);
  const semR = rv.filter(r => !r.reviewReply).length;
  const sub = n ? `${gmMil(n.total)} ${n.total === 1 ? 'avaliação' : 'avaliações'}${ult}` : d.rv === null ? 'Buscando as avaliações no Google' : `Sem nota no Google${ult}`;
  return `<div class="ghero gperf"><div class="gh1"><span class="ggl">${ic('google-logo')}</span><div><span class="gmk">Nota no Google</span><div class="gmn"><strong${n ? ` data-n="${n.media.toFixed(1)}"` : ''}>${n ? gmNota(n.media) : '-'}</strong>${n ? gmEst(n.media) : ''}</div><small>${sub}</small></div></div>
${rv.length ? `<div class="gdist">${dist.map((q, i) => `<div style="--i:${i}"><span>${5 - i} ★</span><i><u style="width:${q / mx * 100}%"></u></i><b>${q}</b></div>`).join('')}<small>Nas ${rv.length} avaliações mais recentes${semR ? ', ' + semR + ' sem resposta' : ''}</small></div>` : ''}</div>`;
}

/* ---------- um perfil ---------- */
const GM_ABAS = [['aval', 'Avaliações'], ['posts', 'Posts'], ['num', 'Números'], ['anal', 'Análise'], ['perfil', 'Perfil']];
function gmPerfilTela(id) {
  const l = gmLoc(id);
  if (!l) return gmVolta('Perfil não encontrado') + '<p class="vz">Esse perfil não está na conta Google conectada. Volte e escolha outro.</p>';
  const d = gmD(id), n = l._nota, p = GM.posts[id];
  gmLe(d, 'rv', () => gmRevsGet(l));
  const ult = GM.pt !== true || p?.erro ? '' : p?.ult ? ' · último post ' + gmHa(gmIdade(p.ult)) : ' · nenhum post ainda';
  const corpo = {aval: gmAval, posts: gmPostsAba, num: gmNum, anal: gmAnal, perfil: gmPerfilAba}[S.ga] || gmAval;
  return `<div class="volta"><a class="vb" href="#google" aria-label="Voltar">${ic('caret-left')}</a>${gmAv(l, 44)}<h2>${esc(l.title || 'Perfil')}</h2><button class="bt pri" data-a="gpost" data-v="${esc(id)}">${ic('plus')}Novo post</button></div>
${gmPerfHero(n, d, ult)}
<div class="abas-w"><div class="abas" role="tablist">${GM_ABAS.map(([k, t]) => `<button class="${S.ga === k ? 'on' : ''}" role="tab" aria-selected="${S.ga === k}" data-a="gaba" data-v="${k}">${t}</button>`).join('')}</div></div>
${corpo(l, d)}`;
}
A.gaba = k => { S.ga = k; pjScheduleRender(); };
A.gf = k => { S.gf = k; if (GM.cur) delete gmD(GM.cur).mais; pjScheduleRender(); };

R.google = id => {
  if (GM.st === undefined) gmCarregaPerfis();
  if (id !== GM.cur) { GM.cur = id; S.ga = 'aval'; S.gf = 'todas'; }
  const el = sec('google'), pre = id === 'pre' || !!id?.startsWith('pre-'), ok = pre || GM.st === true && GM.perfis.length > 0;
  el.innerHTML = pre ? gmPreTela(id.slice(4)) : GM.perfis.length ? (id ? gmPerfilTela(id) : gmLista()) : gmConexao();
  gmMapaMonta();
  // movimento só quando a tela aparece ou o conteúdo muda de verdade, nunca a cada redesenho
  const k1 = ok ? (pre ? 'pre' : id || 'lista') : '', k2 = pre ? (GM.pre?.p && GM.pre.viz != null ? 'pre|' + GM.pre.p.id : '') : ok && id ? `${id}|${S.ga}|${S.gf}|${Array.isArray(gmD(id).rv)}` : '';
  const a1 = !!k1 && GM.an1 !== k1, a2 = !!k2 && GM.an2 !== k2;
  if (k1) GM.an1 = k1;
  if (k2) GM.an2 = k2;
  el.classList.toggle('gm-an1', a1); el.classList.toggle('gm-an2', a2);
  if ((a1 || pre && a2) && !calmo()) gmConta(el);
  if (pre && a1 && id === 'pre') $('#gpq')?.focus();
};
addEventListener('hashchange', () => { if (!location.hash.startsWith('#google')) GM.an1 = GM.an2 = ''; });

/* números que sobem do zero até o valor, na primeira vez que a tela aparece */
function gmConta(el) {
  el.querySelectorAll('[data-n]').forEach(x => {
    const fim = +x.dataset.n, dec = x.dataset.n.includes('.'), t0 = performance.now();
    const passo = t => {
      const p = Math.min(1, (t - t0) / 900), v = fim * (1 - (1 - p) ** 3);
      x.textContent = dec ? gmNota(v) : gmMil(Math.round(v));
      if (p < 1 && x.isConnected) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  });
}

/* ---------- IA: a mesma chamada do app de hoje (Claude Haiku direto do navegador), com o custo anotado ---------- */
async function gmIa(prompt, max) {
  const chave = getClaudeKey();
  if (!chave) { showToast('warn', 'A chave da IA não está configurada. Fale com o administrador.'); return ''; }
  const res = await fetch('https://api.anthropic.com/v1/messages', {method: 'POST',
    headers: {'x-api-key': chave, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true'},
    body: JSON.stringify({model: 'claude-haiku-4-5-20251001', max_tokens: max, messages: [{role: 'user', content: prompt}]})});
  const d = await res.json();
  fgIaCusto('google', d);
  return d.content?.[0]?.text?.trim() || '';
}
/* botão que espera a IA: desliga e troca o texto até voltar */
async function gmEspera(btn, texto, fn) {
  const velho = btn.innerHTML;
  btn.disabled = true; btn.textContent = texto;
  try { await fn(); } finally { btn.disabled = false; btn.innerHTML = velho; }
}

/* ---------- avaliações de um perfil ---------- */
const gmRevId = r => r.reviewId || String(r.name || '').split('/').pop();
const gmEstR = r => GM_ESTR[r.starRating] || 0;
const gmRevAchar = id => (gmD(GM.cur).rv || []).find(r => gmRevId(r) === id) || null;
const GM_FILTROS = [['todas', 'Todas'], ['sem', 'Sem resposta'], ['neg', 'Negativas']];
const gmFiltra = (rv, f) => f === 'sem' ? rv.filter(r => !r.reviewReply) : f === 'neg' ? rv.filter(r => gmEstR(r) > 0 && gmEstR(r) <= 2) : rv;

function gmCard(r, i) {
  const s = gmEstR(r), nome = r.reviewer?.displayName || 'Cliente', rep = r.reviewReply?.comment, id = esc(gmRevId(r));
  const tag = rep ? '' : `<span class="gpill ${s && s <= 2 ? 'risco' : 'atencao'}">Sem resposta</span>`;
  return `<div class="rev${rep ? '' : ' pend'}" style="--i:${i}"><div class="rh"><span class="pa" style="--pc:${GM_CORES[i % GM_CORES.length]};--s:40px">${esc(nome.charAt(0).toUpperCase())}</span><div class="rn"><b>${esc(nome)}</b><em>${r.createTime ? cap(gmHa(gmIdade(r.createTime))) : ''}</em></div>${tag}</div>
${s ? `<div class="rs">${gmEst(s)}</div>` : ''}
<p class="rt${r.comment ? '' : ' rvz'}">${r.comment ? esc(r.comment) : 'Deixou só as estrelas, sem texto.'}</p>
${rep ? `<div class="rr"><b>${ic('storefront')}Resposta do restaurante</b>${esc(rep)}</div>` : ''}
<button class="bt ${rep ? 'sec' : 'pri'} rb" data-a="gresp" data-v="${id}">${ic(rep ? 'pencil-simple' : 'arrow-bend-up-left')}${rep ? 'Editar resposta' : 'Responder'}</button></div>`;
}

function gmAval(l, d) {
  const id = gmId(l);
  if (d.rv === undefined || d.rv === null) return '<p class="vz spn">Carregando as avaliações no Google.</p>';
  if (d.rv === false) return `<p class="vz">${esc(d.rvE || 'As avaliações não vieram.')}</p><button class="bt sec" data-a="gtent" data-v="${esc(id)}">${ic('arrows-clockwise')}Tentar de novo</button>`;
  const rv = d.rv, lista = gmFiltra(rv, S.gf), n = d.mais || 10, nt = l._nota?.total;
  const chips = GM_FILTROS.map(([k, t]) => `<button class="chip ${S.gf === k ? 'on' : ''}" data-a="gf" data-v="${k}">${t}<span class="q">${gmFiltra(rv, k).length}</span></button>`).join('');
  return `<div class="segs gsg">${chips}</div>
<div class="revs">${lista.slice(0, n).map(gmCard).join('') || '<p class="vz">Nenhuma avaliação encontrada para esse filtro.</p>'}</div>
${lista.length > n ? `<button class="bt sec" data-a="gmais" data-v="${esc(id)}">Ver mais (faltam ${lista.length - n})</button>` : ''}
${nt > rv.length ? `<p class="fnota">O Google tem ${gmMil(nt)} avaliações neste perfil. Esta lista mostra as ${rv.length} mais recentes.</p>` : ''}`;
}
A.gtent = id => { const d = gmD(id); delete d.rv; delete d.rvE; pjScheduleRender(); };
A.gmais = id => { const d = gmD(id); d.mais = (d.mais || 10) + 10; pjScheduleRender(); };

/* janela de resposta: Responder, Editar resposta, modelo e sugestão da IA */
A.gresp = id => {
  const r = gmRevAchar(id), l = gmLoc(GM.cur);
  if (!r || !l) return;
  const nome = r.reviewer?.displayName || 'Cliente', s = gmEstR(r);
  abre(`${gh(gmAv(l, 22), nome)}<h3>${r.reviewReply ? 'Editar resposta de' : 'Responder'} ${esc(nome)}</h3>
<p class="meta">${s ? gmEst(s) : ''}${r.createTime ? ' ' + new Date(r.createTime).toLocaleDateString('pt-BR') : ''}</p>
<div class="leg"><b>Avaliação</b>${r.comment ? esc(r.comment) : 'Sem texto na avaliação'}</div>
<form class="fm" data-f="gresp"><input type="hidden" name="i" value="${esc(id)}">
<label>Sua resposta<textarea name="r" required maxlength="4000" placeholder="Escreva como a loja responderia">${esc(r.reviewReply?.comment || '')}</textarea></label>
<div class="two"><button class="bt sec rb" type="button" data-a="gmod" data-v="${esc(id)}">Usar modelo</button><button class="bt sec rb" type="button" data-a="gsugR" data-v="${esc(id)}">${ic('lightbulb')}Sugerir resposta</button></div>
<button class="bt pri w" type="submit">Publicar resposta</button></form>`);
};

A.gmod = (id, el) => {
  const r = gmRevAchar(id), l = gmLoc(GM.cur), t = el.form?.elements.r;
  if (!r || !t) return;
  const s = gmEstR(r) || 3, nome = r.reviewer?.isAnonymous ? '' : (r.reviewer?.displayName || '').split(' ')[0];
  t.value = GMB_MODELOS[s >= 4 ? 'boa' : s === 3 ? 'media' : 'ruim'].replace('{oi}', nome ? `Oi, ${nome}` : 'Oi').replace('{restaurante}', r.locTitle || l?.title || '');
  t.focus();
};

A.gsugR = (id, el) => {
  const r = gmRevAchar(id), t = el.form?.elements.r;
  if (!r || !t) return;
  const name = r.reviewer?.displayName || 'Cliente', stars = gmEstR(r) || 3, comment = r.comment || '', tone = stars >= 4 ? 'positiva' : stars >= 3 ? 'neutra' : 'negativa';
  const prompt = `Você é um gerente de restaurante respondendo avaliações do Google Meu Negócio.
Cliente: ${name}
Avaliação (${stars} estrelas, tom ${tone}): "${comment || 'Sem texto'}"

Escreva uma resposta profissional, calorosa e personalizada:
- Chame o cliente pelo primeiro nome (${name.split(' ')[0]})
- Se positiva: agradeça com entusiasmo, mencione algo específico do comentário
- Se negativa: peça desculpas sinceras, ofereça solução, mostre que vai melhorar
- Se sem texto: agradeça pela avaliação e convide a voltar
- Máximo 4 linhas, tom humano (não robótico)
- Sem travessão (—): use ponto ou vírgula
- Assine com o nome do restaurante no final

Retorne APENAS o texto da resposta, sem explicações.`;
  gmEspera(el, 'Gerando resposta', async () => {
    try { const x = await gmIa(prompt, 300); if (x) { t.value = x; t.focus(); } }
    catch (e) { showToast('error', 'Erro ao chamar IA: ' + e.message); }
  });
};

SUB.gresp = async fd => {
  const r = gmRevAchar(fd.get('i')), txt = String(fd.get('r') || '').trim(), btn = $('#gav button[type=submit]');
  if (!r) return;
  if (!txt) { showToast('warn', 'Escreva uma resposta antes de publicar.'); return; }
  if (btn) btn.disabled = true;
  try {
    // review.name já vem completo da v4: accounts/{a}/locations/{l}/reviews/{r}
    await gmbApi(`https://mybusiness.googleapis.com/v4/${r.name}/reply`, {method: 'PUT', body: JSON.stringify({comment: txt})});
    r.reviewReply = {comment: txt, updateTime: new Date().toISOString()};
    // a lista de todos os perfis vem do Firestore; o robô confirma com o Google na rodada seguinte
    _db.collection('gmb_reviews').doc(r.reviewId || r.name.split('/').pop()).update({reviewReply: r.reviewReply}).catch(() => {});
    const g = (GM.revs || []).find(x => x.name === r.name);
    if (g) g.reviewReply = r.reviewReply;
    showToast('success', 'Resposta publicada no Google');
    fecha();
    pjScheduleRender();
  } catch (e) { showToast('error', e.message); if (btn) btn.disabled = false; }
};

/* ---------- posts de um perfil ---------- */
const GM_CTA = [['', 'Sem botão'], ['BOOK', 'Reservar'], ['ORDER', 'Fazer pedido'], ['SHOP', 'Comprar'], ['LEARN_MORE', 'Saiba mais'], ['SIGN_UP', 'Inscrever-se'], ['CALL', 'Ligar']];
const gmPostId = p => String(p.name || '').split('/').pop();
const gmPostAchar = id => (gmD(GM.cur).ps?.[0] || []).find(p => gmPostId(p) === id) || null;
const gmDH = d => d ? gmbDiaHora(d) : 'um horário que não veio';

/* os publicados vêm do Google; os agendados, do Firestore (o robô da VPS publica a cada 30 minutos) */
function gmPostsAba(l, d) {
  const id = gmId(l);
  // ponytail: só a 1ª página (100 posts); os agendados que não vieram aparecem como aviso, sem travar a lista
  gmLe(d, 'ps', () => Promise.all([
    gmbApi(`${gmbV4(l)}/localPosts?pageSize=100`).then(x => (x.localPosts || []).slice().sort((a, b) => String(b.createTime).localeCompare(String(a.createTime)))),
    _db.collection('gmb_posts_agendados').where('loc', '==', l.name).get()
      .then(s => s.docs.map(x => ({...x.data(), id: x.id, quando: x.get('quando')?.toDate()})).sort((a, b) => (a.quando || 0) - (b.quando || 0))).catch(() => null)]));
  if (d.ps === undefined || d.ps === null) return '<p class="vz spn">Carregando os posts no Google.</p>';
  if (d.ps === false) return `<p class="vz">${esc(d.psE || 'Os posts não vieram.')}</p><button class="bt sec" data-a="gtentP" data-v="${esc(id)}">${ic('arrows-clockwise')}Tentar de novo</button>`;
  const [pub, ag] = d.ps;
  return `${ag === null ? '<p class="fnota">Os posts agendados não vieram agora. Toque em Atualizar pra tentar de novo.</p>' : ag.length
    ? `<div class="sep"><b>Agendados</b><span>${ag.length}, saem até 30 minutos depois do horário marcado</span></div><div class="gps">${ag.map(gmPostAg).join('')}</div>` : ''}
<div class="sep"><b>Posts no Google</b><span>${nn(pub.length, 'post', 'posts')}</span><button class="bt sec" data-a="gtentP" data-v="${esc(id)}">${ic('arrows-clockwise')}Atualizar</button></div>
${pub.length ? `<div class="gps">${pub.map(gmPostPub).join('')}</div>` : '<p class="vz">Nenhum post no perfil ainda.</p>'}`;
}
A.gtentP = id => { const d = gmD(id); d.ps = undefined; delete d.psE; pjScheduleRender(); };

const gmPostFoto = u => gmbImgOk(u) ? `<img src="${esc(u)}" alt="" loading="lazy">` : `<span class="gpn">${ic('image')}</span>`;
function gmPostPub(p) {
  const id = esc(gmPostId(p)), q = gmbQuando(p), est = GMB_POST_ESTADO[p.state] || '', m = p.media?.[0];
  return `<div class="gp">${gmPostFoto(m && (m.googleUrl || m.sourceUrl))}<div><div class="gpt"><span class="pill">${esc(GMB_POST_TIPO[p.topicType] || 'Post')}</span>${q ? `<span class="rv gr">${esc(q)}</span>` : ''}${est ? `<span class="rv ${p.state === 'REJECTED' ? 'rj' : p.state === 'LIVE' ? '' : 'am'}">${esc(est)}</span>` : ''}</div>
${p.event?.title ? `<b class="gpm">${esc(p.event.title)}</b>` : ''}<p>${esc(p.summary || '')}</p>
<div class="gpa">${gmbUrlOk(p.searchUrl) ? `<a class="u" href="${esc(p.searchUrl)}" target="_blank" rel="noopener">Ver no Google</a>` : ''}${GMB_POST_TIPO[p.topicType] ? `<button class="u" data-a="gpedit" data-v="${id}">Editar</button>` : ''}<button class="u rm" data-a="gpdel" data-v="${id}">Apagar</button></div></div></div>`;
}
function gmPostAg(a) {
  const b = a.body || {}, ag = a.estado === 'agendado';
  return `<div class="gp">${gmPostFoto(b.media?.[0]?.sourceUrl)}<div><div class="gpt"><span class="pill">${esc(GMB_POST_TIPO[b.topicType] || 'Post')}</span><span class="rv ${a.estado === 'falhou' ? 'rj' : 'am'}">${ic('clock')}${esc(GMB_AGENDADO[a.estado] || 'Agendado')}: ${esc(gmDH(a.quando))}</span></div>
${b.event?.title ? `<b class="gpm">${esc(b.event.title)}</b>` : ''}<p>${esc(b.summary || '')}</p>
${a.erro ? `<p class="fnota">O Google respondeu: ${esc(a.erro)}</p>` : ''}
<div class="gpa"><button class="u rm" data-a="gpcanc" data-v="${esc(a.id)}">${ag ? 'Cancelar agendamento' : 'Tirar da lista'}</button></div></div></div>`;
}

/* 404 sem motivo conhecido numa ação de um post = o post saiu do perfil, não o perfil; a lista é lida de novo */
function gmErroAcao(e, sumiu, id) {
  const saiu = e?.status === 404 || ['DELETED_LINK', 'LINK_DOES_NOT_EXIST'].includes(e?.motivo);
  if (id && saiu) { gmD(id).ps = undefined; pjScheduleRender(); }
  showToast('error', e?.status === 404 && !GMB_MOTIVOS[e.motivo] ? sumiu || gmbErroTexto(e) : String(e?.message || e));
}

A.gpdel = async (id, el) => {
  const p = gmPostAchar(id);
  if (!p) return;
  const q = gmbQuando(p), tipo = GMB_POST_TIPO[p.topicType] || 'post';
  if (!await pjConfirmDanger({title: 'Apagar post', message: `Apagar o post${q ? ' de ' + q : ''} (${tipo})? Ele sai do perfil no Google e não volta.`, confirmLabel: 'Apagar'})) return;
  await gmEspera(el, 'Apagando', async () => {
    try { await gmbApagar(`https://mybusiness.googleapis.com/v4/${p.name}`); gmLimpaPosts(); showToast('success', 'Post apagado do perfil'); }
    catch (e) { gmErroAcao(e, '', GM.cur); }
  });
  pjScheduleRender();
};

// ponytail: sem transação; cancelado no mesmo segundo em que o robô pega ainda sai
A.gpcanc = async (id, el) => {
  const a = (gmD(GM.cur).ps?.[1] || []).find(x => x.id === id);
  if (!a) return;
  const ag = a.estado === 'agendado';
  if (ag && !await pjConfirmDanger({title: 'Cancelar agendamento', message: `Cancelar o post agendado pra ${gmDH(a.quando)}? Ele não vai sair no perfil.`, confirmLabel: 'Cancelar agendamento', cancelLabel: 'Voltar'})) return;
  await gmEspera(el, ag ? 'Cancelando' : 'Tirando', async () => {
    try {
      await _db.collection('gmb_posts_agendados').doc(a.id).delete();
      showToast('success', ag ? 'Agendamento cancelado. O post não vai sair.' : 'Post tirado da lista');
      gmD(GM.cur).ps = undefined;
    } catch (e) { showToast('error', 'Não deu pra tirar da lista. Confira a internet e tente de novo.'); }
  });
  pjScheduleRender();
};

/* ---------- janela do post: novo, ou editar um que já saiu ---------- */
const gmOutros = sel => GM.perfis.filter(x => gmId(x) !== sel).map(x => `<label class="ckx"><input type="checkbox" name="o" value="${esc(gmId(x))}">${esc(x.title || 'Perfil')}</label>`).join('');
const gmPeLoc = f => GM.pe?.ed ? GM.pe.l : gmLoc(f.elements.l?.value);
function gmPv(inp) { gmPrevia(inp.form); }

/* atalhos de horário pro agendamento: só os que ainda não passaram */
const GM_TIPOS = [['STANDARD', 'Novidade', 'megaphone'], ['EVENT', 'Evento', 'calendar-blank'], ['OFFER', 'Oferta', 'tag']];
const gmZ = n => String(n).padStart(2, '0');
const gmDia = d => `${d.getFullYear()}-${gmZ(d.getMonth() + 1)}-${gmZ(d.getDate())}`;
function gmAtalhos() {
  const h = new Date(), out = [], sab = (6 - h.getDay() + 7) % 7;
  const add = (dd, hh, t) => { const d = new Date(h); d.setDate(d.getDate() + dd); d.setHours(+hh, 0, 0, 0);
    if (d > h) out.push(`<button type="button" class="gq" data-a="gqr" data-v="${gmDia(d)}|${gmZ(hh)}:00">${t}</button>`); };
  add(0, 18, 'Hoje 18h'); add(1, 11, 'Amanhã 11h'); add(1, 18, 'Amanhã 18h');
  if (sab > 1) add(sab, 11, 'Sábado 11h');
  return out.join('');
}

function gmPostForm(l, ed) {
  const p = ed || {}, t = p.topicType || 'STANDARD', s = p.event?.schedule || {}, o = p.offer || {}, c = p.callToAction || {}, v = x => esc(x || '');
  const dt = (dia, h) => dia ? `${gmbIso(dia)}T${gmbHm(h)}` : '';
  const cta = GM_CTA.some(([k]) => k === c.actionType) ? c.actionType : ''; // ponytail: botão fora da lista (tipo GET_OFFER) some ao salvar
  const outros = GM.perfis.length > 1 && !ed;
  return `<form class="fm gpf2" data-f="gpost" data-in="gpvw" data-ch="gpvc"><div class="gpe">
${ed ? `<input type="hidden" name="t" value="${esc(t)}"><p class="meta">Tipo: ${esc(GMB_POST_TIPO[t] || 'Post')}. O tipo e a foto ficam os mesmos ao editar.</p>`
  : `<label>Perfil<select name="l" data-ch="gpc">${l ? '' : '<option value="">Escolha o perfil</option>'}${opts(GM.perfis.map(x => [gmId(x), x.title || 'Perfil']), l ? gmId(l) : '')}</select></label>
<div class="gtip" role="radiogroup" aria-label="Tipo do post">${GM_TIPOS.map(([k, n, i]) => `<label class="gti"><input type="radio" name="t" value="${k}" data-ch="gtp"${k === t ? ' checked' : ''}>${ic(i)}<b>${n}</b></label>`).join('')}</div>`}
<div class="xev"${t === 'EVENT' ? '' : ' hidden'}><label>Título do evento<input name="et" value="${v(t === 'EVENT' && p.event?.title)}"></label>
<div class="two"><label>Início<input type="datetime-local" name="ei" value="${v(t === 'EVENT' && dt(s.startDate, s.startTime))}"></label><label>Fim<input type="datetime-local" name="ef" value="${v(t === 'EVENT' && dt(s.endDate, s.endTime))}"></label></div></div>
<div class="xof"${t === 'OFFER' ? '' : ' hidden'}><label>Título da oferta<input name="ot" value="${v(t === 'OFFER' && p.event?.title)}"></label>
<div class="two"><label>Início<input type="date" name="oi" value="${v(t === 'OFFER' && gmbIso(s.startDate))}"></label><label>Fim<input type="date" name="of" value="${v(t === 'OFFER' && gmbIso(s.endDate))}"></label></div>
<div class="two"><label>Código do cupom (opcional)<input name="oc" value="${v(o.couponCode)}"></label><label>Link de resgate (opcional)<input type="url" inputmode="url" name="ou" value="${v(o.redeemOnlineUrl)}"></label></div>
<label>Termos e condições (opcional)<input name="ox" value="${v(o.termsConditions)}"></label></div>
<div class="gtx"><div class="gtl"><span>Texto do post</span><button class="u" type="button" data-a="sugP">${ic('lightbulb')}Sugerir texto</button></div>
<textarea name="s" rows="6" required maxlength="1500" aria-label="Texto do post" placeholder="Escreva o que o cliente precisa saber">${v(p.summary)}</textarea><small class="gcnt" id="gp-cnt"></small></div>
${ed ? '' : `<label class="pg-up">${ic('upload-simple')}<b>Enviar foto</b><span>JPG ou PNG, pelo menos 250 pixels</span><input type="file" class="pg-file" accept="image/*" data-ch="gfoto"></label>`}
<label>${ed ? 'Foto' : 'Ou o endereço de uma foto (opcional)'}<input type="url" inputmode="url" name="m" data-in="gprev" placeholder="${ed ? 'A foto fica a mesma ao editar' : 'https://...'}"${ed ? ' disabled' : ''}></label>
<div class="two"><label>Botão<select name="c">${opts(GM_CTA, cta)}</select></label><label>Link do botão<input type="url" inputmode="url" name="cu" value="${v(c.url)}" placeholder="Se o botão pedir"></label></div>
${ed ? '' : `<div class="gqd"><span class="gtl0">Quando sai</span>
<div class="gqm" role="radiogroup" aria-label="Quando sai"><label><input type="radio" name="qm" value="ja" checked data-ch="gqm">${ic('paper-plane-tilt')}Publicar agora</label><label><input type="radio" name="qm" value="ag" data-ch="gqm">${ic('calendar-plus')}Agendar</label></div>
<div class="gqa" hidden><div class="gqs">${gmAtalhos()}</div>
<div class="two"><label>Dia<input type="date" name="qd" min="${gmDia(new Date())}" data-ch="gqx"></label><label>Hora<input type="time" name="qh" value="11:00" data-ch="gqx"></label></div>
<p class="fnota">Sai até 30 minutos depois do horário marcado. Dá pra cancelar na aba Posts do perfil.</p></div></div>
<details class="gp-ot" id="gp-outros"${outros ? '' : ' hidden'}><summary>Publicar também em outros perfis</summary><div class="gp-ol">${gmOutros(l ? gmId(l) : '')}</div></details>`}
<p class="fnota" id="gp-aviso" hidden></p>
<button class="bt pri w" type="submit" id="gp-ok">${ed ? 'Salvar post' : 'Publicar agora'}</button></div>
<aside class="gpv" aria-label="Como fica no Google"><span class="gtl0">Como fica no Google</span><div class="gpc" id="gp-card"></div></aside></form>`;
}

/* prévia do post ao lado do formulário: muda a cada letra, tipo, foto, botão ou horário */
function gmPrevia(f) {
  if (!f?.matches?.('[data-f=gpost]')) return;
  const g = k => String(f.elements[k]?.value || '').trim(), ed = GM.pe?.ed, l = gmPeLoc(f);
  const t = ed ? ed.topicType || 'STANDARD' : f.querySelector('[name=t]:checked')?.value || 'STANDARD';
  const ag = !ed && f.querySelector('[name=qm]:checked')?.value === 'ag', qd = g('qd');
  const quando = ag && qd ? new Date(`${qd}T${g('qh') || '11:00'}`) : null, futuro = quando && quando > Date.now();
  const cta = g('c') ? GM_CTA.find(([k]) => k === g('c'))?.[1] : '', tit = t === 'EVENT' ? g('et') : t === 'OFFER' ? g('ot') : '';
  const foto = gmbImgOk(g('m')) ? g('m') : ed?.media?.[0]?.googleUrl || '';
  const qa = f.querySelector('.gqa'), ok = $('#gp-ok'), cnt = $('#gp-cnt'), box = $('#gp-card');
  if (qa) qa.hidden = !ag;
  if (cnt) cnt.textContent = `${g('s').length} de 1500`;
  if (ok && !ok.disabled) ok.innerHTML = ed ? 'Salvar post' : ag ? `${ic('calendar-check')}${futuro ? 'Agendar pra ' + esc(gmbDiaHora(quando)) : 'Agendar post'}` : `${ic('paper-plane-tilt')}Publicar agora`;
  if (!box) return;
  box.innerHTML = `<div class="gpch">${l ? gmAv(l, 36) : `<span class="ggl">${ic('google-logo')}</span>`}<div><b>${esc(l?.title || 'Escolha o perfil')}</b><small>${futuro ? 'Agendado pra ' + esc(gmbDiaHora(quando)) : ag ? 'Escolha o dia e a hora' : 'Agora'}</small></div><span class="pill">${esc(GMB_POST_TIPO[t] || 'Post')}</span></div>
${foto ? `<img src="${esc(foto)}" alt="">` : `<div class="gpcf">${ic('image')}<span>Post com foto chama mais atenção</span></div>`}
<div class="gpcx">${tit ? `<b>${esc(tit)}</b>` : ''}<p${g('s') ? '' : ' class="gpc0"'}>${esc(g('s') || 'O texto aparece aqui enquanto você escreve.')}</p>${cta ? `<span class="gpcb">${esc(cta)}</span>` : ''}</div>`;
}

function gmPostAbre(l, ed) {
  GM.pe = {l, ed};
  abre(`${gh(ic('google-logo'), 'Perfil no Google')}<h3>${ed ? 'Editar post no Google' : 'Novo post no Google'}</h3><p class="meta">${ed ? esc(l.title || 'Perfil') + ' · ' : ''}Aparece na busca e no Google Maps</p>${gmPostForm(l, ed)}`, true, 'gpmod');
  gmPrevia($('#gav form'));
}
A.gpost = id => gmPostAbre(gmLoc(id) || gmLoc(GM.cur), null);
A.gpedit = id => {
  const p = gmPostAchar(id), l = gmLoc(GM.cur);
  // sem confirmar o que já está escrito: o formulário só existe dentro da janela, que cobre a lista
  if (p && l) gmPostAbre(l, p);
};

CH.gtp = (v, el) => { const f = el.form; f.querySelector('.xev').hidden = v !== 'EVENT'; f.querySelector('.xof').hidden = v !== 'OFFER'; gmPrevia(f); };
CH.gpc = v => {
  gmPrevia($('#gav form'));
  const box = $('#gp-outros');
  if (!box) return;
  box.hidden = GM.perfis.length < 2;
  box.querySelector('.gp-ol').innerHTML = gmOutros(v);
};
CH.gqm = (v, el) => {
  const f = el.form;
  if (v === 'ag' && !f.elements.qd.value) { const d = new Date(); d.setDate(d.getDate() + 1); f.elements.qd.value = gmDia(d); }
  gmPrevia(f);
};
CH.gqx = (v, el) => { el.form.querySelectorAll('.gq').forEach(b => b.classList.remove('on')); gmPrevia(el.form); };
A.gqr = (v, el) => {
  const [d, h] = v.split('|'), f = el.form;
  f.elements.qd.value = d; f.elements.qh.value = h;
  f.querySelectorAll('.gq').forEach(b => b.classList.toggle('on', b === el));
  gmPrevia(f);
};
IN.gpvw = (v, el) => gmPrevia(el.form);
CH.gpvc = (v, el) => gmPrevia(el.form);
IN.gprev = (v, el) => gmPv(el);

CH.gfoto = async (v, el) => {
  const f = el.files?.[0], l = gmPeLoc(el.form), b = el.closest('label').querySelector('b'), txt = b.textContent;
  el.value = '';
  if (!f) return;
  if (!l) return showToast('warn', 'Escolha o perfil antes de enviar a foto.');
  b.textContent = 'Enviando foto'; el.disabled = true;
  try {
    const file = await gmbFotoPreparar(f, false), m = el.form.elements.m;
    m.value = await gmbSubirFoto(file, l);
    gmPv(m);
    showToast('success', 'Foto pronta. Ela vai junto quando você publicar.');
  } catch (e) { showToast('error', e.message); }
  finally { b.textContent = txt; el.disabled = false; }
};

/* texto do post pela IA: o mesmo pedido do app de hoje */
A.sugP = (v, el) => {
  const f = el.form, l = gmPeLoc(f), t = f.elements.t.value || 'STANDARD', tx = f.elements.s;
  const tipo = {STANDARD: 'novidade/atualização', EVENT: 'evento', OFFER: 'oferta/promoção'}[t] || 'novidade/atualização';
  const nome = l?.title || 'estabelecimento', desc = l?.profile?.description || '';
  const prompt = `Você é redator de marketing local. Escreva um post curto (max 200 palavras) tipo "${tipo}" para o Google Meu Negócio do estabelecimento "${nome}". ${desc ? `Sobre o negócio: ${desc}` : ''}
Tom: caloroso, convidativo, brasileiro, com 1-2 emojis bem usados. Termine com chamada para ação.
Retorne APENAS o texto do post, sem aspas nem explicações.`;
  gmEspera(el, 'Gerando texto', async () => {
    try { const x = await gmIa(prompt, 400); if (x) { tx.value = x; tx.focus(); } }
    catch (e) { showToast('error', 'Erro ao gerar sugestão: ' + e.message); }
  });
};

/* o corpo que o Google recebe: os mesmos campos do app de hoje */
function gmPostCorpo(fd) {
  const g = k => String(fd.get(k) || '').trim(), t = g('t') || 'STANDARD', summary = g('s');
  if (!summary) throw new Error('Escreva o conteúdo da postagem.');
  const body = {languageCode: 'pt-BR', summary, topicType: t};
  if (g('m')) body.media = [{mediaFormat: 'PHOTO', sourceUrl: g('m')}];
  if (g('c')) {
    body.callToAction = {actionType: g('c')};
    if (g('cu') && g('c') !== 'CALL') body.callToAction.url = g('cu');
  }
  if (t === 'EVENT') {
    const title = g('et'), ini = g('ei'), fim = g('ef');
    if (!title || !ini || !fim) throw new Error('Preencha título, início e fim do evento.');
    body.event = {title, schedule: {startDate: gmbDateOnly(ini), startTime: gmbTimeOnly(ini), endDate: gmbDateOnly(fim), endTime: gmbTimeOnly(fim)}};
  }
  if (t === 'OFFER') {
    const title = g('ot'), ini = g('oi'), fim = g('of');
    if (!title || !ini || !fim) throw new Error('Preencha título, início e fim da oferta.');
    body.event = {title, schedule: {startDate: gmbDateOnly(ini + 'T00:00'), endDate: gmbDateOnly(fim + 'T00:00')}};
    body.offer = {};
    if (g('oc')) body.offer.couponCode = g('oc');
    if (g('ou')) body.offer.redeemOnlineUrl = g('ou');
    if (g('ox')) body.offer.termsConditions = g('ox');
  }
  return body;
}

// o agendado fica no Firestore e o robô fg-gmb da VPS publica a cada 30 minutos, quando passa da hora
async function gmAgendar(body, perfis, data, btn) {
  if (!(data > Date.now())) return showToast('warn', 'Escolha um dia e horário que ainda não passou.');
  btn.disabled = true; btn.textContent = 'Agendando post';
  try {
    const lote = _db.batch(), uid = _auth?.currentUser?.uid || _currentUser?.uid || null;
    perfis.forEach(l => lote.set(_db.collection('gmb_posts_agendados').doc(), {
      loc: l.name, account: l._account, titulo: l.title || 'Perfil', body, estado: 'agendado',
      quando: firebase.firestore.Timestamp.fromDate(data), criadoPor: uid,
      criadoEm: firebase.firestore.FieldValue.serverTimestamp()}));
    await lote.commit();
    showToast('success', `Post agendado pra ${gmbDiaHora(data)}${perfis.length > 1 ? ` em ${perfis.length} perfis` : ''}. Ele sai até 30 minutos depois desse horário.`);
    Object.values(GM.d).forEach(d => { d.ps = undefined; });
    fecha(); pjScheduleRender();
  } catch (e) { showToast('error', 'O agendamento não foi salvo. Confira a internet e tente de novo.'); }
  finally { if (btn.isConnected) { btn.disabled = false; gmPrevia(btn.form); } }
}

SUB.gpost = async fd => {
  const ed = GM.pe?.ed, l = ed ? GM.pe.l : gmLoc(fd.get('l'));
  if (!l) return showToast('warn', 'Selecione um perfil primeiro.');
  let body;
  try { body = gmPostCorpo(fd); } catch (e) { return showToast('warn', e.message); }
  const outros = ed ? [] : fd.getAll('o').map(x => gmLoc(x)).filter(x => x && x !== l), quando = !ed && fd.get('qm') === 'ag' ? (fd.get('qd') ? `${fd.get('qd')}T${fd.get('qh') || '11:00'}` : 'sem dia') : '';
  const btn = $('#gav button[type=submit]'), aviso = $('#gp-aviso');
  if (quando) return gmAgendar(body, [l, ...outros], new Date(quando), btn);
  // ponytail: o Google não lista os campos do updateMask; vão os que o formulário mexe (oferta ignora o botão)
  const mask = ed && ({OFFER: 'summary,event,offer', EVENT: 'summary,callToAction,event'}[ed.topicType] || 'summary,callToAction');
  const novo = x => gmbApi(`${gmbV4(x)}/localPosts`, {method: 'POST', body: JSON.stringify(body)});
  aviso.hidden = true;
  btn.disabled = true; btn.textContent = ed ? 'Salvando post' : 'Publicando post';
  try {
    if (!ed) await novo(l);
    else await gmbApi(`https://mybusiness.googleapis.com/v4/${ed.name}?updateMask=${mask}`, {method: 'PATCH', body: JSON.stringify(body)});
    // o do perfil aberto saiu; os outros vão um por um e o que falhar fica no aviso
    const falhas = [];
    for (const [i, x] of outros.entries()) {
      btn.textContent = `Publicando ${i + 2} de ${outros.length + 1}`;
      try { await novo(x); } catch (e) { falhas.push(`${x.title || 'Perfil'} (${gmbErroTexto(e)})`); }
    }
    gmLimpaPosts();
    if (falhas.length) {
      showToast('warn', `Saiu em ${gmbPlural(outros.length + 1 - falhas.length, 'perfil', 'perfis')} e não saiu em ${falhas.length}.`);
      if (aviso.isConnected) {
        aviso.textContent = `Não saiu em: ${falhas.join('; ')}. O texto ficou no formulário. Pra publicar nesses, escolha cada um em Perfil, no alto do formulário, e toque em Publicar post.`;
        aviso.hidden = false;
        $('#gp-outros .gp-ol').innerHTML = gmOutros(gmId(l));
      }
    } else {
      showToast('success', ed ? 'Post salvo no perfil do Google' : outros.length ? `Post publicado em ${outros.length + 1} perfis do Google` : 'Post publicado no perfil do Google');
      fecha();
    }
    pjScheduleRender();
  } catch (e) {
    gmErroAcao(e, ed && 'Esse post saiu do perfil. Feche esta janela e toque em Atualizar na aba Posts pra ver a lista atual.', ed && gmId(l));
  } finally {
    if (btn.isConnected) { btn.disabled = false; gmPrevia(btn.form); }
  }
};

/* ---------- Números ---------- */
/* os dois pedidos ao Google saem iguais aos do app de hoje (a tela velha tinha também um ramo de demonstração, que não veio) */
function gmNumDados(loc, de, ate) {
  return gmbGuardado(`${loc.name}|${de}|${ate}`, async () => {
    const data = (p, iso) => ['year', 'month', 'day'].map((k, i) => `&dailyRange.${p}.${k}=${+iso.split('-')[i]}`).join('');
    const d = await gmbApi(`https://businessprofileperformance.googleapis.com/v1/locations/${loc.name.split('/').pop()}:fetchMultiDailyMetricsTimeSeries?`
      + GMB_NUM_METRICAS.map(m => `dailyMetrics=${m}`).join('&') + data('start_date', de) + data('end_date', ate));
    const dias = {};
    (d.multiDailyMetricTimeSeries || []).flatMap(x => x.dailyMetricTimeSeries || []).forEach(s => {
      if (s.dailySubEntityType || !GMB_NUM_METRICAS.includes(s.dailyMetric)) return;
      (s.timeSeries?.datedValues || []).forEach(v => {
        const n = Number(v.value || 0);
        if (!(n > 0) || !v.date) return;
        const dia = `${v.date.year}-${String(v.date.month).padStart(2, '0')}-${String(v.date.day).padStart(2, '0')}`;
        const x = dias[dia] || (dias[dia] = {});
        x[s.dailyMetric] = (x[s.dailyMetric] || 0) + n;
      });
    });
    return dias;
  });
}

/* buscas que mostraram o perfil, por mês: [termo, número, só "menos de"], as 10 maiores */
function gmNumTermos(loc, ini, fim) {
  return gmbGuardado(`${loc.name}|termos|${ini.y}-${ini.m}|${fim.y}-${fim.m}`, async () => {
    const lista = [];
    const q = `monthlyRange.start_month.year=${ini.y}&monthlyRange.start_month.month=${ini.m}&monthlyRange.end_month.year=${fim.y}&monthlyRange.end_month.month=${fim.m}&pageSize=100`;
    let token = '';
    for (let p = 0; p < 5; p++) { // ponytail: no máximo 500 termos; as 10 maiores quase sempre já vêm nisso
      const d = await gmbApi(`https://businessprofileperformance.googleapis.com/v1/locations/${loc.name.split('/').pop()}/searchkeywords/impressions/monthly?${q}${token ? '&pageToken=' + encodeURIComponent(token) : ''}`);
      (d.searchKeywordsCounts || []).forEach(k => {
        const v = k.insightsValue || {};
        if (k.searchKeyword) lista.push(v.value != null ? [k.searchKeyword, Number(v.value), false] : [k.searchKeyword, Number(v.threshold || 0), true]);
      });
      if (!(token = d.nextPageToken)) break;
    }
    return lista.sort((a, b) => a[2] - b[2] || b[1] - a[1]).slice(0, 10);
  });
}

const GM_PER = [7, 30, 90];
const gmMes = k => { const h = new Date(), x = new Date(h.getFullYear(), h.getMonth() - k, 1); return {y: x.getFullYear(), m: x.getMonth() + 1, nome: x.toLocaleDateString('pt-BR', {month: 'long'})}; };

/* gráfico de linhas por dia: o período e, tracejado, o período anterior. Sem dica ao passar o mouse (ponytail: os totais estão nos cartões; dica por ponto se pedirem) */
function gmLinhas(v, a, rot, titulo) {
  const W = 600, H = 210, L = 52, Rr = 12, T = 14, B = 28, n = Math.max(v.length - 1, 1), top = Math.max(1, ...v, ...a);
  const p = 10 ** Math.floor(Math.log10(top / 3)), st = Math.max(1, [1, 2, 5, 10].map(k => k * p).find(s => top / s <= 4)), mx = Math.ceil(top / st) * st;
  const x = i => L + i * (W - L - Rr) / n, y = q => T + (1 - q / mx) * (H - T - B), tk = [];
  for (let q = 0; q <= mx; q += st) tk.push(q);
  const pts = s => s.map((q, i) => `${x(i).toFixed(1)},${y(q).toFixed(1)}`).join(' ');
  const ix = [...new Set([0, Math.round(n / 4), Math.round(n / 2), Math.round(n * 3 / 4), n])].filter(i => rot[i]);
  return `<svg class="gn" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}">${tk.map(q => `<line x1="${L}" x2="${W - Rr}" y1="${y(q).toFixed(1)}" y2="${y(q).toFixed(1)}"/><text x="${L - 8}" y="${(y(q) + 4).toFixed(1)}" text-anchor="end">${gmbNumFmt(q)}</text>`).join('')}<polyline class="pv" points="${pts(a)}"/><polyline points="${pts(v)}"/><circle cx="${x(v.length - 1).toFixed(1)}" cy="${y(v[v.length - 1]).toFixed(1)}" r="4"/>${ix.map(i => `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === n ? 'end' : 'middle'}">${rot[i]}</text>`).join('')}</svg>`;
}

/* evolução da nota: a nota de cada dia fica guardada neste navegador (gmGravaHist), igual ao app de hoje */
function gmGrafNota(l) {
  const h = gmHist(l).filter(x => x.rating != null);
  if (h.length < 2) return '<p class="vz">A nota de cada dia fica guardada neste navegador. O gráfico aparece depois de dois dias de uso deste perfil.</p>';
  const W = 600, H = 200, L = 40, Rr = 16, T = 24, B = 30, n = h.length - 1, v = h.map(x => x.rating);
  const lo = Math.min(4, Math.floor(Math.min(...v))), x = i => L + i * (W - L - Rr) / n, y = q => T + (5 - q) / (5 - lo) * (H - T - B), tk = [];
  for (let q = lo; q <= 5; q += lo === 4 ? .5 : 1) tk.push(q);
  const pts = v.map((q, i) => `${x(i).toFixed(1)},${y(q).toFixed(1)}`), ix = [...new Set([0, Math.round(n / 2), n])];
  return `<svg class="gn" viewBox="0 0 ${W} ${H}" role="img" aria-label="Nota de ${gmNota(v[0])} em ${gmbDiaMes(h[0].date)} para ${gmNota(v[n])} em ${gmbDiaMes(h[n].date)}">${tk.map(q => `<line x1="${L}" x2="${W - Rr}" y1="${y(q).toFixed(1)}" y2="${y(q).toFixed(1)}"/><text x="${L - 8}" y="${(y(q) + 4).toFixed(1)}" text-anchor="end">${gmNota(q)}</text>`).join('')}<path class="ar" d="M${x(0).toFixed(1)},${H - B} L${pts.join(' L')} L${x(n).toFixed(1)},${H - B} Z"/><polyline points="${pts.join(' ')}"/><circle cx="${x(n).toFixed(1)}" cy="${y(v[n]).toFixed(1)}" r="5"/><text class="gv" x="${(x(n) - 10).toFixed(1)}" y="${(y(v[n]) - 12).toFixed(1)}" text-anchor="end">${gmNota(v[n])}</text>${ix.map(i => `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === n ? 'end' : 'middle'}">${gmbDiaMes(h[i].date)}</text>`).join('')}</svg>`;
}

function gmNum(l, d) {
  const N = GM_PER.includes(d.per) ? d.per : 30, kn = 'n' + N, kt = 't' + N;
  const ontem = gmbMaisDias(mtrFmtLocalDate(new Date()), -1), desde = gmbMaisDias(ontem, -(2 * N + 5));
  gmLe(d, kn, () => gmNumDados(l, desde, ontem).catch(e => { throw new Error(gmbErroNumeros(e, l)); }));
  const chips = `<div class="segs gsg">${GM_PER.map(n => `<button class="chip${n === N ? ' on' : ''}" aria-pressed="${n === N}" data-a="gper" data-v="${n}">${n} dias</button>`).join('')}</div>`;
  const nota = c => `<div class="card${c}"><div class="ch"><h3>Evolução da nota</h3></div>${gmGrafNota(l)}</div>`;
  const x = d[kn];
  if (x === undefined || x === null) return `${chips}<p class="vz spn">Buscando os números no Google.</p><div class="gpf">${nota(' full')}</div>`;
  if (x === false) return `${chips}<p class="vz">Os números não vieram. ${esc(d[kn + 'E'])} <button class="u" data-a="gtentN" data-v="${N}">Tentar de novo</button></p><div class="gpf">${nota(' full')}</div>`;
  if (!Object.keys(x).length) return `${chips}<p class="vz">Sem números no Google pra este perfil desde ${gmbDiaMes(desde)}.</p><div class="gpf">${nota(' full')}</div>`;

  /* contas do período: uma vez por leitura, não a cada redesenho */
  let v = d['v' + N];
  if (!v || v.x !== x) {
    const fim = gmbUltimoDia(x, ontem), ini = gmbMaisDias(fim, 1 - N), serie = [], antes = [];
    for (let dia = ini; dia <= fim; dia = gmbMaisDias(dia, 1)) { serie.push([dia, gmbSomar(x, dia, dia)]); const o = gmbMaisDias(dia, -N); antes.push(gmbSomar(x, o, o)); }
    v = d['v' + N] = {x, ini, fim, serie, antes, a: gmbSomar(x, ini, fim), b: gmbSomar(x, gmbMaisDias(ini, -N), gmbMaisDias(ini, -1))};
  }
  const {a, b} = v, kpis = GMB_NUM_KPIS.filter(([k, , opc]) => !opc || a[k] + b[k] > 0), mk = kpis.some(([k]) => k === d.mk) ? d.mk : 'views', nome = kpis.find(([k]) => k === mk)[1];
  const kp = ([k, t]) => {
    const p = b[k] > 0 ? Math.round((a[k] - b[k]) / b[k] * 100) : null;
    return `<button class="kpi${k === mk ? ' on' : ''}" aria-pressed="${k === mk}" data-a="gmet" data-v="${k}"><div><span>${t}</span><b>${gmbNumFmt(a[k])}</b><small class="${p > 0 ? 'bom' : p < 0 ? 'ruim' : ''}">${p === null ? `antes: ${gmbNumFmt(b[k])}` : p > 0 ? `+${p}% sobre os ${N} dias antes` : p < 0 ? `${p}% sobre os ${N} dias antes` : `igual aos ${N} dias antes`}</small></div></button>`;
  };
  const grafico = `<div class="card full"><div class="ch"><h3>${esc(nome)} por dia</h3><small>De ${gmbDiaMes(v.ini)} a ${gmbDiaMes(v.fim)}</small></div>${gmLinhas(v.serie.map(([, s]) => s[mk]), v.antes.map(s => s[mk]), v.serie.map(([dia]) => gmbDiaMes(dia)), `${nome} por dia, últimos ${N} dias`)}
<div class="gleg"><span><i class="dot" style="--e:var(--ink)"></i>Últimos ${N} dias</span><span><i class="dot" style="--e:var(--g2)"></i>${N} dias antes</span></div>
${a.views ? `<p class="fnota" style="margin-top:12px">Onde viram: pesquisa do Google ${gmbNumFmt(a.viewsSearch)} · Google Maps ${gmbNumFmt(a.viewsMaps)} · ${Math.round(a.mobile / a.views * 100)}% pelo celular</p>` : ''}</div>`;

  /* buscas: só depois dos números, como no app de hoje */
  const fm = gmMes(1), im = N > 31 ? gmMes(3) : fm, quando = im === fm ? `em ${fm.nome}` : `de ${im.nome} a ${fm.nome}`;
  gmLe(d, kt, () => gmNumTermos(l, im, fm).catch(e => { throw new Error(gmbErroNumeros(e, l)); }));
  const t = d[kt];
  const termos = t === undefined || t === null ? '<p class="vz spn">Buscando no Google.</p>'
    : t === false ? `<p class="vz">As buscas ${quando} não vieram. ${esc(d[kt + 'E'])} <button class="u" data-a="gtentN" data-v="${N}">Tentar de novo</button></p>`
    : t.length ? `<dl class="hor">${t.map(([k, n, menos]) => `<dt>${esc(k)}</dt><dd>${menos ? 'menos de ' : ''}${gmbNumFmt(n)}</dd>`).join('')}</dl>`
    : `<p class="vz">O Google não registrou buscas que mostraram o perfil ${quando}.</p>`;
  return `${chips}<p class="ds" style="margin-top:14px">De ${gmbDiaMes(v.ini)} a ${gmbDiaMes(v.fim)}, comparado com os ${N} dias antes. O Google fecha cada dia com uns 3 dias de atraso. Toque num número pra ver o gráfico dele.</p>
<div class="kpis" style="margin-top:14px">${kpis.map(kp).join('')}</div>
<div class="gpf" style="margin-top:0">${grafico}${nota('')}<div class="card"><div class="ch"><h3>Buscas que mostraram o perfil</h3><small>${quando}</small></div>${termos}</div></div>`;
}
A.gper = n => { gmD(GM.cur).per = +n; pjScheduleRender(); };
A.gmet = k => { gmD(GM.cur).mk = k; pjScheduleRender(); };
A.gtentN = n => { const d = gmD(GM.cur); for (const p of ['n', 't']) { delete d[p + n]; delete d[p + n + 'E']; } pjScheduleRender(); };

/* ---------- Perfil: horário, botões, cardápio e fotos ----------
   Cada cartão lê o que precisa só quando a aba abre (gmLe) e grava com a mesma chamada do app de hoje. */
const gmPend = (d, k, o) => d[k] === undefined || d[k] === null ? `<p class="vz spn">Buscando ${o} no Google.</p>`
  : d[k] === false ? `<p class="vz">${esc(d[k + 'E'])} <button class="u" data-a="gtentL" data-v="${k}">Tentar de novo</button></p>` : '';
A.gtentL = k => { const d = gmD(GM.cur); delete d[k]; delete d[k + 'E']; pjScheduleRender(); };
const gmIx = v => String(v ?? '').split(',').filter(x => x !== '').map(Number);
const gmUrlP = 'https://mybusinessplaceactions.googleapis.com/v1/';
const gmUrlB = 'https://mybusinessbusinessinformation.googleapis.com/v1/';

function gmPerfilAba(l, d) {
  return `<div class="gpf">${gmCartaoHor(l, d)}${gmCartaoBot(l, d)}${gmCartaoFotos(l, d)}</div>`;
}

/* --- horário --- */
// ponytail: turno que passa de um dia (abre segunda, fecha quarta) vira turno do mesmo dia, como no app de hoje
function gmHorLeitura(x) {
  const dias = GMB_DIAS.map(() => null), hoje = mtrFmtLocalDate(new Date());
  for (const p of x.regularHours?.periods || []) {
    const i = GMB_DIAS.findIndex(y => y[0] === p.openDay);
    if (i >= 0) (dias[i] = dias[i] || []).push({de: gmbHm(p.openTime), ate: gmbHm(p.closeTime)});
  }
  dias.forEach(ts => ts?.sort((a, b) => a.de.localeCompare(b.de)));
  // ponytail: data especial que já passou some ao salvar
  const esp = (x.specialHours?.specialHourPeriods || []).map(p => ({data: gmbIso(p.startDate), fechado: !!p.closed, de: p.closed ? '' : gmbHm(p.openTime), ate: p.closed ? '' : gmbHm(p.closeTime)}))
    .filter(p => p.data >= hoje).sort((a, b) => a.data.localeCompare(b.data));
  return {dias, esp};
}

function gmCartaoHor(l, d) {
  gmLe(d, 'hr', async () => gmHorLeitura(await gmbApi(`${gmUrlB}${l.name}?readMask=regularHours,specialHours`)));
  const h = d.hr, esp = h?.esp.map(x => `${gmbDiaMes(x.data)} ${x.fechado ? 'fechado' : x.de + ' às ' + x.ate}`).join(', ');
  return `<div class="card"><div class="ch"><h3>Horário</h3>${h ? `<button class="u" data-a="ghor">Editar</button>` : ''}</div>${gmPend(d, 'hr', 'o horário') || `${h.dias.some(Boolean)
    ? `<dl class="hor">${GMB_DIAS.map(([, n], i) => `<dt>${n}</dt><dd>${h.dias[i] ? h.dias[i].map(t => `${t.de} às ${t.ate}`).join(', ') : 'Fechado'}</dd>`).join('')}</dl>`
    : '<p class="vz">O perfil está sem horário no Google.</p>'}
<div class="espb">${ic('calendar-blank')}<span>${esp ? 'Datas especiais: ' + esc(esp) : 'Nenhuma data especial (feriado ou dia fechado).'}</span><button class="u" data-a="ghor">${esp ? 'Editar' : 'Definir'}</button></div>`}</div>`;
}

function gmHorHtml() {
  const {l, dias, esp} = GM.he, hoje = mtrFmtLocalDate(new Date());
  const turno = (t, rot, x = '', h = false) => `<div class="gh-t"${h ? ' hidden' : ''}><input type="time" value="${t.de}" aria-label="Abre ${rot}"><span>às</span><input type="time" value="${t.ate}" aria-label="Fecha ${rot}">${x}</div>`;
  const sem = GMB_DIAS.map(([, nome], i) => {
    const ts = dias[i], lista = ts?.length ? ts : [{de: '', ate: ''}], varios = lista.length > 1;
    return `<div class="gh-dia"><label class="ckx"><input type="checkbox" class="gh-ab" data-ch="ghab"${ts ? ' checked' : ''}>${nome}</label>
<div class="gh-ts"${ts ? '' : ' hidden'}>${lista.map((t, j) => turno(t, varios ? `${nome}, turno ${j + 1}` : nome, varios ? `<button type="button" class="ib" data-a="ghtir" data-v="${i},${j}" aria-label="Tirar o turno ${j + 1} de ${nome}">${ic('x')}</button>` : '')).join('')}<button type="button" class="u" data-a="ghmais" data-v="${i}" data-k="${i}">+ turno</button></div></div>`;
  }).join('');
  const es = esp.map((x, k) => `<div class="gh-es"><input type="date" value="${x.data}" min="${hoje}" aria-label="Data especial" data-k="e${k}"><label class="ckx"><input type="checkbox" class="gh-ef" data-ch="ghef"${x.fechado ? ' checked' : ''}>Fechado o dia todo</label>${turno(x, 'nesta data', '', x.fechado)}<button type="button" class="u rm" data-a="ghet" data-v="${k}">Tirar esta data</button></div>`).join('');
  return `${gh(ic('clock'), 'Horário no Google')}<h3>Horário de funcionamento</h3><p class="meta">${esc(l.title || 'Perfil')}</p>
<form class="fm" data-f="ghor">${sem}
<p class="fnota">Se fecha depois da meia-noite, coloque o horário normal, tipo 18:00 às 02:00. Pra abrir 24 horas, use 00:00 às 00:00.</p>
<div class="sep"><b>Datas especiais</b></div>${es || '<p class="fnota">Nenhuma data especial. Use pra feriado, dia fechado ou horário diferente.</p>'}
<button class="bt sec rb" type="button" data-a="ghes">+ Data especial</button>
<button class="bt pri w" type="submit">Salvar horário</button></form>`;
}
/* lê a janela de volta pro estado antes de redesenhar: o que a pessoa digitou não se perde */
function gmHorDom() {
  const c = $('#gav'), par = el => { const [a, b] = el.querySelectorAll('input[type=time]'); return {de: a.value, ate: b.value}; };
  GM.he.dias = [...c.querySelectorAll('.gh-dia')].map(x => x.querySelector('.gh-ab').checked ? [...x.querySelectorAll('.gh-t')].map(par) : null);
  GM.he.esp = [...c.querySelectorAll('.gh-es')].map(x => ({data: x.querySelector('input[type=date]').value, fechado: x.querySelector('.gh-ef').checked, ...par(x)}));
}
const gmHorRe = foco => { abre(gmHorHtml(), false); $('#gav').querySelector(foco)?.focus(); };

A.ghor = () => {
  const l = gmLoc(GM.cur), h = gmD(GM.cur).hr;
  if (!l || !h) return;
  GM.he = {l, dias: JSON.parse(JSON.stringify(h.dias)), esp: JSON.parse(JSON.stringify(h.esp))};
  abre(gmHorHtml());
};
CH.ghab = (v, el) => { el.closest('.gh-dia').querySelector('.gh-ts').hidden = !el.checked; };
CH.ghef = (v, el) => { el.closest('.gh-es').querySelector('.gh-t').hidden = el.checked; };
A.ghmais = v => { gmHorDom(); (GM.he.dias[+v] = GM.he.dias[+v] || []).push({de: '', ate: ''}); gmHorRe(`.gh-dia:nth-child(${+v + 1}) .gh-t:last-of-type input`); };
A.ghtir = v => { gmHorDom(); const [i, j] = gmIx(v); GM.he.dias[i]?.splice(j, 1); gmHorRe(`[data-a="ghmais"][data-v="${i}"]`); };
A.ghes = () => { gmHorDom(); GM.he.esp.push({data: '', fechado: true, de: '', ate: ''}); gmHorRe(`[data-k="e${GM.he.esp.length - 1}"]`); };
A.ghet = v => { gmHorDom(); GM.he.esp.splice(+v, 1); gmHorRe('[data-a="ghes"]'); };

SUB.ghor = async () => {
  gmHorDom();
  const {l, dias, esp} = GM.he, w = m => showToast('warn', m);
  if (!dias.some(Boolean)) return w('Marque pelo menos um dia aberto.');
  const falta = dias.findIndex(ts => ts?.some(t => !t.de || !t.ate));
  if (falta >= 0) return w(`Coloque a hora de abrir e de fechar ${falta >= 5 ? 'no' : 'na'} ${GMB_DIAS[falta][1]}.`);
  if (esp.some(x => !x.data)) return w('Escolha o dia de cada data especial.');
  const sem = esp.find(x => !x.fechado && (!x.de || !x.ate));
  if (sem) return w(`Coloque a hora de abrir e de fechar em ${gmbDiaMes(sem.data)}, ou marque Fechado o dia todo.`);
  const longa = esp.find(x => !x.fechado && gmbFecha(x.de, x.ate).vira && (x.ate > '11:59' || x.ate === x.de));
  if (longa) return w(`Em ${gmbDiaMes(longa.data)} o Google só aceita fechar até 11:59 do dia seguinte, e o período precisa ter menos de 24 horas. Divida em duas datas especiais.`);
  const n = esp.length;
  if (!await pjConfirmDanger({title: 'Trocar o horário', message: `Trocar o horário de "${l.title || 'este perfil'}" no Google pelo que está na tela? Vai a semana toda${n ? ` e ${n === 1 ? 'a data especial' : `as ${n} datas especiais`}` : ''}.`, confirmLabel: 'Trocar horário', cancelLabel: 'Voltar'})) return;
  const periods = gmbHorPeriodos(dias), btn = $('#gav button[type=submit]');
  btn.disabled = true; btn.textContent = 'Salvando horário';
  try {
    await gmbApi(`${gmUrlB}${l.name}?updateMask=regularHours,specialHours`, {method: 'PATCH', body: JSON.stringify({regularHours: {periods}, specialHours: {specialHourPeriods: esp.map(gmbEspPeriodo)}})});
    l.regularHours = {periods};
    gmD(gmId(l)).hr = {dias, esp};
    showToast('success', 'Horário salvo no Google');
    fecha(); pjScheduleRender();
  } catch (e) { gmErroAcao(e); }
  finally { if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Salvar horário'; } }
};

/* --- botões do perfil e cardápio --- */
async function gmBotoesLe(l) {
  const pMeta = gmbApi(`${gmUrlP}placeActionTypeMetadata?filter=location%3D${encodeURIComponent(l.name)}&languageCode=pt-BR&pageSize=20`).then(x => x.placeActionTypeMetadata || [], () => null);
  const links = [];
  let token = '';
  for (let pg = 0; pg < 5; pg++) { // ponytail: até 500 links; perfil de restaurante tem poucos
    const x = await gmbApi(`${gmUrlP}${l.name}/placeActionLinks?pageSize=100${token ? '&pageToken=' + encodeURIComponent(token) : ''}`);
    links.push(...(x.placeActionLinks || []));
    if (!(token = x.nextPageToken)) break;
  }
  const meta = await pMeta, tipos = {...GMB_BOTAO_TIPO};
  (meta || []).forEach(x => { if (x.displayName && !tipos[x.placeActionType]) tipos[x.placeActionType] = x.displayName; }); // o Google manda em inglês mesmo com pt-BR
  return {links, tipos, livres: meta ? meta.map(x => x.placeActionType) : Object.keys(GMB_BOTAO_TIPO)}; // meta null = a lista de tipos não veio
}
async function gmMenuLe(l) {
  const [m, a] = await Promise.all([
    gmbApi(`${gmbV4(l)}/foodMenus`).catch(e => { if (e?.status === 404) return {}; throw e; }),
    gmbApi(`${gmUrlB}${l.name}/attributes`).catch(() => null)]);
  const menus = m.menus || [];
  return {nome: m.name || `${l._account}/${l.name}/foodMenus`, menus, tinha: menus.length > 0, link: a && (a.attributes?.find(x => x.name === 'attributes/url_menu')?.uriValues?.[0]?.uri || '')}; // link null = os atributos não vieram
}

function gmCartaoBot(l, d) {
  gmLe(d, 'bt', () => gmBotoesLe(l));
  const pode = !l.metadata || l.metadata.canHaveFoodMenus; // o Google omite o canHaveFoodMenus quando é falso
  if (pode) gmLe(d, 'mn', () => gmMenuLe(l));
  const b = d.bt, m = d.mn;
  const linha = (x, i) => {
    const ed = x.providerType === 'MERCHANT' && x.isEditable, t = esc(b.tipos[x.placeActionType] || x.placeActionType) + (x.isPreferred ? ' (principal)' : '');
    return ed ? `<button class="idb" data-a="gbot" data-v="${i}">${ic('link')}<span>${t}</span><em>${esc(x.uri)}</em></button>`
      : `<div class="idb">${ic('link')}<span>${t}</span><em>${x.providerType === 'AGGREGATOR_3P' ? 'Parceiro do Google' : 'Só leitura'}</em></div>`;
  };
  const bots = gmPend(d, 'bt', 'os botões') || `<div class="ids">${b.links.map(linha).join('')}<button class="idb" data-a="gbot" data-v="">${ic('plus')}<span>Novo botão</span></button></div>
${b.links.some(x => !(x.providerType === 'MERCHANT' && x.isEditable)) ? '<p class="fnota">Links de parceiro e os que o Google não deixa mudar aparecem sem edição.</p>' : ''}`;
  const n = m && m.menus.reduce((s, x) => s + (x.sections || []).reduce((k, y) => k + (y.items || []).length, 0), 0);
  const cardapio = !pode ? '<p class="fnota">O Google não libera cardápio pra este perfil. Só perfil de restaurante, bar ou café tem.</p>'
    : gmPend(d, 'mn', 'o cardápio') || `<div class="ids"><button class="idb" data-a="gmenu">${ic('fork-knife')}<span>Pratos e preços</span><em>${n ? gmbPlural(n, 'item', 'itens') : 'Nenhum prato'}</em></button>
${m.link == null ? '' : `<button class="idb" data-a="glink">${ic('link')}<span>Link do cardápio</span><em>${esc(m.link) || 'Sem link'}</em></button>`}</div>
${m.link == null ? '<p class="fnota">O link do cardápio não veio do Google agora. Toque em Atualizar, no alto da página, pra tentar de novo.</p>' : ''}`;
  return `<div class="card"><div class="ch"><h3>Botões e cardápio</h3></div><p class="sub">Botões do perfil</p>${bots}<p class="sub">Cardápio</p>${cardapio}</div>`;
}

A.gbot = i => {
  const l = gmLoc(GM.cur), b = gmD(GM.cur).bt;
  if (!l || !b) return;
  const ed = i === '' || i == null ? null : b.links[+i] || null;
  GM.bd = {l, ed};
  const tipos = [...new Set([...b.livres, ...(ed ? [ed.placeActionType] : [])])];
  abre(`${gh(ic('link'), 'Botão no Google')}<h3>${ed ? 'Editar botão' : 'Novo botão'}</h3><p class="meta">${esc(l.title || 'Perfil')}</p>
${tipos.length ? `<form class="fm" data-f="gbot">
<label>Tipo<select name="t"${ed ? ' disabled' : ''}>${opts(tipos.map(t => [t, b.tipos[t] || t]), ed?.placeActionType || tipos[0])}</select></label>
<label>Link do botão<input type="url" inputmode="url" name="u" required value="${esc(ed?.uri || '')}" placeholder="https://seurestaurante.com.br/pedido"></label>
<label class="ckx"><input type="checkbox" name="p"${ed?.isPreferred ? ' checked' : ''}>Principal: o Google mostra este link primeiro quando o tipo tem mais de um</label>
<p class="fnota">O Google pode levar um tempo pra mostrar um botão novo no perfil.</p>
<button class="bt pri w" type="submit">${ed ? 'Salvar botão' : 'Adicionar botão'}</button>
${ed ? `<button class="bt sec rb" type="button" data-a="gbtir" data-v="${+i}">Tirar botão do perfil</button>` : ''}</form>`
    : '<p class="vz">O Google não libera novos botões pra este perfil. Isso depende da categoria do negócio.</p>'}`);
};

const gmBotErro = (e, ed, d) => { if (ed && e?.status === 404) { delete d.bt; pjScheduleRender(); } gmErroAcao(e, ed && 'Esse botão já saiu do perfil. Feche esta janela pra ver a lista atual.'); };
SUB.gbot = async fd => {
  const {l, ed} = GM.bd, d = gmD(gmId(l)), uri = String(fd.get('u') || '').trim(), isPreferred = fd.get('p') === 'on', placeActionType = ed ? ed.placeActionType : fd.get('t'), btn = $('#gav button[type=submit]');
  if (!gmbUrlOk(uri)) return showToast('warn', 'Coloque o link completo, começando com https://');
  btn.disabled = true; btn.textContent = 'Salvando botão';
  try {
    if (ed) await gmbApi(`${gmUrlP}${ed.name}?updateMask=uri,isPreferred`, {method: 'PATCH', body: JSON.stringify({uri, isPreferred})});
    else await gmbApi(`${gmUrlP}${l.name}/placeActionLinks`, {method: 'POST', body: JSON.stringify({placeActionType, uri, isPreferred})});
    showToast('success', ed ? 'Botão salvo no perfil' : 'Botão adicionado ao perfil');
    delete d.bt; fecha(); pjScheduleRender();
  } catch (e) { gmBotErro(e, ed, d); }
  finally { if (btn.isConnected) { btn.disabled = false; btn.textContent = ed ? 'Salvar botão' : 'Adicionar botão'; } }
};
A.gbtir = async (i, el) => {
  const {l, ed} = GM.bd || {}, d = l && gmD(gmId(l));
  if (!ed) return;
  if (!await pjConfirmDanger({title: 'Tirar botão', message: `Tirar o botão "${GMB_BOTAO_TIPO[ed.placeActionType] || ed.placeActionType}" (${ed.uri}) do perfil? Ele some do Google e não volta.`, confirmLabel: 'Tirar botão'})) return;
  await gmEspera(el, 'Tirando', async () => {
    try { await gmbApagar(`${gmUrlP}${ed.name}`); showToast('success', 'Botão tirado do perfil'); delete d.bt; fecha(); }
    catch (e) { gmBotErro(e, ed, d); }
  });
  pjScheduleRender();
};

/* --- cardápio: link e pratos --- */
const gmNm = x => esc(x?.labels?.[0]?.displayName || '');
function gmMenuHtml() {
  const e = GM.me;
  const menus = e.menus.map((m, mi) => `<div class="gm-bl"><div class="gm-cab"><input class="gm-n" data-k="${mi}" value="${gmNm(m)}" placeholder="Nome do cardápio" aria-label="Nome do cardápio" maxlength="140"><button type="button" class="u rm" data-a="gmtir" data-v="${mi}">Tirar cardápio</button></div>
${(m.sections || []).map((s, si) => `<div class="gm-se"><div class="gm-cab"><input class="gm-n" data-k="${mi},${si}" value="${gmNm(s)}" placeholder="Nome da seção" aria-label="Nome da seção" maxlength="140"><button type="button" class="u rm" data-a="gmtir" data-v="${mi},${si}">Tirar seção</button></div>
${(s.items || []).map((it, ii) => `<div class="gm-it"><input data-k="${mi},${si},${ii}" value="${gmNm(it)}" placeholder="Nome do item" aria-label="Nome do item" maxlength="140"><input inputmode="decimal" value="${esc(e.txt.get(it) ?? gmbPrecoTela(it.attributes?.price))}" placeholder="42,90" aria-label="Preço de ${gmNm(it) || 'item'}"><input class="gm-d" value="${esc(it.labels?.[0]?.description || '')}" placeholder="Descrição" aria-label="Descrição de ${gmNm(it) || 'item'}" maxlength="1000"><button type="button" class="ib" data-a="gmtir" data-v="${mi},${si},${ii}" aria-label="Tirar este item">${ic('x')}</button></div>`).join('')}
<button type="button" class="u" data-a="gmmais" data-v="${mi},${si}">+ Item</button></div>`).join('')}
<button type="button" class="u" data-a="gmmais" data-v="${mi}">+ Seção</button></div>`).join('');
  return `${gh(ic('fork-knife'), 'Cardápio no Google')}<h3>Pratos e preços</h3><p class="meta">${esc(e.l.title || 'Perfil')}</p>
<form class="fm" data-f="gmenu">${menus || '<p class="fnota">Nenhum prato no Google ainda.</p>'}
<button class="bt sec rb" type="button" data-a="gmmais">${e.menus.length ? '+ Outro cardápio' : '+ Criar cardápio'}</button>
${e.menus.length || e.tinha ? '<button class="bt pri w" type="submit">Salvar cardápio</button>' : ''}</form>`;
}
/* lê a janela de volta pro estado; descrição só no item (a do cardápio e a da seção ficam como vieram) */
function gmMenuDom() {
  const e = GM.me, rot = (x, n, des) => {
    if (!x.labels?.length) x.labels = gmbRot();
    x.labels[0].displayName = n.trim();
    if (des !== undefined) { if (des.trim()) x.labels[0].description = des.trim(); else delete x.labels[0].description; }
  };
  $('#gav').querySelectorAll('.gm-bl').forEach((b, mi) => {
    const m = e.menus[mi];
    rot(m, b.querySelector(':scope > .gm-cab .gm-n').value);
    b.querySelectorAll('.gm-se').forEach((s, si) => {
      const sec = m.sections[si];
      rot(sec, s.querySelector('.gm-n').value);
      s.querySelectorAll('.gm-it').forEach((el, ii) => { const it = sec.items[ii], [n, p, de] = el.querySelectorAll('input'); rot(it, n.value, de.value); e.txt.set(it, p.value.trim()); });
    });
  });
}
const gmMenuRe = foco => { abre(gmMenuHtml(), false); $('#gav').querySelector(foco)?.focus(); };

A.gmenu = () => {
  const l = gmLoc(GM.cur), m = gmD(GM.cur).mn;
  if (!l || !m) return;
  GM.me = {l, nome: m.nome, tinha: m.tinha, menus: JSON.parse(JSON.stringify(m.menus)), txt: new Map()};
  abre(gmMenuHtml());
};
A.gmmais = v => {
  gmMenuDom();
  const [m, s] = gmIx(v), ms = GM.me.menus, item = () => ({labels: gmbRot(), attributes: {}}), secao = () => ({labels: gmbRot(), items: [item()]});
  let k;
  if (m === undefined) { ms.push({labels: gmbRot(), sections: [secao()]}); k = ms.length - 1; }
  else if (s === undefined) { (ms[m].sections = ms[m].sections || []).push(secao()); k = `${m},${ms[m].sections.length - 1}`; }
  else { const sec = ms[m].sections[s]; (sec.items = sec.items || []).push(item()); k = `${m},${s},${sec.items.length - 1}`; }
  gmMenuRe(`[data-k="${k}"]`);
};
A.gmtir = v => {
  gmMenuDom();
  const [m, s, i] = gmIx(v), ms = GM.me.menus;
  if (s === undefined) ms.splice(m, 1); else if (i === undefined) ms[m].sections.splice(s, 1); else ms[m].sections[s].items.splice(i, 1);
  gmMenuRe('[data-a="gmmais"]');
};
SUB.gmenu = async () => {
  gmMenuDom();
  const e = GM.me, l = e.l, menus = JSON.parse(JSON.stringify(e.menus)), aviso = gmbMenuConferir(e, menus);
  if (aviso) return showToast('warn', aviso);
  const secoes = menus.reduce((n, m) => n + m.sections.length, 0), itens = menus.reduce((n, m) => n + m.sections.reduce((k, s) => k + s.items.length, 0), 0);
  if (!await pjConfirmDanger({title: 'Trocar o cardápio', message: `Trocar o cardápio de "${l.title || 'este perfil'}" no Google pelo que está na tela? ` + (menus.length ? `Fica com ${gmbPlural(itens, 'item', 'itens')} em ${gmbPlural(secoes, 'seção', 'seções')}.` : 'O perfil fica sem cardápio no Google.'), confirmLabel: 'Trocar cardápio', cancelLabel: 'Voltar'})) return;
  const btn = $('#gav button[type=submit]');
  btn.disabled = true; btn.textContent = 'Salvando cardápio';
  try {
    await gmbApi(`${gmbV4(l)}/foodMenus`, {method: 'PATCH', body: JSON.stringify({name: e.nome, menus})});
    Object.assign(gmD(gmId(l)).mn, {menus, tinha: menus.length > 0});
    showToast('success', 'Cardápio salvo no Google');
    fecha(); pjScheduleRender();
  } catch (x) {
    gmErroAcao(x?.status === 400 && !GMB_MOTIVOS[x.motivo] ? new Error(`O Google recusou o cardápio. Se algum item está sem preço, coloque o preço e salve de novo. Resposta do Google: ${x.message}`) : x);
  } finally { if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Salvar cardápio'; } }
};

A.glink = () => {
  const l = gmLoc(GM.cur), m = gmD(GM.cur).mn;
  if (!l || !m || m.link == null) return;
  GM.ml = l;
  abre(`${gh(ic('link'), 'Cardápio no Google')}<h3>Link do cardápio</h3><p class="meta">${esc(l.title || 'Perfil')} · Abre no botão Cardápio do perfil. Deixe vazio e salve pra tirar.</p>
<form class="fm" data-f="glink"><label>Link<input type="url" inputmode="url" name="u" value="${esc(m.link)}" placeholder="https://seurestaurante.com.br/cardapio"></label><button class="bt pri w" type="submit">Salvar link</button></form>`);
};
SUB.glink = async fd => {
  const l = GM.ml, uri = String(fd.get('u') || '').trim(), nome = l.title || 'este perfil', btn = $('#gav button[type=submit]');
  if (uri && !gmbUrlOk(uri)) return showToast('warn', 'Coloque o link completo, começando com https://');
  if (!await pjConfirmDanger({title: uri ? 'Salvar o link' : 'Tirar o link', message: uri ? `Salvar ${uri} como link do cardápio de "${nome}" no Google?` : `Tirar o link do cardápio de "${nome}" no Google?`, confirmLabel: uri ? 'Salvar link' : 'Tirar link', cancelLabel: 'Voltar'})) return;
  btn.disabled = true; btn.textContent = 'Salvando link';
  try {
    await gmbApi(`${gmUrlB}${l.name}/attributes?attributeMask=attributes/url_menu`, {method: 'PATCH',
      body: JSON.stringify({name: `${l.name}/attributes`, attributes: uri ? [{name: 'attributes/url_menu', uriValues: [{uri}]}] : []})});
    gmD(gmId(l)).mn.link = uri;
    showToast('success', uri ? 'Link do cardápio salvo no Google' : 'Link do cardápio tirado do Google');
    fecha(); pjScheduleRender();
  } catch (e) { gmErroAcao(e); }
  finally { if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Salvar link'; } }
};

/* --- fotos --- */
const GM_FOTO_ONDE = ['FOOD_AND_DRINK', 'MENU', 'INTERIOR', 'EXTERIOR', 'TEAMS', 'AT_WORK', 'COVER', 'PROFILE', 'ADDITIONAL'];
function gmCartaoFotos(l, d) {
  // ponytail: só a 1ª página (100 fotos)
  gmLe(d, 'fo', async () => { const x = await gmbApi(`${gmbV4(l)}/media?pageSize=100`), f = x.mediaItems || []; return {fotos: f, total: Number(x.totalMediaItemCount ?? f.length)}; });
  const f = d.fo;
  const fig = (x, i) => { const s = x.thumbnailUrl || x.googleUrl, q = gmbQuando(x); return `<figure>${gmbImgOk(s) ? `<img src="${esc(s)}" alt="" loading="lazy">` : `<span class="gpn">${ic('image')}</span>`}<figcaption>${esc(GMB_FOTO_CAT[x.locationAssociation?.category] || 'Foto')}${x.mediaFormat === 'VIDEO' ? ' (vídeo)' : ''}${q ? ' · ' + q : ''} <button class="u rm" data-a="gfdel" data-v="${i}">Apagar</button></figcaption></figure>`; };
  return `<div class="card full"><div class="ch"><h3>Fotos</h3>${f ? `<small>${gmbPlural(f.total, 'foto no perfil', 'fotos no perfil')}</small><button class="u" data-a="gfadd">Adicionar foto</button>` : ''}</div>${gmPend(d, 'fo', 'as fotos')
    || (f.fotos.length ? `<div class="mat">${f.fotos.map(fig).join('')}</div>` : '<p class="vz">Nenhuma foto do dono no perfil ainda. Foto de cliente não entra nesta lista.</p>')}
${f && f.total > f.fotos.length ? `<p class="fnota">Mostrando ${gmbNumFmt(f.fotos.length)} de ${gmbNumFmt(f.total)}.</p>` : ''}</div>`;
}
A.gfadd = () => abre(`${gh(ic('google-logo'), 'Foto no Google')}<h3>Adicionar foto ao perfil</h3><p class="meta">${esc(gmLoc(GM.cur)?.title || 'Perfil')}</p>
<div class="fm"><label>Onde a foto entra<select id="gm-cat">${opts(GM_FOTO_ONDE.map(k => [k, GMB_FOTO_CAT[k]]), 'FOOD_AND_DRINK')}</select></label>
<label class="pg-up">${ic('upload-simple')}<b>Enviar foto</b><span>JPG ou PNG, pelo menos 250 pixels de cada lado. Acima de 5 MB é reduzida antes de enviar.</span><input type="file" class="pg-file" accept="image/*" data-ch="gfup"></label></div>`);
CH.gfup = async (v, el) => {
  const f = el.files?.[0], l = gmLoc(GM.cur), cat = $('#gm-cat')?.value, b = el.closest('label').querySelector('b'), txt = b.textContent;
  el.value = '';
  if (!f || !l || !cat) return;
  b.textContent = 'Enviando foto'; el.disabled = true;
  try {
    const url = await gmbSubirFoto(await gmbFotoPreparar(f, cat === 'COVER' || cat === 'PROFILE'), l);
    await gmbApi(`${gmbV4(l)}/media`, {method: 'POST', body: JSON.stringify({mediaFormat: 'PHOTO', locationAssociation: {category: cat}, sourceUrl: url})});
    showToast('success', 'Foto enviada pro perfil. O Google pode levar um tempo pra mostrar.');
    delete gmD(gmId(l)).fo; fecha(); pjScheduleRender();
  } catch (e) { gmErroAcao(e); }
  finally { b.textContent = txt; el.disabled = false; }
};
A.gfdel = async (i, el) => {
  const d = gmD(GM.cur), f = d.fo?.fotos[+i];
  if (!f) return;
  if (!await pjConfirmDanger({title: 'Apagar foto', message: 'Apagar esta foto do perfil no Google? Ela some do Google e do Maps e não volta.', confirmLabel: 'Apagar'})) return;
  await gmEspera(el, 'Apagando', async () => {
    try { await gmbApagar(`https://mybusiness.googleapis.com/v4/${f.name}`); d.fo = {fotos: d.fo.fotos.filter(x => x !== f), total: Math.max(0, d.fo.total - 1)}; showToast('success', 'Foto apagada do perfil'); }
    catch (e) { gmErroAcao(e); }
  });
  pjScheduleRender();
};

/* ---------- Análise: posição no Maps e pontos do perfil ----------
   A pessoa monta a grade: o que o cliente digita no Google, o tamanho e a distância entre os pontos.
   Cada ponto pergunta ao DataForSEO quem aparece no Google Maps dali, com a mesma chamada do app de hoje (paga, só quando toca em Buscar).
   A lista de cada ponto fica na memória da visita: é dela que sai quem aparece na frente. */
const GM_GRADES = [3, 5, 7, 9, 11, 13, 15], GM_KMS = [0.5, 1, 1.5, 2, 3, 5];
const gmKws = l => ['restaurante perto de mim', 'delivery perto de mim', String(l.title || '').trim().toLowerCase()].filter(Boolean);
const gmPosCor = v => v === null ? '#a1a1aa' : !v ? '#3f3f46' : v <= 3 ? '#15803d' : v <= 10 ? '#c2410c' : '#dc2626';
const gmPosT = v => v === null ? '?' : v || '20+';
const gmRankLoc = l => (l.name || l.title || '').replace(/\//g, '_');
const gmKmT = k => String(k).replace('.', ',') + ' km';
const gmNorm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const gmRankOnde = (p, km) => [[p.row * km, 'ao norte', 'ao sul'], [p.col * km, 'a leste', 'a oeste']].filter(([v]) => v).map(([v, a, b]) => `${gmKmT(Math.abs(v))} ${v > 0 ? a : b}`).join(' e ');

/* onde fica a casa: pelo lugar no Google quando tem, senão pelo endereço (Geocoding, como o app de hoje) */
async function gmRankCentro(alvo) {
  if (alvo.c) return alvo.c;
  if (alvo.pid) {
    try { const j = await gmPlaces('places/' + encodeURIComponent(alvo.pid), null, 'location'); if (j.location) return {lat: j.location.latitude, lng: j.location.longitude}; }
    catch (_) { /* segue pelo endereço */ }
  }
  const chave = getApiKey('google_places');
  if (!chave) throw new Error('Configure a chave do Google Places nas Configurações.');
  const a = alvo.l?.storefrontAddress, end = a ? [a.addressLines?.[0], a.locality, a.administrativeArea].filter(Boolean).join(', ') : alvo.nome;
  const geo = await (await fetch(`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(end)}&key=${chave}`)).json();
  if (['REQUEST_DENIED', 'OVER_DAILY_LIMIT', 'OVER_QUERY_LIMIT'].includes(geo?.status)) { gmbShowBillingAlert('google'); throw new Error('Créditos Google esgotados. Recarregue para continuar.'); }
  const c = geo?.results?.[0]?.geometry?.location;
  if (!c) throw new Error('Não foi possível localizar o endereço no Google Maps.');
  return c;
}

/* um ponto da grade: a lista do Google Maps dali, com a casa marcada. null quando o ponto não respondeu */
/* zoom do mapa em cada ponto. O serviço só aceita zoom ("14z"); o "9km" do app antigo não é formato dele e caía no padrão 17z,
   um mapa de uns 2 km que só mostra o que está colado no ponto. 14z mostra os bairros em volta, como quem procura no Maps.
   ponytail: zoom fixo pra qualquer grade; se for comparar com outra ferramenta que use 13z ou 15z, é só trocar aqui. */
const GM_RANK_ZOOM = 14;
async function gmRankPonto(kw, alvo, lat, lng) {
  let res;
  try {
    res = await fetch('https://api.dataforseo.com/v3/serp/google/maps/live/advanced', {method: 'POST',
      headers: {Authorization: 'Basic ' + btoa(getApiKey('dataforseo')), 'Content-Type': 'application/json'},
      body: JSON.stringify([{keyword: kw, location_coordinate: `${lat.toFixed(6)},${lng.toFixed(6)},${GM_RANK_ZOOM}z`, language_code: 'pt', device: 'desktop', depth: 20}])});
  } catch (_) { return null; }
  const t = (await res.json().catch(() => null))?.tasks?.[0];
  if (res.status === 402 || res.status === 403 || t?.status_code === 40006 || t?.status_code === 40015) { gmbShowBillingAlert('dataforseo'); throw new Error('Créditos do DataForSEO esgotados. Recarregue pra continuar.'); }
  if (t?.status_code !== 20000) return null;
  const nome = gmNorm(alvo.nome), eu = it => alvo.pid && it.place_id ? it.place_id === alvo.pid
    : (m => nome.length > 3 && m.length > 3 && (m.includes(nome) || nome.includes(m)))(gmNorm(it.title));
  const top = (t.result?.[0]?.items || []).filter(it => it.type === 'maps_search')
    .map((it, i) => ({p: it.rank_group || i + 1, t: it.title || '-', k: it.place_id || it.cid || it.title || String(i), r: it.rating?.value || 0, v: it.rating?.votes_count || 0, cat: it.category || '', eu: eu(it)}));
  return {pos: top.find(x => x.eu)?.p || 0, top};
}

/* roda a grade de 5 em 5 pontos (o "Médio" do app de hoje) e refaz uma vez os que não responderam */
async function gmRankRoda(alvo, d, l) {
  const kw = String(d.kw || '').trim().toLowerCase(), g = d.rg || 7, km = d.rkm || 1;
  if (GM.busy) return;
  if (!kw) { showToast('warn', 'Digite o que o cliente busca no Google.'); $('#grkw')?.focus(); return; }
  if (!getApiKey('dataforseo')) { showToast('error', 'Configure a chave do DataForSEO nas Configurações.'); return; }
  const b = GM.busy = {id: GM.cur, n: 0, tot: g * g};
  pjScheduleRender();
  try {
    const c = d.rc || (d.rc = await gmRankCentro(alvo));
    const pts = gmbRankGridPoints(c.lat, c.lng, g, km).map(p => ({row: p.row, col: p.col, lat: p.lat, lng: p.lng, pos: null, top: []}));
    const roda = async lista => { for (let i = 0; i < lista.length; i += 5) await Promise.all(lista.slice(i, i + 5).map(async p => {
      const x = await gmRankPonto(kw, alvo, p.lat, p.lng);
      if (x) Object.assign(p, x);
      b.n = Math.min(b.n + 1, b.tot); pjScheduleRender();
    })); };
    await roda(pts);
    await roda(pts.filter(p => p.pos === null));
    if (pts.every(p => p.pos === null)) throw new Error('O DataForSEO não respondeu agora. Tente de novo em alguns minutos.');
    const r = {kw, g, km, c, ts: Date.now(), pts};
    d.rks = [r, ...(d.rks || [])].slice(0, 6); d.rka = 0; d.rsel = null;
    showToast('success', 'Busca pronta');
    if (l) gmRankGrava(l, r);
  } catch (e) { showToast('error', e?.message || 'Não consegui buscar as posições.'); }
  finally { GM.busy = null; pjScheduleRender(); }
}
/* guarda a média da busca no mesmo lugar do app de hoje (gmb_rank_history), com os mesmos campos e mais o zoom; a grade em si não fica guardada */
async function gmRankGrava(l, r) {
  if (!_db || !_auth?.currentUser) return;
  const v = r.pts.filter(p => p.pos > 0), d = gmD(gmId(l));
  try {
    await _db.collection('gmb_rank_history').add({locId: gmRankLoc(l), keyword: r.kw, grid: r.g, km: r.km,
      avgPos: v.length ? parseFloat((v.reduce((s, p) => s + p.pos, 0) / v.length).toFixed(1)) : 0, ts: r.ts, uid: _auth.currentUser.uid, zoom: GM_RANK_ZOOM});
    delete d.rh; delete d.rhE; pjScheduleRender();
  } catch (e) { console.warn('gmb_rank_history', e?.message); }
}

/* quem aparece antes da casa, somando todos os pontos: em quantos pontos e em que posição média */
function gmRankFrente(r) {
  const m = new Map();
  for (const p of r.pts) {
    if (p.pos === null) continue;
    for (const x of p.top) {
      if (x.eu || p.pos && x.p >= p.pos) continue;
      const c = m.get(x.k) || {t: x.t, r: x.r, v: x.v, cat: x.cat, n: 0, s: 0};
      c.n++; c.s += x.p; m.set(x.k, c);
    }
  }
  return [...m.values()].sort((a, b) => b.n - a.n || a.s / a.n - b.s / b.n);
}

/* a grade em bolinhas, no lugar do mapa quando o Google Maps não carrega */
function gmRankPontos(r, sel) {
  const ord = r.pts.map((p, i) => [p, i]).sort((a, b) => b[0].row - a[0].row || a[0].col - b[0].col);
  return `<div class="grade grg" style="grid-template-columns:repeat(${r.g},minmax(0,1fr))">${ord.map(([p, i]) => `<button type="button" class="gpo${i === sel ? ' gsel' : ''}" style="--c:${gmPosCor(p.pos)}" data-a="grpt" data-v="${i}">${gmPosT(p.pos)}</button>`).join('')}</div>`;
}

/* o cartão inteiro, o mesmo no perfil e na pré-análise: o que buscar, a grade e o resultado */
function gmRankCard(d, kws, nome) {
  if (d.kw === undefined) d.kw = kws[0] || '';
  const g = d.rg || 7, km = d.rkm || 1, n = g * g, lado = gmKmT(km * (g - 1)), b = GM.busy?.id === GM.cur ? GM.busy : null, r = d.rks?.[d.rka || 0];
  const seg = (a, lista, v, t) => `<div class="grsg" role="group">${lista.map(x => `<button type="button" class="${x === v ? 'gsel' : ''}" data-a="${a}" data-v="${x}" aria-pressed="${x === v}">${t(x)}</button>`).join('')}</div>`;
  return `<form class="grf" data-f="grk"><label class="grl" for="grkw">O que o cliente digita no Google</label>
<label class="gpin grin">${ic('magnifying-glass')}<input id="grkw" name="kw" data-in="grkw" value="${esc(d.kw)}" maxlength="80" autocomplete="off" spellcheck="false" placeholder="pizzaria perto de mim"></label>
<div class="grch">${kws.map(k => `<button type="button" class="grc${k === d.kw ? ' gsel' : ''}" data-a="grkc" data-v="${esc(k)}">${esc(k)}</button>`).join('')}</div>
<div class="grop"><div><span class="grl">Tamanho da grade</span>${seg('grg', GM_GRADES, g, x => `${x} x ${x}`)}</div><div><span class="grl">Distância entre os pontos</span>${seg('grm', GM_KMS, km, gmKmT)}</div></div>
<div class="grgo"><p><b>${n} pontos</b> cobrindo ${lado} por ${lado} ao redor da casa. Cada ponto é uma busca paga no DataForSEO e só roda quando toca em Buscar.</p><button class="bt pri" type="submit"${GM.busy ? ' disabled' : ''}>${ic('target')}${b ? `Buscando ${b.n} de ${b.tot}` : `Buscar ${n} pontos`}</button></div>
${b ? `<div class="grpr" role="progressbar" aria-valuenow="${b.n}" aria-valuemax="${b.tot}"><i style="width:${Math.round(b.n / b.tot * 100)}%"></i></div>` : ''}</form>${r ? gmRankRes(d, r, nome) : ''}`;
}

function gmRankRes(d, r, nome) {
  const n = r.pts.length, meio = (n - 1) / 2, ok = r.pts.filter(p => p.pos > 0), nv = r.pts.filter(p => p.pos !== null).length || 1;
  const t3 = ok.filter(p => p.pos <= 3).length, t10 = ok.filter(p => p.pos <= 10).length, fora = nv - ok.length, media = ok.length ? ok.reduce((s, p) => s + p.pos, 0) / ok.length : 0;
  const pc = x => Math.round(x / nv * 100) + '% dos pontos', sel = r.pts[d.rsel] ? d.rsel : meio, ps = r.pts[sel], nm = esc(nome);
  const quando = new Date(r.ts).toLocaleString('pt-BR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}).replace(',', ' às');
  const outras = d.rks.length > 1 ? `<div class="grch">${d.rks.map((x, i) => `<button type="button" class="grc${x === r ? ' gsel' : ''}" data-a="grka" data-v="${i}">"${esc(x.kw)}", ${x.g} x ${x.g}</button>`).join('')}</div>` : '';
  const kpis = `<div class="kpis gpk grk">${gmK('Posição média', media ? gmNota(media) : '-', media ? 'nos pontos em que aparece' : 'não aparece')}${gmK('Entre os 3 primeiros', `${t3} de ${nv}`, pc(t3), t3 / nv >= .5 ? 'bom' : t3 / nv < .2 ? 'ruim' : '')}${gmK('Entre os 10 primeiros', `${t10} de ${nv}`, pc(t10))}${gmK('Não aparece', `${fora} de ${nv}`, 'fora dos 20 primeiros', fora ? 'ruim' : 'bom')}</div>`;

  GM.mapaQuer = GM.semMapa ? null : {r, sel};
  const mapa = GM.semMapa ? gmRankPontos(r, sel) : '<div class="gmapa" id="gmapa"></div>';
  const lista = ps.top.slice(0, 10), euFora = ps.top.find(x => x.eu && x.p > 10);
  const lado = `<aside class="grpt" data-sc="grpt"><span class="grl">${sel === meio ? 'No endereço da casa' : 'A ' + esc(gmRankOnde(ps, r.km)) + ' da casa'}</span>
<div class="grpos"><b style="--c:${gmPosCor(ps.pos)}">${gmPosT(ps.pos)}</b><p>${ps.pos === null ? 'Este ponto não respondeu. Busque de novo pra completar.' : ps.pos ? `Quem busca daqui vê ${nm} em ${ps.pos}º lugar.` : `Quem busca daqui não vê ${nm} entre os 20 primeiros.`}</p></div>
${lista.length ? `<ol class="grol">${[...lista, ...(euFora ? [euFora] : [])].map(x => `<li${x.eu ? ' class="geu"' : ''}><em>${x.p}</em><span>${esc(x.t)}<small>${x.r ? `nota ${gmNota(x.r)}, ` : ''}${gmMil(x.v)} ${x.v === 1 ? 'avaliação' : 'avaliações'}</small></span></li>`).join('')}</ol>` : ''}</aside>`;
  const leg = `<div class="gleg">${[['#15803d', '1 a 3: aparece no mapa sem rolar'], ['#c2410c', '4 a 10'], ['#dc2626', '11 a 20'], ['#3f3f46', 'fora dos 20 primeiros'], ...(nv < n ? [['#a1a1aa', 'não respondeu']] : [])].map(([c, t]) => `<span><i class="dot" style="--e:${c}"></i>${t}</span>`).join('')}</div>`;

  const fr = gmRankFrente(r), eu = r.pts.flatMap(p => p.top).find(x => x.eu), f1 = fr[0], metade = fr.filter(c => c.n > nv / 2).length;
  const ins = f1 ? `<b>${esc(f1.t)}</b> aparece antes de ${nm} em ${f1.n} de ${nv} pontos${eu && f1.v > eu.v * 1.5 ? `, com ${gmMil(f1.v)} avaliações contra ${gmMil(eu.v)}` : ''}.${metade > 1 ? ` ${metade} concorrentes ficam na frente em mais da metade da grade.` : ''}` : '';
  const barra = (x, cl) => `<div class="grbar"><i style="width:${Math.round(x / nv * 100)}%"></i></div><small>${cl}</small>`;
  const frH = fr.length ? `<p class="grins">${ins}</p><div class="gtw" data-sc="grct"><table class="gcomp grct"><thead><tr><th>#</th><th>Restaurante</th><th class="n">Nota</th><th class="n">Avaliações</th><th>Na frente em</th><th class="n">Posição média</th></tr></thead><tbody>
<tr class="gme"><td></td><td><b>${nm}</b><small>você</small></td><td class="n">${eu?.r ? gmNota(eu.r) : '-'}</td><td class="n">${eu ? gmMil(eu.v) : '-'}</td><td>${barra(ok.length, `aparece em ${ok.length} de ${nv}`)}</td><td class="n">${media ? gmNota(media) : '-'}</td></tr>
${fr.slice(0, 10).map((c, i) => `<tr><td>${i + 1}</td><td>${esc(c.t)}${c.cat ? `<small>${esc(c.cat)}</small>` : ''}</td><td class="n">${c.r ? gmNota(c.r) : '-'}</td><td class="n">${gmMil(c.v)}</td><td>${barra(c.n, `${c.n} de ${nv} pontos`)}</td><td class="n">${gmNota(c.s / c.n)}</td></tr>`).join('')}</tbody></table></div>`
    : `<p class="vz">Ninguém aparece antes de ${nm} em nenhum ponto da grade.</p>`;

  return `<div class="grr"><div class="grh"><h4>Resultado de "${esc(r.kw)}"</h4><small>${r.g} x ${r.g} pontos a cada ${gmKmT(r.km)}, busca de ${esc(quando)}</small></div>${outras}${kpis}
<div class="grm">${mapa}${lado}</div>${leg}
<div class="grh grh2"><h4>Concorrentes à frente</h4><small>quem aparece antes de ${nm}, somando os ${nv} pontos</small></div>${frH}
<p class="fnota">Toque numa bolinha pra ver a lista daquele ponto. A posição média conta só os pontos em que ${nm} aparece entre os 20 primeiros.${nv < n ? ` ${n - nv === 1 ? '1 ponto não respondeu' : `${n - nv} pontos não responderam`} nem na segunda tentativa.` : ''}</p></div>`;
}

/* mapa da grade: o Google Maps com a mesma chave do Places e as bolinhas por cima. O mapa sobrevive aos redesenhos da tela */
let gmMapsP;
function gmMaps() {
  if (window.google?.maps?.importLibrary) return Promise.resolve();
  return gmMapsP || (gmMapsP = new Promise((ok, erro) => {
    window.gm_authFailure = () => { GM.semMapa = true; GM.mapa = null; pjScheduleRender(); };
    window.__gmMapa = ok;
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(getApiKey('google_places'))}&loading=async&callback=__gmMapa&language=pt-BR&region=BR`;
    s.async = true; s.onerror = () => { gmMapsP = null; erro(new Error('mapa')); };
    document.head.append(s);
  }));
}
function gmMapaMonta() {
  const box = $('#gmapa'), q = GM.mapaQuer;
  GM.mapaQuer = null;
  if (!box || !q) return;
  const m = GM.mapa;
  if (m?.r === q.r) { box.replaceWith(m.no); m.s = q.sel; m.sel?.(q.sel); return; }
  const novo = GM.mapa = {r: q.r, no: box, s: q.sel};
  gmMaps().then(() => gmMapaDesenha(novo)).catch(() => { if (GM.mapa === novo) { GM.semMapa = true; GM.mapa = null; pjScheduleRender(); } });
}
async function gmMapaDesenha(m) {
  const {Map: GMapa, OverlayView} = await google.maps.importLibrary('maps'), {LatLng, LatLngBounds} = await google.maps.importLibrary('core');
  if (GM.mapa !== m) return;
  const r = m.r, meio = (r.pts.length - 1) / 2, caixa = new LatLngBounds();
  const mapa = new GMapa(m.no, {center: r.c, zoom: 13, disableDefaultUI: true, zoomControl: true, clickableIcons: false, gestureHandling: 'cooperative',
    styles: [{featureType: 'poi', stylers: [{visibility: 'off'}]}, {featureType: 'transit', stylers: [{visibility: 'off'}]}]});
  r.pts.forEach(p => caixa.extend({lat: p.lat, lng: p.lng}));
  mapa.fitBounds(caixa, 26);
  class Pinos extends OverlayView {
    onAdd() {
      this.els = r.pts.map((p, i) => {
        const e = document.createElement('button');
        e.type = 'button'; e.className = 'gpino' + (p.pos === null ? ' gx' : '') + (i === meio ? ' gcasa' : '');
        e.style.setProperty('--c', gmPosCor(p.pos)); e.textContent = gmPosT(p.pos);
        e.setAttribute('aria-label', i === meio ? 'A casa' : 'Ponto a ' + gmRankOnde(p, r.km));
        OverlayView.preventMapHitsAndGesturesFrom(e);
        e.addEventListener('click', () => { gmD(GM.cur).rsel = i; pjScheduleRender(); });
        return e;
      });
      this.getPanes().overlayMouseTarget.append(...this.els);
      m.sel(m.s);
    }
    draw() { // a bolinha acompanha a distância entre os pontos na tela, pra nunca encostar uma na outra em nenhum zoom
      const pr = this.getProjection(), xy = r.pts.map(p => pr.fromLatLngToDivPixel(new LatLng(p.lat, p.lng)));
      m.no.style.setProperty('--ps', Math.round(Math.max(16, Math.min(34, Math.abs(xy[1].x - xy[0].x) * .84))) + 'px');
      this.els.forEach((e, i) => { e.style.left = xy[i].x + 'px'; e.style.top = xy[i].y + 'px'; });
    }
    onRemove() { this.els.forEach(e => e.remove()); }
  }
  const pinos = new Pinos();
  m.sel = i => { m.s = i; pinos.els?.forEach((e, k) => e.classList.toggle('gsel', k === i)); };
  pinos.setMap(mapa);
}

function gmAnal(l, d) {
  const nome = l.title || 'o perfil';
  gmLe(d, 'rh', async () => (await _db.collection('gmb_rank_history').where('locId', '==', gmRankLoc(l)).orderBy('ts', 'desc').limit(10).get()).docs.map(x => x.data()));
  const kws = [...new Set([...gmKws(l), ...(Array.isArray(d.rh) ? d.rh.map(h => String(h.keyword || '').toLowerCase()) : [])])].filter(Boolean).slice(0, 6);
  const nt = l._nota?.media, rv = Array.isArray(d.rv) ? d.rv : null, p = GM.posts[gmId(l)];
  const itens = [[nt >= 4.5, nt ? `Nota ${gmNota(nt)}` : 'Sem nota no Google', 'Pedir avaliação pros clientes satisfeitos'],
    ...(rv ? [[!rv.some(x => !x.reviewReply), rv.some(x => !x.reviewReply) ? nn(rv.filter(x => !x.reviewReply).length, 'avaliação sem resposta', 'avaliações sem resposta') : 'Todas as avaliações respondidas', 'Responder na aba Avaliações']] : []),
    ...(GM.pt === true && p && !p.erro ? [[p.ult && gmIdade(p.ult) <= 7, p.ult ? 'Último post ' + gmHa(gmIdade(p.ult)) : 'Nenhum post ainda', 'Postar pelo menos uma vez por semana']] : []),
    ...(rv ? [[rv.filter(x => Date.now() - new Date(x.createTime) < 30 * 864e5).length >= 15, nn(rv.filter(x => Date.now() - new Date(x.createTime) < 30 * 864e5).length, 'avaliação nova no mês', 'avaliações novas no mês'), 'Meta: 15 por mês']] : []),
    [!!l.regularHours?.periods?.length, 'Horário cadastrado', 'Cadastrar o horário na aba Perfil'],
    [!!l.primaryPhone, 'Telefone cadastrado', 'Cadastrar o telefone do perfil'],
    [!!l.websiteUri, 'Site vinculado', 'Vincular o site ou o link do cardápio'],
    [!!l.profile?.description, 'Descrição do negócio', 'Escrever o que a casa serve']];
  const hist = Array.isArray(d.rh) && d.rh.length ? `<div class="card full"><div class="ch"><h3>Buscas anteriores</h3><small>as ${d.rh.length} mais recentes</small></div><div class="ids">${d.rh.map(h => `<div class="idb"><span>"${esc(h.keyword)}"<small>${h.grid} por ${h.grid} pontos, ${h.km} km, ${esc(new Date(h.ts).toLocaleDateString('pt-BR'))}${h.zoom ? '' : ', busca antiga, não dá pra comparar com as novas'}</small></span><em>${h.avgPos ? 'média ' + gmNota(h.avgPos) : 'fora do top 20'}</em></div>`).join('')}</div></div>` : '';
  return `<p class="ds">Onde ${esc(nome)} aparece no Google Maps. Você escolhe a busca, o tamanho da grade e a distância entre os pontos.</p>
<div class="gpf"><div class="card full"><div class="ch"><h3>Posição no Maps</h3><small>grade de posições</small></div>${gmRankCard(d, kws, nome)}</div>
<div class="card full"><div class="ch"><h3>Pontos do perfil</h3><small>${itens.filter(x => x[0]).length} de ${itens.length} em dia</small></div><ul class="gck">${itens.map(gmLi).join('')}</ul></div>${hist}</div>`;
}
IN.grkw = v => { gmD(GM.cur).kw = v; };
A.grkc = v => { gmD(GM.cur).kw = v; pjScheduleRender(); };
A.grg = v => { gmD(GM.cur).rg = +v; pjScheduleRender(); };
A.grm = v => { gmD(GM.cur).rkm = +v; pjScheduleRender(); };
A.grka = v => { const d = gmD(GM.cur); d.rka = +v; d.rsel = null; pjScheduleRender(); };
A.grpt = v => { gmD(GM.cur).rsel = +v; pjScheduleRender(); };
SUB.grk = fd => {
  const d = gmD(GM.cur);
  d.kw = String(fd.get('kw') || '').trim();
  if (GM.cur?.startsWith('pre-')) {
    const p = gmPre().p;
    if (p?.location) gmRankRoda({nome: p.displayName?.text || '', pid: p.id, c: {lat: p.location.latitude, lng: p.location.longitude}}, d);
    return;
  }
  const l = gmLoc(GM.cur);
  if (l) gmRankRoda({nome: l.title || '', pid: l.metadata?.placeId, l}, d, l);
};

/* ---------- Pré-análise: tela própria (#google-pre) para qualquer restaurante no Google, cliente ou não ----------
   Enquanto digita, o Google sugere os lugares (de 3 letras em diante). Escolher abre #google-pre-<id> com a análise.
   Por análise: 1 leitura do lugar, 1 busca de vizinhos e até 10 fotos. As sugestões entram na mesma sessão da leitura, sem custo à parte. */
const GM_PRE_LISTA = 'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.primaryTypeDisplayName,places.addressComponents';
const GM_PRE_DET = 'id,displayName,formattedAddress,addressComponents,location,googleMapsUri,websiteUri,nationalPhoneNumber,internationalPhoneNumber,rating,userRatingCount,reviews,photos,regularOpeningHours,currentOpeningHours,regularSecondaryOpeningHours,primaryType,primaryTypeDisplayName,editorialSummary,businessStatus,priceLevel,takeout,delivery,dineIn,curbsidePickup,reservable,servesBreakfast,servesBrunch,servesLunch,servesDinner,servesDessert,servesCoffee,servesBeer,servesWine,servesCocktails,servesVegetarianFood,outdoorSeating,liveMusic,menuForChildren,goodForChildren,goodForGroups,goodForWatchingSports,allowsDogs,restroom,paymentOptions,parkingOptions,accessibilityOptions';
const GM_PRE_VIZ = 'places.id,places.displayName,places.rating,places.userRatingCount,places.location';
const GM_PRE_RAIO = 2000;
const GM_PRE_ATR = [
  ['Atendimento', [['delivery', 'Delivery'], ['takeout', 'Retirada'], ['dineIn', 'Come no local'], ['curbsidePickup', 'Retira na porta'], ['reservable', 'Aceita reserva']]],
  ['Refeições', [['servesBreakfast', 'Café da manhã'], ['servesBrunch', 'Brunch'], ['servesLunch', 'Almoço'], ['servesDinner', 'Jantar'], ['servesDessert', 'Sobremesa'], ['servesCoffee', 'Café'], ['servesVegetarianFood', 'Opção vegetariana']]],
  ['Bebidas', [['servesBeer', 'Cerveja'], ['servesWine', 'Vinho'], ['servesCocktails', 'Drinques']]],
  ['Ambiente', [['outdoorSeating', 'Mesas ao ar livre'], ['liveMusic', 'Música ao vivo'], ['goodForChildren', 'Bom pra crianças'], ['menuForChildren', 'Cardápio infantil'], ['goodForGroups', 'Bom pra grupos'], ['goodForWatchingSports', 'Passa jogos'], ['allowsDogs', 'Aceita cachorro'], ['restroom', 'Banheiro']]],
  ['Pagamento', [['paymentOptions.acceptsCreditCards', 'Crédito'], ['paymentOptions.acceptsDebitCards', 'Débito'], ['paymentOptions.acceptsNfc', 'Aproximação']]],
  ['Acessibilidade', [['accessibilityOptions.wheelchairAccessibleEntrance', 'Entrada acessível'], ['accessibilityOptions.wheelchairAccessibleSeating', 'Mesa acessível'], ['accessibilityOptions.wheelchairAccessibleRestroom', 'Banheiro acessível'], ['accessibilityOptions.wheelchairAccessibleParking', 'Vaga acessível']]],
  ['Estacionamento', [['parkingOptions.freeParkingLot', 'Estacionamento grátis'], ['parkingOptions.paidParkingLot', 'Estacionamento pago'], ['parkingOptions.freeStreetParking', 'Vaga na rua'], ['parkingOptions.valetParking', 'Manobrista']]]];
const GM_PRE_HORA = {DELIVERY: 'Horário do delivery', TAKEOUT: 'Horário da retirada', PICKUP: 'Horário da retirada', KITCHEN: 'Horário da cozinha', BREAKFAST: 'Café da manhã', BRUNCH: 'Brunch', LUNCH: 'Almoço', DINNER: 'Jantar', HAPPY_HOUR: 'Happy hour', DRIVE_THROUGH: 'Drive-thru', ONLINE_SERVICE_HOURS: 'Atendimento online'};
const GM_PRE_PRECO = {PRICE_LEVEL_INEXPENSIVE: 'Preço baixo', PRICE_LEVEL_MODERATE: 'Preço médio', PRICE_LEVEL_EXPENSIVE: 'Preço alto', PRICE_LEVEL_VERY_EXPENSIVE: 'Preço muito alto'};
const gmPre = () => GM.pre || (GM.pre = {q: '', sug: [], sugE: '', tok: '', res: undefined, resQ: '', pid: '', p: undefined, pE: '', viz: undefined, vizE: '', vizT: '', fu: {}, ger: 0});
const gmPreVal = (p, k) => k.split('.').reduce((o, x) => o?.[x], p);
const gmHoras = s => String(s || '').replace(/\s*[–—]\s*/g, ' às ');
const gmDist = m => m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
function gmMetros(a, b) {
  const t = x => x * Math.PI / 180, h = Math.sin(t(b.latitude - a.latitude) / 2) ** 2 + Math.cos(t(a.latitude)) * Math.cos(t(b.latitude)) * Math.sin(t(b.longitude - a.longitude) / 2) ** 2;
  return 12742e3 * Math.asin(Math.sqrt(h));
}
function gmPreOnde(p) {
  let c = '', e = '';
  (p.addressComponents || []).forEach(x => { if (x.types?.includes('administrative_area_level_2')) c = x.longText || x.shortText || ''; if (x.types?.includes('administrative_area_level_1')) e = x.shortText || x.longText || ''; });
  return [c, e].filter(Boolean).join(' · ') || String(p.formattedAddress || '').split(',').slice(-2).map(s => s.trim()).join(', ');
}

/* uma chamada à Places API (New); a chave vai no cabeçalho, nunca no endereço */
async function gmPlaces(path, body, campos) {
  const chave = getApiKey('google_places');
  if (!chave) throw new Error('Configure a chave do Google Places nas Configurações.');
  const h = {'X-Goog-Api-Key': chave};
  if (campos) h['X-Goog-FieldMask'] = campos;
  if (body) h['Content-Type'] = 'application/json';
  const r = await fetch('https://places.googleapis.com/v1/' + path, body ? {method: 'POST', headers: h, body: JSON.stringify(body)} : {headers: h});
  if (r.status === 429 || r.status === 403) { gmbShowBillingAlert('google'); throw new Error('Cota da Google Places excedida.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('O Google não respondeu agora. Tente de novo.');
  return j;
}

/* ---- sugestões enquanto digita ---- */
let _gmSugT = 0;
IN.gpq = v => {
  const P = gmPre(), q = v.trim();
  P.q = v; clearTimeout(_gmSugT);
  if (q.length < 3 || P.sugE) { P.sug = []; gmPreSugPinta(); return; }
  _gmSugT = setTimeout(() => gmPreSug(q), 250);
};
async function gmPreSug(q) {
  const P = gmPre();
  P.tok = P.tok || crypto.randomUUID();
  try {
    const j = await gmPlaces('places:autocomplete', {input: q, languageCode: 'pt-BR', includedRegionCodes: ['br'], sessionToken: P.tok});
    if (P.q.trim() !== q) return;
    P.sug = (j.suggestions || []).map(s => s.placePrediction).filter(x => x?.placeId);
  } catch (e) { P.sug = []; P.sugE = e?.message || 'As sugestões não vieram.'; }
  gmPreSugPinta();
}
/* o pedaço que bate com o que foi digitado vem marcado pelo Google */
function gmRealce(t) {
  const s = t?.text || '';
  let o = '', k = 0;
  (t?.matches || []).forEach(m => { const a = m.startOffset || 0, b = m.endOffset || 0; if (a < k || b <= a) return; o += esc(s.slice(k, a)) + '<mark>' + esc(s.slice(a, b)) + '</mark>'; k = b; });
  return o + esc(s.slice(k));
}
function gmPreSugHtml() {
  const P = gmPre();
  if (P.q.trim().length < 3 || !P.sug.length && !P.sugE) return '<div id="gpsug" class="gsug" hidden></div>';
  if (!P.sug.length) return `<div id="gpsug" class="gsug"><p class="vz">${esc(P.sugE)} Toque em Analisar pra buscar pela lista.</p></div>`;
  return `<div id="gpsug" class="gsug" role="listbox" aria-label="Sugestões">${P.sug.map(s => {
    const f = s.structuredFormat, loja = (s.types || []).some(t => t === 'establishment' || t === 'food');
    return `<a class="gsi" role="option" href="#google-pre-${esc(s.placeId)}"><span class="gsq">${ic(loja ? 'storefront' : 'map-pin')}</span><div><b>${f ? gmRealce(f.mainText) : esc(s.text?.text || '')}</b><small>${esc(f?.secondaryText?.text || '')}</small></div>${ic('arrow-right')}</a>`;
  }).join('')}<p class="gsr">${ic('google-logo')}Sugestões do Google</p></div>`;
}
function gmPreSugPinta() { const b = $('#gpsug'); if (b) b.outerHTML = gmPreSugHtml(); }
document.addEventListener('keydown', e => {
  if (!e.target.closest?.('.gpw')) return;
  const it = [...document.querySelectorAll('#gpsug .gsi')], i = it.indexOf(e.target);
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && it.length) { e.preventDefault(); const n = e.key === 'ArrowDown' ? Math.min(it.length - 1, i + 1) : i - 1; (n < 0 ? $('#gpq') : it[n]).focus(); }
  else if (e.key === 'Escape' && GM.pre?.sug.length) { GM.pre.sug = []; gmPreSugPinta(); $('#gpq')?.focus(); }
});
document.addEventListener('click', e => { if (GM.pre?.sug.length && !e.target.closest('.gpw')) { GM.pre.sug = []; gmPreSugPinta(); } });

/* Enter sem escolher sugestão: a lista da busca de texto, como antes */
SUB.gpre = async fd => {
  const P = gmPre(), q = String(fd.get('q') || '').trim();
  if (!q) return showToast('warn', 'Digite o nome do restaurante.');
  clearTimeout(_gmSugT);
  Object.assign(P, {q, sug: [], res: null, resQ: q});
  if (location.hash !== '#google-pre') go('#google-pre'); else pjScheduleRender();
  try { P.res = (await gmPlaces('places:searchText', {textQuery: q, languageCode: 'pt-BR', regionCode: 'BR', maxResultCount: 10}, GM_PRE_LISTA)).places || []; }
  catch (e) { P.res = undefined; showToast('error', e?.message || 'Erro ao buscar o restaurante.'); }
  // um resultado só, ou um só com o nome igual ao digitado: vai direto pra análise, lida de novo do Google
  const igual = (P.res || []).filter(x => gmNorm(x.displayName?.text) === gmNorm(q)), um = P.res?.length === 1 ? P.res[0] : igual.length === 1 ? igual[0] : null;
  if (um && location.hash === '#google-pre') { P.pid = ''; go('#google-pre-' + um.id); return; }
  pjScheduleRender();
};

/* ---- leitura do lugar, dos vizinhos e das fotos ---- */
function gmPreCarrega(pid) {
  const P = gmPre();
  if (P.pid === pid) return;
  const ger = ++P.ger, tok = P.tok;
  Object.assign(P, {pid, p: null, pE: '', viz: undefined, vizE: '', vizT: '', fu: {}, sug: [], tok: ''});
  gmPlaces(`places/${encodeURIComponent(pid)}?languageCode=pt-BR&regionCode=BR${tok ? '&sessionToken=' + encodeURIComponent(tok) : ''}`, null, GM_PRE_DET)
    .then(p => { if (ger !== P.ger) return; P.p = p; P.q = p.displayName?.text || P.q; gmPreViz(p, ger); gmPreFotos(p, ger); },
      e => { if (ger === P.ger) { P.p = false; P.pE = e?.message || 'O perfil não veio do Google.'; } })
    .then(pjScheduleRender);
}
A.gptent = () => { gmPre().pid = ''; pjScheduleRender(); };
async function gmPreViz(p, ger) {
  const P = gmPre(), c = p.location;
  if (!c) { P.viz = false; P.vizE = 'O Google não mandou onde fica este lugar no mapa.'; return; }
  P.viz = null;
  const busca = async t => ((await gmPlaces('places:searchNearby', {includedTypes: [t], maxResultCount: 20, rankPreference: 'POPULARITY', languageCode: 'pt-BR',
    locationRestriction: {circle: {center: {latitude: c.latitude, longitude: c.longitude}, radius: GM_PRE_RAIO}}}, GM_PRE_VIZ)).places || []).filter(x => x.id !== p.id);
  let t = p.primaryType || 'restaurant', vs = [];
  try {
    try { vs = await busca(t); } catch (e) { if (t === 'restaurant') throw e; }
    // poucos da mesma categoria, ou categoria que a busca não aceita: compara com os restaurantes em volta
    if (vs.length < 4 && t !== 'restaurant') { t = 'restaurant'; vs = await busca(t); }
    if (ger === P.ger) { P.viz = vs; P.vizT = t === p.primaryType && p.primaryTypeDisplayName?.text ? p.primaryTypeDisplayName.text : 'Restaurantes'; }
  } catch (e) { if (ger === P.ger) { P.viz = false; P.vizE = e?.message || 'Os concorrentes não vieram.'; } }
  if (ger === P.ger) pjScheduleRender();
}
async function gmPreFotos(p, ger) {
  const P = gmPre();
  // ponytail: cada foto é uma leitura paga; o endereço final fica guardado e redesenhar não cobra de novo
  await Promise.all((p.photos || []).slice(0, 10).map(async f => {
    let u = '';
    try { u = (await gmPlaces(`${f.name}/media?maxWidthPx=640&skipHttpRedirect=true`)).photoUri || ''; } catch {}
    if (ger === P.ger) P.fu[f.name] = gmbUrlOk(u) ? u : '';
  }));
  if (ger === P.ger) pjScheduleRender();
}

/* pontuação de 0 a 100. A maior parte compara com os vizinhos: nota (25) e avaliações (20), 70% pela posição na região e 30% pela própria régua.
   Depois as negativas entre as que o Google mostra primeiro (10), as 34 informações (15), fotos (10) e o cadastro básico (20).
   Sem pelo menos 3 vizinhos pra comparar, nota e avaliações valem só pela régua. Excelente a partir de 85. */
const gmPct = (v, l) => (l.filter(x => x < v).length + l.filter(x => x === v).length / 2) / l.length;
function gmPrePontos(p, rk) {
  const r = p.rating || 0, n = p.userRatingCount || 0, nf = (p.photos || []).length, st = p.businessStatus, cat = p.primaryTypeDisplayName?.text;
  const rv = p.reviews || [], neg = rv.filter(x => x.rating && x.rating <= 2).length;
  const atr = GM_PRE_ATR.flatMap(([, l]) => l), inf = atr.filter(([k]) => gmPreVal(p, k) !== undefined).length;
  const ou = rk && rk.todos.length >= 4 ? rk.todos.filter(x => x !== p) : null, N = rk?.todos.length;
  const mix = (rel, abs) => rel === null ? abs : .7 * rel + .3 * abs;
  const fN = r ? mix(ou && gmPct(r, ou.map(x => x.rating || 0)), Math.min(1, Math.max(0, (r - 3.5) / 1.4))) : 0;
  const fA = n ? mix(ou && gmPct(n, ou.map(x => x.userRatingCount || 0)), Math.min(1, Math.log10(n + 1) / 3)) : 0;
  const falta = ou && rk.pA > 3 ? (rk.porA[2].userRatingCount || 0) - n + 1 : 0, tel = p.nationalPhoneNumber || p.internationalPhoneNumber;
  const it = (max, f, t, d, ind) => ({max, pts: Math.round(max * f), t, d, ind});
  return [
    it(25, fN, r ? `Nota ${gmNota(r)}${ou ? `: ${rk.pN}º de ${N} na região` : ''}` : 'Sem nota no Google',
      ou && r && rk.mN && r < rk.mN - .05 ? `Subir a nota acima da média da região, que é ${gmNota(rk.mN)}` : 'Pedir avaliação pros clientes satisfeitos'),
    it(20, fA, `${gmMil(n)} ${n === 1 ? 'avaliação' : 'avaliações'}${ou ? `: ${rk.pA}º de ${N} na região` : ''}`,
      falta > 0 ? `Juntar mais ${gmMil(falta)} avaliações pra passar o 3º lugar da região` : 'Pedir avaliação em todo pedido entregue'),
    it(10, rv.length ? 1 - neg / rv.length : 0, rv.length ? (neg ? `${neg} ${neg === 1 ? 'negativa' : 'negativas'} entre as ${rv.length} que o Google mostra primeiro` : `Nenhuma negativa entre as ${rv.length} que o Google mostra primeiro`) : 'Nenhuma avaliação com comentário',
      neg ? (neg === 1 ? 'Responder a avaliação negativa em destaque' : `Responder as ${neg} avaliações negativas em destaque`) : 'Pedir avaliação com comentário pros clientes satisfeitos'),
    it(15, inf / atr.length, `${inf} de ${atr.length} informações preenchidas`, 'Completar o que falta em Como a casa atende'),
    it(10, Math.min(nf, 10) / 10, nf >= 10 ? '10 fotos ou mais' : nf ? nn(nf, 'foto', 'fotos') : 'Nenhuma foto', 'Subir fotos dos pratos, do salão e da fachada'),
    it(6, p.regularOpeningHours?.periods?.length ? 1 : 0, p.regularOpeningHours?.periods?.length ? 'Horário cadastrado' : 'Sem horário cadastrado', 'Cadastrar o horário de funcionamento'),
    it(4, tel ? 1 : 0, tel ? 'Telefone cadastrado' : 'Sem telefone', 'Cadastrar o telefone'),
    it(4, p.websiteUri ? 1 : 0, p.websiteUri ? 'Site ou cardápio vinculado' : 'Sem site nem cardápio', 'Vincular o site ou o link do cardápio'),
    it(2, cat ? 1 : 0, cat ? 'Categoria: ' + cat : 'Sem categoria', 'Definir a categoria do negócio'),
    it(2, st === 'OPERATIONAL' ? 1 : 0, st === 'OPERATIONAL' ? 'Em funcionamento' : st === 'CLOSED_TEMPORARILY' ? 'Fechado temporariamente' : st === 'CLOSED_PERMANENTLY' ? 'Fechado de vez' : 'Situação não informada', 'O Google não mostra o negócio como aberto'),
    it(2, p.editorialSummary?.text ? 1 : 0, p.editorialSummary?.text ? 'Resumo da casa no Google' : 'Sem resumo do Google', 'Completar descrição, fotos e avaliações: o Google só resume perfis completos', true)];
}
const gmCd = (i, cls, t, s, corpo) => `<div class="card${cls ? ' ' + cls : ''}" style="--i:${i}"><div class="ch"><h3>${t}</h3><small>${s}</small></div>${corpo}</div>`;
const gmPreKws = p => [...new Set([p.primaryTypeDisplayName?.text ? p.primaryTypeDisplayName.text.toLowerCase() + ' perto de mim' : '', 'restaurante perto de mim', 'delivery perto de mim', String(p.displayName?.text || '').trim().toLowerCase()].filter(Boolean))];

function gmPreAnalise(p) {
  const P = gmPre(), nome = p.displayName?.text || 'Restaurante', r = p.rating || 0, n = p.userRatingCount || 0;
  const atr = GM_PRE_ATR.flatMap(([, l]) => l), inf = atr.filter(([k]) => gmPreVal(p, k) !== undefined).length;
  const fs = (p.photos || []).slice(0, 10), rv = p.reviews || [], viz = Array.isArray(P.viz) ? P.viz : null;
  // posição na região: o perfil entra na conta junto com os vizinhos
  let rk = null;
  if (viz?.length) {
    const todos = [p, ...viz], cn = viz.filter(x => x.rating);
    const porN = todos.slice().sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.userRatingCount || 0) - (a.userRatingCount || 0));
    const porA = todos.slice().sort((a, b) => (b.userRatingCount || 0) - (a.userRatingCount || 0));
    rk = {todos, porA, pN: porN.indexOf(p) + 1, pA: porA.indexOf(p) + 1, mN: cn.length ? cn.reduce((s, x) => s + x.rating, 0) / cn.length : 0, mA: viz.reduce((s, x) => s + (x.userRatingCount || 0), 0) / viz.length};
  }
  const pts = gmPrePontos(p, rk), total = pts.reduce((s, x) => s + x.pts, 0);
  const cl = total >= 85 ? ['Excelente', 'ok'] : total >= 70 ? ['Bom', 'ok'] : total >= 50 ? ['Regular', 'atencao'] : ['Crítico', 'risco'];

  // topo: foto, nome, situação, nota e a pontuação no anel
  const aberto = p.currentOpeningHours?.openNow ?? p.regularOpeningHours?.openNow, st = p.businessStatus;
  const tags = [st === 'CLOSED_PERMANENTLY' ? ['gfe', 'Fechado de vez'] : st === 'CLOSED_TEMPORARILY' ? ['gfe', 'Fechado temporariamente'] : aberto === true ? ['gab', 'Aberto agora'] : aberto === false ? ['gfe', 'Fechado agora'] : null,
    GM_PRE_PRECO[p.priceLevel] ? ['', GM_PRE_PRECO[p.priceLevel], 'tag'] : null,
    p.nationalPhoneNumber ? ['', p.nationalPhoneNumber, 'phone'] : null,
    cliPorNome(nome) ? ['gcli', 'Cliente da agência', 'handshake'] : null].filter(Boolean);
  const capa = fs[0] ? P.fu[fs[0].name] : '';
  const links = [gmbUrlOk(p.googleMapsUri) ? `<a class="bt" href="${esc(p.googleMapsUri)}" target="_blank" rel="noopener">${ic('map-pin')}Ver no Maps</a>` : '',
    gmbUrlOk(p.websiteUri) ? `<a class="bt" href="${esc(p.websiteUri)}" target="_blank" rel="noopener">${ic('globe')}Site</a>` : '',
    PODE.comercial() ? `<button class="bt pri" data-a="gpreCm">${ic('briefcase')}Levar pro Comercial</button>` : ''].join('');
  const hero = `<div class="ghero gph">
<div class="gphf">${capa ? `<img src="${esc(capa)}" alt="Foto de ${esc(nome)}">` : capa === undefined ? gmCarr : ic('storefront')}</div>
<div class="gphi"><span class="gmk">${esc(p.primaryTypeDisplayName?.text || 'Negócio')}</span><h3>${esc(nome)}</h3><p>${esc(p.formattedAddress || '')}</p>
${tags.length ? `<div class="gtg">${tags.map(([c, t, i]) => `<span class="${c}">${i ? ic(i) : ''}${esc(t)}</span>`).join('')}</div>` : ''}
<div class="gmn"><strong${r ? ` data-n="${r.toFixed(1)}"` : ''}>${r ? gmNota(r) : '-'}</strong>${r ? gmEst(r) : ''}<em>${n ? `<span data-n="${n}">${gmMil(n)}</span> ${n === 1 ? 'avaliação' : 'avaliações'}` : 'Sem avaliações'}</em></div>
${links ? `<div class="gpbt">${links}</div>` : ''}</div>
<div class="gsc"><span class="gmk">Pontuação do perfil</span><div><svg viewBox="0 0 170 170" aria-hidden="true"><circle class="t" cx="85" cy="85" r="74"/><circle class="v" cx="85" cy="85" r="74" style="--l:${(total / 100 * 465).toFixed(1)}"/></svg><div><b data-n="${total}">${total}</b><small>de 100</small></div></div><span class="gpill ${cl[1]}">${cl[0]}</span></div></div>`;

  const kp = `<div class="kpis gpk">${gmK('Nota', r ? gmNota(r) : '-', rk ? `${rk.pN}º de ${rk.todos.length} na região` : 'de 5 estrelas')}${gmK('Avaliações', gmMil(n), rk ? `${rk.pA}º de ${rk.todos.length} na região` : 'no total')}${gmK('Fotos', fs.length >= 10 ? '10+' : fs.length, 'das que o Google mostra')}${gmK('Informações', `${inf} de ${atr.length}`, 'preenchidas no perfil')}</div>`;

  // o que fazer: primeiro o que mais sobe a pontuação
  const faz = pts.filter(x => x.pts < x.max).sort((a, b) => !!a.ind - !!b.ind || (b.max - b.pts) - (a.max - a.pts)).map(x => [x.d, x.t, `+${x.max - x.pts} pontos`]);
  const fazH = faz.length ? `<ol class="gfaz">${faz.slice(0, 6).map(([a, b, c], i) => `<li style="--i:${i}"><div><b>${esc(a)}</b><small>${esc(b)}</small></div><em class="${c.startsWith('+') ? '' : 'r'}">${esc(c)}</em></li>`).join('')}</ol>`
    : '<p class="vz">Perfil completo nos pontos que o Google mostra. O próximo passo é a posição no Maps, mais abaixo.</p>';

  const ptsH = `<ul class="gpts">${pts.map((x, i) => { const ok = x.pts === x.max; return `<li class="${ok ? '' : 'gfal'}" style="--i:${i}">${ic(ok ? 'check-circle' : 'warning-circle')}<div><b>${esc(x.t)}</b>${ok ? '' : `<small>${esc(x.d)}</small>`}</div><em>${x.pts}/${x.max}</em><span class="gbr"><span style="width:${x.pts / x.max * 100}%"></span></span></li>`; }).join('')}</ul>`;

  let vizH;
  if (P.viz === null || P.viz === undefined) vizH = `<p class="vz spn">Buscando quem está num raio de ${GM_PRE_RAIO / 1000} km.</p>`;
  else if (P.viz === false) vizH = `<p class="vz">${esc(P.vizE)}</p>`;
  else if (!rk) vizH = `<p class="vz">Nenhum concorrente num raio de ${GM_PRE_RAIO / 1000} km.</p>`;
  else {
    const top = rk.porA.slice(0, 10);
    if (!top.includes(p)) top.push(p);
    vizH = `<div class="gvr">${[['Na nota', `${rk.pN}º de ${rk.todos.length}`, ''], ['Em avaliações', `${rk.pA}º de ${rk.todos.length}`, ''], ['Média da região', rk.mN ? gmNota(rk.mN) : '-', `${gmMil(Math.round(rk.mA))} avaliações`]].map(([a, b, c]) => `<div><span>${a}</span><b>${b}</b>${c ? `<small>${c}</small>` : ''}</div>`).join('')}</div>
<div class="gtw"><table class="gcomp"><thead><tr><th>#</th><th>Restaurante</th><th class="n">Nota</th><th class="n">Avaliações</th><th class="n">Distância</th></tr></thead><tbody>${top.map(x => `<tr class="${x === p ? 'gme' : ''}"><td>${rk.porA.indexOf(x) + 1}</td><td>${x === p ? `<b>${esc(nome)}</b>` : `<a href="#google-pre-${esc(x.id)}">${esc(x.displayName?.text || '-')}</a>`}</td><td class="n">${x.rating ? gmNota(x.rating) : '-'}</td><td class="n">${gmMil(x.userRatingCount)}</td><td class="n">${x === p ? 'aqui' : x.location && p.location ? gmDist(gmMetros(p.location, x.location)) : '-'}</td></tr>`).join('')}</tbody></table></div>`;
  }

  const rev = (x, i) => {
    const a = x.authorAttribution || {}, nm = a.displayName || 'Cliente', f = String(a.photoUri || '').replace(/^\/\//, 'https://'), s = x.rating || 0, t = x.text?.text || x.originalText?.text || '';
    return `<div class="rev" style="--i:${i}"><div class="rh">${gmbUrlOk(f) ? `<img class="av" referrerpolicy="no-referrer" src="${esc(f)}" style="width:40px;height:40px" alt="">` : `<span class="pa" style="--pc:${GM_CORES[i % GM_CORES.length]};--s:40px">${esc(nm.charAt(0).toUpperCase())}</span>`}<div class="rn"><b>${esc(nm)}</b><em>${esc(cap(x.relativePublishTimeDescription || ''))}</em></div>${s && s <= 2 ? '<span class="gpill risco">Negativa</span>' : ''}</div>
${s ? `<div class="rs">${gmEst(s)}</div>` : ''}<p class="rt${t ? '' : ' rvz'}">${t ? esc(t) : 'Deixou só as estrelas, sem texto.'}</p></div>`;
  };
  const revH = rv.length ? `<div class="revs gprv">${rv.map(rev).join('')}</div>` : '<p class="vz">O Google não mostra nenhuma avaliação deste perfil.</p>';

  const fotoH = fs.length ? `<div class="gfo">${fs.map(f => { const u = P.fu[f.name], au = f.authorAttributions?.[0]?.displayName;
    return `<a${gmbUrlOk(f.googleMapsUri) ? ` href="${esc(f.googleMapsUri)}" target="_blank" rel="noopener"` : ''}${au ? ` title="Foto de ${esc(au)}"` : ''}>${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : u === undefined ? gmCarr : ic('image')}</a>`; }).join('')}</div>`
    : '<p class="vz">Nenhuma foto no perfil. É o primeiro ponto a resolver: o cliente escolhe pelo que vê.</p>';

  const wd = p.regularOpeningHours?.weekdayDescriptions || [], hj = (new Date().getDay() + 6) % 7;
  const dias = l => `<div class="ghr">${l.map((s, i) => { const k = s.indexOf(': '); return `<div class="${i === hj ? 'hj' : ''}"><span>${esc(cap(k > 0 ? s.slice(0, k) : s))}</span><b>${esc(k > 0 ? gmHoras(s.slice(k + 2)) : '')}</b></div>`; }).join('')}</div>`;
  const outras = (p.regularSecondaryOpeningHours || []).filter(h => h.weekdayDescriptions?.length);
  const horaH = (wd.length ? dias(wd) : '<p class="vz">O perfil não tem horário. O Google mostra a casa sem dizer se está aberta, e o cliente desiste.</p>')
    + outras.map(h => `<details class="ghd"><summary>${esc(GM_PRE_HORA[h.secondaryHoursType] || 'Outro horário')}</summary>${dias(h.weekdayDescriptions)}</details>`).join('');

  const atrH = `<div class="gat">${GM_PRE_ATR.map(([g, l]) => `<div><h4>${g}</h4><div>${l.map(([k, t]) => { const v = gmPreVal(p, k); return `<span class="gch ${v === true ? 's' : v === false ? 'n' : 'x'}">${v === true ? ic('check') : v === false ? ic('x') : ''}${t}</span>`; }).join('')}</div></div>`).join('')}</div>
<p class="fnota">Verde: o perfil diz que tem. Cinza: diz que não tem. Tracejado: o perfil não informa, é o que dá pra completar.</p>`;

  const rankH = gmRankCard(gmD(GM.cur), gmPreKws(p), nome);

  const quando = new Date().toLocaleString('pt-BR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}).replace(',', ' às');
  return hero + kp + `<div class="gpf gpg">${[
    ['full gfz', 'O que fazer primeiro', faz.length ? 'na ordem do que mais muda o perfil' : '', fazH],
    ['', 'Pontuação, item por item', `${total} de 100`, ptsH],
    ['', 'Concorrentes por perto', `${esc(P.vizT || 'mesma categoria')}, raio de ${GM_PRE_RAIO / 1000} km`, vizH],
    ['full', 'Avaliações em destaque', rv.length ? `as ${rv.length} que o Google mostra primeiro` : '', revH],
    ['full', 'Fotos', fs.length ? `as ${fs.length} primeiras que o cliente vê` : '', fotoH],
    ['', 'Horário', wd.length ? 'hoje em destaque' : '', horaH],
    ['', 'Como a casa atende', `${inf} de ${atr.length} informadas`, atrH],
    ['full', 'Posição no Maps', 'a grade que você monta', rankH]].map(([c, t, s, h], i) => gmCd(i, c, t, s, h)).join('')}</div>
<p class="fnota">Dados públicos do Google Maps, lidos em ${esc(quando)}. A pontuação compara a nota e as avaliações com os vizinhos e soma o que o perfil tem preenchido, de 0 a 100. Excelente a partir de 85.</p>`;
}

A.gpreCm = () => { const p = gmPre().p; if (p) cmLevar(p.displayName?.text || '', gmPreOnde(p).split(' · ')[0]); };

const GM_PRE_O_QUE = [['chat-circle-text', 'Nota e avaliações', 'As que o Google mostra primeiro, com as negativas marcadas'], ['users', 'Concorrentes', `Quem está num raio de ${GM_PRE_RAIO / 1000} km, com nota, avaliações e distância`],
  ['list-checks', 'Pontuação de 0 a 100', 'Comparada com os vizinhos, com o que fazer primeiro'], ['images', 'Fotos', 'As primeiras que o cliente vê no Google'],
  ['clock', 'Horário', 'Da casa, do delivery e da retirada'], ['target', 'Posição no Maps', 'Você monta a grade e vê quem aparece na frente']];
function gmPreLista() {
  const P = gmPre(), rs = P.res;
  if (!rs.length) return `<p class="vz">Nenhum resultado pra "${esc(P.resQ)}". Tente o nome e a cidade, tipo "Pizzaria Bella Napoli Fortaleza".</p>`;
  return `<div class="sep"><b>${nn(rs.length, 'resultado', 'resultados')}</b><span>Toque num pra analisar</span></div><div class="ids">${rs.map(p => `<a class="idb" href="#google-pre-${esc(p.id)}">${ic('storefront')}<span>${esc(p.displayName?.text || '-')}<small>${esc([p.primaryTypeDisplayName?.text, gmPreOnde(p)].filter(Boolean).join(' · '))}</small></span><em>${p.rating ? gmNota(p.rating) + ' · ' : ''}${gmMil(p.userRatingCount)} aval.</em></a>`).join('')}</div>`;
}
function gmPreTela(pid) {
  const P = gmPre();
  if (pid) gmPreCarrega(pid);
  const topo = `<div class="volta"><a class="vb" href="${pid ? '#google-pre' : '#google'}" aria-label="Voltar">${ic('caret-left')}</a><div class="gpcab"><h2>Pré-análise</h2><p>O perfil no Google de qualquer restaurante, cliente ou não</p></div></div>`;
  const busca = `<div class="gpw"><form class="gpbusca" data-f="gpre" role="search"><label class="gpin">${ic('magnifying-glass')}<input id="gpq" name="q" data-in="gpq" value="${esc(P.q)}" maxlength="200" autocomplete="off" spellcheck="false" placeholder="Digite o nome do restaurante" aria-label="Restaurante" aria-controls="gpsug"></label><button class="bt pri" type="submit">Analisar</button></form>${gmPreSugHtml()}</div>`;
  let corpo;
  if (!pid) corpo = P.res === null ? '<p class="vz spn">Buscando no Google.</p>' : Array.isArray(P.res) ? gmPreLista() : `<div class="gpi">${GM_PRE_O_QUE.map(([i, t, d], k) => `<div style="--i:${k}"><span class="gsq">${ic(i)}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}</div>`;
  else if (!P.p) corpo = P.p === false ? `<p class="vz">${esc(P.pE)}</p><button class="bt sec" data-a="gptent">${ic('arrows-clockwise')}Tentar de novo</button>` : '<p class="vz spn">Lendo o perfil no Google.</p>';
  else if (P.viz == null) corpo = '<p class="vz spn">Comparando com os restaurantes da região.</p>';
  else corpo = gmPreAnalise(P.p);
  return topo + busca + corpo;
}
