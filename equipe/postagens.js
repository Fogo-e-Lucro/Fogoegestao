/* Postagens: vitrine por cliente, página do cliente, painel do post e formulário.
   Cada post é um documento em posts/<id>, do mesmo jeito que o app de hoje grava.
   Nada aqui publica no Instagram: o publicador continua no app antigo. */

const PG_T = {
  REELS: {n: 'Reels', s: 'Vídeo vertical', i: 'film-reel', l: 'Legenda (separada do roteiro)'},
  FOTO: {n: 'Foto', s: 'Imagem única', i: 'image', l: 'Legenda', gop: 1},
  CARROSSEL: {n: 'Carrossel', s: 'Várias artes', i: 'images', l: 'Legenda do carrossel'},
  STORY: {n: 'Story', s: '24 horas', i: 'device-mobile', l: 'Chamada do story', gop: 1}
};
const PG_OBJ = {
  Atrair: {f: 'Topo do funil', h: 'Pra quem ainda não conhece: parar o scroll e virar seguidor novo', e: ['Reels de tendência com áudio da moda', 'Meme, humor, "adivinha o prato"', 'Curiosidade da cozinha, bastidor engraçado', 'Opinião polêmica ("é errado comer X com Y?")', 'UGC (cliente postou algo bom)', 'Trend que dá pra encaixar']},
  Relacionar: {f: 'Meio do funil', h: 'Pra quem já segue mas ainda não é fiel: criar vínculo, mostrar gente humana', e: ['História do dono, como o prato é feito', 'Apresentar a equipe', 'Aniversário do restaurante, marco importante', 'Review em vídeo do cliente', 'Por que a gente usa tal ingrediente', 'Pergunta na legenda pedindo opinião']},
  Vender: {f: 'Fundo do funil', h: 'Pra quem já tá pronto: converter em pedido ou reserva agora', e: ['Promoção do dia, combo novo', 'Evento na casa, ao vivo', 'Cupom, desconto de primeira reserva', '"Última semana do prato tal"', 'Cardápio novo com preço visível', 'Story com sticker de link, "peça pelo link da bio"']}
};
/* Sai hoje, Esta semana e Sem arte foram pro Operacional */
const PG_CATS = [['todos', 'Todos', 'squares-four'], ['fixos', 'Fixos', 'repeat'], ['REELS', 'Reels', 'film-reel'], ['STORY', 'Stories', 'device-mobile'], ['CARROSSEL', 'Carrosséis', 'images'], ['FOTO', 'Fotos', 'image']];
const PG_VAZIO = {fixos: 'Nenhum post repete por enquanto.', REELS: 'Nenhum Reels marcado daqui pra frente.', STORY: 'Nenhum Story marcado daqui pra frente.', CARROSSEL: 'Nenhum carrossel marcado daqui pra frente.', FOTO: 'Nenhuma foto marcada daqui pra frente.'};
const PG_V = [['vit', 'Vitrine', 'squares-four'], ['plan', 'Planejamento', 'calendar-blank'], ['oper', 'Operacional', 'list-checks']];
const PG_REP = [['', 'Só uma vez'], ['semanal', 'Toda semana'], ['quinzenal', 'Quinzenal'], ['mensal', 'Todo mês']];
const PG_HORAS = ['09:00', '12:00', '18:00', '21:00'];

/* pgV: aba aberta; pgM, pgD e pgC: mês, dia e cliente do Planejamento; pgO: filtro do Operacional; pgAnim: animação do próximo desenho, só depois de um clique */
let pgQ = '', pgF = null, pgDz = null, pgV = 'vit', pgM = '', pgD = '', pgC = '', pgO = 'tudo', pgAnim = '', pgVAnt = 0;
const pgMais = (s, n) => { const d = dia(s); d.setDate(d.getDate() + n); return pjDateStr(d); };

/* dados do post */
const pgId = () => 'xxxx-4xxx-yxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : r & 3 | 8).toString(16); }) + '-' + Date.now().toString(36);
const pgVideo = u => /^(data:video\/|blob:)/.test(u) || /\.(mp4|mov|webm|m4v|avi)(\?|#|$)/i.test(u);
const pgMid = p => (Array.isArray(p.imagens) ? p.imagens : []).filter(u => typeof u === 'string' && u);
const pgMed = u => pgVideo(u) ? `<video src="${esc(u)}#t=0.1" muted playsinline preload="metadata"></video>` : `<img src="${esc(u)}" loading="lazy" alt="">`;
const pgT = p => PG_T[p.tipo] || PG_T.FOTO;
const pgTit = p => p.gancho || p.pratoDestaque || (pgT(p).gop ? pgT(p).n : 'Sem gancho');
const pgData = p => String(p.dataPublicacao || '');
const pgThumb = p => { const m = pgMid(p)[0]; return m ? pgMed(m) : `<span class="sf">${ic(pgT(p).i)}</span>`; };
const pgOrd = (a, b) => pgData(a).localeCompare(pgData(b)) || String(a.horario || '99:99').localeCompare(String(b.horario || '99:99')) || tsMs(a.criadoEm) - tsMs(b.criadoEm);
const pgDiaTxt = s => { if (!s) return 'sem data'; const n = difDias(s), d = dia(s); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n > 1 && n < 7 ? WD[(d.getDay() + 6) % 7] + ' ' + d.getDate() : dataBR(s); };
const pgQuando = p => pgDiaTxt(pgData(p)) + (p.horario ? ', ' + p.horario : '');
const pgSlug = c => norm(c).replace(/[^a-z0-9]/g, '-').replace(/^-+|-+$/g, '') || 'geral';
const pgH = k => '#postagens-' + encodeURIComponent(k);
const pgAv = (x, s = 34) => x.c ? avC(x.c, s) : `<span class="pa" style="--pc:${PAL[0]};--s:${s}px">${esc(x.nome.charAt(0).toUpperCase())}</span>`;
const pgSelo = (p, cli) => { const h = difDias(pgData(p)) === 0, a = pgMid(p).length > 0;
  return h ? (a ? ['s-ok', 'Sai hoje'] : ['s-risco', 'Sai hoje sem arte']) : a ? ['s-ok', cli ? 'Próximo com arte' : 'Com arte'] : ['s-atencao', cli ? 'Próximo sem arte' : 'Sem arte']; };
const pgPill = ([c, t], x = '') => `<span class="pill${x ? ' ' + x : ''}"><i class="dot ${c}"></i><span class="tx">${esc(t)}</span></span>`;
const pgIcf = p => p.tipo !== 'FOTO' ? `<span class="icf">${ic(pgT(p).i)}</span>` : '';

/* clientes: os cadastrados mais os nomes que já aparecem em algum post, como no app de hoje */
function pgIdx() {
  const m = new Map();
  clientes().forEach(c => m.set(norm(nomeCli(c)), {k: c.id, nome: nomeCli(c), c, ps: []}));
  posts.forEach(p => { const n = norm(p.restaurante); if (!n) return; let x = m.get(n); if (!x) m.set(n, x = {k: 'n_' + n, nome: String(p.restaurante).trim(), c: null, ps: []}); x.ps.push(p); });
  const l = [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  l.forEach(x => x.ps.sort(pgOrd));
  return {l, porK: new Map(l.map(x => [x.k, x])), porN: m};
}

/* vitrine */
const pgCardCli = (x, p) => {
  const ref = p || x.ps[x.ps.length - 1], m = ref && pgMid(ref)[0], t = ref && pgT(ref);
  const s = pgPill(p ? pgSelo(p, 1) : ['s-atencao', 'Sem post marcado'], 'selo');
  const foto = m ? `<div class="foto">${s}${pgIcf(ref)}${pgMed(m)}</div>`
    : ref ? `<div class="foto vaz">${s}<b>${esc(pgTit(ref))}</b><span>${esc(ref.pratoDestaque || t.n)}</span></div>`
    : `<div class="foto vaga">${s}${ic('plus-circle')}<b>Sem post ainda</b></div>`;
  const l3 = p ? `<b>${esc(cap(pgQuando(p)))}</b> · ${esc(t.n)}` : ref && pgData(ref) ? 'Último post: ' + esc(dataBR(pgData(ref))) : 'Nenhum post ainda';
  return `<a class="vc" href="${pgH(x.k)}" data-a="cli" data-v="${esc(x.k)}">${foto}<p class="l1">${pgAv(x, 24)}<span>${esc(x.nome)}</span></p><p class="l2">${p ? 'Próximo: ' + esc(pgTit(p)) : 'Nada marcado'}</p><p class="l3">${l3}</p></a>`;
};
const pgCardPost = (p, ix) => {
  const x = ix.porN.get(norm(p.restaurante)), m = pgMid(p)[0], t = pgT(p), s = difDias(pgData(p)) >= 0 ? pgPill(pgSelo(p), 'selo') : '';
  return `<a class="vc" href="${x ? pgH(x.k) : '#postagens'}" data-a="post" data-v="${esc(p.id)}"><div class="foto${m ? '' : ' vaz'}">${s}${m ? pgIcf(p) + pgMed(m) : `<b>${esc(pgTit(p))}</b><span>${esc(p.pratoDestaque || t.n)}</span>`}</div><p class="l1">${x ? pgAv(x, 24) : ''}<span>${esc(p.restaurante || 'Sem cliente')}</span></p><p class="l2">${esc(pgTit(p))}</p><p class="l3"><b>${esc(cap(pgQuando(p)))}</b> · ${esc(t.n)}</p></a>`;
};
const pgCartas = (ps, ix) => ps.slice(0, 120).map(p => pgCardPost(p, ix)).join('') + (ps.length > 120 ? `<p class="vz">Mostrando os 120 primeiros de ${ps.length}. Abra o cliente pra ver o resto.</p>` : '');

function pgLista() {
  const h = hojeStr(), ix = pgIdx(), q = norm(pgQ).trim(), k = S.cat;
  if (q.length >= 2) {
    const r = posts.filter(p => norm([p.gancho, p.pratoDestaque, p.legenda, p.restaurante].join(' ')).includes(q));
    const t = r.filter(p => pgData(p) >= h).sort(pgOrd).concat(r.filter(p => pgData(p) < h).sort(pgOrd).reverse());
    return {txt: t.length ? nn(t.length, 'post encontrado', 'posts encontrados') : 'Nada encontrado', html: t.length ? pgCartas(t, ix) : '<p class="vz">Nenhum post com esse gancho, prato ou legenda.</p>'};
  }
  if (k === 'todos') {
    const l = ix.l.map(x => ({x, p: x.ps.find(p => pgData(p) >= h)})).sort((a, b) => (a.p ? pgData(a.p) : '9999').localeCompare(b.p ? pgData(b.p) : '9999'));
    return {txt: l.length ? nn(l.length, 'cliente', 'clientes') : 'Nenhum cliente ainda', html: l.map(o => pgCardCli(o.x, o.p)).join('') || '<p class="vz">Nenhum cliente cadastrado ainda.</p>'};
  }
  const ok = k === 'fixos' ? p => !!p.recorrente : p => p.tipo === k;
  const t = posts.filter(p => pgData(p) >= h && ok(p)).sort(pgOrd);
  return {txt: t.length ? nn(t.length, 'post', 'posts') + ' daqui pra frente' : 'Nenhum post', html: t.length ? pgCartas(t, ix) : `<p class="vz">${PG_VAZIO[k] || 'Nada por aqui.'}</p>`};
}
const pgRefVit = () => { const l = pgLista(), g = $('#pgvit'), c = $('#pgcount'); if (g) g.innerHTML = l.html; if (c) c.textContent = l.txt; };

function pgVit() {
  const l = pgLista();
  return {txt: l.txt, html: `<label class="busca pg-busca">${ic('magnifying-glass')}<input type="search" data-in="pgq" value="${esc(pgQ)}" placeholder="Gancho, prato ou legenda" aria-label="Buscar postagem" autocomplete="off"></label>
<div class="cats-w" data-sc><div class="cats" role="tablist">${PG_CATS.map(([k, n, i]) => `<button class="cat${S.cat === k ? ' on' : ''}" role="tab" aria-selected="${S.cat === k}" data-a="cat" data-v="${k}">${ic(i)}${n}</button>`).join('')}</div></div>
<div class="vit" id="pgvit">${l.html}</div>`};
}

/* Planejamento: o mês em grade, o dia escolhido ao lado, quem está sem post e o mix do mês */
function pgPlan() {
  const h = hojeStr(), ix = pgIdx();
  if (!/^\d{4}-\d{2}$/.test(pgM)) pgM = h.slice(0, 7);
  if (!pgD || pgD.slice(0, 7) !== pgM) pgD = h.slice(0, 7) === pgM ? h : pgM + '-01';
  if (pgC && !ix.porK.has(pgC)) pgC = '';
  const cx = pgC ? ix.porK.get(pgC) : null, base = cx ? cx.ps : posts;
  const [a, m] = pgM.split('-').map(Number), d1 = new Date(a, m - 1, 1), off = (d1.getDay() + 6) % 7, nc = Math.ceil((off + new Date(a, m, 0).getDate()) / 7) * 7;
  const ini = pjDateStr(new Date(a, m - 1, 1 - off)), fim = pjDateStr(new Date(a, m - 1, nc - off)), pd = new Map();
  base.forEach(p => { const d = pgData(p).slice(0, 10); if (d >= ini && d <= fim) { if (!pd.has(d)) pd.set(d, []); pd.get(d).push(p); } });
  pd.forEach(l => l.sort(pgOrd));
  const doMes = p => pgData(p).slice(0, 7) === pgM, todosMes = posts.filter(doMes), mes = cx ? cx.ps.filter(doMes) : todosMes, nMes = new Map();
  todosMes.forEach(p => { const x = ix.porN.get(norm(p.restaurante)); if (x) nMes.set(x.k, (nMes.get(x.k) || 0) + 1); });
  const cl = ix.l.filter(x => x.c || nMes.has(x.k) || x.k === pgC);
  const fil = cl.length ? `<div class="cats-w pgcw" data-sc><div class="cats" role="group" aria-label="Ver o planejamento de"><button type="button" class="cat${pgC ? '' : ' on'}" aria-pressed="${!pgC}" data-a="pgCliF" data-v="">${ic('squares-four')}<span>Geral <em>${todosMes.length}</em></span></button>${(cl.length > 12 ? cl.filter(x => x.k === pgC) : cl).map(x => `<button type="button" class="cat${pgC === x.k ? ' on' : ''}${nMes.get(x.k) ? '' : ' zero'}" aria-pressed="${pgC === x.k}" data-a="pgCliF" data-v="${esc(x.k)}">${pgAv(x, 24)}<span>${esc(x.nome)} <em>${nMes.get(x.k) || 0}</em></span></button>`).join('')}${cl.length > 12 ? `<label class="busca plq">${ic('magnifying-glass')}<input type="search" list="pg-clq" data-in="pgCliQ" value="${esc(pgCq)}" placeholder="Buscar cliente" aria-label="Buscar cliente" autocomplete="off"></label><datalist id="pg-clq">${cl.map(x => `<option value="${esc(x.nome)}" label="${nn(nMes.get(x.k) || 0, 'post', 'posts')} no mês">`).join('')}</datalist>` : ''}</div></div>` : '';
  const nav = `<div class="plh"><h3>${esc(cap(d1.toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'})))}</h3><button type="button" class="ib" data-a="pgMes" data-v="-1" aria-label="Mês anterior">${ic('caret-left')}</button><button type="button" class="ib" data-a="pgMes" data-v="1" aria-label="Próximo mês">${ic('caret-right')}</button><button type="button" class="bt sec pg-mini" data-a="pgMes" data-v="hoje">Hoje</button></div>`;
  const chip = p => { const x = ix.porN.get(norm(p.restaurante));
    return `<span class="cc${pgMid(p).length ? '' : ' sa'}">${cx ? ic(pgT(p).i) + `<span class="ell">${esc(pgTit(p))}</span>` : (x ? pgAv(x, 16) : '') + `<span class="ell">${esc(x ? x.nome : 'Sem cliente')}</span>`}</span>`; };
  let cells = '';
  for (let i = 0; i < nc; i++) {
    const dt = new Date(a, m - 1, 1 - off + i), ds = pjDateStr(dt), l = pd.get(ds) || [], sa = l.filter(p => !pgMid(p).length).length;
    const cls = (ds === h ? ' hj' : '') + (ds === pgD ? ' sel' : '') + (ds.slice(0, 7) !== pgM ? ' fora' : '') + (ds < h ? ' pas' : '');
    const rot = dt.toLocaleDateString('pt-BR', {day: 'numeric', month: 'long'}) + ', ' + (l.length ? nn(l.length, 'post', 'posts') + (sa ? ', ' + sa + ' sem arte' : '') : 'nada marcado');
    cells += `<button type="button" class="cd${cls}" data-a="pgDia" data-v="${ds}" aria-pressed="${ds === pgD}" aria-label="${esc(rot)}"><span class="cdn">${dt.getDate()}</span>${l.length ? `<span class="cds">${l.slice(0, 2).map(chip).join('')}${l.length > 2 ? `<span class="cmais">+${l.length - 2}</span>` : ''}</span>` : ''}</button>`;
  }
  const mesNome = d1.toLocaleDateString('pt-BR', {month: 'long'});
  const cal = `<div class="card plc">${nav}${mes.length ? '' : `<p class="plvz">${ic('calendar-blank')}Nada marcado em ${esc(mesNome)}${cx ? ' pra ' + esc(cx.nome) : ''}.${pgM >= h.slice(0, 7) ? ' Escolha um dia pra marcar o primeiro post.' : ''}</p>`}<div class="cwd" aria-hidden="true">${WD.map(w => `<span>${w}</span>`).join('')}</div><div class="cgr${pgAnim === 'l' ? ' an-l' : pgAnim === 'r' ? ' an-r' : ''}">${cells}</div></div>`;
  const dl = pd.get(pgD) || [], dsa = dl.filter(p => !pgMid(p).length).length;
  const pan = `<aside class="res pld${pgAnim === 'd' ? ' an-d' : ''}"><h3>${esc(cap(dia(pgD).toLocaleDateString('pt-BR', {weekday: 'long', day: 'numeric', month: 'long'})))}</h3><p class="sb">${dl.length ? nn(dl.length, 'post', 'posts') + (dsa ? ', ' + dsa + ' sem arte' : '') : 'Nada marcado nesse dia.'}</p>${dl.length ? `<div class="pldl">${dl.map(hjLin).join('')}</div>` : ''}${pgD >= h ? `<button type="button" class="reserva" data-a="pgNovoDia" data-v="${pgD}">Nova postagem neste dia</button>` : ''}</aside>`;
  const sp = hjSemPost(ix, pgMais(h, 6)).filter(o => !cx || o.x === cx);
  const h7 = pgMais(h, 6), prox = cx ? cx.ps.filter(p => { const d = pgData(p).slice(0, 10); return d >= h && d <= h7; }) : [];
  const gap = cx ? `<div class="card"><div class="ch"><h3>Próximos 7 dias</h3></div>${prox.length ? `<div class="lista">${prox.slice(0, 6).map(hjLin).join('')}${hjMais(prox, 6)}</div>` : `<p class="vz">Nada marcado pra ${esc(cx.nome)} nos próximos 7 dias.</p><button type="button" class="reserva" data-a="novoPost" data-v="${esc(cx.k)}">Nova postagem</button>`}</div>` : `<div class="card"><div class="ch"><h3>${sp.length ? nn(sp.length, 'cliente sem post', 'clientes sem post') : 'Todo cliente tem post'}</h3></div><p class="sb">Nos próximos 7 dias, entre quem postou nos últimos 45.</p>${sp.length ? `<div class="lista">${sp.slice(0, 6).map(o => `<div class="er vg" role="button" tabindex="0" data-a="novoPost" data-v="${esc(o.x.k)}">${pgAv(o.x, 32)}<div><b>${esc(o.x.nome)}</b><p>Último post: ${esc(dataBR(pgData(o.ult)))}</p></div><em>${ic('plus')}</em></div>`).join('')}${hjMais(sp, 6)}</div>` : ''}</div>`;
  const tot = mes.length, com = mes.filter(p => pgMid(p).length).length, semObj = mes.filter(p => !PG_OBJ[p.objetivo]).length;
  const bar = (n, c) => `<div class="mx"><span>${esc(n)}</span><em>${c}</em><div class="barra"><span style="width:${tot ? Math.round(c / tot * 100) : 0}%"></span></div></div>`;
  const mix = `<div class="card"><div class="ch"><h3>Mix do mês</h3></div>${tot ? `<p class="sb">Com arte: ${com} de ${tot}</p><p class="acg">Formato</p>${Object.values(PG_T).map(v => bar(v.n, mes.filter(p => pgT(p) === v).length)).join('')}<p class="acg">Objetivo</p>${Object.keys(PG_OBJ).map(k => bar(k, mes.filter(p => p.objetivo === k).length)).join('')}${semObj ? bar('Sem objetivo', semObj) : ''}` : '<p class="vz">Nada marcado nesse mês.</p>'}</div>`;
  const cab = `<div class="plsel">${cx ? pgAv(cx, 44) : `<span class="plg">${ic('squares-four')}</span>`}<div class="plt"><h3>${cx ? esc(cx.nome) : 'Geral'}</h3><p>${cx ? 'Planejamento só deste cliente' : 'Planejamento de todos os clientes'}</p></div><div class="plnum">${tot ? `<span class="pln ok"><b>${com}</b>com arte</span>${tot - com ? `<span class="pln am"><b>${tot - com}</b>sem arte</span>` : ''}` : ''}${cx ? '' : `<span class="pln"><b>${nMes.size}</b>${nMes.size === 1 ? 'cliente' : 'clientes'} com post</span>`}</div></div>`;
  return {txt: nn(mes.length, 'post', 'posts') + ' em ' + d1.toLocaleDateString('pt-BR', {month: 'long'}) + (cx ? ', ' + cx.nome : ''), html: `${fil}${cab}<div class="pl">${cal}${pan}<div class="ple">${gap}${mix}</div></div>`};
}

/* Operacional: os próximos 7 dias em lista, com o que falta em cada post */
const pgFalta = p => [!pgMid(p).length && 'arte', p.tipo !== 'STORY' && !String(p.legenda || '').trim() && 'legenda'].filter(Boolean);
function pgOpLin(p, hj, i) {
  const f = pgFalta(p), c = hj ? 's-risco' : 's-atencao', mu = p.musica ? ', música: ' + p.musica : '', ig = PG_IG_PILL[p.ig?.estado];
  return `<div class="op" style="--i:${Math.min(i, 12)}"><button type="button" class="opb" data-a="post" data-v="${esc(p.id)}"><span class="th">${pgThumb(p)}</span><span class="tt"><b><em>${esc(p.horario || 'sem hora')}</em>${esc(pgTit(p))}</b><span>${esc((p.restaurante || 'Sem cliente') + ', ' + pgT(p).n + mu)}</span></span></button><div class="acoes">${ig ? pgPill(p.ig.estado === 'agendado' && p.ig.linkStory ? ['s-ok', 'Aviso no celular'] : ig) : ''}${f.length ? f.map(k => pgPill([c, k === 'arte' ? 'Falta arte' : 'Falta legenda'])).join('') : pgPill(['s-ok', 'Pronto pra sair'])}${String(p.legenda || '').trim() ? `<button type="button" class="bt sec pg-mini" data-a="pgCopiaL" data-v="${esc(p.id)}">${ic('copy')}Copiar legenda</button>` : ''}</div></div>`;
}
function pgOper() {
  const h = hojeStr(), fim = pgMais(h, 6), l = posts.filter(p => pgData(p) >= h && pgData(p) <= fim).sort(pgOrd);
  const OK = {tudo: () => true, arte: p => !pgMid(p).length, legenda: p => pgFalta(p).includes('legenda'), pronto: p => !pgFalta(p).length}, ok = OK[pgO] || OK.tudo;
  const n = k => l.filter(OK[k]).length, pend = l.length - n('pronto');
  const chips = `<div class="segs pgo" role="group" aria-label="Filtrar por pendência">${[['tudo', 'Tudo'], ['arte', 'Falta arte'], ['legenda', 'Falta legenda'], ['pronto', 'Pronto']].map(([k, t]) => `<button type="button" class="chip${pgO === k ? ' on' : ''}" data-a="pgOf" data-v="${k}" aria-pressed="${pgO === k}">${t}<span class="q">${n(k)}</span></button>`).join('')}</div>`;
  let i = 0, html = '';
  for (let d = 0; d < 7; d++) {
    const ds = pgMais(h, d), dl = l.filter(p => pgData(p) === ds && ok(p)); if (!dl.length) continue;
    html += `<div class="sep"><b>${d === 0 ? 'Hoje' : d === 1 ? 'Amanhã' : esc(cap(dia(ds).toLocaleDateString('pt-BR', {weekday: 'long'})))}</b><span>${esc(dataBR(ds))}, ${nn(dl.length, 'post', 'posts')}</span></div>` + dl.map(p => pgOpLin(p, d === 0, i++)).join('');
  }
  return {txt: l.length ? nn(l.length, 'post', 'posts') + ' nos próximos 7 dias' + (pend ? ', ' + pend + ' com pendência' : '') : 'Nada marcado nos próximos 7 dias',
    html: chips + (html ? `<div class="card opc${pgAnim === 'o' || pgAnim === 't' ? ' an' : ''}">${html}</div>` : `<p class="vz">${l.length ? 'Nenhum post nesse filtro.' : 'Nada marcado nos próximos 7 dias.'}</p>`)};
}

function pgRaiz() {
  const i = PG_V.findIndex(o => o[0] === pgV), b = pgV === 'plan' ? pgPlan() : pgV === 'oper' ? pgOper() : pgVit();
  return `<div class="topo"><div><h2>Postagens</h2><p id="pgcount">${esc(b.txt)}</p></div><button class="bt br" data-a="novoPost" data-v="${pgV === 'plan' ? esc(pgC) : ''}">${ic('plus')}Nova postagem</button></div>
<div class="segc pgv${pgAnim === 't' ? ' an' : ''}" role="tablist" aria-label="Modo de ver as postagens" style="--n:${i};--p:${pgVAnt}">${PG_V.map(([k, n, c]) => `<button type="button" role="tab" aria-selected="${pgV === k}" class="${pgV === k ? 'on' : ''}" data-a="pgv" data-v="${k}">${ic(c)}${n}</button>`).join('')}</div>
<div class="pgb${pgAnim === 't' ? ' an-t' : ''}">${b.html}</div>`;
}

/* página do cliente */
const pgTile = (p, st) => {
  const m = pgMid(p)[0], on = p.id === S.sel ? ' sel' : '', c = st ? ' st' : '', t = pgT(p), a = `${t.n}, ${pgQuando(p)}: ${pgTit(p)}`;
  return m ? `<button type="button" class="tl${on}${c}" data-a="post" data-v="${esc(p.id)}" aria-label="${esc(a)}">${pgMed(m)}${pgIcf(p)}<span class="dt">${esc(cap(pgDiaTxt(pgData(p))))}</span></button>`
    : `<button type="button" class="tl pz${on}${c}" data-a="post" data-v="${esc(p.id)}" aria-label="${esc(a + ', sem arte')}">${pgPill(['s-atencao', 'Sem arte, ' + pgDiaTxt(pgData(p))])}<b>${esc(pgTit(p))}</b><span class="pp">${esc(p.pratoDestaque || t.n)}</span></button>`;
};
const pgDizRep = r => ({semanal: 'toda semana', quinzenal: 'quinzenal', mensal: 'todo mês'}[r]);

function pgPainel(p, x) {
  const t = pgT(p), o = PG_OBJ[p.objetivo], m = pgMid(p), d = pgData(p), n = d ? difDias(d) : null, id = esc(p.id), rep = pgDizRep(p.recorrente);
  const vs = m.filter(pgVideo), is = m.filter(u => !pgVideo(u));
  const midia = (is.length === 1 ? `<button type="button" class="pg-um" data-a="pgVer" data-v="${esc(is[0])}" aria-label="Ampliar a imagem">${pgMed(is[0])}</button>`
    : is.length ? `<div class="pgs">${is.map((u, i) => `<span><button type="button" data-a="pgVer" data-v="${esc(u)}" aria-label="Ampliar a imagem ${i + 1}">${pgMed(u)}<b>${i + 1}</b></button></span>`).join('')}</div>` : '')
    + vs.map(u => `<video class="pg-vid" src="${esc(u)}" controls playsinline preload="metadata"></video>`).join('') || '<p class="pg-sem">Sem arte anexada</p>';
  const bl = (r, v, cp, nota) => v ? `<div class="leg"><b>${r}${nota ? ` <i class="pg-h">${nota}</i>` : ''}${cp ? `<button type="button" class="u pg-cp" data-a="pgCopia" data-v="${cp}">Copiar</button>` : ''}</b>${esc(v)}</div>` : '';
  const lk = p.link ? (/^https?:\/\//i.test(p.link) ? `<div class="leg"><b>Link de referência</b><a class="pg-lnk" href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.link)}</a></div>` : bl('Link de referência', p.link)) : '';
  const sai = n === null ? 'Sem data' : n === 0 ? 'Sai hoje' : n === 1 ? 'Sai amanhã' : n > 1 ? 'Sai em ' + n + ' dias' : 'Dia já passou';
  return `<h3>${esc(pgTit(p))}</h3><p class="sb">${esc(x.nome)}, ${esc(t.n)}${rep ? ', ' + rep : ''}</p>${midia}
<div class="cel"><div><b>Dia</b><span>${d ? esc(cap(WD[(dia(d).getDay() + 6) % 7]) + ', ' + dataBR(d)) : 'Sem data'}</span></div><div><b>Hora</b><span>${p.horario ? esc(p.horario) : 'a definir'}</span></div><div class="full"><b>Objetivo</b><span>${o ? esc(p.objetivo + ', ' + o.f.toLowerCase()) : 'Não informado'}</span></div></div>
${pgIgBloco(p)}${bl('Prato ou tema', p.pratoDestaque)}${p.tipo === 'REELS' ? bl('Roteiro', p.script, 'script') : ''}${bl('Música', p.musica)}${bl('Legenda', p.legenda, 'legenda')}${bl('Notas internas', p.notasInternas, '', 'só a equipe vê')}${lk}
<button type="button" class="reserva" data-a="pgEdit" data-v="${id}">Editar postagem</button>
<div class="pg-acoes"><button type="button" class="bt sec" data-a="pgDup" data-v="${id}">${ic('copy')}Duplicar</button><button type="button" class="bt sec" data-a="pgDel" data-v="${id}">${ic('trash')}Apagar</button></div>
<div class="tot${n !== null && n < 0 ? ' ruim' : ''}"><span>${sai}</span><span>${d ? esc(dataBR(d) + (p.horario ? ', ' + p.horario : '')) : ''}</span></div>`;
}

function pgPagina(k) {
  const h = hojeStr(), x = pgIdx().porK.get(k);
  if (!x) return `<div class="topo"><div><h2>Cliente não encontrado</h2><p>Esse cliente não existe mais ou o endereço está errado.</p></div></div><a class="bt sec" href="#postagens">${ic('caret-left')}Voltar pras postagens</a>`;
  const ps = x.ps, fut = ps.filter(p => pgData(p) >= h), pas = ps.filter(p => pgData(p) < h);
  const alvo = ps.find(p => p.id === S.sel) || fut[0] || ps[ps.length - 1] || null; S.sel = alvo ? alvo.id : null;
  const sem = fut.filter(p => !pgMid(p).length).length, ult = pas[pas.length - 1];
  const feedF = fut.filter(p => p.tipo !== 'STORY').reverse(), feedP = pas.filter(p => p.tipo !== 'STORY').reverse().slice(0, 60), sto = ps.filter(p => p.tipo === 'STORY').reverse().slice(0, 60);
  const faixa = feedF.length ? (feedF.length === 1 ? dataBR(pgData(feedF[0])) : 'de ' + dataBR(pgData(feedF[feedF.length - 1])) + ' a ' + dataBR(pgData(feedF[0]))) : '';
  const novo = `<button type="button" class="bt sec" data-a="novoPost" data-v="${esc(x.k)}">${ic('plus')}Nova postagem</button>`;
  const vazio = `<div class="tl vaga">${ic('calendar-plus')}<b>Nada marcado</b><span>Sem post daqui pra frente.</span><button type="button" class="u" data-a="novoPost" data-v="${esc(x.k)}">Nova postagem</button></div>`;
  const corpo = S.aba === 'story'
    ? `<div class="sep"><b>Stories</b><span>${sto.length ? nn(sto.length, 'story', 'stories') : ''}</span>${novo}</div>` + (sto.length ? `<div class="sts">${sto.map(p => pgTile(p, 1)).join('')}</div>` : `<div class="grid3">${vazio}</div>`)
    : `<div class="sep"><b>Planejado</b><span>${esc(faixa)}</span>${novo}</div><div class="grid3">${feedF.map(p => pgTile(p)).join('') || vazio}</div>`
      + (feedP.length ? `<div class="sep"><b>Já passaram</b></div><div class="grid3">${feedP.map(p => pgTile(p)).join('')}</div>` : '');
  const ab = (v, n) => `<button role="tab" aria-selected="${S.aba === v}" class="${S.aba === v ? 'on' : ''}" data-a="aba" data-v="${v}">${n}</button>`;
  return `<div class="cli"><div class="clm"><div class="volta"><a class="vb" href="#postagens" aria-label="Voltar pras postagens">${ic('caret-left')}</a>${pgAv(x, 44)}<h2>${esc(x.nome)}</h2></div>
<p class="ds">${fut.length ? nn(fut.length, 'post marcado', 'posts marcados') + ' daqui pra frente' + (sem ? ', ' + sem + ' sem arte' : '') + '.' : 'Nenhum post marcado daqui pra frente.'}${ult && pgData(ult) ? ' Último post: ' + esc(dataBR(pgData(ult))) + '.' : ''}</p>
<div class="abas-w"><div class="abas" role="tablist">${ab('feed', 'Feed')}${ab('story', 'Stories')}</div></div>${corpo}</div>
<aside class="res">${alvo ? pgPainel(alvo, x) : `<h3>Nada marcado</h3><p class="sb">${esc(x.nome)} ainda não tem post.</p><button type="button" class="reserva" data-a="novoPost" data-v="${esc(x.k)}">Nova postagem</button>`}</aside></div>`;
}

R.postagens = arg => {
  let k = arg || ''; try { k = decodeURIComponent(k); } catch (e) {}
  sec('postagens').innerHTML = k ? pgPagina(k) : pgRaiz(); pgAnim = '';
};

A.cat = v => { S.cat = v; pjScheduleRender(); };
A.cli = v => { S.aba = 'feed'; S.sel = null; go(pgH(v)); };
A.aba = v => { S.aba = v; pjScheduleRender(); };
IN.pgq = v => { pgQ = v; pgRefVit(); };
A.post = id => {
  const p = posts.find(x => x.id === id); if (!p) return;
  const x = pgIdx().porN.get(norm(p.restaurante)); if (!x) return A.pgEdit(id);
  S.sel = id; S.aba = p.tipo === 'STORY' ? 'story' : 'feed';
  if (document.body.dataset.v === 'postagens' && location.hash === pgH(x.k)) pjScheduleRender(); else go(pgH(x.k));
  if (matchMedia('(max-width:980px)').matches) setTimeout(() => $('.res')?.scrollIntoView({behavior: 'smooth', block: 'start'}), 80);
};
A.pgVer = u => pjOpenLightbox(u, 'Postagem');
A.pgCopia = v => { const p = posts.find(x => x.id === S.sel); pgCopiar(p && p[v], v === 'script' ? 'Roteiro copiado' : 'Legenda copiada', v === 'script' ? 'O roteiro está em branco' : 'A legenda está em branco'); };
function pgCopiar(t, ok, vazio) {
  if (!String(t || '').trim()) return toast(vazio);
  if (!navigator.clipboard) return toast('Não deu pra copiar. Selecione o texto e copie.');
  navigator.clipboard.writeText(t).then(() => toast(ok), () => toast('Não deu pra copiar. Selecione o texto e copie.'));
}

/* abas, mês, dia e filtros: pgAnim marca só o desenho logo depois do clique, pra atualização do banco não repetir a animação */
A.pgv = v => { if (v === pgV || !PG_V.some(o => o[0] === v)) return; pgVAnt = PG_V.findIndex(o => o[0] === pgV); pgV = v; pgAnim = 't'; pjScheduleRender(); };
const pgIrMes = (alvo, d) => { pgAnim = alvo < pgM ? 'l' : alvo > pgM ? 'r' : ''; pgM = alvo; const h = hojeStr(); pgD = d || (h.slice(0, 7) === alvo ? h : alvo + '-01'); pjScheduleRender(); };
A.pgMes = v => { const h = hojeStr(); if (v === 'hoje') return pgIrMes(h.slice(0, 7), h); const [a, m] = pgM.split('-').map(Number); pgIrMes(pjDateStr(new Date(a, m - 1 + Number(v), 1)).slice(0, 7)); };
A.pgDia = ds => { if (ds.slice(0, 7) !== pgM) return pgIrMes(ds.slice(0, 7), ds); pgD = ds; pgAnim = 'd'; pjScheduleRender();
  if (matchMedia('(max-width:980px)').matches) setTimeout(() => { const e = $('.pld'); if (e && e.getBoundingClientRect().top > innerHeight - 140) e.scrollIntoView({behavior: 'smooth', block: 'start'}); }, 80); };
let pgCq = ''; /* texto da busca de cliente, guardado pra não sumir se a tela redesenhar no meio da digitação */
A.pgCliF = k => { pgC = k || ''; pgCq = ''; pjScheduleRender(); };
IN.pgCliQ = v => { pgCq = v; const t = norm(String(v || '').trim()), x = t && pgIdx().l.find(y => norm(y.nome) === t); if (x && x.k !== pgC) A.pgCliF(x.k); };
A.pgOf = v => { pgO = v; pgAnim = 'o'; pjScheduleRender(); };
A.pgCopiaL = id => pgCopiar(posts.find(x => x.id === id)?.legenda, 'Legenda copiada', 'A legenda está em branco');

/* apagar com desfazer de 5 segundos (o aviso comum não tem botão) */
function pgAviso(msg, ms) {
  const t = $('#toast'); t.className = 'toast dz'; t.dataset.k = ''; t.innerHTML = `${esc(msg)}<button type="button" class="u" data-a="pgDesfaz">Desfazer</button>`; t.hidden = false;
  clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; t.className = 'toast'; }, ms);
}
function pgSolta() { $('#toast').classList.remove('dz'); if (!pgDz) return; clearTimeout(pgDz.t); _deletedPostIds.delete(pgDz.p.id); pgDz = null; }
A.pgDel = id => {
  const p = posts.find(x => x.id === id); if (!p) return;
  pgSolta(); _deletedPostIds.add(id); posts = posts.filter(x => x.id !== id); S.sel = null; pjScheduleRender();
  pgDz = {p, t: setTimeout(pgSolta, 5000)};
  pjC('posts').doc(id).delete().catch(() => { _deletedPostIds.delete(id); if (!posts.some(x => x.id === id)) posts = posts.concat(p); pgDz = null; pjScheduleRender(); toast('Não deu pra apagar. Tente de novo.', 5000, 'error'); });
  pgAviso('Post excluído', 5000);
};
A.pgDesfaz = () => {
  const d = pgDz; if (!d) return; pgSolta();
  const t = $('#toast'); t.hidden = true; t.className = 'toast';
  if (!posts.some(x => x.id === d.p.id)) posts = posts.concat(d.p);
  S.sel = d.p.id; pjScheduleRender();
  pjC('posts').doc(d.p.id).set(d.p).then(() => toast('Post restaurado!'), () => toast('Não deu pra restaurar. Crie o post de novo.', 5000, 'error'));
};

/* Instagram: o robô fg-ig do servidor publica sozinho o post com ig.estado 'agendado' quando passa de ig.quando,
   com a chave da agência (app_config/secrets, a mesma do Métricas), mesmo com todo computador desligado.
   Story com link não sai pela API (a Meta não aceita o adesivo): na hora vira aviso no celular de quem marcou. */
const PG_IG_FIM = {publicando: 1, publicado: 1, avisado: 1}; // saiu ou está saindo: o formulário não mexe mais
const PG_IG_PILL = {agendado: ['s-ok', 'Sai sozinho'], publicando: ['s-ok', 'Saindo agora'], publicado: ['s-ok', 'Saiu no Instagram'], avisado: ['s-ok', 'Aviso enviado'], falhou: ['s-risco', 'Não saiu no Instagram']};
const pgIgMs = (d, h) => new Date(`${d}T${h || '00:00'}:00`).getTime();
const pgIgHora = ms => { const d = new Date(ms); return pgDiaTxt(pjDateStr(d)) + ' às ' + d.toTimeString().slice(0, 5); };
const pgIgTxt = ig => ({
  agendado: ig.linkStory ? `Aviso no celular de ${primeiro(ig.por)} ${pgIgHora(ig.quando)}, com a arte e o link` : `Sai sozinho ${pgIgHora(ig.quando)} em ${ig.conta}`,
  publicando: `Saindo agora em ${ig.conta}`,
  publicado: `Saiu ${ig.publicadoEm ? pgIgHora(tsMs(ig.publicadoEm)) + ' ' : ''}em ${ig.conta}`,
  avisado: 'Aviso enviado. Poste pelo aplicativo do Instagram com o adesivo de link.',
  falhou: 'Não saiu: ' + (ig.erro || 'o Instagram recusou.')
})[ig.estado] || '';
const pgIgNota = (tp, lk) => tp === 'STORY' && String(lk || '').trim() ? 'Story com link não sai sozinho, porque o Instagram só aceita o adesivo de link pelo aplicativo. No horário chega um aviso no seu celular com a arte e o link pra postar.' : 'Sai até 1 minuto depois do horário marcado.';

/* contas que a chave da agência enxerga; só posta onde a página deixa a agência criar conteúdo */
let _pgIgL = null;
const pgIgContas = () => _pgIgL ||= (async () => {
  const tk = getApiKey('meta_token');
  if (!tk) throw new Error('falta a chave da Meta no Ajustes');
  const d = await (await fetch(`https://graph.facebook.com/v25.0/me/accounts?fields=name,tasks,instagram_business_account{id,username}&limit=100&access_token=${encodeURIComponent(tk)}`)).json();
  if (d.error) throw new Error(d.error.message);
  return (d.data || []).filter(p => p.instagram_business_account).map(p => ({igId: p.instagram_business_account.id, igUsername: p.instagram_business_account.username || p.name, pageName: p.name,
    pode: (p.tasks || []).some(t => t === 'CREATE_CONTENT' || t === 'MANAGE')})).sort((a, b) => a.igUsername.localeCompare(b.igUsername));
})().catch(e => { _pgIgL = null; throw e; });
const pgIgDoCli = (l, nome) => { const c = cliPorNome(nome); return c ? l.find(a => mtCliDe(a) === c) : l.find(a => norm(a.pageName) === norm(nome)); };
const pgIgSem = a => { const p = $('#pg-igse'); if (!p) return; p.hidden = !a || a.pode; if (a && !a.pode) p.textContent = `A @${a.igUsername} ainda não deixa a agência postar. Libere no Gerenciador de Negócios: a agência precisa poder criar conteúdo na página dela.`; };
function pgIgEnche(f) {
  pgIgContas().then(l => {
    const s = $('#pg-igconta'); if (pgF !== f || !s) return;
    f.igL = l;
    const a = l.find(x => x.igId === f.igConta) || (!f.igManual && pgIgDoCli(l, $('#gav input[name="c"]')?.value || f.cli)) || null;
    s.innerHTML = '<option value="">Escolha a conta</option>' + l.map(x => `<option value="${esc(x.igId)}"${x.pode ? '' : ' disabled'}${a === x && x.pode ? ' selected' : ''}>@${esc(x.igUsername)}${x.pode ? '' : ', sem permissão pra postar'}</option>`).join('');
    pgIgSem(a);
  }, e => { const s = $('#pg-igconta'); if (pgF === f && s) s.innerHTML = `<option value="">Não deu pra ler as contas: ${esc(e.message)}</option>`; });
}
function pgIgHtml(f, tp) {
  if (f.ig && PG_IG_FIM[f.ig.estado]) return `<div class="pg-info"><b>Instagram</b><p>${esc(pgIgTxt(f.ig))}</p></div>`;
  return `<div class="pg-ig"><label class="pg-igsw"><span><b>Publicar sozinho no Instagram</b><em class="pg-h">No dia e horário marcados, mesmo com o computador desligado</em></span><input type="checkbox" class="sw" name="igOn" data-ch="pgIgOn"${f.igOn ? ' checked' : ''}></label>
<div class="pg-igc" id="pg-igc"${f.igOn ? '' : ' hidden'}><label>Conta do Instagram<select name="igConta" id="pg-igconta" data-ch="pgIgConta"><option value="">Carregando as contas</option></select></label><p class="pg-h" id="pg-igse" hidden></p>
<label id="pg-iglk"${tp === 'STORY' ? '' : ' hidden'}><span>Link do story <em class="pg-h">opcional</em></span><input name="igLink" type="url" inputmode="url" value="${esc(f.igLink || '')}" placeholder="https://" data-in="pgIgLink"></label>
<p class="pg-h" id="pg-ign">${esc(pgIgNota(tp, f.igLink))}</p></div></div>`;
}
const pgIgTipo = v => { const lk = $('#pg-iglk'), n = $('#pg-ign'); if (lk) lk.hidden = v !== 'STORY'; if (n) n.textContent = pgIgNota(v, $('#gav input[name="igLink"]')?.value); };
CH.pgIgOn = (v, el) => { if (!pgF) return; pgF.igOn = el.checked; $('#pg-igc').hidden = !el.checked; if (el.checked && !pgF.igL) pgIgEnche(pgF); };
CH.pgIgConta = v => { if (!pgF) return; pgF.igConta = v; pgF.igManual = true; pgIgSem(null); };
IN.pgIgLink = v => { const n = $('#pg-ign'); if (n && pgF) n.textContent = pgIgNota(pgF.tipo, v); };

/* o que o Instagram recusaria: confere antes de marcar, pra não descobrir só na hora */
const pgIgEspera = (fn, ms = 8000) => new Promise(r => { fn(r); setTimeout(() => r(0), ms); });
const pgIgProp = u => pgIgEspera(r => { const i = new Image(); i.onload = () => r(i.naturalWidth / i.naturalHeight); i.onerror = () => r(0); i.src = u; });
const pgIgDur = u => pgIgEspera(r => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => r(v.duration || 0); v.onerror = () => r(0); v.src = u; });
async function pgIgConfere(f, tipo, s, ms) {
  const a = (f.igL || []).find(y => y.igId === s('igConta'));
  if (!a) return f.igL ? 'Escolha a conta do Instagram.' : 'As contas do Instagram ainda não carregaram. Espere um pouco e salve de novo.';
  if (!a.pode) return `A @${a.igUsername} ainda não deixa a agência postar.`;
  if (!s('h')) return 'Escolha o horário pra publicar no Instagram.';
  if (pgIgMs(s('d'), s('h')) < Date.now() - 5 * 60e3) return 'Esse horário já passou. Pra publicar agora, coloque o horário de agora.';
  if (!ms.length) return 'Anexe a arte pra publicar no Instagram.';
  if (tipo === 'REELS' && !ms.some(pgVideo)) return 'Reels precisa de um vídeo.';
  if (tipo === 'CARROSSEL' && (ms.length < 2 || ms.length > 20)) return 'Carrossel precisa de 2 a 20 artes.';
  if ((s('lg').match(/#[^\s#]+/g) || []).length > 30) return 'O Instagram aceita até 30 hashtags na legenda.';
  if (tipo === 'FOTO' || tipo === 'CARROSSEL') for (const [i, u] of ms.entries()) {
    const r = pgVideo(u) ? 0 : await pgIgProp(u);
    if (r && (r < .79 || r > 1.92)) return `A arte ${i + 1} está ${r < 1 ? 'alta' : 'larga'} demais pro feed. O Instagram aceita de 4:5 (1080 x 1350) a 1.91:1 (1080 x 566).`;
  }
  if (tipo === 'STORY') for (const u of ms.filter(pgVideo)) { const t = await pgIgDur(u); if (t > 60.5) return `Story em vídeo vai até 60 segundos. Esse tem ${Math.round(t)}.`; }
  return '';
}

/* o Instagram só aceita JPG de até 8 MB e até 1440 de largura: a arte já sobe assim */
async function pgJpg(file) {
  if (!/^image\//.test(file.type) || /svg/.test(file.type)) return file;
  try {
    const b = await createImageBitmap(file, {imageOrientation: 'from-image'}), k = Math.min(1, 1440 / b.width);
    if (file.type === 'image/jpeg' && k === 1 && file.size <= 8e6) { b.close(); return file; }
    const c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close();
    const j = await new Promise(r => c.toBlob(r, 'image/jpeg', .9));
    return j ? new File([j], file.name.replace(/\.[^.]*$/, '') + '.jpg', {type: 'image/jpeg'}) : file;
  } catch (_) { return file; }
}

/* no painel do post */
const pgIgBloco = p => { const ig = p.ig, id = esc(p.id); if (!ig || !PG_IG_PILL[ig.estado]) return '';
  return `<div class="leg pg-igp"><b>Instagram</b>${esc(pgIgTxt(ig))}<span class="pg-iga">${/^https:\/\//.test(ig.permalink || '') ? `<a class="pg-lnk" href="${esc(ig.permalink)}" target="_blank" rel="noopener">Ver no Instagram</a>` : ''}${ig.linkStory ? `<button type="button" class="u" data-a="pgIgCopia" data-v="${id}">Copiar link do story</button>` : ''}${ig.estado === 'falhou' ? `<button type="button" class="u" data-a="pgIgDeNovo" data-v="${id}">Tentar de novo</button>` : ''}</span></div>`; };
A.pgIgCopia = id => pgCopiar(posts.find(x => x.id === id)?.ig?.linkStory, 'Link copiado', 'O story está sem link');
A.pgIgDeNovo = id => pjC('posts').doc(id).update({'ig.estado': 'agendado', 'ig.quando': Date.now(), 'ig.erro': firebase.firestore.FieldValue.delete()})
  .then(() => toast('Vai sair em até 1 minuto.'), () => toast('Não deu pra marcar de novo. Confira a internet e tente outra vez.', 5000, 'error'));
/* aviso do robô (taskId "post:ID", pelo sino ou pelo celular): abre o post quando os posts chegarem */
let _pgAbre = '';
function pgAbreAviso(id) { _pgAbre = id; pgAbrePend(); }
function pgAbrePend() { if (!_pgAbre || !posts.some(p => p.id === _pgAbre)) return; const id = _pgAbre; _pgAbre = ''; A.post(id); }

/* formulário */
const pgDeP = p => ({id: p.id, orig: p, cli: p.restaurante || '', tipo: p.tipo, obj: p.objetivo || '', data: pgData(p), hora: p.horario || '', prato: p.pratoDestaque || '', gancho: p.gancho || '', script: p.script || '', legenda: p.legenda || '', link: p.link || '', notas: p.notasInternas || '', musica: p.musica || '', imgs: pgMid(p), rep: '', qtd: 4, ig: p.ig || null, igOn: !!p.ig, igConta: p.ig?.contaId || '', igLink: p.ig?.linkStory || '', igManual: !!p.ig});
const pgObjInfo = v => { const o = PG_OBJ[v]; return o ? `<b>${esc(o.f)}</b><p>${esc(o.h)}</p><span>Aqui entram</span><ul>${o.e.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : '<p>Escolha o objetivo pra ver o que entra em cada um.</p>'; };
const pgMidHtml = f => f.imgs.map((u, i) => typeof u === 'string'
  ? `<li class="pg-mi"><span class="pg-mt">${pgMed(u)}</span><span class="pg-mn">${pgVideo(u) ? 'Vídeo' : 'Imagem'} ${i + 1}</span><button type="button" class="ib" data-a="pgRmMid" data-v="${i}" aria-label="Tirar a mídia ${i + 1}">${ic('x')}</button></li>`
  : `<li class="pg-mi"><span class="pg-mt sf">${ic(u._isVid ? 'film-reel' : 'image')}</span><span class="pg-mn">Subindo ${esc(u._name)} (${u._sizeMb} MB)</span></li>`).join('');
const pgRefMid = f => { const m = $('#pg-mid'); if (m && pgF === f) { m.innerHTML = pgMidHtml(f); pgCelRef(); } };
const pgAberto = f => pgF === f && !$('#gav').hidden && $('#pg-mid');

function pgFormHtml(f) {
  const tp = PG_T[f.tipo] ? f.tipo : 'REELS', gop = PG_T[tp].gop, nomes = pgIdx().l.map(x => x.nome), ed = f.modo === 'edita';
  const card = (nome, k, ch, on, corpo) => `<label class="pg-op"><input type="radio" name="${nome}" value="${esc(k)}" data-ch="${ch}"${on ? ' checked' : ''}>${corpo}</label>`;
  const opc = (txt, hint) => `<span>${txt} <em class="pg-h">${hint}</em></span>`;
  return `<h3>${{novo: 'Nova postagem', edita: 'Editar postagem', dup: 'Duplicar postagem'}[f.modo]}</h3>${f.modo === 'dup' ? '<p class="meta">Escolha o dia e salve.</p>' : ''}
<form class="fm pg-fm" data-f="pgPost" autocomplete="off" novalidate>
<label>Cliente<input name="c" list="pg-cli" data-in="pgcel" value="${esc(f.cli)}" placeholder="Busque pelo nome do cliente" required></label><datalist id="pg-cli">${nomes.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
<fieldset class="pg-fs"><legend>Formato</legend><div class="pg-ops">${Object.entries(PG_T).map(([k, v]) => card('tp', k, 'pgTipo', k === tp, `${ic(v.i)}<b>${v.n}</b><span>${v.s}</span>`)).join('')}</div></fieldset>
<fieldset class="pg-fs"><legend>Objetivo</legend><div class="pg-ops tres">${Object.entries(PG_OBJ).map(([k, v]) => card('ob', k, 'pgObj', k === f.obj, `<b>${k}</b><span>${v.f}</span>`)).join('')}</div><div class="pg-info" id="pg-objinfo" aria-live="polite">${pgObjInfo(f.obj)}</div></fieldset>
<div class="two"><label>Data de publicação<input type="date" name="d" value="${esc(f.data)}" required></label><label>Horário<input type="time" name="h" value="${esc(f.hora)}" data-ch="pgHm"></label></div>
<div class="pg-chips" role="group" aria-label="Horários rápidos">${PG_HORAS.map(h => `<button type="button" class="pg-chip${f.hora === h ? ' on' : ''}" data-a="pgHora" data-v="${h}" aria-pressed="${f.hora === h}">${h}</button>`).join('')}</div>
<label>${opc('Prato ou tema', 'opcional')}<input name="pr" value="${esc(f.prato)}" placeholder="Ex: burrata da casa, rodízio de terça"></label>
<label><span>Gancho <em class="pg-h" id="pg-gop"${gop ? '' : ' hidden'}>opcional</em></span><input name="g" data-in="pgcel" value="${esc(f.gancho)}" placeholder="Frase que prende em 2 segundos"${gop ? '' : ' required'}></label>
<label id="pg-lbsc"${tp === 'REELS' ? '' : ' hidden'}>Roteiro do vídeo<textarea name="sc" placeholder="Cenas, falas, cortes">${esc(f.script)}</textarea></label>
<label>${opc('Música', 'opcional')}<input name="mu" data-in="pgcel" value="${esc(f.musica)}" placeholder="Nome da música ou do áudio"></label>
<label><span id="pg-lbleg">${PG_T[tp].l}</span><textarea name="lg" rows="6" maxlength="2200" data-in="pgleg" placeholder="Escreva a legenda como você fala com o cliente"${tp === 'STORY' ? '' : ' required'}>${esc(f.legenda)}</textarea><span class="pg-cnt"><em id="pg-n">${f.legenda.length}/2200</em><button type="button" class="u" data-a="pgCopiaF">Copiar</button></span></label>
<label>${opc('Link de referência', 'opcional')}<input name="lk" value="${esc(f.link)}" placeholder="Cole o Reels de referência, artigo, TikTok"></label>
<label>${opc('Notas internas', 'só a equipe vê')}<textarea name="nt" placeholder="Anotações que não vão pro post">${esc(f.notas)}</textarea></label>
<div class="pg-mb"><span class="pg-lb">Mídia</span><ul class="pg-ml" id="pg-mid">${pgMidHtml(f)}</ul>
<label class="pg-up">${ic('upload-simple')}<b>Envie a arte</b><span>ou toque pra escolher o arquivo</span><input type="file" id="pg-arq" class="pg-file" accept="image/*,video/*" data-ch="pgArq"${tp === 'CARROSSEL' ? ' multiple' : ''}></label>
<div class="pg-url"><input id="pg-url" type="text" inputmode="url" placeholder="Ou cole a URL da imagem" aria-label="URL da imagem"><button type="button" class="bt sec pg-mini" data-a="pgUrl">Adicionar</button></div></div>
${pgIgHtml(f, tp)}
${ed ? '' : `<div class="two"><label>Repetir<select name="rep" data-ch="pgRep">${opts(PG_REP, f.rep)}</select></label><label id="pg-qtd"${f.rep ? '' : ' hidden'}>Quantas vezes<input type="number" name="qtd" min="1" max="52" value="${f.qtd}"></label></div>`}
<button class="bt pri w" type="submit">${ed ? 'Salvar mudanças' : 'Salvar no calendário'}</button></form>`;
}
/* Prévia no celular: segue o formato, a arte e o texto do formulário. Aproximada, sem marca de app nenhum. */
function pgCelHtml(tp) {
  const fm = $('#gav .pg-fm'), v = n => (fm?.elements[n]?.value || '').trim(), ms = pgF.imgs.filter(u => typeof u === 'string');
  const nome = v('c'), c = nome ? clientes().find(k => norm(nomeCli(k)) === norm(nome)) : null, nm = c ? nomeCli(c) : nome || 'Cliente';
  const who = `<span class="fone-who">${c ? avC(c, 28) : `<span class="pa" style="--pc:${PAL[0]};--s:28px">${esc(nm.charAt(0).toUpperCase())}</span>`}<b class="ell">${esc(nm)}</b></span>`;
  const g = v('g'), lg = v('lg'), mu = v('mu'), u = ms[0];
  const md = u ? `<div class="fone-md">${pgVideo(u) ? `<video src="${esc(u)}#t=0.1" muted playsinline loop preload="metadata"${matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : ' autoplay'}></video>` : `<img src="${esc(u)}" alt="">`}</div>` : `<div class="fone-md fone-vz">${ic(PG_T[tp].i)}<span>${esc(g || 'Sua arte aparece aqui')}</span></div>`;
  if (tp === 'REELS') return `<div class="fone fone-v">${md}<div class="fone-lado">${ic('heart')}${ic('chat-circle')}${ic('paper-plane-tilt')}${ic('dots-three')}</div><div class="fone-pe">${who}<p class="fone-tx">${esc(lg || 'A legenda aparece aqui')}</p><p class="fone-mu">${ic('music-notes')}<span class="ell">${esc(mu || 'Áudio original')}</span></p></div></div>`;
  if (tp === 'STORY') return `<div class="fone fone-v">${md}<div class="fone-bar">${'<span></span>'.repeat(Math.min(Math.max(ms.length, 1), 10))}</div><div class="fone-topo">${who}<small>agora</small></div>${lg ? `<p class="fone-ch">${esc(lg)}</p>` : ''}<div class="fone-msg"><span>Enviar mensagem</span>${ic('heart')}${ic('paper-plane-tilt')}</div></div>`;
  const car = tp === 'CARROSSEL';
  return `<div class="fone fone-f"><div class="fone-cab">${who}${ic('dots-three')}</div><div class="fone-fm">${md}${car && ms.length > 1 ? `<span class="fone-n">1/${ms.length}</span>` : ''}</div><div class="fone-ac">${ic('heart')}${ic('chat-circle')}${ic('paper-plane-tilt')}<span class="fone-dots">${car ? '<span></span>'.repeat(Math.min(Math.max(ms.length, 2), 10)) : ''}</span>${ic('bookmark-simple')}</div><p class="fone-cap"><b>${esc(nm)}</b> ${esc(lg || 'A legenda aparece aqui')}</p></div>`;
}
/* troca o conteúdo sem reiniciar o vídeo que já está tocando */
const pgCelRef = () => { const t = $('#pg-tel'); if (!t || !pgF) return; const tp = PG_T[pgF.tipo] ? pgF.tipo : 'REELS', m = t.querySelector('.fone-md > img, .fone-md > video'); t.innerHTML = pgCelHtml(tp); t.dataset.t = tp; const n = m && t.querySelector('.fone-md > img, .fone-md > video'); if (n && n.tagName === m.tagName && n.getAttribute('src') === m.getAttribute('src')) n.replaceWith(m); };
/* retrato do formulário, pra saber se ficou coisa sem salvar */
const pgSnap = () => { const fm = $('#gav .pg-fm'); return fm ? JSON.stringify([[...new FormData(fm)].filter(([k, v]) => typeof v === 'string' && k !== 'igConta'), pgF ? pgF.imgs.map(u => typeof u === 'string' ? u : 1) : []]) : ''; };
function pgAbre(f) {
  pgF = f; abre(gh(ic('calendar-plus'), 'Postagens') + `<div class="pg-ed"><div class="pg-edf">${pgFormHtml(f)}</div><aside class="pg-cel" aria-label="Prévia no celular"><button type="button" class="bt sec pg-mini pg-celb" data-a="pgCelV" aria-expanded="false">${ic('device-mobile')}Prévia no celular</button><div class="pg-tel" id="pg-tel"></div><p class="pg-celn">Prévia aproximada</p></aside></div>`, false, 'pgl'); pgCelRef(); if (f.igOn) pgIgEnche(f);
  $('#gav input[name="' + (!f.cli ? 'c' : f.data ? 'g' : 'd') + '"]')?.focus();
  const base = pgSnap(); $('#gav').sujo = () => pgF === f && pgSnap() !== base;
}
const pgNovo = (k, data = hojeStr()) => { const x = k ? pgIdx().porK.get(k) : null; pgAbre({modo: 'novo', id: pgId(), orig: null, cli: x ? x.nome : '', tipo: 'REELS', obj: '', data, hora: '18:00', prato: '', gancho: '', script: '', legenda: '', link: '', notas: '', musica: '', imgs: [], rep: '', qtd: 4, ig: null, igOn: false, igConta: '', igLink: '', igManual: false}); };
A.novoPost = k => pgNovo(k);
A.pgNovoDia = ds => pgNovo(pgC, ds);
A.pgEdit = id => { const p = posts.find(x => x.id === id); if (p) pgAbre({...pgDeP(p), modo: 'edita'}); };
A.pgDup = id => { const p = posts.find(x => x.id === id); if (!p) return; pgAbre({...pgDeP(p), modo: 'dup', orig: null, id: pgId(), data: '', hora: '', ig: null}); toast('Post duplicado. Escolha o dia e salve.'); };

CH.pgTipo = v => {
  if (!pgF || !PG_T[v]) return; pgF.tipo = v;
  $('#pg-lbsc').hidden = v !== 'REELS'; $('#pg-lbleg').textContent = PG_T[v].l; $('#pg-arq').multiple = v === 'CARROSSEL'; $('#gav textarea[name="lg"]').required = v !== 'STORY'; $('#gav input[name="g"]').required = !PG_T[v].gop; $('#pg-gop').hidden = !PG_T[v].gop; pgCelRef(); pgIgTipo(v);
};
CH.pgObj = v => { if (pgF) pgF.obj = v; $('#pg-objinfo').innerHTML = pgObjInfo(v); };
CH.pgRep = v => { $('#pg-qtd').hidden = !v; };
const pgChips = v => document.querySelectorAll('#gav .pg-chip').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
CH.pgHm = v => pgChips(v);
A.pgHora = v => { const i = $('#gav input[name="h"]'); i.value = v; pgChips(v); };
IN.pgleg = (v, el) => { $('#pg-n').textContent = el.value.length + '/2200'; pgCelRef(); };
IN.pgcel = (v, el) => { pgCelRef(); if (el?.name === 'c' && pgF?.igL && !pgF.igManual) pgIgEnche(pgF); };
A.pgCelV = (v, el) => { const c = el.closest('.pg-cel'); el.setAttribute('aria-expanded', c.classList.toggle('ab')); };
A.pgCopiaF = () => pgCopiar($('#gav textarea[name="lg"]')?.value, 'Legenda copiada', 'A legenda está em branco');
A.pgRmMid = i => { if (!pgF) return; pgF.imgs.splice(+i, 1); pgRefMid(pgF); };
A.pgUrl = () => {
  const i = $('#pg-url'), u = String(i?.value || '').trim(); if (!pgF || !u) return;
  if (!/^https?:\/\//i.test(u)) return toast('Cole um link que comece com http ou https.');
  pgF.imgs.push(u); i.value = ''; pgRefMid(pgF);
};
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'pg-url') { e.preventDefault(); A.pgUrl(); } });

CH.pgArq = async (v, el) => {
  const f = pgF, arqs = [...el.files]; el.value = ''; if (!f) return;
  const pasta = 'task_attachments/posts/' + pgSlug($('#gav input[name="c"]')?.value || '');
  await Promise.all(arqs.map(async file => {
    const mb = (file.size / 1048576).toFixed(1);
    if (file.size > 100 * 1048576) return toast('Arquivo maior que 100MB (' + mb + ' MB)');
    const ph = {_loading: true, _id: pgId(), _name: file.name, _isVid: file.type.startsWith('video/'), _sizeMb: mb};
    f.imgs.push(ph); pgRefMid(f);
    try {
      const url = await pjUploadToStorage(await pgJpg(file), pasta), i = f.imgs.indexOf(ph);
      if (i >= 0) f.imgs[i] = url; else return;
    } catch (e) {
      const i = f.imgs.indexOf(ph); if (i >= 0) f.imgs.splice(i, 1);
      if (pgAberto(f)) toast('Falhou ao subir: ' + (e && e.message || e));
    }
    if (pgAberto(f)) pgRefMid(f);
  }));
};

SUB.pgPost = async fd => {
  const f = pgF; if (!f || f.salvando) return;
  const s = k => String(fd.get(k) || '').trim(), tipo = fd.get('tp'), obj = fd.get('ob');
  if (f.imgs.some(u => typeof u !== 'string')) return toast('Espere a mídia terminar de subir.');
  const falta = [!s('c') && 'Cliente', !s('d') && 'Data de publicação', !s('g') && !PG_T[tipo]?.gop && 'Gancho', !s('lg') && tipo !== 'STORY' && 'Legenda', !PG_T[tipo] && 'Formato', !PG_OBJ[obj] && 'Objetivo'].filter(Boolean);
  if (falta.length) return toast('Falta preencher: ' + falta.join(', '));
  const x = pgIdx().l.find(y => norm(y.nome) === norm(s('c')));
  if (!x) return toast('Escolha um cliente da lista.');
  /* o post como está agora no banco: o robô pode ter mudado o ig depois que o formulário abriu */
  const o = (f.orig && posts.find(p => p.id === f.id)) || f.orig || {}, imgs = f.imgs.filter(u => !u.startsWith('blob:'));
  const igFim = !!(o.ig && PG_IG_FIM[o.ig.estado]), igOn = !igFim && !!fd.get('igOn');
  f.salvando = true;
  const ie = igOn && await pgIgConfere(f, tipo, s, imgs);
  if (ie) { f.salvando = false; return toast(ie, 6000); }
  const a = igOn && f.igL.find(y => y.igId === s('igConta'));
  const igDe = d => ({estado: 'agendado', contaId: a.igId, conta: '@' + a.igUsername, quando: pgIgMs(d, s('h')), linkStory: tipo === 'STORY' && s('igLink') || null, por: meuUid() || null});
  const doc = {...o, id: f.id, restaurante: x.nome, tipo, objetivo: obj, dataPublicacao: s('d'), horario: s('h') || null, pratoDestaque: s('pr') || null, gancho: s('g'), script: tipo === 'REELS' ? s('sc') || null : null, legenda: s('lg'), notasInternas: s('nt') || null, musica: s('mu') || null, link: s('lk') || null, imagens: imgs.length ? imgs : null, criadoEm: o.criadoEm || Date.now()};
  if (igOn) doc.ig = igDe(doc.dataPublicacao); else if (o.ig && !igFim) doc.ig = firebase.firestore.FieldValue.delete();
  const rep = f.modo === 'edita' ? '' : s('rep'), passo = {semanal: 7, quinzenal: 14, mensal: 30}[rep], lote = [doc];
  if (passo) {
    const qtd = Math.min(52, Math.max(1, parseInt(s('qtd'), 10) || 4)); doc.recorrente = rep; doc.recGrupoId = pgId();
    for (let i = 1; i < qtd; i++) { const d = new Date(doc.dataPublicacao + 'T12:00:00'); if (rep === 'mensal') { const dd = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + i); d.setDate(Math.min(dd, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); } else d.setDate(d.getDate() + passo * i); lote.push({...doc, id: pgId(), dataPublicacao: pjDateStr(d), criadoEm: Date.now(), ...(igOn ? {ig: igDe(pjDateStr(d))} : {})}); }
  }
  /* tudo ou nada, como o savePosts do app antigo: falha no meio não deixa metade da repetição gravada */
  try { const b = _db.batch(); lote.forEach(p => b.set(pjC('posts').doc(p.id), p, {merge: true})); await b.commit(); }
  catch (e) { f.salvando = false; return toast('Não deu pra salvar. Tente de novo.', 5000, 'error'); }
  pgF = null; S.sel = doc.id; fecha();
  const sai = !igOn ? '' : doc.ig.linkStory ? '. No horário chega o aviso no seu celular' : '. Sai sozinho no Instagram ' + pgIgHora(doc.ig.quando);
  toast((lote.length > 1 ? lote.length + ' posts recorrentes criados' : f.modo === 'edita' ? 'Post atualizado' : 'Post salvo no calendário') + sai, igOn ? 5000 : 2600);
};
