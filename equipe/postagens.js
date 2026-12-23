/* Postagens: o Planejamento (só ideias, em calendário), as Postagens (em colunas pela etapa), a página do cliente, o painel do post
   e as janelas da ideia e do post. Cada post é um documento em posts/<id>, do mesmo jeito que o app de hoje grava.
   A ideia nasce no planejamento (objetivo, tema, gancho, roteiro) e vira post quando ganha arte e legenda.
   Com "Publicar sozinho no Instagram" ligado, o robô fg-ig do servidor publica na hora (bloco Instagram, mais abaixo). */

/* a: o que a arte precisa ter, mostrado junto do envio da arte */
const PG_T = {
  REELS: {n: 'Reels', s: 'Vídeo vertical', c: '#dc320b', i: 'film-reel', l: 'Legenda', a: 'Vídeo vertical 9:16'},
  FOTO: {n: 'Foto', s: 'Imagem única', c: '#1d4fd8', i: 'image', l: 'Legenda', a: 'Imagem 3:4 (1080 x 1440)'},
  CARROSSEL: {n: 'Carrossel', s: 'Várias artes', c: '#08707f', i: 'images', l: 'Legenda', a: '2 a 20 artes, a primeira é a capa'},
  STORY: {n: 'Story', s: '24 horas', c: '#c2185b', i: 'device-mobile', l: 'Chamada do story', a: 'Imagem ou vídeo vertical 9:16'}
};
const PG_OBJ = {
  Atrair: {f: 'Topo do funil', h: 'Pra quem ainda não conhece: parar o scroll e virar seguidor novo', e: ['Reels de tendência com áudio da moda', 'Meme, humor, "adivinha o prato"', 'Curiosidade da cozinha, bastidor engraçado', 'Opinião polêmica ("é errado comer X com Y?")', 'UGC (cliente postou algo bom)', 'Trend que dá pra encaixar']},
  Relacionar: {f: 'Meio do funil', h: 'Pra quem já segue mas ainda não é fiel: criar vínculo, mostrar gente humana', e: ['História do dono, como o prato é feito', 'Apresentar a equipe', 'Aniversário do restaurante, marco importante', 'Review em vídeo do cliente', 'Por que a gente usa tal ingrediente', 'Pergunta na legenda pedindo opinião']},
  Vender: {f: 'Fundo do funil', h: 'Pra quem já tá pronto: converter em pedido ou reserva agora', e: ['Promoção do dia, combo novo', 'Evento na casa, ao vivo', 'Cupom, desconto de primeira reserva', '"Última semana do prato tal"', 'Cardápio novo com preço visível', 'Story com sticker de link, "peça pelo link da bio"']}
};
const PG_V = [['plan', 'Planejamento', 'calendar-blank'], ['oper', 'Postagens', 'kanban']];
const PG_REP = [['', 'Só uma vez'], ['semanal', 'Toda semana'], ['quinzenal', 'Quinzenal'], ['mensal', 'Todo mês']];
const PG_HORAS = ['09:00', '12:00', '18:00', '21:00'];

/* datas que rendem post de restaurante: as fixas (mês-dia) e as que mudam todo ano, calculadas */
const PG_DATAS_FIXAS = [['01-01', 'Ano Novo'], ['03-08', 'Dia Internacional da Mulher'], ['03-15', 'Dia do Consumidor'], ['04-24', 'Dia Nacional do Churrasco'], ['05-01', 'Dia do Trabalhador'], ['05-24', 'Dia Nacional do Café'], ['05-28', 'Dia Mundial do Hambúrguer'], ['06-12', 'Dia dos Namorados'], ['06-18', 'Dia Internacional do Sushi'], ['06-24', 'São João'], ['07-07', 'Dia Mundial do Chocolate'], ['07-10', 'Dia da Pizza'], ['07-20', 'Dia do Amigo'], ['08-11', 'Dia do Garçom'], ['09-15', 'Dia do Cliente'], ['10-12', 'Dia das Crianças'], ['10-31', 'Halloween'], ['12-24', 'Véspera de Natal'], ['12-25', 'Natal'], ['12-31', 'Réveillon']];
function pgPascoa(a) { // algoritmo de Meeus para o calendário gregoriano
  const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3), i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451), x = i + m - 7 * n + 114;
  return new Date(a, Math.floor(x / 31) - 1, x % 31 + 1);
}
const pgNdia = (a, m, wd, n) => { const d = new Date(a, m, 1); d.setDate(1 + (wd - d.getDay() + 7) % 7 + 7 * (n - 1)); return d; }; // n-ésimo dia da semana wd (0 = domingo) do mês m (0 a 11)
const _pgDatas = new Map();
function pgDatasAno(a) {
  if (_pgDatas.has(a)) return _pgDatas.get(a);
  const p = pgPascoa(a), mais = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const l = PG_DATAS_FIXAS.map(([md, n]) => [`${a}-${md}`, n]).concat([[mais(p, -47), 'Carnaval'], [mais(p, -2), 'Sexta-feira Santa'], [p, 'Páscoa'], [pgNdia(a, 4, 0, 2), 'Dia das Mães'], [pgNdia(a, 7, 0, 2), 'Dia dos Pais'], [pgNdia(a, 7, 5, 1), 'Dia Internacional da Cerveja'], [mais(pgNdia(a, 10, 4, 4), 1), 'Black Friday']].map(([d, n]) => [pjDateStr(d), n]));
  const m = new Map(); l.sort((x, y) => x[0].localeCompare(y[0])).forEach(([d, n]) => m.set(d, m.has(d) ? m.get(d) + ' e ' + n : n));
  _pgDatas.set(a, m); return m;
}
const pgDataDe = ds => /^\d{4}-/.test(ds || '') ? pgDatasAno(+ds.slice(0, 4)).get(ds.slice(0, 10)) || '' : '';

/* pgV: aba aberta; pgM, pgD e pgC: mês, dia e cliente do Planejamento (o cliente vale nas duas); pgAnim: animação do próximo desenho, só depois de um clique */
let pgF = null, pgDz = null, pgV = 'plan', pgM = '', pgD = '', pgC = '', pgAnim = '', pgVAnt = 0, pgPv = 'post', pgSl = 0; // pgPv: o que a prévia da Nova postagem mostra (post, perfil ou capa); pgSl: a arte do carrossel que está na prévia
let pgK = '', pgGeral = ['', '']; // pgK: cliente da página aberta, vazio na tela geral; pgGeral: mês e dia da tela geral, guardados enquanto a página do cliente está aberta
const pgLado = () => pgK ? (S.aba === 'plan' ? 'plan' : 'oper') : pgV; // a parte aberta; na página do cliente ela mora no S.aba, junto com Feed e Stories
const pgMais = (s, n) => { const d = dia(s); d.setDate(d.getDate() + n); return pjDateStr(d); };

/* dados do post */
const pgId = () => 'xxxx-4xxx-yxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : r & 3 | 8).toString(16); }) + '-' + Date.now().toString(36);
const pgVideo = u => /^(data:video\/|blob:)/.test(u) || /\.(mp4|mov|webm|m4v|avi)(\?|#|$)/i.test(u);
const pgMid = p => (Array.isArray(p.imagens) ? p.imagens : []).filter(u => typeof u === 'string' && u);
const pgMed = u => pgVideo(u) ? `<video src="${esc(u)}#t=0.1" muted playsinline preload="metadata"></video>` : `<img src="${esc(u)}" loading="lazy" alt="">`;
const pgT = p => PG_T[p.tipo] || PG_T.FOTO;
const pgTit = p => p.gancho || p.pratoDestaque || String(p.legenda || '').trim().split('\n')[0].slice(0, 80) || pgT(p).n;
const pgData = p => String(p.dataPublicacao || '');
const pgThumb = p => { const m = pgMid(p)[0]; return m ? pgMed(m) : `<span class="sf">${ic(pgT(p).i)}</span>`; };
const pgOrd = (a, b) => pgData(a).localeCompare(pgData(b)) || String(a.horario || '99:99').localeCompare(String(b.horario || '99:99')) || tsMs(a.criadoEm) - tsMs(b.criadoEm);
const pgDiaTxt = s => { if (!s) return 'sem data'; const n = difDias(s), d = dia(s); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n > 1 && n < 7 ? WD[(d.getDay() + 6) % 7] + ' ' + d.getDate() : dataBR(s); };
const pgQuando = p => pgDiaTxt(pgData(p)) + (p.horario ? ', ' + p.horario : '');
const pgSlug = c => norm(c).replace(/[^a-z0-9]/g, '-').replace(/^-+|-+$/g, '') || 'geral';
const pgH = k => '#postagens-' + encodeURIComponent(k);
const pgAv = (x, s = 34) => x.c ? avC(x.c, s) : `<span class="pa" style="--pc:${PAL[0]};--s:${s}px">${esc(x.nome.charAt(0).toUpperCase())}</span>`;
const pgPill = ([c, t], x = '') => `<span class="pill${x ? ' ' + x : ''}"><i class="dot ${c}"></i><span class="tx">${esc(t)}</span></span>`;
const pgIcf = p => p.tipo !== 'FOTO' ? `<span class="icf">${ic(pgT(p).i)}</span>` : '';

/* busca de cliente com a logo: lista própria no lugar da do navegador (no Chrome ela sai escura e sem logo).
   data-cli="filtro" troca o cliente do Planejamento; "campo" só escreve o nome no formulário. A lista fica no body, por cima de tudo,
   pra não ser cortada pela faixa de clientes nem pela janela */
let _pgCli = null; // {inp, at, l}
function pgCliPinta() {
  const c = _pgCli; if (!c) return;
  if (!c.inp.isConnected) return pgCliFecha();
  const filtro = c.inp.dataset.cli === 'filtro', t = norm(c.inp.value.trim()), ix = pgIdx(), mes = /^\d{4}-\d{2}$/.test(pgM) ? pgM : hojeStr().slice(0, 7), nM = new Map();
  posts.forEach(p => { if (pgData(p).slice(0, 7) === mes) { const x = ix.porN.get(norm(p.restaurante)); if (x) nM.set(x.k, (nM.get(x.k) || 0) + 1); } });
  const base = filtro ? ix.l.filter(x => x.c || nM.has(x.k) || x.k === pgC) : ix.l;
  c.l = t ? base.filter(x => norm(x.nome).includes(t)).sort((a, b) => norm(b.nome).startsWith(t) - norm(a.nome).startsWith(t)) : base;
  c.at = Math.min(c.at, c.l.length - 1);
  const sub = x => { if (filtro) return nn(nM.get(x.k) || 0, 'post', 'posts') + ' no mês'; const a = _pgIgLs && pgIgDoCli(_pgIgLs, x.nome); return a ? '@' + a.igUsername : ''; };
  let b = $('#pg-clsug'); if (!b) { b = document.createElement('div'); b.id = 'pg-clsug'; b.className = 'clsug'; b.setAttribute('role', 'listbox'); b.setAttribute('aria-label', 'Clientes'); document.body.append(b); }
  b.innerHTML = c.l.length ? c.l.map((x, i) => { const s = sub(x); return `<button type="button" class="clsi${i === c.at ? ' at' : ''}" role="option" id="pg-clsug-${i}" aria-selected="${i === c.at}" tabindex="-1" data-i="${i}">${pgAv(x, 36)}<span><b>${esc(x.nome)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span>${filtro && x.k === pgC ? ic('check') : ''}</button>`; }).join('')
    : '<p class="vz">Nenhum cliente com esse nome.</p>';
  c.inp.setAttribute('aria-expanded', 'true'); c.inp.setAttribute('aria-controls', 'pg-clsug');
  if (c.at >= 0) { c.inp.setAttribute('aria-activedescendant', 'pg-clsug-' + c.at); b.children[c.at]?.scrollIntoView({block: 'nearest'}); } else c.inp.removeAttribute('aria-activedescendant');
  pgCliLugar();
}
/* embaixo do campo; sem espaço embaixo, em cima */
function pgCliLugar() {
  const b = $('#pg-clsug'), c = _pgCli; if (!b || !c) return;
  const r = c.inp.closest('label')?.getBoundingClientRect() || c.inp.getBoundingClientRect(), w = Math.min(Math.max(r.width, 300), innerWidth - 16);
  const em = innerHeight - r.bottom - 14, ac = r.top - 14, cima = em < 220 && ac > em;
  b.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; b.style.width = w + 'px';
  b.style.maxHeight = Math.min(360, cima ? ac : em) + 'px';
  b.style.top = cima ? '' : r.bottom + 6 + 'px'; b.style.bottom = cima ? innerHeight - r.top + 6 + 'px' : '';
}
function pgCliFecha() {
  const c = _pgCli; _pgCli = null; $('#pg-clsug')?.remove();
  if (c) { c.inp.setAttribute('aria-expanded', 'false'); c.inp.removeAttribute('aria-activedescendant'); }
}
function pgCliEscolhe(i) {
  const c = _pgCli, x = c?.l[i]; if (!x) return;
  pgCliFecha();
  if (c.inp.dataset.cli === 'filtro') { c.inp.blur(); A.pgCliF(x.k); return; }
  c.inp.value = x.nome; c.inp.dispatchEvent(new Event('input', {bubbles: true})); c.inp.dispatchEvent(new Event('change', {bubbles: true}));
}
document.addEventListener('focusin', e => {
  const t = e.target;
  if (t.matches?.('input[data-cli]')) { if (_pgCli?.inp !== t) { pgCliFecha(); _pgCli = {inp: t, at: -1, l: []}; } pgCliPinta(); }
  else if (_pgCli && !t.closest?.('#pg-clsug')) pgCliFecha();
});
/* digitar abre a lista mesmo se ela fechou: o clique que abre a Nova postagem põe o foco no campo e, no mesmo clique, fechava a lista */
document.addEventListener('input', e => { const t = e.target; if (!t.matches?.('input[data-cli]')) return; if (_pgCli?.inp !== t) { pgCliFecha(); _pgCli = {inp: t, at: -1, l: []}; } _pgCli.at = -1; pgCliPinta(); });
document.addEventListener('keydown', e => {
  const c = _pgCli; if (!c || e.target !== c.inp) return;
  const n = c.l.length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) { c.at = e.key === 'ArrowDown' ? (c.at + 1) % n : c.at <= 0 ? n - 1 : c.at - 1; pgCliPinta(); } }
  else if (e.key === 'Enter' && n && !e.isComposing) { e.preventDefault(); e.stopImmediatePropagation(); pgCliEscolhe(c.at >= 0 ? c.at : 0); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); pgCliFecha(); }
  else if (e.key === 'Tab') pgCliFecha();
}, true);
/* Esc com a lista de músicas aberta fecha só ela, como a de clientes (sem isso o Esc da janela perguntava se fecha tudo) */
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !$('#pg-mp') || $('#conf').open || $('#luz').open) return;
  e.preventDefault(); e.stopImmediatePropagation(); A.pgMusAbre(); $('#gav [data-a="pgMusAbre"]')?.focus();
}, true);
/* o toque na lista não tira o foco do campo; fora dela, fecha */
document.addEventListener('mousedown', e => { if (e.target.closest?.('#pg-clsug')) e.preventDefault(); });
document.addEventListener('click', e => {
  const o = e.target.closest?.('#pg-clsug .clsi'); if (o) { pgCliEscolhe(+o.dataset.i); return; }
  if (_pgCli && !e.target.closest?.('#pg-clsug') && e.target !== _pgCli.inp && !_pgCli.inp.closest('label')?.contains(e.target)) pgCliFecha();
});
addEventListener('scroll', e => { if (_pgCli && !e.target.closest?.('#pg-clsug')) pgCliLugar(); }, {capture: true, passive: true});
addEventListener('resize', () => pgCliLugar());

/* clientes: os cadastrados mais os nomes que já aparecem em algum post, como no app de hoje */
function pgIdx() {
  const m = new Map();
  clientes().forEach(c => m.set(norm(nomeCli(c)), {k: c.id, nome: nomeCli(c), c, ps: []}));
  posts.forEach(p => { const n = norm(p.restaurante); if (!n) return; let x = m.get(n); if (!x) m.set(n, x = {k: 'n_' + n, nome: String(p.restaurante).trim(), c: null, ps: []}); x.ps.push(p); });
  const l = [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  l.forEach(x => x.ps.sort(pgOrd));
  return {l, porK: new Map(l.map(x => [x.k, x])), porN: m};
}

/* estado de cada post: o que o Instagram já disse vem primeiro; antes disso, o que falta.
   Só ideia = sem arte e sem legenda. Post completo de dia que já passou, sem o robô, fica sem selo (pode ter saído pelo celular).
   Atrasado: 5 minutos depois do horário sem sair, igual ao aviso no grupo; pelo celular, até o robô achar no perfil ou alguém tocar em Já postei */
const PG_EST = {ideia: ['ide', 'lightbulb', 'Só ideia'], arte: ['sa', 'image', 'Falta arte'], leg: ['sa', 'note-pencil', 'Falta legenda'], pronto: ['', 'check', 'Pronto'],
  ag: ['ag', 'clock', 'Sai sozinho'], av: ['ag', 'bell-simple', 'Aviso no celular'], saindo: ['ag', 'paper-plane-tilt', 'Saindo agora'], saiu: ['ok', 'check-circle', 'Saiu'], atrasado: ['ri', 'hourglass-medium', 'Atrasado'], falhou: ['ri', 'warning', 'Não saiu']};
function pgEst(p) {
  const e = p.ig?.estado, a = pgMid(p).length > 0, l = !!String(p.legenda || '').trim();
  if (e === 'falhou') return 'falhou';
  if (e === 'publicado') return 'saiu';
  if (pgAtras(p.ig)) return 'atrasado';
  if (e === 'avisado') return 'av';
  if (pgIgVivo(p.ig)) return 'saindo';
  if (!a && !l && e !== 'agendado') return 'ideia'; // agendada vazia já é postagem: falta a arte
  if (!a) return 'arte';
  if (!l && p.tipo !== 'STORY') return 'leg';
  if (e === 'agendado') return p.ig.aviso || p.ig.linkStory ? 'av' : 'ag';
  return pgData(p) < hojeStr() ? '' : 'pronto';
}
/* Cada coisa mora num lugar só: a ideia fica no Planejamento; quando ganha arte ou legenda ela vira postagem e passa pra Postagens */
const pgIde = p => pgEst(p) === 'ideia', pgProb = p => /^(falhou|atrasado)$/.test(pgEst(p)), pgCliDe = (ix, p) => ix.porN.get(norm(p.restaurante));

/* chips de cliente, iguais nas duas partes; l é o que a parte está contando */
function pgFil(ix, l) {
  const nc = new Map(); l.forEach(p => { const x = pgCliDe(ix, p); if (x) nc.set(x.k, (nc.get(x.k) || 0) + 1); });
  const cl = ix.l.filter(x => x.c || nc.has(x.k) || x.k === pgC).sort((a, b) => nc.has(b.k) - nc.has(a.k)); // quem tem algo nessa parte vem primeiro
  return cl.length ? `<div class="cats-w pgcw" data-sc><div class="cats" role="group" aria-label="Ver só um cliente"><button type="button" class="cat${pgC ? '' : ' on'}" aria-pressed="${!pgC}" data-a="pgCliF" data-v="">${ic('squares-four')}<span>Geral <em>${l.length}</em></span></button>${(cl.length > 12 ? cl.filter(x => x.k === pgC) : cl).map(x => `<button type="button" class="cat${pgC === x.k ? ' on' : ''}${nc.get(x.k) ? '' : ' zero'}" aria-pressed="${pgC === x.k}" data-a="pgCliF" data-v="${esc(x.k)}">${pgAv(x, 24)}<span>${esc(x.nome)} <em>${nc.get(x.k) || 0}</em></span></button>`).join('')}${cl.length > 12 ? `<label class="busca plq">${ic('magnifying-glass')}<input type="search" id="pg-clq" data-in="pgCliQ" data-cli="filtro" value="${esc(pgCq)}" placeholder="Buscar cliente" aria-label="Buscar cliente" role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off"></label>` : ''}</div></div>` : '';
}

/* Planejamento: só as ideias, no mês em grade, com o roteiro do dia escolhido ao lado; embaixo, quem está sem post e o mix do mês */
const pgIdLin = (p, ix, ab) => { // ab: aberta
  const x = pgCliDe(ix, p), id = esc(p.id), bl = (t, v) => String(v || '').trim() ? `<h4>${t}</h4><p class="idx">${esc(String(v).trim())}</p>` : '';
  return `<details class="idd" data-v="${id}"${ab ? ' open' : ''}><summary><span class="idh"><span class="idf" style="--f:${pgT(p).c}">${ic(pgT(p).i)}${pgT(p).n}</span><span class="tc">${x ? pgAv(x, 20) : ''}<span>${esc(x ? x.nome : 'Sem cliente')}</span></span></span><b>${esc(pgTit(p))}</b></summary>${p.objetivo ? `<p class="ido">${ic('target')}${esc(p.objetivo)}</p>` : ''}<div class="plbt"><button type="button" class="bt pri" data-a="pgEdit" data-v="${id}">Montar a postagem</button><button type="button" class="bt sec" data-a="plEdit" data-v="${id}">${ic('pencil-simple')}Editar</button></div>${p.gancho ? bl('Tema', p.pratoDestaque) : ''}${bl('Roteiro', p.script)}${/^https?:\/\//i.test(p.link || '') ? `<h4>Referência</h4><a class="pg-lnk" href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.link)}</a>` : bl('Referência', p.link)}${bl('Notas da equipe', p.notasInternas)}<div class="pg-acoes"><button type="button" class="bt sec" data-a="pgDup" data-v="${id}">${ic('copy')}Duplicar</button><button type="button" class="bt sec" data-a="pgDel" data-v="${id}">${ic('trash')}Apagar</button></div></details>`; };
function pgPlan() {
  const h = hojeStr(), ix = pgIdx();
  if (pgC && !ix.porK.has(pgC)) pgC = '';
  const k = pgK || pgC, cx = k ? ix.porK.get(k) : null, base = cx ? cx.ps : posts;
  if (!/^\d{4}-\d{2}$/.test(pgM)) { const pr = (pgK && base.find(p => p.id === S.sel && pgIde(p) && pgData(p))) || base.filter(p => pgIde(p) && pgData(p) >= h).sort(pgOrd)[0]; pgD = pr ? pgData(pr).slice(0, 10) : h; pgM = pgD.slice(0, 7); } // abre no dia da ideia escolhida ou no mês da próxima
  if (!pgD || pgD.slice(0, 7) !== pgM) pgD = h.slice(0, 7) === pgM ? h : pgM + '-01';
  const [a, m] = pgM.split('-').map(Number), d1 = new Date(a, m - 1, 1), off = (d1.getDay() + 6) % 7, nc = Math.ceil((off + new Date(a, m, 0).getDate()) / 7) * 7;
  const pd = new Map(), np = new Map();
  base.forEach(p => { const d = pgData(p).slice(0, 10); if (!pgIde(p)) return np.set(d, (np.get(d) || 0) + 1); if (!pd.has(d)) pd.set(d, []); pd.get(d).push(p); });
  pd.forEach(l => l.sort(pgOrd));
  const doMes = p => pgData(p).slice(0, 7) === pgM, mes = base.filter(doMes), ide = mes.filter(pgIde), varios = new Set(ide.map(p => norm(p.restaurante))).size > 1;
  const mesNome = d1.toLocaleDateString('pt-BR', {month: 'long'});
  const nav = `<div class="plh"><h3>${esc(cap(d1.toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'})))}</h3>${cx && !pgK ? `<a class="bt sec pg-mini" href="${pgH(cx.k)}" data-a="cli" data-v="${esc(cx.k)}">${ic('squares-four')}Ver a grade</a>` : ''}<button type="button" class="ib" data-a="pgMes" data-v="-1" aria-label="Mês anterior">${ic('caret-left')}</button><button type="button" class="ib" data-a="pgMes" data-v="1" aria-label="Próximo mês">${ic('caret-right')}</button><button type="button" class="bt sec pg-mini" data-a="pgMes" data-v="hoje">Hoje</button></div>`;
  const chip = p => { const x = varios && pgCliDe(ix, p); return `<span class="idc"><span class="idk"><span class="idi" style="--f:${pgT(p).c}">${ic(pgT(p).i)}</span>${x ? pgAv(x, 20) : ''}</span><span class="idq">${esc(pgTit(p))}</span></span>`; };
  let cells = '';
  for (let i = 0; i < nc; i++) {
    const dt = new Date(a, m - 1, 1 - off + i), ds = pjDateStr(dt), l = pd.get(ds) || [], n = np.get(ds) || 0;
    const cls = (ds === h ? ' hj' : '') + (ds === pgD ? ' sel' : '') + (ds.slice(0, 7) !== pgM ? ' fora' : '') + (ds < h ? ' pas' : '') + (l.length ? ' tem' : '');
    const dn = pgDataDe(ds), rot = dt.toLocaleDateString('pt-BR', {day: 'numeric', month: 'long'}) + (dn ? ', ' + dn : '') + ', ' + ([l.length && nn(l.length, 'ideia', 'ideias'), n && nn(n, 'postagem', 'postagens')].filter(Boolean).join(' e ') || 'nada marcado');
    cells += `<button type="button" class="cd${cls}${dn ? ' cdt' : ''}" data-a="pgDia" data-v="${ds}" aria-pressed="${ds === pgD}" aria-label="${esc(rot)}"><span class="cdn">${dt.getDate()}</span>${dn ? `<span class="cdd" title="${esc(dn)}">${esc(dn)}</span>` : ''}${l.length ? `<span class="cds${l.length > 1 ? ' d2' : ''}">${l.slice(0, 2).map(chip).join('')}${l.length > 2 ? `<span class="cmais">+${l.length - 2}</span>` : ''}</span>` : ''}${n ? `<span class="cpst">${nn(n, 'postagem', 'postagens')}</span>` : ''}</button>`;
  }
  const cal = `<div class="card plc">${nav}${ide.length ? '' : `<p class="plvz">${ic('calendar-blank')}Nenhuma ideia em ${esc(mesNome)}${cx ? ' pra ' + esc(cx.nome) : ''}.</p>`}<div class="cwd" aria-hidden="true">${WD.map(w => `<span>${w}</span>`).join('')}</div><div class="cgr${pgAnim === 'l' ? ' an-l' : pgAnim === 'r' ? ' an-r' : ''}">${cells}</div></div>`;
  const dl = pd.get(pgD) || [], dD = pgDataDe(pgD), nd = np.get(pgD) || 0, ab = new Map([...document.querySelectorAll('.idd')].map(e => [e.dataset.v, e.open])), tp = nn(nd, 'postagem', 'postagens') + ' nesse dia', pd1 = pgK && base.find(p => !pgIde(p) && pgData(p).slice(0, 10) === pgD);
  const pan = `<aside class="res pld${pgAnim === 'd' ? ' an-d' : ''}"><h3>${esc(cap(dia(pgD).toLocaleDateString('pt-BR', {weekday: 'long', day: 'numeric', month: 'long'})))}</h3>${dD ? `<p class="pl-dt">${ic('star')}${esc(dD)}</p>` : ''}${dl.length === 1 ? '' : `<p class="sb">${dl.length ? nn(dl.length, 'ideia', 'ideias') : 'Nenhuma ideia nesse dia.'}</p>`}${dl.map((p, i) => pgIdLin(p, ix, ab.get(p.id) ?? (dl.some(q => q.id === S.sel) ? p.id === S.sel : !i))).join('')}${!nd ? '' : pgK || pgD >= pgMais(h, -7) ? `<button type="button" class="u pgvp" data-a="${pd1 ? 'post' : 'pgv'}" data-v="${pd1 ? esc(pd1.id) : 'oper'}">${tp}, ver em Postagens</button>` : `<p class="sb">${tp}.</p>`}${pgD >= h ? `<button type="button" class="bt sec pgvn" data-a="plNovoDia" data-v="${pgD}">${ic('plus')}Nova ideia nesse dia</button>` : ''}</aside>`;
  const sp = cx ? [] : hjSemPost(ix, pgMais(h, 6));
  const gap = sp.length ? `<div class="card"><div class="ch"><h3>${nn(sp.length, 'cliente sem post', 'clientes sem post')}</h3></div><p class="sb">Nos próximos 7 dias, entre quem postou nos últimos 45.</p><div class="lista">${sp.slice(0, 6).map(o => `<div class="er vg" role="button" tabindex="0" data-a="plNovo" data-v="${esc(o.x.k)}">${pgAv(o.x, 32)}<div><b>${esc(o.x.nome)}</b><p>Último post: ${esc(dataBR(pgData(o.ult)))}</p></div><em>${ic('plus')}</em></div>`).join('')}${hjMais(sp, 6)}</div></div>` : '';
  const tot = mes.length, semObj = mes.filter(p => !PG_OBJ[p.objetivo]).length;
  const bar = (n, c) => `<div class="mx"><span>${esc(n)}</span><em>${c}</em><div class="barra"><span style="width:${tot ? Math.round(c / tot * 100) : 0}%"></span></div></div>`;
  const mix = tot ? `<div class="card"><div class="ch"><h3>Mix do mês</h3></div><p class="sb">Soma as ideias e as postagens de ${esc(mesNome)}.</p><div class="plmx"><div><p class="acg">Formato</p>${Object.values(PG_T).map(v => bar(v.n, mes.filter(p => pgT(p) === v).length)).join('')}</div><div><p class="acg">Objetivo</p>${Object.keys(PG_OBJ).map(k => bar(k, mes.filter(p => p.objetivo === k).length)).join('')}${semObj ? bar('Sem objetivo', semObj) : ''}</div></div></div>` : '';
  if (!posts.length) pgM = pgD = ''; // os posts ainda não chegaram: escolhe o mês de novo no próximo desenho
  return {txt: nn(ide.length, 'ideia', 'ideias') + ' em ' + mesNome + (cx && !pgK ? ', ' + cx.nome : ''), html: `${pgK ? '' : pgFil(ix, posts.filter(p => doMes(p) && pgIde(p)))}<div class="pl">${cal}${pan}${gap || mix ? `<div class="ple">${gap}${mix}</div>` : ''}</div>`};
}

/* Postagens: tudo que já tem arte ou legenda, em colunas pela etapa, de 7 dias atrás em diante (o que deu problema, 30) */
const PG_COL = [['Não saíram', 'warning', '#C9353A', ['falhou', 'atrasado']], ['Falta arte ou legenda', 'image', '#C8401F', ['arte', 'leg']], ['Falta agendar', 'calendar-plus', '#2F62EE', ['pronto', '']], ['Agendadas', 'clock', '#0E7490', ['ag', 'av', 'saindo']], ['Saíram', 'check-circle', '#15803d', ['saiu']]];
function pgCard(p, ix, h) {
  const k = pgEst(p), x = pgCliDe(ix, p), id = esc(p.id), b = (a, i, t) => `<button type="button" class="bt sec pg-mini" data-a="${a}" data-v="${id}">${ic(i)}${t}</button>`, cp = String(p.legenda || '').trim() ? b('pgCopiaL', 'copy', 'Copiar legenda') : '', mao = p.ig?.estado === 'avisado';
  const ac = k === 'arte' ? b('pgFaltaArte', 'image', 'Pôr a arte') : k === 'leg' ? b('pgFaltaLeg', 'note-pencil', 'Escrever a legenda') : k === 'pronto' || !k ? b('pgEdit', 'calendar-plus', 'Agendar')
    : k === 'falhou' ? b('pgEdit', 'pencil-simple', 'Corrigir') + b('pgIgDeNovo', 'arrow-clockwise', 'Tentar de novo') : k === 'av' ? cp : k === 'atrasado' && mao ? b('pgIgPostei', 'check', 'Já postei') + cp : '';
  const pq = k === 'falhou' ? p.ig.erro || 'O Instagram recusou.' : k === 'atrasado' ? 'Atrasado, ' + pgIgAtraso(p.ig) : k === 'av' ? 'Chega um aviso no celular pra postar.' : k === 'saindo' ? 'Saindo agora.' : !k ? 'O dia já passou.' : '';
  return `<div class="ld pgk" role="button" tabindex="0" data-a="post" data-v="${id}"><span class="th">${pgThumb(p)}</span><span class="tc">${x ? pgAv(x, 20) : ''}<span>${esc(x ? x.nome : 'Sem cliente')}</span></span><b class="k-tt">${esc(pgTit(p))}</b><span class="tp">${esc(cap(pgQuando(p)))}, ${pgT(p).n}</span>${pq ? `<p class="pgpq${k === 'av' || k === 'saindo' ? '' : ' ruim'}">${esc(pq)}</p>` : ''}${ac ? `<div class="acoes">${ac}</div>` : ''}</div>`;
}
function pgOper() {
  const h = hojeStr(), ix = pgIdx(), d7 = pgMais(h, -7), d30 = pgMais(h, -30), fim = pgMais(h, 6);
  if (pgC && !ix.porK.has(pgC)) pgC = '';
  const l = posts.filter(p => !pgIde(p) && (!pgData(p) || pgData(p) >= (pgProb(p) ? d30 : d7))), do_ = p => !pgC || pgCliDe(ix, p)?.k === pgC, ls = l.filter(do_).sort(pgOrd);
  const cols = PG_COL.map(([t, i, c, ks], n) => { const cl = ls.filter(p => ks.includes(pgEst(p))); if (!n && !cl.length) return ''; if (n === 4) cl.reverse();
    return `<div class="kc"><div class="kh"><span class="ki" style="--e:${c}">${ic(i)}</span><span class="kn"><b>${t}</b><small>${nn(cl.length, 'postagem', 'postagens')}</small></span></div>${cl.map(p => pgCard(p, ix, h)).join('') || '<p class="vz">Nada aqui.</p>'}</div>`; }).join('');
  const ni = posts.filter(p => pgIde(p) && do_(p) && pgData(p) >= h && pgData(p) <= fim).length, cx = pgC && ix.porK.get(pgC);
  return {txt: nn(ls.length, 'postagem', 'postagens') + ', de 7 dias atrás em diante' + (cx ? ', ' + cx.nome : ''),
    ex: ni ? ` <button type="button" class="u" data-a="pgv" data-v="plan">${ni === 1 ? '1 ideia dos próximos 7 dias ainda não começou' : ni + ' ideias dos próximos 7 dias ainda não começaram'}</button>` : '',
    html: `${pgFil(ix, l)}<div class="kbw" data-sc><div class="kb">${cols}</div></div>`};
}

/* a moldura das duas telas: a geral e a página de um cliente (pgK), sempre com Planejamento e Postagens separados */
function pgRaiz() {
  const x = pgK ? pgIdx().porK.get(pgK) : null;
  if (pgK && !x) return `<div class="topo"><div><h2>Cliente não encontrado</h2><p>Esse cliente não existe mais ou o endereço está errado.</p></div></div><a class="bt sec" href="#postagens">${ic('caret-left')}Voltar pras postagens</a>`;
  const la = pgLado(), op = la === 'oper', b = !op ? pgPlan() : x ? pgGrade(x) : pgOper(), np = (x ? x.ps : posts).filter(p => pgProb(p) && pgData(p) >= pgMais(hojeStr(), -30)).length;
  return `<div class="topo pgtop"><div>${x ? `<div class="volta"><a class="vb" href="#postagens" aria-label="Voltar pra todos os clientes">${ic('caret-left')}</a>${pgAv(x, 44)}<h2>${esc(x.nome)}</h2></div>` : `<h2>${PG_V[+op][1]}</h2>`}<p id="pgcount">${esc(b.txt)}${b.ex ? '.' + b.ex : ''}</p></div><div class="pgtb">
<div class="segc pgv${pgAnim === 't' ? ' an' : ''}" role="tablist" aria-label="Planejamento ou Postagens" style="--n:${+op};--p:${pgVAnt}">${PG_V.map(([k, n, c]) => `<button type="button" role="tab" aria-selected="${la === k}" class="${la === k ? 'on' : ''}" data-a="pgv" data-v="${k}">${ic(c)}${n}${k === 'oper' && np ? `<em class="pgn" aria-label="${np} com problema">${np}</em>` : ''}</button>`).join('')}</div>
<button class="bt br" data-a="${op ? 'novoPost' : 'plNovo'}" data-v="${esc(pgK || pgC)}">${ic(op ? 'plus' : 'lightbulb')}${op ? 'Nova postagem' : 'Nova ideia'}</button></div></div>
<div class="pgb${pgAnim === 't' ? ' an-t' : ''}">${b.html}</div>`;
}

/* página do cliente */
/* selo do Instagram no canto do quadradinho */
const pgIgSelo = p => { const ig = p.ig || {}, e = ig.estado, av = ig.aviso || ig.linkStory;
  const s = e === 'publicado' ? ['ok', 'instagram-logo', ig.peloCelular ? 'Saiu pelo celular' : 'Saiu no Instagram'] : e === 'falhou' ? ['ruim', 'warning', 'Não saiu no Instagram'] : pgAtras(ig) ? ['ruim', 'hourglass-medium', 'Atrasado'] : e === 'avisado' ? ['', 'bell-ringing', 'Aviso enviado, esperando aparecer no perfil'] : e === 'agendado' || e === 'publicando' ? [pgIgVivo(ig) ? 'vivo' : '', av ? 'bell-simple' : 'clock', av ? 'Aviso no celular' : 'Sai sozinho no Instagram'] : null;
  return s ? `<span class="tig${s[0] ? ' ' + s[0] : ''}" title="${s[2]}">${ic(s[1])}</span>` : ''; };
const pgTile = (p, st) => {
  const m = pgMid(p)[0], on = p.id === S.sel ? ' sel' : '', c = st ? ' st' : '', t = pgT(p), ig = pgIgPill(p.ig), a = `${t.n}, ${pgQuando(p)}: ${pgTit(p)}${ig ? ', ' + ig[1].toLowerCase() : ''}`;
  return m ? `<button type="button" class="tl${on}${c}" data-a="post" data-v="${esc(p.id)}" aria-label="${esc(a)}">${pgMed(m)}${pgIcf(p)}${pgIgSelo(p)}<span class="dt">${esc(cap(pgDiaTxt(pgData(p))))}</span></button>`
    : `<button type="button" class="tl pz${on}${c}" data-a="post" data-v="${esc(p.id)}" aria-label="${esc(a + ', sem arte')}">${pgIgSelo(p)}${pgPill(['s-atencao', 'Sem arte'])}<small>${esc(cap(pgDiaTxt(pgData(p))))}</small><b>${esc(pgTit(p))}</b><span class="pp">${esc(p.pratoDestaque || t.n)}</span></button>`;
};

/* o perfil de verdade logo abaixo do planejado: mostra como a grade vai ficar */
const _pgReal = new Map(); // igId -> {t, l, erro}
let _pgIgLs = null, _pgIgErrT = 0; // as contas já carregadas; hora da última falha, pra não insistir a cada desenho
function pgIgReal(x) {
  if (!_pgIgLs) { if (Date.now() - _pgIgErrT > 6e4) pgIgContas().then(() => pjScheduleRender(), () => { _pgIgErrT = Date.now(); }); return ''; }
  const a = pgIgDoCli(_pgIgLs, x.nome); if (!a) return '';
  const c = _pgReal.get(a.igId);
  if (!c || (!c.busy && Date.now() - c.t > 6e5)) pgRealBusca(a.igId);
  const cab = `<div class="sep"><b>No Instagram agora</b><span>@${esc(a.igUsername)}, os últimos posts</span></div>`;
  if (!c?.l) return cab + `<p class="vz">${c?.erro ? esc(c.erro) : 'Carregando o perfil.'}</p>`;
  if (!c.l.length) return cab + '<p class="vz">Nenhum post no perfil ainda.</p>';
  const an = !c.vi; c.vi = 1; // entra em sequência só na primeira vez que a lista chega
  return cab + `<div class="grid3 pg-igg${an ? ' an' : ''}">${c.l.map((m, i) => {
    const u = m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url || m.thumbnail_url, d = m.timestamp ? pjDateStr(new Date(m.timestamp)) : '';
    const t = m.media_product_type === 'REELS' ? ['Reels', 'film-reel'] : m.media_type === 'CAROUSEL_ALBUM' ? ['Carrossel', 'images'] : ['Foto', ''];
    if (!/^https:\/\//.test(m.permalink || '')) return '';
    return `<a class="tl tlr" style="--i:${Math.min(i, 11)}" href="${esc(m.permalink)}" target="_blank" rel="noopener" aria-label="${esc(t[0] + (d ? ', ' + dataBR(d) : '') + ', abrir no Instagram')}">${/^https:\/\//.test(u || '') ? `<img src="${esc(u)}" loading="lazy" alt="">` : ''}${t[1] ? `<span class="icf">${ic(t[1])}</span>` : ''}${d ? `<span class="dt">${esc(cap(pgDiaTxt(d)))}</span>` : ''}</a>`; }).join('')}</div>`;
}
function pgRealBusca(igId) {
  const old = _pgReal.get(igId); _pgReal.set(igId, {...(old || {}), t: Date.now(), busy: 1});
  fetch(`https://graph.facebook.com/v25.0/${encodeURIComponent(igId)}/media?fields=media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp&limit=12&access_token=${encodeURIComponent(getApiKey('meta_token'))}`).then(r => r.json())
    .then(j => _pgReal.set(igId, j.error ? {t: Date.now(), l: old?.l, erro: 'Não deu pra ler o perfil: ' + j.error.message} : {t: Date.now(), l: j.data || [], vi: old?.vi}), () => _pgReal.set(igId, {t: Date.now(), l: old?.l, erro: 'Sem internet pra ler o perfil.'}))
    .then(() => { pjScheduleRender(); pgCelRef(); });
}
const pgDizRep = r => ({semanal: 'toda semana', quinzenal: 'quinzenal', mensal: 'todo mês'}[r]);

function pgPainel(p, x) {
  const t = pgT(p), o = PG_OBJ[p.objetivo], m = pgMid(p), d = pgData(p), n = d ? difDias(d) : null, id = esc(p.id), rep = pgDizRep(p.recorrente);
  const vs = m.filter(pgVideo), is = m.filter(u => !pgVideo(u));
  const midia = (is.length === 1 ? `<button type="button" class="pg-um" data-a="pgVer" data-v="${esc(is[0])}" aria-label="Ampliar a imagem">${pgMed(is[0])}</button>`
    : is.length ? `<div class="pgs">${is.map((u, i) => `<span><button type="button" data-a="pgVer" data-v="${esc(u)}" aria-label="Ampliar a imagem ${i + 1}">${pgMed(u)}<b>${i + 1}</b></button></span>`).join('')}</div>` : '')
    + vs.map(u => `<video class="pg-vid" src="${esc(u)}" controls playsinline preload="metadata"></video>`).join('') || '<p class="pg-sem">Sem arte anexada</p>';
  const bl = (r, v, cp, nota) => v ? `<div class="leg"><b>${r}${nota ? ` <i class="pg-h">${nota}</i>` : ''}${cp ? `<button type="button" class="u pg-cp" data-a="pgCopia" data-v="${cp}">Copiar</button>` : ''}</b>${esc(v)}</div>` : '';
  const lk = p.link ? (/^https?:\/\//i.test(p.link) ? `<div class="leg"><b>Referência</b><a class="pg-lnk" href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.link)}</a></div>` : bl('Referência', p.link)) : '';
  const sai = n === null ? 'Sem data' : n < 0 ? 'Dia já passou' : n === 0 ? 'Sai hoje' : n === 1 ? 'Sai amanhã' : 'Sai em ' + n + ' dias';
  return `<h3>${esc(pgTit(p))}</h3><p class="sb">${esc(x.nome)}, ${esc(t.n)}${rep ? ', ' + rep : ''}</p>${midia}
<div class="cel"><div><b>Dia</b><span>${d ? esc(cap(WD[(dia(d).getDay() + 6) % 7]) + ', ' + dataBR(d)) : 'Sem data'}</span></div><div><b>Hora</b><span>${p.horario ? esc(p.horario) : 'a definir'}</span></div><div class="full"><b>Objetivo</b><span>${o ? esc(p.objetivo + ', ' + o.f.toLowerCase()) : 'Não informado'}</span></div></div>
${pgIgBloco(p)}${pgResHtml(p)}${bl('Tema', p.pratoDestaque)}${bl('Roteiro', p.script, 'script')}${bl('Música', p.musica, '', p.musicaIg?.id ? 'do Instagram' : '')}${bl('Legenda', p.legenda, 'legenda')}${bl('Notas', p.notasInternas, '', 'só a equipe vê')}${lk}
${pgAcIg(p)}<button type="button" class="reserva" data-a="pgEdit" data-v="${id}">Editar postagem</button>
<div class="pg-acoes"><button type="button" class="bt sec pl1" data-a="plEdit" data-v="${id}">${ic('note-pencil')}Editar roteiro</button><button type="button" class="bt sec" data-a="pgDup" data-v="${id}">${ic('copy')}Duplicar</button><button type="button" class="bt sec" data-a="pgDel" data-v="${id}">${ic('trash')}Apagar</button></div>
<div class="tot${n !== null && n < 0 ? ' ruim' : ''}"><span>${sai}</span><span>${d ? esc(dataBR(d) + (p.horario ? ', ' + p.horario : '')) : ''}</span></div>`;
}

/* página do cliente, lado Postagens: a grade como vai ficar no perfil e, ao lado, o post escolhido. As ideias dele ficam no Planejamento */
function pgGrade(x) {
  const h = hojeStr(), ps = x.ps.filter(p => !pgIde(p)), fut = ps.filter(p => pgData(p) >= h), pas = ps.filter(p => pgData(p) < h);
  const alvo = ps.find(p => p.id === S.sel) || fut[0] || ps[ps.length - 1] || null; S.sel = alvo ? alvo.id : null;
  const sem = fut.filter(p => !pgMid(p).length).length, ult = pas[pas.length - 1], ni = x.ps.filter(p => pgIde(p) && pgData(p) >= h).length;
  const feedF = fut.filter(p => p.tipo !== 'STORY').reverse(), feedP = pas.filter(p => p.tipo !== 'STORY').reverse().slice(0, 60), sto = ps.filter(p => p.tipo === 'STORY').reverse().slice(0, 60);
  const faixa = feedF.length ? (feedF.length === 1 ? dataBR(pgData(feedF[0])) : 'de ' + dataBR(pgData(feedF[feedF.length - 1])) + ' a ' + dataBR(pgData(feedF[0]))) : '';
  const vazio = `<div class="tl vaga">${ic('calendar-plus')}<b>Nada marcado</b><span>Sem post daqui pra frente.</span><button type="button" class="u" data-a="novoPost" data-v="${esc(x.k)}">Nova postagem</button></div>`;
  const corpo = S.aba === 'story'
    ? `<div class="sep"><b>Stories</b><span>${sto.length ? nn(sto.length, 'story', 'stories') : ''}</span></div>` + (sto.length ? `<div class="sts">${sto.map(p => pgTile(p, 1)).join('')}</div>` : `<div class="grid3">${vazio}</div>`)
    : `<div class="sep"><b>Daqui pra frente</b><span>${esc(faixa)}</span></div><div class="grid3">${feedF.map(p => pgTile(p)).join('') || vazio}</div>` + pgIgReal(x)
      + (feedP.length ? `<div class="sep"><b>Já passaram</b></div><div class="grid3">${feedP.map(p => pgTile(p)).join('')}</div>` : '');
  const ab = (v, n) => `<button role="tab" aria-selected="${S.aba === v}" class="${S.aba === v ? 'on' : ''}" data-a="aba" data-v="${v}">${n}</button>`;
  return {txt: (fut.length ? nn(fut.length, 'postagem marcada', 'postagens marcadas') + ' daqui pra frente' + (sem ? ', ' + sem + ' sem arte' : '') : 'Nenhuma postagem marcada daqui pra frente') + (ult && pgData(ult) ? '. Último post: ' + dataBR(pgData(ult)) : ''),
    ex: ni ? ` <button type="button" class="u" data-a="pgv" data-v="plan">${nn(ni, 'ideia', 'ideias')} no Planejamento</button>` : '',
    html: `<div class="cli"><div class="clm"><div class="abas-w"><div class="abas" role="tablist">${ab('feed', 'Feed')}${ab('story', 'Stories')}</div></div>${corpo}</div>
<aside class="res${pgAnim === 'p' ? ' an-p' : ''}">${alvo ? pgPainel(alvo, x) : `<h3>Nada marcado</h3><p class="sb">${esc(x.nome)} ainda não tem postagem.</p><button type="button" class="reserva" data-a="novoPost" data-v="${esc(x.k)}">Nova postagem</button>`}</aside></div>`};
}

R.postagens = arg => {
  let k = arg || ''; try { k = decodeURIComponent(k); } catch (e) {}
  if (k !== pgK) { if (!pgK) pgGeral = [pgM, pgD]; [pgM, pgD] = k ? ['', ''] : pgGeral; pgK = k; sec('postagens').innerHTML = ''; } // limpa pra não herdar qual ideia estava aberta na outra tela
  sec('postagens').innerHTML = pgRaiz(); pgAnim = '';
};

A.cli = v => { S.aba = 'feed'; S.sel = null; go(pgH(v)); };
A.aba = v => { S.aba = v; pjScheduleRender(); };
A.post = id => {
  const p = posts.find(x => x.id === id); if (!p) return;
  const x = pgIdx().porN.get(norm(p.restaurante)); if (!x) return A.pgEdit(id);
  S.sel = id; S.aba = pgIde(p) ? 'plan' : p.tipo === 'STORY' ? 'story' : 'feed'; if (pgIde(p) && pgK === x.k) { pgM = ''; document.querySelectorAll('.idd').forEach(e => { e.open = e.dataset.v === id; }); } // a ideia abre no dia dela, e só ela
  if (document.body.dataset.v === 'postagens' && location.hash === pgH(x.k)) { pgAnim = 'p'; pjScheduleRender(); } else go(pgH(x.k));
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
A.pgv = v => { const de = pgLado(); if (v === de || !PG_V.some(o => o[0] === v)) return; pgVAnt = PG_V.findIndex(o => o[0] === de); if (pgK) S.aba = v === 'plan' ? 'plan' : 'feed'; else pgV = v; pgAnim = 't'; pjScheduleRender(); };
const pgIrMes = (alvo, d) => { pgAnim = alvo < pgM ? 'l' : alvo > pgM ? 'r' : ''; pgM = alvo; const h = hojeStr(); pgD = d || (h.slice(0, 7) === alvo ? h : alvo + '-01'); pjScheduleRender(); };
A.pgMes = v => { const h = hojeStr(); if (v === 'hoje') return pgIrMes(h.slice(0, 7), h); const [a, m] = pgM.split('-').map(Number); pgIrMes(pjDateStr(new Date(a, m - 1 + Number(v), 1)).slice(0, 7)); };
A.pgDia = ds => { if (ds.slice(0, 7) !== pgM) return pgIrMes(ds.slice(0, 7), ds); pgD = ds; pgAnim = 'd'; pjScheduleRender();
  if (matchMedia('(max-width:980px)').matches) setTimeout(() => { const e = $('.pld'); if (e && e.getBoundingClientRect().top > innerHeight - 140) e.scrollIntoView({behavior: 'smooth', block: 'start'}); }, 80); };
let pgCq = ''; /* texto da busca de cliente, guardado pra não sumir se a tela redesenhar no meio da digitação */
A.pgCliF = k => { pgC = k || ''; pgCq = ''; pjScheduleRender(); };
IN.pgCliQ = v => { pgCq = v; }; // escolher é na lista com a logo (pgCli*)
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
  pgAviso(pgIde(p) ? 'Ideia apagada' : 'Post excluído', 5000);
};
A.pgDesfaz = () => {
  const d = pgDz; if (!d) return; pgSolta();
  const t = $('#toast'); t.hidden = true; t.className = 'toast';
  if (!posts.some(x => x.id === d.p.id)) posts = posts.concat(d.p);
  S.sel = d.p.id; pjScheduleRender();
  pjC('posts').doc(d.p.id).set(d.p).then(() => toast(pgIde(d.p) ? 'Ideia restaurada!' : 'Post restaurado!'), () => toast('Não deu pra restaurar. Crie ' + (pgIde(d.p) ? 'a ideia' : 'o post') + ' de novo.', 5000, 'error'));
};

/* Instagram: o robô fg-ig do servidor publica sozinho o post com ig.estado 'agendado' quando passa de ig.quando,
   com a chave da agência (app_config/secrets, a mesma do Métricas), mesmo com todo computador desligado.
   Story com link não sai pela API (a Meta não aceita o adesivo): na hora vira aviso no celular de quem marcou. */
const PG_IG_FIM = {publicando: 1, publicado: 1, avisado: 1}; // saiu ou está saindo: o formulário não mexe mais
const pgIgVivo = ig => ig?.estado === 'publicando' || (ig?.estado === 'agendado' && !!ig.tentando); // saindo agora: o sinal pulsa
const PG_IG_PILL = {agendado: ['s-ok', 'Sai sozinho'], publicando: ['s-ok', 'Saindo agora'], publicado: ['s-ok', 'Saiu no Instagram'], avisado: ['s-ok', 'Aviso enviado'], falhou: ['s-risco', 'Não saiu no Instagram']};
const PG_ATR_EST = new Set(['agendado', 'publicando', 'avisado']); // esperando sair: passou 5 minutos do horário, está atrasado
const pgAtras = ig => !!ig && PG_ATR_EST.has(ig.estado) && Date.now() - Number(ig.quando) >= 5 * 60e3;
const pgIgPill = ig => !ig || !PG_IG_PILL[ig.estado] ? null : pgAtras(ig) ? ['s-risco', 'Atrasado'] : ig.estado === 'publicado' && ig.peloCelular ? ['s-ok', 'Saiu pelo celular']
  : ig.estado === 'agendado' && (ig.linkStory || ig.aviso) ? ['s-ok', 'Aviso no celular'] : ig.estado === 'agendado' && ig.tentando ? ['s-atencao', 'Tentando de novo'] : PG_IG_PILL[ig.estado];
/* por que está atrasado: o mesmo motivo do aviso no grupo */
const pgIgAtraso = ig => ig.estado === 'avisado' ? `era pra postar pelo celular ${pgIgHora(ig.quando)} e ainda não apareceu no perfil${ig.conta ? ' ' + ig.conta : ''}. Se já postou, toque em Já postei.`
  : ig.estado === 'publicando' ? 'ainda está subindo pro Instagram. Vídeo às vezes demora alguns minutos.'
  : ig.tentando ? `o Instagram não está aceitando agora. O robô tenta a cada minuto até as ${new Date(+ig.tentando.desde + 3600e3).toTimeString().slice(0, 5)}.`
  : posts.some(p => p.ig?.estado === 'publicando') ? 'está na fila, atrás de outro post que está subindo pro Instagram.'
  : `era pra sair ${pgIgHora(ig.quando)} e não saiu. O robô do Instagram pode estar parado. Se tiver pressa, poste pelo celular.`;
const pgIgMs = (d, h) => new Date(`${d}T${h || '00:00'}:00`).getTime();
const pgIgHora = ms => { const d = new Date(ms); return pgDiaTxt(pjDateStr(d)) + ' às ' + d.toTimeString().slice(0, 5); };
const pgIgTxt = ig => pgAtras(ig) ? 'Atrasado: ' + pgIgAtraso(ig) : ({
  agendado: ig.linkStory || ig.aviso ? `Aviso no celular de ${primeiro(ig.por)} ${pgIgHora(ig.quando)}, com a arte e ${ig.linkStory ? 'o link' : 'a legenda'}, pra postar em ${ig.conta}`
    : ig.tentando ? `Tentando de novo em ${ig.conta}: o Instagram não aceitou no horário. O robô tenta a cada minuto até as ${new Date(+ig.tentando.desde + 3600e3).toTimeString().slice(0, 5)}.` : `Sai sozinho ${pgIgHora(ig.quando)} em ${ig.conta}`,
  publicando: `Saindo agora em ${ig.conta}`,
  publicado: `Saiu ${ig.publicadoEm ? pgIgHora(tsMs(ig.publicadoEm)) + ' ' : ''}em ${ig.conta}${ig.peloCelular ? (ig.manual ? ', pelo celular (marcado aqui)' : ', pelo celular') : ''}${ig.comoReels ? ', como Reels com a música' : ''}`,
  avisado: `Aviso enviado. Poste pelo aplicativo do Instagram${ig.linkStory ? ' com o adesivo de link' : ''}. Assim que aparecer no perfil, fica marcado como saiu.`,
  falhou: 'Não saiu: ' + (ig.erro || 'o Instagram recusou.')
})[ig.estado] || '';
/* o que acontece no horário, conforme o formato, o link, a música e a escolha de Como sai */
const pgIgNota = (tp, lk, mus, av) => tp === 'STORY' && lk ? 'Story com link só sai pelo aplicativo do Instagram. No horário chega um aviso no celular de quem marcou, com a arte e o link.'
  : tp === 'STORY' && mus ? 'Story com música só sai pelo aplicativo do Instagram. No horário chega um aviso no celular de quem marcou, com a arte e o nome da música.'
  : av ? 'No horário chega um aviso no celular de quem marcou, com a arte e a legenda prontas pra postar pelo aplicativo. Serve pra foto com música, adesivo, enquete e marcação.'
  : mus && tp === 'REELS' ? 'Sai sozinho com a música escolhida, até 1 minuto depois do horário marcado.'
  : mus ? `Com música, ${tp === 'CARROSSEL' ? 'o carrossel sai como Reels: cada arte fica 3 segundos na tela' : 'a foto sai como Reels: a arte fica 10 segundos na tela'}, com a música, e aparece no feed também. Pra sair como foto, escolha Aviso no celular.`
  : 'Sai até 1 minuto depois do horário marcado.';

/* contas que a chave da agência enxerga; só posta onde a página deixa a agência criar conteúdo */
let _pgIgL = null;
const pgIgContas = () => _pgIgL ||= (async () => {
  const tk = getApiKey('meta_token');
  if (!tk) throw new Error('falta a chave da Meta no Ajustes');
  const d = await (await fetch(`https://graph.facebook.com/v25.0/me/accounts?fields=name,tasks,instagram_business_account{id,username}&limit=100&access_token=${encodeURIComponent(tk)}`)).json();
  if (d.error) throw new Error(d.error.message);
  return (d.data || []).filter(p => p.instagram_business_account).map(p => ({igId: p.instagram_business_account.id, igUsername: p.instagram_business_account.username || p.name, pageName: p.name,
    pode: (p.tasks || []).some(t => t === 'CREATE_CONTENT' || t === 'MANAGE')})).sort((a, b) => a.igUsername.localeCompare(b.igUsername));
})().then(l => (_pgIgLs = l), e => { _pgIgL = null; throw e; });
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
  const md = (k, t) => `<label class="pg-seg"><input type="radio" name="igModo" value="${k}" data-ch="pgIgModo"${(f.igModo || '') === k ? ' checked' : ''}><span>${t}</span></label>`;
  return `<div class="pg-ig"><label class="pg-igsw"><span><b>Publicar sozinho no Instagram</b></span><input type="checkbox" class="sw" name="igOn" data-ch="pgIgOn" aria-describedby="pg-qfr"${f.igOn ? ' checked' : ''}></label><p class="pg-qfr" id="pg-qfr" aria-live="polite"></p>
<div class="pg-igc" id="pg-igc"${f.igOn ? '' : ' hidden'}><label>Conta do Instagram<select name="igConta" id="pg-igconta" data-ch="pgIgConta"><option value="">Carregando as contas</option></select></label><p class="pg-h" id="pg-igse" hidden></p>
<label id="pg-iglk"${tp === 'STORY' ? '' : ' hidden'}><span>Link do story <em class="pg-h">opcional</em></span><input name="igLink" type="url" inputmode="url" value="${esc(f.igLink || '')}" placeholder="https://" data-in="pgIgLink"></label>
<div class="pg-modo"><span class="pg-lb">Como sai</span><div class="pg-segs" role="radiogroup" aria-label="Como sai no Instagram">${md('', 'Sozinho')}${md('aviso', 'Aviso no celular')}</div></div>
<p class="pg-h" id="pg-ign"></p>
<details class="pg-mais"${f.igColab || f.igAlt || f.igTeste || f.igFeed === false ? ' open' : ''}><summary>Mais opções do Instagram</summary><div class="pg-maisc">
<label id="pg-igcol"${tp === 'STORY' ? ' hidden' : ''}><span>Colaboradores <em class="pg-h">até 3 perfis; cada um aceita o convite pelo Instagram</em></span><input name="igColab" value="${esc(f.igColab || '')}" placeholder="@perfil, @outroperfil" autocapitalize="off" autocomplete="off" spellcheck="false"></label>
<label id="pg-igalt"${tp === 'FOTO' ? '' : ' hidden'}><span>Descrição da imagem <em class="pg-h">o Instagram lê pra quem não enxerga</em></span><textarea name="igAlt" rows="2" maxlength="1000" placeholder="Ex: pizza de calabresa recém-saída do forno">${esc(f.igAlt || '')}</textarea></label>
<div id="pg-igreels" class="pg-maisc"${tp === 'REELS' ? '' : ' hidden'}><label class="pg-igsw"><span><b>Mostrar também no feed</b><em class="pg-h">Desligado, o Reels fica só na aba de Reels do perfil</em></span><input type="checkbox" class="sw" name="igFeed"${f.igFeed === false ? '' : ' checked'}></label>
<label>Reels de teste<select name="igTeste">${opts([['', 'Não, sai pra todo mundo'], ['MANUAL', 'Primeiro só pra quem não segue'], ['SS_PERFORMANCE', 'Só pra quem não segue e, se for bem, pros seguidores']], f.igTeste || '')}</select></label></div>
</div></details></div></div>`;
}
/* capa do Reels, no formulário quando o formato é Reels: um momento do vídeo (o robô manda thumb_offset) ou uma imagem enviada (cover_url, que vale mais) */
const pgCapaV = f => f.imgs.find(u => typeof u === 'string' && pgVideo(u)) || '';
const pgCapaSeg = ms => { const s = Math.floor((ms || 0) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const pgCapaPinta = r => r.style.setProperty('--v', (+r.max ? r.value / r.max * 100 : 0) + '%');
const pgCapaTxt = f => f.igCapa ? 'A capa é a imagem enviada. Na aba Reels do perfil ela aparece inteira.' : f.igCapaMs > 0 ? `A capa é o momento ${pgCapaSeg(f.igCapaMs)} do vídeo.` : 'Sem capa escolhida, o Instagram usa o começo do vídeo.';
function pgCapaHtml(f) {
  const v = pgCapaV(f), t = (f.igCapaMs || 0) / 1000;
  const img = `<label class="bt sec pg-mini pg-cpi">${ic('image')}${f.igCapa ? 'Trocar a imagem' : 'Usar uma imagem'}<input type="file" accept="image/*" data-ch="pgCapa"></label>`;
  if (f.igCapa) return `<span class="pg-cpm"><img src="${esc(f.igCapa)}" alt=""></span><div class="pg-cpc"><p class="pg-cpt"><b>Imagem enviada</b><small>Na aba Reels do perfil ela aparece inteira</small></p><div class="pg-cpb">${img}<button type="button" class="u" data-a="pgCapaTira">${v ? 'Usar um momento do vídeo' : 'Tirar a imagem'}</button></div></div>`;
  if (!v) return `<span class="pg-cpm">${ic('film-reel')}</span><div class="pg-cpc"><p class="pg-cpt"><small>Envie o vídeo pra escolher um momento dele, ou use uma imagem</small></p><div class="pg-cpb">${img}</div></div>`;
  return `<span class="pg-cpm"><video src="${esc(v)}#t=${t || 0.1}" muted playsinline preload="metadata"></video></span><div class="pg-cpc"><label class="pg-vol pg-cpr"><span>Momento do vídeo</span><input type="range" id="pg-cpr" min="0" max="${Math.max(t, 1)}" step="0.1" value="${t}" data-in="pgCapaT" aria-valuetext="${pgCapaSeg(f.igCapaMs)}" disabled><em id="pg-cpe">${pgCapaSeg(f.igCapaMs)}</em></label><div class="pg-cpb">${img}</div></div>`;
}
/* redesenha o bloco; a duração do vídeo vira o fim da régua. Vídeo trocado volta pro começo */
function pgCapaRef(f) {
  const w = $('#pg-capaf'), b = $('#pg-cpf'); if (!b || pgF !== f) return;
  const v = pgCapaV(f); if (b.dataset.v && b.dataset.v !== v) f.igCapaMs = 0;
  w.hidden = (PG_T[f.tipo] ? f.tipo : 'REELS') !== 'REELS'; b.dataset.v = v; b.innerHTML = pgCapaHtml(f);
  const mv = b.querySelector('video'), r = $('#pg-cpr'); if (!mv || !r) return;
  mv.addEventListener('loadedmetadata', () => { if (!isFinite(mv.duration) || !(mv.duration > 0) || !r.isConnected) return; r.max = Math.max(0.1, mv.duration - 0.05).toFixed(2); r.disabled = false; pgCapaPinta(r); }, {once: true});
}
/* acerta a nota de Como sai e mostra só as opções que valem pro formato: story com link ou com música só sai por aviso */
function pgIgModoRef() {
  if (!pgF) return;
  const tp = PG_T[pgF.tipo] ? pgF.tipo : 'REELS', lk = ($('#gav input[name="igLink"]')?.value || '').trim(), mus = !!pgF.mus, forca = tp === 'STORY' && !!(lk || mus);
  document.querySelectorAll('#gav input[name="igModo"]').forEach(i => { i.disabled = forca && i.value === ''; i.checked = forca ? i.value === 'aviso' : i.value === (pgF.igModo || ''); });
  const n = $('#pg-ign'); if (n) n.textContent = pgIgNota(tp, lk, mus, forca || pgF.igModo === 'aviso');
  [['#pg-iglk', tp === 'STORY'], ['#pg-igcol', tp !== 'STORY'], ['#pg-igalt', tp === 'FOTO'], ['#pg-igreels', tp === 'REELS']].forEach(([s, on]) => { const e = $(s); if (e) e.hidden = !on; });
  pgResumo(tp);
}
const pgIgTipo = () => pgIgModoRef();
CH.pgIgOn = (v, el) => { if (!pgF) return; pgF.igOn = el.checked; $('#pg-igc').hidden = !el.checked; if (el.checked && !pgF.igL) pgIgEnche(pgF); pgIgModoRef(); };
CH.pgIgConta = v => { if (!pgF) return; pgF.igConta = v; pgF.igManual = true; pgIgSem(null); pgHrsRef(); pgCelRef(); };
CH.pgIgModo = v => { if (pgF) pgF.igModo = v; pgIgModoRef(); };
IN.pgIgLink = () => pgIgModoRef();
async function pgCapaSobe(f, file) {
  if (!f || !file) return;
  if (!/^image\//.test(file.type)) return toast('A capa precisa ser uma imagem.');
  const b = $('#pg-cpf'); if (b && pgF === f) b.innerHTML = '<p class="pg-cpt"><small>Subindo a imagem da capa…</small></p>';
  try { f.igCapa = await pjUploadToStorage((await pgJpg(file)).file, 'task_attachments/posts/' + pgSlug($('#gav input[name="c"]')?.value || '')); if (pgF === f) pgPv = 'capa'; }
  catch (e) { if (pgAberto(f)) toast('A capa não subiu: ' + (e && e.message || e)); }
  pgCapaRef(f); if (pgF === f) pgCelRef();
}
CH.pgCapa = (v, el) => { const file = el.files[0]; el.value = ''; pgCapaSobe(pgF, file); };
A.pgCapaTira = () => { if (pgF) { pgF.igCapa = ''; pgCapaRef(pgF); pgCelRef(); } };
/* arrastar a régua mostra o momento no quadrinho e no celular, que vai pra aba Capa */
IN.pgCapaT = (v, el) => {
  if (!pgF) return; const t = +v || 0; pgF.igCapaMs = Math.round(t * 1000); pgCapaPinta(el);
  const e = $('#pg-cpe'); if (e) e.textContent = pgCapaSeg(pgF.igCapaMs); el.setAttribute('aria-valuetext', pgCapaSeg(pgF.igCapaMs));
  const mv = $('#pg-cpf video'); if (mv) mv.currentTime = t;
  if (pgPv !== 'capa') { pgPv = 'capa'; pgCelRef(); return; }
  const tv = $('#pg-tel .tel-md > video'); if (tv) tv.currentTime = t;
  const s = $('#pg-sai'); if (s) s.textContent = pgCapaTxt(pgF);
};

/* o que o Instagram recusaria: confere antes de marcar, pra não descobrir só na hora */
const pgIgEspera = (fn, ms = 8000) => new Promise(r => { fn(r); setTimeout(() => r(0), ms); });
const pgIgProp = u => pgIgEspera(r => { const i = new Image(); i.onload = () => r(i.naturalWidth / i.naturalHeight); i.onerror = () => r(0); i.src = u; });
const pgIgDur = u => pgIgEspera(r => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => r(v.duration || 0); v.onerror = () => r(0); v.src = u; });
async function pgIgConfere(f, tipo, s, ms, av) {
  const a = (f.igL || []).find(y => y.igId === s('igConta'));
  if (!a) return f.igL ? 'Escolha a conta do Instagram.' : 'As contas do Instagram ainda não carregaram. Espere um pouco e salve de novo.';
  if (!a.pode) return `A @${a.igUsername} ainda não deixa a agência postar.`;
  if (!s('h')) return 'Escolha o horário pra publicar no Instagram.';
  if (pgIgMs(s('d'), s('h')) < Date.now() - 5 * 60e3) return 'Esse dia e horário já passaram. Pra sair agora, coloque o dia de hoje e o horário de agora.';
  return av ? '' : pgIgMidOk(tipo, ms, s('lg'), !!f.mus);
}
/* a arte e a legenda do jeito que o Instagram aceita; sem arte dá pra marcar (2 horas antes chega o lembrete) */
async function pgIgMidOk(tipo, ms, lg, mus) {
  const [h, m] = pgTags(lg);
  if (h > 30) return 'O Instagram aceita até 30 hashtags na legenda.';
  if (m > 20) return 'O Instagram aceita até 20 marcações na legenda.';
  if (!ms.length) return '';
  if (ms.some(u => /^http:/i.test(u))) return 'O Instagram só aceita arte com link https. Troque o link ou envie o arquivo.';
  if (tipo === 'REELS') {
    const v = ms.find(pgVideo); if (!v) return 'Reels precisa de um vídeo.';
    const t = await pgIgDur(v); if (t && t < 3) return 'O Reels precisa ter pelo menos 3 segundos.'; if (t > 900.5) return 'O Reels vai até 15 minutos.';
  }
  if (tipo === 'CARROSSEL' && (ms.length < 2 || ms.length > 20)) return 'Carrossel precisa de 2 a 20 artes.';
  if (mus && (tipo === 'FOTO' || tipo === 'CARROSSEL') && ms.every(pgVideo)) return 'Com música, o post vira Reels e precisa de pelo menos uma imagem.';
  if (mus && tipo === 'CARROSSEL' && ms.some(pgVideo)) return 'Com música, o carrossel vira Reels só com as imagens. Tire os vídeos ou escolha Aviso no celular.';
  if (!mus && (tipo === 'FOTO' || tipo === 'CARROSSEL')) for (const [i, u] of ms.entries()) {
    const r = pgVideo(u) ? 0 : await pgIgProp(u);
    if (r && (r < .74 || r > 1.92)) return `A arte ${i + 1} está ${r < 1 ? 'alta' : 'larga'} demais pro feed. O Instagram aceita de 3:4 (1080 x 1440) a 1.91:1 (1080 x 566).`;
  }
  if (tipo === 'STORY') for (const u of ms.filter(pgVideo)) { const t = await pgIgDur(u); if (t > 60.5) return `Story em vídeo vai até 60 segundos. Esse tem ${Math.round(t)}.`; }
  return '';
}

/* o Instagram só aceita JPG de até 8 MB e até 1440 de largura: a arte já sobe assim.
   No feed (foto e carrossel), o agendado aceita de 3:4 a 1.91:1 (carrossel 3:4 publicado no @fogoelucro em 16/12 saiu inteiro).
   Fora disso por pouco (até 10% da arte): corta as pontas e sai sem borda.
   Fora por muito (story 9:16 no feed): encaixa inteira em 1440 x 1920 ou 1440 x 754 sobre ela mesma desfocada.
   Quando mexe, o nome do arquivo ganha .fg-corte ou .fg-borda: a marca fica na arte pra quem abrir o post depois (pgMexe) */
async function pgJpg(file, feed) {
  if (!/^image\//.test(file.type) || /svg/.test(file.type)) return {file};
  try {
    const b = await createImageBitmap(file, {imageOrientation: 'from-image'}), r = b.width / b.height, fora = !!feed && (r < .75 || r > 1.91), k = Math.min(1, 1440 / b.width);
    if (!fora && file.type === 'image/jpeg' && k === 1 && file.size <= 8e6) { b.close(); return {file}; }
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const alvo = r < .75 ? .75 : 1.91, corta = fora && Math.min(r, alvo) / Math.max(r, alvo) >= .9;
    if (corta) { c.width = Math.min(1440, Math.round(r < .75 ? b.width : b.height * alvo)); c.height = Math.round(c.width / alvo); }
    else if (fora) { c.width = 1440; c.height = r < .75 ? 1920 : 754; } else { c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); }
    x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    if (corta) { const s = Math.max(c.width / b.width, c.height / b.height); x.drawImage(b, (c.width - b.width * s) / 2, (c.height - b.height * s) / 2, b.width * s, b.height * s); }
    else if (fora) {
      const t = document.createElement('canvas'), tx = t.getContext('2d'); t.width = 18; t.height = Math.round(18 * c.height / c.width);
      const cb = Math.max(t.width / b.width, t.height / b.height); tx.fillStyle = '#fff'; tx.fillRect(0, 0, t.width, t.height);
      tx.drawImage(b, (t.width - b.width * cb) / 2, (t.height - b.height * cb) / 2, b.width * cb, b.height * cb);
      x.drawImage(t, 0, 0, c.width, c.height); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, 0, c.width, c.height);
      const ct = Math.min(c.width / b.width, c.height / b.height); x.drawImage(b, (c.width - b.width * ct) / 2, (c.height - b.height * ct) / 2, b.width * ct, b.height * ct);
    } else x.drawImage(b, 0, 0, c.width, c.height);
    b.close();
    const jpg = q => new Promise(res => c.toBlob(res, 'image/jpeg', q)); // o máximo que cabe nos 8 MB do Instagram
    let j = await jpg(.95); if (j && j.size > 8e6) j = await jpg(.85);
    return j ? {file: new File([j], file.name.replace(/\.[^.]*$/, '') + (corta ? '.fg-corte' : fora ? '.fg-borda' : '') + '.jpg', {type: 'image/jpeg'})} : {file};
  } catch (_) { return {file}; }
}
const PG_MEXE = {corte: 'Cortada nas pontas', borda: 'Encaixada com fundo desfocado'};
const pgMexe = u => (/\.fg-(corte|borda)\.jpg(\?|$)/.exec(u) || [])[1] || '';
/* proporção do post no feed: a da primeira arte (o Instagram corta as outras do carrossel nela), dentro de 3:4 a 1.91:1; enquanto carrega, 3:4 */
const _pgAr = new Map();
const pgFeedAr = u => { if (!u || pgVideo(u)) return .75; if (!_pgAr.has(u)) { _pgAr.set(u, 0); pgIgProp(u).then(r => { _pgAr.set(u, r); if (r && pgF) pgCelRef(); }); }
  const r = _pgAr.get(u); return r ? +Math.min(1.91, Math.max(.75, r)).toFixed(4) : .75; };

/* no painel do post */
const pgIgBloco = p => { const ig = p.ig, id = esc(p.id); if (!ig || !PG_IG_PILL[ig.estado]) return '';
  return `<div class="leg pg-igp${pgAtras(ig) ? ' atr' : ''}"><b>Instagram${pgIgVivo(ig) && !pgAtras(ig) ? `<i class="dot ${ig.tentando ? 's-atencao' : 's-ok'} vivo"></i>` : ''}</b>${esc(pgIgTxt(ig))}<span class="pg-iga">${/^https:\/\//.test(ig.permalink || '') ? `<a class="pg-lnk" href="${esc(ig.permalink)}" target="_blank" rel="noopener">Ver no Instagram</a>` : ''}${ig.linkStory ? `<button type="button" class="u" data-a="pgIgCopia" data-v="${id}">Copiar link do story</button>` : ''}${ig.estado === 'falhou' ? `<button type="button" class="u" data-a="pgIgDeNovo" data-v="${id}">Tentar de novo</button>` : ''}${ig.estado === 'avisado' ? `<button type="button" class="u" data-a="pgIgPostei" data-v="${id}">Já postei</button>` : ''}</span></div>`; };
/* post pelo celular que o robô não achou no perfil: quem postou marca. Só se ainda está esperando (o robô pode ter achado antes) */
A.pgIgPostei = id => { const r = pjC('posts').doc(id), FV = firebase.firestore.FieldValue;
  _db.runTransaction(async t => { const ig = (await t.get(r)).data()?.ig || {}; if (ig.estado !== 'avisado') throw new Error('fim');
    t.update(r, {'ig.estado': 'publicado', 'ig.peloCelular': true, 'ig.manual': true, 'ig.publicadoEm': FV.serverTimestamp()}); })
    .then(() => toast('Marcado como postado.'), e => e?.message === 'fim' ? toast('Esse post já estava marcado como saiu.') : toast('Não deu pra marcar. Confira a internet e tente outra vez.', 5000, 'error'));
};
/* o atraso conta pelo relógio: no minuto em que um post passa dos 5 minutos sem sair, redesenha sem esperar o banco mudar */
setInterval(() => { if (document.body.dataset.v !== 'postagens' || document.hidden) return; const t = Date.now() - 5 * 60e3;
  if (posts.some(p => PG_ATR_EST.has(p.ig?.estado) && t - Number(p.ig.quando) >= 0 && t - Number(p.ig.quando) < 60e3)) pjScheduleRender(); }, 60e3);
A.pgIgCopia = id => pgCopiar(posts.find(x => x.id === id)?.ig?.linkStory, 'Link copiado', 'O story está sem link');
/* marca pra sair agora lendo o post na hora: se o robô já pegou (saindo ou saiu), não volta pra fila.
   O que já saiu de um story pela metade (ig.midias) fica: o robô continua dali */
const pgIgJa = (id, extra = {}) => { const r = pjC('posts').doc(id), FV = firebase.firestore.FieldValue;
  return _db.runTransaction(async t => { const ig = (await t.get(r)).data()?.ig || {}; if (PG_IG_FIM[ig.estado]) throw new Error('fim');
    t.update(r, {'ig.estado': 'agendado', 'ig.quando': Date.now(), 'ig.erro': FV.delete(), 'ig.falhouEm': FV.delete(), 'ig.tentando': FV.delete(), ...extra}); }); };
const pgIgJaErro = e => toast(e?.message === 'fim' ? 'Esse post já saiu ou está saindo agora.' : 'Não deu pra marcar. Confira a internet e tente outra vez.', 5000, 'error');
const pgIgIncerto = ig => /confira no perfil/i.test(ig?.erro || ''); // o robô não sabe se saiu: tentar de novo pode postar duas vezes
A.pgIgDeNovo = async (id, el) => {
  const ig = posts.find(x => x.id === id)?.ig;
  if (pgIgIncerto(ig) && !await pjConfirmDanger({icone: 'instagram-logo', title: 'Conferiu o perfil?', message: `O robô não teve certeza se o post saiu${ig.conta ? ' em ' + ig.conta : ''}. Se ele já estiver no perfil, tentar de novo publica duas vezes.`, cancelLabel: 'Vou conferir', confirmLabel: 'Não saiu, tentar de novo'})) return;
  const ln = el?.closest?.('.pgk'); if (ln && !calmo()) ln.animate([{opacity: 1}, {opacity: 0, transform: 'translateX(28px)'}], {duration: 240, easing: 'ease-in', fill: 'forwards'});
  pgIgJa(id).then(() => { _pgMeus.add(id); toast('Vai sair em até 1 minuto.'); }, e => { pjScheduleRender(); pgIgJaErro(e); });
};

/* números do post que já saiu (feed e Reels; story some em 24 horas), guardados por 10 minutos */
const PG_RES = [['reach', 'contas alcançadas'], ['views', 'visualizações'], ['likes', 'curtidas'], ['comments', 'comentários'], ['saved', 'salvos'], ['shares', 'compartilhamentos']];
const _pgRes = new Map();
function pgResHtml(p) {
  const mid = p.ig?.estado === 'publicado' && p.tipo !== 'STORY' && p.ig.midias?.[0]; if (!mid) return '';
  const c = _pgRes.get(mid); if (!c || (!c.busy && Date.now() - c.t > 6e5)) pgResBusca(mid);
  return `<div class="leg"><b>Resultado no Instagram</b>${c?.v ? `<div class="pg-res">${PG_RES.filter(([k]) => typeof c.v[k] === 'number').map(([k, n]) => `<span><b class="pg-rn" data-ck="${esc(mid + k)}">${c.v[k].toLocaleString('pt-BR')}</b>${n}</span>`).join('')}</div>` : esc(c?.erro || 'Carregando os números.')}</div>`;
}
function pgResBusca(mid) {
  const o = _pgRes.get(mid); _pgRes.set(mid, {...(o || {}), t: Date.now(), busy: 1});
  fetch(`https://graph.facebook.com/v25.0/${encodeURIComponent(mid)}/insights?metric=${PG_RES.map(r => r[0]).join(',')}&access_token=${encodeURIComponent(getApiKey('meta_token'))}`).then(r => r.json())
    .then(j => { if (j.error) throw new Error(j.error.message); const v = {}; (j.data || []).forEach(d => { v[d.name] = d.values?.[0]?.value ?? d.total_value?.value; }); _pgRes.set(mid, {t: Date.now(), v}); })
    .catch(e => _pgRes.set(mid, {t: Date.now(), v: o?.v, erro: 'Não deu pra ler os números: ' + e.message}))
    .then(() => pjScheduleRender());
}
/* Publicar agora abre a janela de confirmar com a arte e a conta; Postar pelo celular copia a legenda e manda a arte pro aplicativo */
let _pgCelPrep = null;
const pgAcIg = p => {
  const ig = p.ig || {}, ms = pgMid(p).length, id = esc(p.id), av = ig.aviso || ig.linkStory || (p.tipo === 'STORY' && p.musicaIg?.id);
  const ag = ms && !PG_IG_FIM[ig.estado] && !av && (pgData(p) >= hojeStr() || ig.estado === 'falhou') ? `<button type="button" class="bt sec" data-a="pgAgora" data-v="${id}">${ic('paper-plane-tilt')}Publicar agora</button>` : '';
  const ce = ms ? `<button type="button" class="bt sec" data-a="pgCel" data-v="${id}">${ic('device-mobile')}${_pgCelPrep?.id === p.id ? 'Mandar pro Instagram' : 'Postar pelo celular'}</button>` : '';
  return ag || ce ? `<div class="pg-ac2">${ag}${ce}</div>` : '';
};
A.pgAgora = async id => {
  const p = posts.find(x => x.id === id); if (!p) return;
  const er = await pgIgMidOk(p.tipo, pgMid(p), String(p.legenda || ''), !!p.musicaIg?.id); if (er) return toast(er, 6000);
  let l; try { l = await pgIgContas(); } catch (e) { return toast('Não deu pra ler as contas do Instagram: ' + e.message, 5000, 'error'); }
  const a = (p.ig?.contaId && l.find(x => x.igId === p.ig.contaId)) || pgIgDoCli(l, p.restaurante);
  if (!a) return toast('Esse cliente não tem conta do Instagram ligada à agência.');
  if (!a.pode) return toast(`A @${a.igUsername} ainda não deixa a agência postar.`);
  const im = pgMid(p).find(u => !pgVideo(u)), n = pgMid(p).length;
  if (!await pjConfirmDanger({img: im, icone: 'paper-plane-tilt', title: `Publicar agora em @${a.igUsername}?`, message: `${pgT(p).n}${n > 1 ? ' com ' + n + ' artes' : ''} de ${p.restaurante || 'cliente'}. Sai em até 1 minuto e, depois de publicado, só dá pra apagar pelo Instagram.`, confirmLabel: 'Publicar agora'})) return;
  const FV = firebase.firestore.FieldValue;
  pgIgJa(id, {'ig.contaId': a.igId, 'ig.conta': '@' + a.igUsername, 'ig.por': p.ig?.por || meuUid() || null, 'ig.aviso': FV.delete(), 'ig.avisoArte': FV.delete()})
    .then(() => { _pgMeus.add(id); pgOk('Na fila do Instagram', `Sai em até 1 minuto em @${a.igUsername}. Quando sair, o aviso aparece aqui.`); }, pgIgJaErro);
};
A.pgCel = async id => {
  const p = posts.find(x => x.id === id); if (!p) return;
  const ms = pgMid(p), lg = String(p.legenda || '').trim();
  if (_pgCelPrep?.id === id) { /* segundo toque: o compartilhar precisa nascer do toque, por isso a arte já vem baixada */
    const fs = _pgCelPrep.files; _pgCelPrep = null; pjScheduleRender();
    return navigator.share({files: fs}).catch(e => { if (e.name !== 'AbortError') toast('Não deu pra mandar. Salve a arte e poste pelo aplicativo.'); });
  }
  if (lg && navigator.clipboard) navigator.clipboard.writeText(lg).catch(() => {});
  if (!navigator.canShare) { window.open(ms[0], '_blank', 'noopener'); return toast((lg ? 'Legenda copiada. ' : '') + (ms.length > 1 ? 'A primeira arte abriu em outra aba.' : 'A arte abriu em outra aba.'), 4000); }
  toast('Preparando a arte');
  try {
    const fs = await Promise.all(ms.map(async (u, i) => { const b = await (await fetch(u)).blob(); return new File([b], `arte-${i + 1}.${pgVideo(u) ? 'mp4' : 'jpg'}`, {type: b.type}); }));
    if (!navigator.canShare({files: fs})) throw 0;
    _pgCelPrep = {id, files: fs}; pjScheduleRender(); toast((lg ? 'Legenda copiada. ' : '') + 'Toque em Mandar pro Instagram.', 4000);
  } catch (_) { toast('Não deu pra preparar a arte. Toque na arte pra abrir e salve.', 5000); }
};
A.pgFaltaArte = id => { A.pgEdit(id); const u = $('#gav [data-pgdrop="arq"]'); if (u) { u.scrollIntoView({block: 'center'}); $('#pg-arq')?.focus({preventScroll: true}); u.classList.add('over'); setTimeout(() => u.classList.remove('over'), 1800); } };
A.pgFaltaLeg = id => { A.pgEdit(id); const t = $('#gav textarea[name="lg"]'); if (t) { t.scrollIntoView({block: 'center'}); t.focus({preventScroll: true}); } };
/* quem agendou (ou tocou em Publicar agora nesta aba) vê na hora quando o post sai ou falha: só o que aconteceu nos últimos 10 minutos, uma vez */
const _pgMeus = new Set(), _pgAvVisto = new Set();
function pgIgVigia() {
  const eu = meuUid();
  for (const p of posts) {
    const ig = p.ig, ok = ig?.estado === 'publicado'; if (!ig || ig.manual || !(ok || ig.estado === 'falhou') || !(ig.por === eu || _pgMeus.has(p.id))) continue;
    const t = tsMs(ok ? ig.publicadoEm : ig.falhouEm), k = p.id + ig.estado + t; if (!t || Date.now() - t > 6e5 || _pgAvVisto.has(k)) continue;
    _pgAvVisto.add(k); pgIgAviso(p, ok);
  }
}
function pgIgAviso(p, ok) {
  const k = 'ig:' + p.id, im = pgMid(p).find(u => !pgVideo(u)), lk = ok && /^https:\/\//.test(p.ig.permalink || '') ? p.ig.permalink : '';
  const el = document.createElement('div'); el.className = 'mx-av pgav'; el.dataset.t = k; el.dataset.e = ok ? 'pronto' : 'erro';
  el.innerHTML = `${im ? `<img class="pj-avatar pgav-im" src="${esc(im)}" alt="">` : `<span class="pj-avatar pgav-im">${ic('instagram-logo')}</span>`}<div class="mx-tx"><b>${ok ? 'Saiu no Instagram' : 'Não saiu no Instagram'}</b><span>${esc(pgTit(p) + (ok ? ', ' + (p.ig.conta || p.restaurante || '') : ': ' + (p.ig.erro || 'o Instagram recusou.')))}</span></div><div class="mx-bt">${lk ? `<a class="u" href="${esc(lk)}" target="_blank" rel="noopener">Ver</a>` : `<button class="u" data-a="pgAvAbre" data-v="${esc(p.id)}">${ok ? 'Abrir' : 'Ver'}</button>`}<button class="ib" data-a="pgAvX" data-v="${esc(k)}" aria-label="Fechar">${ic('x')}</button></div>`;
  _avisoMax(k)?.remove(); $('#avisos').prepend(el);
  if (ok) setTimeout(() => A.pgAvX(k), 12000); // o que deu certo sai sozinho; o erro fica até alguém fechar
}
A.pgAvX = k => { const el = _avisoMax(k); if (!el) return; if (calmo()) return el.remove(); el.animate([{opacity: 1}, {opacity: 0, transform: 'translateX(32px)'}], {duration: 220, easing: 'ease-in', fill: 'forwards'}).finished.then(() => el.remove()); };
A.pgAvAbre = id => { A.pgAvX('ig:' + id); A.post(id); };
function pgOk(t, l) {
  document.querySelector('.pgok')?.remove();
  const el = document.createElement('div'); el.className = 'pgok'; el.setAttribute('role', 'status');
  el.innerHTML = `<div><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg><b>${esc(t)}</b><span>${esc(l)}</span></div>`;
  el.onclick = () => el.remove(); document.body.append(el);
  setTimeout(() => { if (!el.isConnected) return; if (calmo()) return el.remove(); el.animate([{opacity: 1}, {opacity: 0, transform: 'scale(.97)'}], {duration: 220, fill: 'forwards'}).finished.then(() => el.remove()); }, 3000);
}
/* aviso do robô (taskId "post:ID", pelo sino ou pelo celular): abre o post quando os posts chegarem */
let _pgAbre = '';
function pgAbreAviso(id) { _pgAbre = id; pgAbrePend(); }
function pgAbrePend() { if (!_pgAbre || !posts.some(p => p.id === _pgAbre)) return; const id = _pgAbre; _pgAbre = ''; A.post(id); }

/* formulário */
const pgDeP = p => ({id: p.id, orig: p, cli: p.restaurante || '', tipo: p.tipo, obj: p.objetivo || '', data: pgData(p), hora: p.horario || '', prato: p.pratoDestaque || '', gancho: p.gancho || '', script: p.script || '', legenda: p.legenda || '', link: p.link || '', notas: p.notasInternas || '', musica: p.musica || '', imgs: pgMid(p), rep: '', qtd: 4, ig: p.ig || null, igOn: !!p.ig, igConta: p.ig?.contaId || '', igLink: p.ig?.linkStory || '', igManual: !!p.ig,
  mus: p.musicaIg?.id ? {...p.musicaIg} : null, igModo: p.ig?.aviso && !(p.tipo === 'STORY' && (p.ig.linkStory || p.musicaIg?.id)) ? 'aviso' : '', igColab: (p.ig?.colab || []).map(u => '@' + u).join(', '), igAlt: p.ig?.alt || '', igCapa: p.ig?.capa || p.capa || '', igCapaMs: p.ig?.capaMs || p.capaMs || 0, igFeed: p.ig?.feed !== false, igTeste: p.ig?.teste || ''});
const pgMidHtml = f => f.imgs.map((u, i, l) => typeof u === 'string'
  ? `<li class="pg-mi" data-u="${esc(u)}"><span class="pg-mt">${pgMed(u)}</span><span class="pg-mn">${pgVideo(u) ? 'Vídeo' : 'Imagem'} ${i + 1}${i === 0 && l.length > 1 && f.tipo === 'CARROSSEL' ? ', capa' : ''}${pgMexe(u) ? `<small class="pg-mx">${ic('warning-circle')}${PG_MEXE[pgMexe(u)]}</small>` : ''}</span>${l.length > 1 ? `<button type="button" class="ib" data-a="pgMvMid" data-v="${i}:-1" aria-label="Subir a mídia ${i + 1}"${i ? '' : ' disabled'}>${ic('arrow-up')}</button><button type="button" class="ib" data-a="pgMvMid" data-v="${i}:1" aria-label="Descer a mídia ${i + 1}"${i < l.length - 1 ? '' : ' disabled'}>${ic('arrow-down')}</button>` : ''}<button type="button" class="ib" data-a="pgRmMid" data-v="${i}" aria-label="Tirar a mídia ${i + 1}">${ic('x')}</button></li>`
  : `<li class="pg-mi" data-u="${esc(u._id)}"><span class="pg-mt sf">${ic(u._isVid ? 'film-reel' : 'image')}</span><span class="pg-mn">Subindo ${esc(u._name)} (${u._sizeMb} MB)</span></li>`).join('');
const pgRefMid = f => { const m = $('#pg-mid'); if (!m || pgF !== f) return;
  const y = new Map([...m.children].map(li => [li.dataset.u, li.getBoundingClientRect().top]));
  m.innerHTML = pgMidHtml(f); if ($('#pg-cpf')?.dataset.v !== pgCapaV(f)) pgCapaRef(f); pgCelRef(); if (calmo()) return;
  for (const li of m.children) { const a = y.get(li.dataset.u), b = li.getBoundingClientRect().top, o = {duration: 260, easing: 'cubic-bezier(.3,.7,.2,1)'};
    if (a === undefined) li.animate([{opacity: 0, transform: 'scale(.94)'}, {opacity: 1, transform: 'none'}], o); else if (a !== b) li.animate([{transform: `translateY(${a - b}px)`}, {transform: 'none'}], o); }
};
const pgAberto = f => pgF === f && !$('#gav').hidden && $('#pg-mid');

/* o que veio do planejamento (objetivo, tema, gancho, roteiro, referência e notas) continua no post e aparece aqui só pra consulta */
function pgPlanHtml(f) {
  const o = PG_OBJ[f.obj], l = [['Objetivo', o ? f.obj + ', ' + o.f.toLowerCase() : ''], ['Tema', f.prato], ['Gancho', f.gancho], ['Roteiro', f.script], ['Referência', f.link], ['Notas', f.notas]].filter(([, v]) => String(v || '').trim());
  return l.length ? `<details class="pgm-plan"><summary>${ic('lightbulb')}<b>Do planejamento</b><em>${esc(l.map(x => x[0].toLowerCase()).join(', '))}</em></summary><dl>${l.map(([k, v]) => `<dt>${k}</dt><dd>${k === 'Referência' && /^https?:\/\//i.test(v) ? `<a class="pg-lnk" href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v)}</dd>`).join('')}</dl></details>` : '';
}
/* só o que vai no post: cliente, formato, arte, legenda, música, quando e Instagram */
function pgFormHtml(f) {
  const tp = PG_T[f.tipo] ? f.tipo : 'REELS', ed = f.modo === 'edita', um = ed || f.modo === 'monta';
  return `<form class="fm pg-fm pgm-fm" data-f="pgPost" autocomplete="off" novalidate><div class="pgm-cps">
${pgPlanHtml(f)}
<label><span class="pgm-lb">Cliente<em class="pgm-ig" id="pg-cliig"></em></span><input name="c" data-in="pgcel" data-cli="campo" value="${esc(f.cli)}" placeholder="Busque pelo nome do cliente" required role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off"></label>
<fieldset class="pg-fs"><legend>Formato</legend><div class="pgm-fmts">${Object.entries(PG_T).map(([k, v]) => `<label class="pgm-fmt"><input type="radio" name="tp" value="${k}" data-ch="pgTipo"${k === tp ? ' checked' : ''}><span>${ic(v.i)}${v.n}</span></label>`).join('')}</div></fieldset>
<div class="pg-mb"><span class="pg-lb">Arte <em class="pg-h" id="pg-arteh">${esc(PG_T[tp].a)}</em></span><ul class="pg-ml" id="pg-mid">${pgMidHtml(f)}</ul>
<label class="pg-up" data-pgdrop="arq">${ic('upload-simple')}<b>Envie a arte</b><span>Arraste, cole ou toque pra escolher o arquivo</span><input type="file" id="pg-arq" class="pg-file" accept="image/*,video/*" data-ch="pgArq"${tp === 'CARROSSEL' || tp === 'STORY' ? ' multiple' : ''}></label>
<div class="pg-url"><input id="pg-url" type="text" inputmode="url" placeholder="Ou cole o link da arte" aria-label="Link da arte"><button type="button" class="bt sec pg-mini" data-a="pgUrl">Adicionar</button></div></div>
<div class="pg-mb" id="pg-capaf"${tp === 'REELS' ? '' : ' hidden'}><span class="pg-lb">Capa do Reels <em class="pg-h">opcional</em></span><div class="pg-cpf" id="pg-cpf"></div></div>
<label><span id="pg-lbleg">${PG_T[tp].l}</span><textarea name="lg" rows="5" maxlength="2200" data-in="pgleg" placeholder="Escreva a legenda como você fala com o cliente"${tp === 'STORY' ? '' : ' required'}>${esc(f.legenda)}</textarea><span class="pg-cnt"><em id="pg-n"${pgContaW(f.legenda) ? ' class="warn"' : ''}>${esc(pgConta(f.legenda))}</em><button type="button" class="u" data-a="pgCopiaF">Copiar</button></span></label>
<div class="pg-mb"><label><span>Música <em class="pg-h">opcional</em></span><input name="mu" data-in="pgMu" value="${esc(f.musica)}" placeholder="Nome da música ou do áudio"${f.mus ? ' hidden' : ''}></label><div class="pg-mus" id="pg-mus">${pgMusHtml(f)}</div></div>
<div class="pg-qd" role="group" aria-labelledby="pg-qdt"><span class="pg-lb" id="pg-qdt">Quando sai</span>
<div class="two"><label>Dia<input type="date" name="d" value="${esc(f.data)}" data-ch="pgDt" required></label><label>Horário<input type="time" name="h" value="${esc(f.hora)}" data-ch="pgHm"></label></div>
<div class="pg-chips" id="pg-hrs" role="group" aria-label="Horários rápidos">${pgHrsHtml(f.hora, PG_HORAS)}</div>
${um ? '' : `<div class="two"><label>Repetir<select name="rep" data-ch="pgRep">${opts(PG_REP, f.rep)}</select></label><label id="pg-qtd"${f.rep ? '' : ' hidden'}>Quantas vezes<input type="number" name="qtd" min="1" max="52" value="${f.qtd}"></label></div>`}
${pgIgHtml(f, tp)}</div>
</div><div class="pgm-pe"><button type="button" class="bt sec" data-a="fecha">Cancelar</button><button class="bt pgm-ok" type="submit" id="pg-ok">${ed ? 'Salvar mudanças' : 'Salvar postagem'}</button></div></form>`;
}
/* horários: os 3 de mais seguidores online nos últimos 28 dias (entre 8h e 23h), senão os de sempre.
   A Meta entrega por hora do Pacífico: a diferença pra hora daqui sai do relógio de agora */
const _pgHr = new Map();
const pgHrsHtml = (h, hs, on) => (on ? `<span class="pg-hl">${ic('users-three')}Mais gente online</span>` : '') + hs.map(x => `<button type="button" class="pg-chip${h === x ? ' on' : ''}" data-a="pgHora" data-v="${x}" aria-pressed="${h === x}">${x}</button>`).join('');
function pgHrsRef() {
  const b = $('#pg-hrs'); if (!b || !pgF) return;
  const a = _pgIgLs && ((pgF.igConta && _pgIgLs.find(x => x.igId === pgF.igConta)) || pgIgDoCli(_pgIgLs, $('#gav input[name="c"]')?.value || ''));
  if (a && !_pgHr.has(a.igId)) { _pgHr.set(a.igId, null); pgHrsBusca(a.igId).then(l => _pgHr.set(a.igId, l), () => _pgHr.set(a.igId, [])).then(pgHrsRef); }
  const l = a && _pgHr.get(a.igId);
  b.classList.toggle('an', !!l?.length && !b.querySelector('.pg-hl'));
  b.innerHTML = pgHrsHtml($('#gav input[name="h"]')?.value || '', l?.length ? l : PG_HORAS, !!l?.length);
}
async function pgHrsBusca(igId) {
  const ate = Math.floor(Date.now() / 1000), j = await (await fetch(`https://graph.facebook.com/v25.0/${encodeURIComponent(igId)}/insights?metric=online_followers&period=lifetime&since=${ate - 28 * 86400}&until=${ate}&access_token=${encodeURIComponent(getApiKey('meta_token'))}`)).json();
  if (j.error) throw new Error(j.error.message);
  const soma = Array(24).fill(0), pt = +new Intl.DateTimeFormat('en-US', {timeZone: 'America/Los_Angeles', hour: 'numeric', hourCycle: 'h23'}).format(new Date()), dif = (new Date().getHours() - pt + 24) % 24;
  (j.data?.[0]?.values || []).forEach(d => Object.entries(d.value || {}).forEach(([k, n]) => { soma[(+k + dif) % 24] += +n || 0; }));
  return soma.map((n, h) => [h, n]).filter(([h, n]) => h >= 8 && h <= 23 && n > 0).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([h]) => String(h).padStart(2, '0') + ':00').sort();
}
/* legenda: tamanho, hashtags e marcações, com o limite do Instagram (2.200, 30 e 20) */
const pgTags = t => [(String(t).match(/#[^\s#]+/g) || []).length, (String(t).match(/(^|\s)@[\w.]+/g) || []).length];
const pgConta = t => { const [h, m] = pgTags(t); return [t.length + '/2200', h && nn(h, 'hashtag', 'hashtags') + (h > 30 ? ' (máximo 30)' : ''), m && nn(m, 'marcação', 'marcações') + (m > 20 ? ' (máximo 20)' : '')].filter(Boolean).join(', '); };
const pgContaW = t => { const [h, m] = pgTags(t); return h > 30 || m > 20; };

/* música do Instagram; a escolhida vai junto no Reels. Pra agendar por fora do aplicativo a Meta libera só as músicas em alta (umas 18),
   os áudios dos Reels e as músicas livres de direitos. A busca de música só acha as em alta; as livres que vêm junto não têm a ver com o nome
   e ficam só as que batem. Foto e carrossel com música saem como Reels (o robô monta o vídeo); story com música só por aviso */
let _pgMusC = {}, _pgMusAba = 'alta', _pgMusL = [], _pgMusN = 0, _pgMusT = 0, _pgSom = null;
const PG_MUS_ABAS = {alta: ['Músicas em alta', 'As músicas mais usadas no Instagram agora'], audios: ['Áudios em alta', 'Os áudios mais usados nos Reels agora'], livres: ['Músicas livres', 'Músicas livres de direitos autorais']};
const pgMusReal = a => !!a.on_platform_audio_preview_link; // música de artista; a livre vem com capa e prévia pra tocar aqui
const pgMm = ms => { const s = Math.round((ms || 0) / 1000); return s ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : ''; };
const pgMusNome = m => m.titulo + (m.artista ? ', ' + m.artista : '');
function pgMusHtml(f) {
  const m = f.mus, vol = (k, n) => `<label class="pg-vol"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${m[k]}" style="--v:${m[k]}%" data-in="pgVol" data-k="${k}"><em>${m[k]}%</em></label>`;
  return m ? `<div class="pg-mus1">${ic('music-notes')}<span><b>${esc(m.titulo)}</b><small>${esc([m.artista, pgMm(m.ms), 'do Instagram'].filter(Boolean).join(', '))}</small></span><button type="button" class="u" data-a="pgMusAbre">Trocar</button><button type="button" class="u" data-a="pgMusTira">Tirar</button></div>${f.tipo === 'STORY' ? '' : vol('vm', 'Volume da música')}${f.tipo === 'REELS' ? vol('vv', 'Som do vídeo') : ''}`
    : `<button type="button" class="bt sec pg-mini" data-a="pgMusAbre">${ic('music-notes')}Escolher do Instagram</button>`;
}
const pgMusRef = () => { const b = $('#pg-mus'), mu = $('#gav input[name="mu"]'); if (b && pgF) { pgSomPara(); b.innerHTML = pgMusHtml(pgF); if (mu) mu.hidden = !!pgF.mus; } };
const pgMusLin = (a, i, n) => { const os = a.audio_type === 'original_sound';
  return `<li class="pg-mr" style="--i:${Math.min(i, 12)}">${/^https:\/\//.test(a.cover_artwork_thumbnail_uri || '') ? `<img src="${esc(a.cover_artwork_thumbnail_uri)}" alt="" loading="lazy">` : n ? `<span class="pg-mcv n">${n}</span>` : `<span class="pg-mcv">${ic(os ? 'film-reel' : 'music-notes')}</span>`}<span class="pg-mtx"><b>${esc(a.title || (os ? 'Áudio original' : 'Sem nome'))}</b><small>${esc([os ? a.ig_username && '@' + a.ig_username : a.display_artist, pgMm(a.duration_in_ms)].filter(Boolean).join(', '))}</small></span>${/^https:\/\//.test(a.download_url || '') ? `<button type="button" class="ib" data-a="pgMusOuve" data-v="${i}" aria-label="Ouvir ${esc(a.title || 'o áudio')}">${ic('play')}</button>` : /^https:\/\//.test(a.on_platform_audio_preview_link || '') ? `<a class="ib" href="${esc(a.on_platform_audio_preview_link)}" target="_blank" rel="noopener" aria-label="Ouvir no Instagram">${ic('arrow-square-out')}</a>` : ''}<button type="button" class="bt sec pg-mini" data-a="pgMusUsa" data-v="${i}">Usar</button></li>`; };
async function pgMusPede(f, tipo, q) {
  const cs = await pgIgContas(), a = cs.find(x => x.igId === ($('#pg-igconta')?.value || f.igConta)) || pgIgDoCli(cs, $('#gav input[name="c"]')?.value || f.cli) || cs.find(x => x.pode) || cs[0];
  if (!a) throw new Error('nenhuma conta do Instagram ligada à agência');
  const j = await (await fetch(`https://graph.facebook.com/v25.0/ig_audio?audio_type=${tipo}&user_id=${encodeURIComponent(a.igId)}${q ? '&search_query=' + encodeURIComponent(q) : '&limit=' + (tipo === 'music' ? 100 : 50)}&access_token=${encodeURIComponent(getApiKey('meta_token'))}`)).json();
  if (j.error) throw new Error(j.error.message);
  return (j.audio || []).filter(x => x.audio_id);
}
/* listas em partes [título, itens]: as abas valem 1 hora; a busca junta as músicas em alta, os áudios dos Reels e as livres com o nome buscado */
async function pgMusLista(f, aba) {
  if (Date.now() - (_pgMusC.t || 0) > 36e5) _pgMusC = {t: Date.now()};
  if (aba === 'audios') return [['', _pgMusC.audios ||= await pgMusPede(f, 'original_sound')]];
  const m = _pgMusC.musicas ||= await pgMusPede(f, 'music');
  return [['', m.filter(a => pgMusReal(a) === (aba === 'alta'))]];
}
async function pgMusAcha(f, q) {
  const ws = norm(q).split(/\s+/).filter(w => w.length > 1), bate = a => { const t = norm((a.title || '') + ' ' + (a.display_artist || '')); return ws.every(w => t.includes(w)); };
  const [m, o] = await Promise.all([pgMusPede(f, 'music', q), pgMusPede(f, 'original_sound', q)]);
  return [['Músicas', m.filter(pgMusReal)], ['Áudios dos Reels', o], ['Músicas livres', m.filter(a => !pgMusReal(a) && bate(a))]].filter(x => x[1].length);
}
async function pgMusBusca(f, q) {
  const st = $('#pg-mst'), ls = $('#pg-mls'), n = ++_pgMusN; if (!st || !f || pgF !== f) return;
  $('#pg-mabas').hidden = !!q; $('#pg-mdica').hidden = !q;
  st.textContent = q ? 'Buscando' : 'Carregando';
  try {
    const ps = q ? await pgMusAcha(f, q) : await pgMusLista(f, _pgMusAba);
    if (n !== _pgMusN || pgF !== f) return;
    pgSomPara(); _pgMusL = ps.flatMap(x => x[1]);
    const tot = _pgMusL.length, alta = !q && _pgMusAba === 'alta'; let i = 0;
    st.textContent = q ? (tot ? nn(tot, 'resultado', 'resultados') + ' pra "' + q + '"' : 'Nada com "' + q + '" no que o Instagram libera.') : tot ? PG_MUS_ABAS[_pgMusAba][1] : 'A lista veio vazia. Tente de novo daqui a pouco.';
    ls.innerHTML = ps.map(([t, l]) => (t ? `<li class="pg-mh">${t}</li>` : '') + l.map(a => { const k = i++; return pgMusLin(a, k, alta ? k + 1 : 0); }).join('')).join('');
  } catch (e) { if (n === _pgMusN && pgF === f) { st.textContent = 'Não deu pra buscar as músicas: ' + e.message; ls.innerHTML = ''; } }
}
function pgSomPara() { if (!_pgSom) return; _pgSom.a.pause(); if (_pgSom.b.isConnected) _pgSom.b.innerHTML = ic('play'); _pgSom = null; }
A.pgMusAbre = () => {
  const b = $('#pg-mus'), p = $('#pg-mp'); if (!b || !pgF) return;
  if (p) { pgSomPara(); return p.remove(); }
  const aba = k => `<button type="button" class="pg-chip${k === _pgMusAba ? ' on' : ''}" data-a="pgMusAba" data-v="${k}" aria-pressed="${k === _pgMusAba}">${PG_MUS_ABAS[k][0]}</button>`;
  b.insertAdjacentHTML('beforeend', `<div class="pg-mp" id="pg-mp"><label class="busca">${ic('magnifying-glass')}<input type="search" id="pg-mq" data-in="pgMq" placeholder="Busque música, artista ou áudio" aria-label="Buscar música no Instagram" autocomplete="off"></label><div class="pg-chips pg-mabas" id="pg-mabas" role="group" aria-label="Listas do Instagram">${Object.keys(PG_MUS_ABAS).map(aba).join('')}</div><p class="pg-h" id="pg-mst" aria-live="polite"></p><ul class="pg-mls" id="pg-mls"></ul><p class="pg-h pg-mdica" id="pg-mdica" hidden>Não achou? O Instagram não libera toda música pra agendar. Em Como sai, escolha Aviso no celular e coloque a música na hora de postar.</p></div>`);
  $('#pg-mq').focus(); pgMusBusca(pgF, '');
};
A.pgMusAba = v => { if (!pgF || !PG_MUS_ABAS[v]) return; _pgMusAba = v; document.querySelectorAll('#pg-mabas .pg-chip').forEach(b => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', b.dataset.v === v); }); pgMusBusca(pgF, ''); };
IN.pgMq = v => { clearTimeout(_pgMusT); const f = pgF, q = String(v || '').trim(); _pgMusT = setTimeout(() => pgMusBusca(f, q), q ? 450 : 0); };
A.pgMusOuve = (i, el) => {
  const a = _pgMusL[+i], era = _pgSom?.b === el; pgSomPara(); if (!a || era) return;
  const s = new Audio(a.download_url); _pgSom = {a: s, b: el}; el.innerHTML = '<span class="pg-eq" aria-hidden="true"><i></i><i></i><i></i></span>' + ic('pause');
  s.onended = () => { if (_pgSom?.a === s) pgSomPara(); }; s.play().catch(() => { pgSomPara(); toast('Não deu pra tocar essa prévia aqui.'); });
};
A.pgMusUsa = i => {
  const a = _pgMusL[+i]; if (!a || !pgF) return;
  pgF.mus = {id: String(a.audio_id), titulo: a.title || (a.audio_type === 'original_sound' ? 'Áudio original' : 'Sem nome'), artista: a.display_artist || (a.ig_username ? '@' + a.ig_username : ''), ms: a.duration_in_ms || 0, vm: 100, vv: 100};
  const mu = $('#gav input[name="mu"]'); if (mu) mu.value = pgMusNome(pgF.mus);
  pgMusRef(); pgIgModoRef(); pgCelRef();
};
A.pgMusTira = () => { if (!pgF) return; pgF.mus = null; const mu = $('#gav input[name="mu"]'); if (mu) mu.value = ''; pgMusRef(); pgIgModoRef(); pgCelRef(); };
IN.pgMu = v => { if (pgF?.mus && String(v).trim() !== pgMusNome(pgF.mus)) { pgF.mus = null; pgMusRef(); pgIgModoRef(); } pgCelRef(); };
IN.pgVol = (v, el) => { if (!pgF?.mus) return; pgF.mus[el.dataset.k] = +v; el.style.setProperty('--v', v + '%'); el.nextElementSibling.textContent = v + '%'; };
/* a prévia da música para quando a janela fecha */
{ const g = document.getElementById('gav'); if (g) new MutationObserver(() => { if (g.hidden) pgSomPara(); }).observe(g, {attributes: true, attributeFilter: ['hidden']}); }

/* Prévia (moldura simples, sem barra de cima nem a do aplicativo, que pareciam celular de mentira): o post como aparece no Instagram, o perfil com ele no meio dos planejados e dos que já saíram, e a capa do Reels
   com o pedaço que a grade do perfil mostra (3:4 no meio). Aproximada: o aplicativo muda a cara de vez em quando */
/* foto, nome e números do perfil, lidos uma vez por conta; {} quando a Meta não respondeu */
const _pgPerfil = new Map();
function pgPerfil(a) {
  if (!a) return null;
  if (_pgPerfil.has(a.igId)) return _pgPerfil.get(a.igId);
  _pgPerfil.set(a.igId, null);
  fetch(`https://graph.facebook.com/v25.0/${encodeURIComponent(a.igId)}?fields=name,biography,website,profile_picture_url,followers_count,follows_count,media_count&access_token=${encodeURIComponent(getApiKey('meta_token'))}`).then(r => r.json())
    .then(j => j.error ? {} : {foto: /^https:\/\//.test(j.profile_picture_url || '') ? j.profile_picture_url : '', nome: j.name || '', bio: j.biography || '', site: String(j.website || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''), seg: j.followers_count, seguindo: j.follows_count, qt: j.media_count}, () => ({}))
    .then(p => { _pgPerfil.set(a.igId, p); pgCelRef(); });
  return null;
}
/* a conta escolhida no bloco do Instagram ou, sem escolha, a do cliente */
const pgCelConta = () => {
  if (!_pgIgLs) { if (Date.now() - _pgIgErrT > 6e4) pgIgContas().then(() => pgCelRef(), () => { _pgIgErrT = Date.now(); }); return null; }
  return (pgF.igConta && _pgIgLs.find(x => x.igId === pgF.igConta)) || pgIgDoCli(_pgIgLs, $('#gav input[name="c"]')?.value || '') || null;
};
/* como o Instagram escreve: 1.234 até 9.999, depois 12,4 mil e 1,2 mi (corta, não arredonda) */
const pgNum = n => { if (typeof n !== 'number') return ''; const f = x => x.toLocaleString('pt-BR', {maximumFractionDigits: 1});
  return n < 1e4 ? f(n) : n < 1e6 ? f(Math.floor(n / 100) / 10) + ' mil' : f(Math.floor(n / 1e5) / 10) + ' mi'; };
function pgTelHtml(tp) {
  const fm = $('#gav .pg-fm'), v = n => (fm?.elements[n]?.value || '').trim(), ms = pgF.imgs.filter(u => typeof u === 'string');
  const nome = v('c'), c = nome ? clientes().find(k => norm(nomeCli(k)) === norm(nome)) : null, nm = c ? nomeCli(c) : nome || 'Cliente';
  const a = pgCelConta(), pf = pgPerfil(a), us = a ? a.igUsername : nm, lg = v('lg'), mu = v('mu'), u = ms[0];
  const av = s => pf?.foto ? `<img class="av" src="${esc(pf.foto)}" alt="" style="width:${s}px;height:${s}px">` : c ? avC(c, s) : `<span class="pa" style="--pc:#48484a;--s:${s}px">${esc(nm.charAt(0).toUpperCase())}</span>`;
  const med = (x, toca, t) => pgVideo(x) ? `<video src="${esc(x)}#t=${t > 0 ? t : 0.1}" muted playsinline loop preload="metadata"${toca && !calmo() ? ' autoplay' : ''}></video>` : `<img src="${esc(x)}" alt="">`;
  const md = (x = u, toca = 1, t) => x ? `<div class="tel-md">${med(x, toca, t)}</div>` : `<div class="tel-md tel-vz">${ic(PG_T[tp].i)}<b>A arte aparece aqui</b><small>${esc(PG_T[tp].a)}</small></div>`;
  if (pgPv === 'capa') {
    const cp = pgF.igCapa || pgCapaV(pgF) || u;
    return `<div class="tel tel-cp"><div class="tel-cpv">${cp ? md(cp, 0, !pgF.igCapa && pgF.igCapaMs / 1000) : `<div class="tel-md tel-vz">${ic('image')}<b>Sem vídeo ainda</b><small>Envie o vídeo ou uma imagem de capa</small></div>`}<span class="tel-cpj"><em>No perfil aparece só este pedaço</em></span></div></div>`;
  }
  if (pgPv === 'perfil') {
    if (!nome) return `<div class="tel cl"><div class="tel-md tel-vz">${ic('user')}<b>Escolha o cliente</b><small>O perfil dele aparece aqui, com os últimos posts do Instagram</small></div></div>`;
    const d = v('d'), eu = (d || '9999-12-31') + (v('h') || '99:99'), k = p => pgData(p) + (p.horario || '99:99'), hj = hojeStr(), x = pgIdx().porN.get(norm(nome));
    const pl = (x ? x.ps : []).filter(p => p.id !== pgF.id && p.tipo !== 'STORY' && pgData(p) >= hj && p.ig?.estado !== 'publicado').sort((p, q) => k(q).localeCompare(k(p)));
    const tPl = p => { const m = p.ig?.capa || p.capa || pgMid(p)[0]; return `<span class="tel-t${m ? '' : ' vz'}">${m ? med(m, 0, !(p.ig?.capa || p.capa) && (p.ig?.capaMs || p.capaMs) / 1000) : ic(pgT(p).i)}<i class="tel-tb" title="Planejado pra ${esc(pgQuando(p))}">${ic('clock')}</i></span>`; };
    const cp = tp === 'REELS' && pgF.igCapa || u;
    const tEu = `<span class="tel-t este${cp ? '' : ' vz'}">${cp ? med(cp, 0, tp === 'REELS' && !pgF.igCapa && pgF.igCapaMs / 1000) : ic(PG_T[tp].i)}<b>Este post</b></span>`;
    let re = []; if (a) { const r = _pgReal.get(a.igId); if (!r || (!r.busy && Date.now() - r.t > 6e5)) pgRealBusca(a.igId); re = r?.l || []; }
    const tRe = m => { const z = m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url || m.thumbnail_url; return /^https:\/\//.test(z || '') ? `<span class="tel-t"><img src="${esc(z)}" alt="" loading="lazy">${m.media_product_type === 'REELS' ? `<i class="tel-tb">${ic('film-reel')}</i>` : m.media_type === 'CAROUSEL_ALBUM' ? `<i class="tel-tb">${ic('images')}</i>` : ''}</span>` : ''; };
    const gr = [tEu, ...pl.filter(p => k(p) <= eu).map(tPl), ...re.map(tRe)].filter(Boolean).slice(0, 15).join('');
    return `<div class="tel cl"><p class="tel-pfh">${ic('caret-left')}<b>${esc(us)}</b>${ic('bell-simple')}${ic('dots-three')}</p><div class="tel-pfc"><div class="tel-pfi"><span class="tel-pfa">${av(72)}</span><p class="tel-pfn">${pf && typeof pf.seg === 'number' ? `<span><b>${pgNum(pf.qt)}</b>posts</span><span><b>${pgNum(pf.seg)}</b>seguidores</span><span><b>${pgNum(pf.seguindo)}</b>seguindo</span>` : ''}</p></div><p class="tel-pfnm">${esc(pf?.nome || a?.pageName || nm)}</p>${pf?.bio ? `<p class="tel-pfbio">${esc(pf.bio)}</p>` : ''}${pf?.site ? `<p class="tel-pfw">${ic('link')}<span>${esc(pf.site)}</span></p>` : ''}<p class="tel-pfb"><span class="az">Seguir</span><span>Mensagem</span><span>${ic('user-plus')}</span></p><p class="tel-pft"><span class="on">${ic('squares-four')}</span><span>${ic('film-reel')}</span><span>${ic('user')}</span></p><div class="tel-gr">${gr}</div></div></div>`;
  }
  /* aba Post: o desenho de antes (12/12), que ele achava melhor, agora com a foto do perfil. Tamanhos em cqi no CSS: fica igual em qualquer tamanho de celular */
  const lu = pf?.foto || (c && (c.logoDataUrl || c.logoUrl || c.fotoUrl)), car = tp === 'CARROSSEL';
  const who = `<span class="fone-who">${/^(https:|data:image\/)/.test(lu || '') ? `<img class="fone-av" src="${esc(lu)}" alt="">` : `<span class="fone-av">${esc(nm.charAt(0).toUpperCase())}</span>`}<b>${esc(nm)}</b></span>`;
  const fmd = () => u ? `<div class="tel-md">${med(u, 1)}</div>` : `<div class="tel-md fone-vz">${ic(PG_T[tp].i)}<span>Sua arte aparece aqui</span></div>`;
  if (tp === 'REELS') return `<div class="fone fone-v">${fmd()}<div class="fone-lado">${ic('heart')}${ic('chat-circle')}${ic('paper-plane-tilt')}${ic('dots-three')}</div><div class="fone-pe">${who}<p class="fone-tx">${esc(lg || 'A legenda aparece aqui')}</p><p class="fone-mu">${ic('music-notes')}<span>${esc(mu || 'Áudio original')}</span></p></div></div>`;
  if (tp === 'STORY') return `<div class="fone fone-v">${fmd()}<div class="fone-bar">${'<span></span>'.repeat(Math.min(Math.max(ms.length, 1), 10))}</div><div class="fone-topo">${who}<small>agora</small></div>${lg ? `<p class="fone-ch">${esc(lg)}</p>` : ''}<div class="fone-msg"><span>Enviar mensagem</span>${ic('heart')}${ic('paper-plane-tilt')}</div></div>`;
  /* feed: o quadro no tamanho que sai (o da primeira arte) e todas as artes do carrossel de lado, como no Instagram */
  const sl = car ? ms : ms.slice(0, 1), n = sl.length, si = Math.min(pgSl, Math.max(n - 1, 0));
  const sld = x => `<div class="tel-md">${med(x, 1)}${pgMexe(x) ? `<span class="fone-mx">${ic('warning-circle')}${PG_MEXE[pgMexe(x)]}</span>` : ''}</div>`;
  const seta = (d, l) => `<button type="button" class="fone-se" data-a="pgSl" data-v="${d}" aria-label="${l}"${(d < 0 ? si : si < n - 1) ? '' : ' hidden'}>${ic(d < 0 ? 'caret-left' : 'caret-right')}</button>`;
  return `<div class="fone fone-f"><div class="fone-cab">${who}${ic('dots-three')}</div>${mu ? `<p class="fone-mu2">${ic('music-notes')}<span>${esc(mu)}</span></p>` : ''}<div class="fone-fm" style="aspect-ratio:${pgFeedAr(u)}">${n ? `<div class="fone-sl">${sl.map(sld).join('')}</div>` : fmd()}${n > 1 ? `<span class="fone-n">${si + 1}/${n}</span>${seta(-1, 'Arte anterior')}${seta(1, 'Próxima arte')}` : ''}</div><div class="fone-ac">${ic('heart')}${ic('chat-circle')}${ic('paper-plane-tilt')}<span class="fone-dots">${car ? Array.from({length: Math.min(Math.max(n, 2), 10)}, (_, k) => `<span${k === Math.min(si, 9) ? ' class="on"' : ''}></span>`).join('') : ''}</span>${ic('bookmark-simple')}</div><p class="fone-cap"><b>${esc(nm)}</b> ${esc(lg || 'A legenda aparece aqui')}</p></div>`;
}
/* troca o conteúdo sem reiniciar o vídeo que já está tocando; na aba Capa, imagem solta em cima do celular vira a capa */
const pgCelRef = () => {
  const t = $('#pg-tel'); if (!t || !pgF) return;
  const tp = PG_T[pgF.tipo] ? pgF.tipo : 'REELS';
  if (pgPv === 'capa' && tp !== 'REELS' || pgPv === 'perfil' && tp === 'STORY') pgPv = 'post';
  const m = t.dataset.v === pgPv && t.querySelector('.tel-md > img, .tel-md > video');
  t.innerHTML = pgTelHtml(tp); t.dataset.v = pgPv;
  if (pgPv === 'capa') t.dataset.pgdrop = 'capa'; else delete t.dataset.pgdrop;
  const n = m && t.querySelector('.tel-md > img, .tel-md > video'); if (n && n.tagName === m.tagName && n.getAttribute('src') === m.getAttribute('src')) n.replaceWith(m);
  const sl = t.querySelector('.fone-sl'); if (sl && pgSl) sl.scrollLeft = pgSl * sl.clientWidth;
  pgResumo(tp);
};
/* o dia na frase de quando sai: "hoje", "amanhã", "quarta (16/12)" ou "28/12", com a preposição de cada um */
const PG_WDL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const pgDiaFr = s => { const n = difDias(s), d = dia(s), dm = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + (d.getFullYear() === new Date().getFullYear() ? '' : '/' + d.getFullYear());
  return n === 0 ? ['', 'hoje'] : n === 1 ? ['', 'amanhã'] : n > 1 && n < 7 ? [d.getDay() % 6 ? 'na ' : 'no ', PG_WDL[d.getDay()] + ' (' + dm + ')'] : ['em ', dm]; };
/* abas da prévia, a frase de quando sai, o @ ao lado do cliente e o nome do botão de salvar */
function pgResumo(tp = PG_T[pgF?.tipo] ? pgF.tipo : 'REELS') {
  const fm = $('#gav .pg-fm'); if (!pgF || !fm || !$('#pg-tel')) return;
  document.querySelectorAll('#gav .pgm-abas [data-v]').forEach(b => { const k = b.dataset.v; b.hidden = k === 'capa' ? tp !== 'REELS' : k === 'perfil' && tp === 'STORY'; b.setAttribute('aria-selected', k === pgPv); });
  const e = fm.elements, on = !!e.igOn?.checked, lk = (e.igLink?.value || '').trim(), av = on && (pgF.igModo === 'aviso' || tp === 'STORY' && !!(lk || pgF.mus));
  const d = e.d.value, h = e.h.value, a = pgCelConta(), pf = pgPerfil(a), [pr, dd] = d ? pgDiaFr(d) : ['', ''], hr = h ? ' às ' + h.replace(/^0(?=\d)/, '').replace(/:00$/, 'h').replace(':', 'h') : '';
  const s = $('#pg-sai'); s.hidden = pgPv !== 'capa'; s.textContent = pgPv === 'capa' ? pgCapaTxt(pgF) : '';
  /* bloco Quando sai: o que acontece no dia e horário escolhidos; horário passado com o Publicar sozinho ligado não salva (pgIgConfere) */
  const q = $('#pg-qfr'), pas = on && d && h && pgIgMs(d, h) < Date.now() - 5 * 60e3;
  if (q) {
    const [i, t] = !d ? ['calendar-blank', 'Escolha o dia da postagem.']
      : !on ? ['calendar-check', `Fica guardada em Postagens, ${pr}${dd}${hr}. Pra sair no Instagram sem ninguém postar, ligue o Publicar sozinho.`]
      : !h ? ['clock', 'Escolha o horário pra sair no Instagram.']
      : pas ? ['warning', `${dd.charAt(0).toUpperCase() + dd.slice(1)}${hr} já passou. Escolha outro horário pra sair no Instagram.`]
      : av ? ['device-mobile', `Aviso no seu celular ${pr}${dd}${hr}, pra postar ${a ? 'em @' + a.igUsername : 'pelo aplicativo'}.`]
      : ['instagram-logo', `Sai sozinho ${pr}${dd}${hr}${a ? ' em @' + a.igUsername : ''}, mesmo com o computador desligado.`];
    q.classList.toggle('pas', !!pas); q.innerHTML = ic(i) + `<span>${esc(t)}</span>`;
  }
  const ci = $('#pg-cliig'); if (ci) ci.innerHTML = a ? `${pf?.foto ? `<img src="${esc(pf.foto)}" alt="">` : ''}@${esc(a.igUsername)}` : e.c.value.trim() && _pgIgLs ? 'sem Instagram ligado à agência' : '';
  $('#pg-ok').textContent = pgF.modo === 'edita' ? 'Salvar mudanças' : !on ? 'Salvar postagem' : av ? 'Agendar aviso' : 'Agendar no Instagram';
}
A.pgPv = v => { if (!pgF || v === pgPv) return; pgPv = v; pgCelRef(); };
/* carrossel na prévia: arrasta de lado ou usa as setas; o contador, as setas e as bolinhas seguem a arte que está na tela */
A.pgSl = v => { const s = $('#pg-tel .fone-sl'); if (s) s.scrollBy({left: v * s.clientWidth, behavior: calmo() ? 'auto' : 'smooth'}); };
document.addEventListener('scroll', e => { const s = e.target, n = s.children?.length; if (!s.classList?.contains('fone-sl') || n < 2) return;
  const i = pgSl = Math.min(n - 1, Math.round(s.scrollLeft / (s.clientWidth || 1))), fm = s.parentNode;
  fm.querySelector('.fone-n').textContent = i + 1 + '/' + n; fm.querySelector('[data-v="-1"]').hidden = !i; fm.querySelector('[data-v="1"]').hidden = i === n - 1;
  fm.parentNode.querySelectorAll('.fone-dots > span').forEach((d, k) => d.classList.toggle('on', k === Math.min(i, 9))); }, true);
/* retrato do formulário, pra saber se ficou coisa sem salvar */
const pgSnap = () => { const fm = $('#gav .pg-fm'); return fm ? JSON.stringify([[...new FormData(fm)].filter(([k, v]) => typeof v === 'string' && k !== 'igConta'), pgF ? [pgF.imgs.map(u => typeof u === 'string' ? u : 1), pgF.mus, pgF.igCapa || '', pgF.igCapaMs || 0] : []]) : ''; };
/* janela no meio da tela: a prévia na cor do formato à esquerda, o post à direita (no celular a prévia abre por cima) */
function pgAbre(f) {
  pgF = f; pgPv = 'post'; pgSl = 0;
  const tp = PG_T[f.tipo] ? f.tipo : 'REELS', aba = (k, n) => `<button type="button" role="tab" data-a="pgPv" data-v="${k}" aria-selected="${k === 'post'}">${n}</button>`;
  abre(`<div class="pgm" data-t="${tp}"><section class="pgm-palco" aria-label="Prévia no Instagram"><div class="pgm-abas" role="tablist" aria-label="O que ver na prévia">${aba('post', 'Post')}${aba('perfil', 'No perfil')}${aba('capa', 'Capa')}</div>
<div class="pgm-tel" id="pg-tel"></div><div class="pgm-baixo"><p class="pgm-sai" id="pg-sai" aria-live="polite"></p></div>
<button type="button" class="bt pgm-volta" data-a="pgCelV">${ic('caret-left')}Voltar pro formulário</button></section>
<div class="pgm-dir"><header class="pgm-h"><div><h3>${{novo: 'Nova postagem', edita: 'Editar postagem', dup: 'Duplicar postagem', monta: 'Montar a postagem'}[f.modo]}</h3>${f.modo === 'dup' ? '<p class="meta">Escolha o dia e salve.</p>' : ''}</div><button type="button" class="bt sec pgm-pvb" data-a="pgCelV">${ic('eye')}Prévia</button><button type="button" class="ib" data-a="fecha" aria-label="Fechar">${ic('x')}</button></header>${pgFormHtml(f)}</div></div>`, true, 'pgmod');
  pgSomPara(); pgCapaRef(f); pgCelRef(); pgIgModoRef(); if (f.igOn) pgIgEnche(f); pgIgContas().then(() => { pgHrsRef(); pgCelRef(); }, () => {});
  const foco = !f.cli ? 'input[name="c"]' : f.modo === 'dup' ? 'input[name="d"]' : ''; if (foco) $('#gav ' + foco)?.focus();
  const base = pgSnap(); $('#gav').sujo = () => pgF === f && pgSnap() !== base;
}
/* o Instagram já vem ligado quando o último post criado pro cliente saiu pelo robô (ideia sem arte não conta) */
const pgIgPadrao = (nome, fora) => { const x = nome && pgIdx().porN.get(norm(nome)), u = x && x.ps.filter(q => q.id !== fora && (q.ig || pgMid(q).length)).reduce((m, q) => !m || tsMs(q.criadoEm) > tsMs(m.criadoEm) ? q : m, null); return !!u?.ig; };
/* post novo: o tema vem da data comemorativa */
const pgNovo = (k, data = hojeStr(), tema = '') => { const x = k ? pgIdx().porK.get(k) : null;
  pgAbre({modo: 'novo', id: pgId(), orig: null, cli: x ? x.nome : '', tipo: 'REELS', obj: '', data, hora: '18:00', prato: tema, gancho: '', script: '', legenda: '', link: '', notas: '', musica: '', imgs: [], rep: '', qtd: 4, ig: null, igOn: pgIgPadrao(x?.nome), igConta: '', igLink: '', igManual: false, mus: null, igModo: '', igColab: '', igAlt: '', igCapa: '', igCapaMs: 0, igFeed: true, igTeste: ''}); };
A.novoPost = k => pgNovo(k);
/* a ideia vira post na mesma janela do post, com o planejamento junto e o horário de sempre */
const pgMontaDe = p => pgAbre({...pgDeP(p), modo: 'monta', hora: p.horario || '18:00', igOn: !!p.ig || pgIgPadrao(p.restaurante, p.id)});
A.pgEdit = id => { const p = posts.find(x => x.id === id); if (!p) return; if (pgEst(p) === 'ideia') pgMontaDe(p); else pgAbre({...pgDeP(p), modo: 'edita'}); };
A.pgDup = id => { const p = posts.find(x => x.id === id); if (!p) return;
  if (pgIde(p)) { plAbre({...pgDeP(p), orig: null, id: pgId(), data: '', ig: null}); return toast('Ideia duplicada. Escolha o dia e salve.'); }
  pgAbre({...pgDeP(p), modo: 'dup', orig: null, id: pgId(), data: '', hora: '', ig: null}); toast('Post duplicado. Escolha o dia e salve.'); };

/* janela do planejamento: a ideia do post, sem arte nem legenda. À esquerda, na cor do formato, o que costuma entrar no objetivo.
   Grava só os campos do planejamento (arte, legenda e Instagram ficam como estão). Post que já está no Instagram não muda
   cliente, dia nem formato por aqui, porque o robô usa os três */
let plF = null;
const plGuiaHtml = (o, tp) => { const x = PG_OBJ[o], t = PG_T[tp] || PG_T.REELS;
  return `<p class="pgui-k">${ic(t.i)}${t.n}${x ? ', ' + esc(x.f.toLowerCase()) : ''}</p>` + (x
    ? `<h4>${esc(o)}</h4><p class="pgui-h">${esc(x.h)}.</p><p class="pgui-k">O que costuma entrar</p><ul>${x.e.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`
    : `<h4>Qual o objetivo?</h4><p class="pgui-h">Escolha ao lado e aparece o que costuma entrar em cada um.</p><ul class="pgui-3">${Object.entries(PG_OBJ).map(([k, v]) => `<li><b>${k}</b>${esc(v.h)}</li>`).join('')}</ul>`); };
const plSnap = () => { const fm = $('#gav form[data-f="plPost"]'); return fm ? JSON.stringify([...new FormData(fm)]) : ''; };
function plAbre(f) {
  plF = f; pgF = null; f.po = f.orig && !pgIde(f.orig); // po: já é postagem, aqui só muda o roteiro
  const tp = PG_T[f.tipo] ? f.tipo : 'REELS', tr = !!f.ig, dis = tr ? ' disabled' : '';
  abre(`<div class="pgm pgm-pl" data-t="${tp}"><section class="pgm-palco" aria-label="O que costuma entrar no objetivo"><div class="pgui" id="pl-guia" aria-live="polite">${plGuiaHtml(f.obj, tp)}</div></section>
<div class="pgm-dir"><header class="pgm-h"><div><h3>${f.po ? 'Editar roteiro' : f.orig ? 'Editar ideia' : 'Nova ideia'}</h3></div><button type="button" class="ib" data-a="fecha" aria-label="Fechar">${ic('x')}</button></header>
<form class="fm pg-fm pgm-fm" data-f="plPost" autocomplete="off" novalidate><div class="pgm-cps">
<div class="two"><label>Cliente<input name="c" data-cli="campo" value="${esc(f.cli)}" placeholder="Busque pelo nome do cliente" required${dis} role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off"></label><label>Dia<input type="date" name="d" value="${esc(f.data)}" required${dis}></label></div>
<fieldset class="pg-fs"${dis}><legend>Formato</legend><div class="pgm-fmts">${Object.entries(PG_T).map(([k, v]) => `<label class="pgm-fmt"><input type="radio" name="tp" value="${k}" data-ch="plTipo"${k === tp ? ' checked' : ''}><span>${ic(v.i)}${v.n}</span></label>`).join('')}</div></fieldset>
${tr ? '<p class="pg-h">Esse post já está no Instagram: cliente, dia e formato mudam na postagem.</p>' : ''}
<fieldset class="pg-fs"><legend>Objetivo</legend><div class="pgm-fmts plobs">${Object.entries(PG_OBJ).map(([k, v]) => `<label class="pgm-fmt"><input type="radio" name="ob" value="${k}" data-ch="plObj"${k === f.obj ? ' checked' : ''}><span><b>${k}</b><small>${esc(v.f)}</small></span></label>`).join('')}</div><p class="pg-h plobh" id="pl-obh">${esc(PG_OBJ[f.obj]?.h || '')}</p></fieldset>
<label><span>Tema <em class="pg-h">prato, promoção ou data</em></span><input name="pr" value="${esc(f.prato)}" placeholder="Ex: pizza de calabresa, Dia dos Namorados"></label>
<label>Gancho<input name="ga" value="${esc(f.gancho)}" maxlength="150" placeholder="A primeira frase, a que faz parar de rolar a tela"></label>
<label>Roteiro<textarea name="sc" rows="4" placeholder="Cena 1: a pizza saindo do forno">${esc(f.script)}</textarea></label>
<label><span>Referência <em class="pg-h">opcional</em></span><input name="lk" value="${esc(f.link)}" inputmode="url" placeholder="Link de um post parecido"></label>
<label><span>Notas <em class="pg-h">só a equipe vê</em></span><textarea name="no" rows="2" placeholder="Ex: gravar na sexta, antes do salão abrir">${esc(f.notas)}</textarea></label>
</div><div class="pgm-pe"><button type="button" class="bt sec" data-a="fecha">Cancelar</button><button class="bt ${f.po ? 'pgm-ok' : 'sec'}" type="submit">${f.orig ? 'Salvar mudanças' : 'Salvar ideia'}</button>${f.po ? '' : '<button type="button" class="bt pgm-ok" data-a="plMonta">Montar a postagem</button>'}</div></form></div></div>`, true, 'pgmod');
  if (!f.cli) $('#gav input[name="c"]')?.focus();
  const base = plSnap(); $('#gav').sujo = () => plF === f && plSnap() !== base;
}
const plGuia = () => { if (!plF) return; const g = $('#pl-guia'), h = $('#pl-obh'); if (g) g.innerHTML = plGuiaHtml(plF.obj, plF.tipo); if (h) h.textContent = PG_OBJ[plF.obj]?.h || ''; };
CH.plTipo = v => { if (!plF || !PG_T[v]) return; plF.tipo = v; $('#gav .pgm').dataset.t = v; plGuia(); };
CH.plObj = v => { if (plF) { plF.obj = v; plGuia(); } };
const plNovo = (k, data, tema = '') => { const x = k ? pgIdx().porK.get(k) : null, h = hojeStr();
  plAbre({id: pgId(), orig: null, cli: x ? x.nome : '', tipo: 'REELS', obj: '', data: data && data >= h ? data : h, prato: tema, gancho: '', script: '', link: '', notas: '', ig: null}); };
A.plNovo = k => plNovo(k, pgD);
A.plNovoDia = ds => plNovo(pgK || pgC, ds, pgDataDe(ds));
A.plEdit = id => { const p = posts.find(x => x.id === id); if (p) plAbre(pgDeP(p)); };
A.plMonta = () => plSalva(true);
SUB.plPost = () => plSalva(false);
async function plSalva(monta) {
  const f = plF, fm = $('#gav form[data-f="plPost"]'); if (!f || !fm || f.salvando) return;
  const fd = new FormData(fm), s = k => String(fd.get(k) || '').trim(), tr = !!f.ig;
  const cli = tr ? f.cli : s('c'), d = tr ? f.data : s('d'), tipo = tr ? f.tipo : fd.get('tp');
  const falta = [!cli && 'Cliente', !d && 'Dia', !PG_T[tipo] && 'Formato'].filter(Boolean);
  if (falta.length) return toast('Falta preencher: ' + falta.join(', '));
  const x = pgIdx().l.find(y => norm(y.nome) === norm(cli)); if (!x) return toast('Escolha um cliente da lista.');
  const doc = {restaurante: x.nome, tipo, dataPublicacao: d, objetivo: fd.get('ob') || null, pratoDestaque: s('pr') || null, gancho: s('ga'), script: s('sc') || null, link: s('lk') || null, notasInternas: s('no') || null};
  if (!f.orig) Object.assign(doc, {id: f.id, horario: null, legenda: '', imagens: null, criadoEm: Date.now()});
  f.salvando = true;
  try { await pjC('posts').doc(f.id).set(doc, {merge: true}); }
  catch (e) { f.salvando = false; return toast('Não deu pra salvar. Tente de novo.', 5000, 'error'); }
  plF = null; if (!f.po) pgGeral = [pgM = d.slice(0, 7), pgD = d]; // o calendário vai pro dia da ideia
  if (monta) return pgMontaDe({...(posts.find(y => y.id === f.id) || f.orig || {}), ...doc, id: f.id});
  fecha(); pjScheduleRender(); toast(f.po ? 'Roteiro atualizado' : f.orig ? 'Ideia atualizada' : 'Ideia salva no Planejamento');
}

CH.pgTipo = v => {
  if (!pgF || !PG_T[v]) return; pgF.tipo = v; $('#gav .pgm').dataset.t = v;
  $('#pg-lbleg').textContent = PG_T[v].l; $('#pg-arteh').textContent = PG_T[v].a; $('#pg-arq').multiple = v === 'CARROSSEL' || v === 'STORY'; $('#gav textarea[name="lg"]').required = v !== 'STORY';
  pgRefMid(pgF); pgCapaRef(pgF); pgMusRef(); pgIgTipo(v);
};
CH.pgRep = v => { $('#pg-qtd').hidden = !v; };
const pgChips = v => document.querySelectorAll('#gav .pg-chip').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
CH.pgHm = v => { pgChips(v); pgCelRef(); };
CH.pgDt = () => pgCelRef();
A.pgHora = v => { const i = $('#gav input[name="h"]'); i.value = v; pgChips(v); pgCelRef(); };
IN.pgleg = (v, el) => { const n = $('#pg-n'); n.textContent = pgConta(el.value); n.classList.toggle('warn', pgContaW(el.value)); pgCelRef(); };
IN.pgcel = (v, el) => { pgCelRef(); if (el?.name !== 'c') return; if (pgF?.igL && !pgF.igManual) pgIgEnche(pgF); pgHrsRef(); };
A.pgCelV = () => { const m = $('#gav .pgm'); if (m && m.classList.toggle('pv')) pgCelRef(); };
A.pgCopiaF = () => pgCopiar($('#gav textarea[name="lg"]')?.value, 'Legenda copiada', 'A legenda está em branco');
A.pgRmMid = i => { if (!pgF) return; pgF.imgs.splice(+i, 1); pgRefMid(pgF); };
A.pgUrl = () => {
  const i = $('#pg-url'), u = String(i?.value || '').trim(); if (!pgF || !u) return;
  if (!/^https:\/\//i.test(u)) return toast('Cole um link que comece com https. O Instagram não aceita link sem o s.');
  pgF.imgs.push(u); i.value = ''; pgRefMid(pgF);
};
A.pgMvMid = v => { const [i, d] = String(v).split(':').map(Number), l = pgF?.imgs, j = i + d; if (!l || j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; pgRefMid(pgF); };
document.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.id === 'pg-url') { e.preventDefault(); A.pgUrl(); } else if (e.target.id === 'pg-mq') { e.preventDefault(); clearTimeout(_pgMusT); pgMusBusca(pgF, e.target.value.trim()); } });

CH.pgArq = (v, el) => { const arqs = [...el.files]; el.value = ''; if (pgF) pgSobe(pgF, arqs); };
async function pgSobe(f, arqs) {
  const pasta = 'task_attachments/posts/' + pgSlug($('#gav input[name="c"]')?.value || ''), feed = f.tipo === 'FOTO' || f.tipo === 'CARROSSEL';
  await Promise.all(arqs.map(async file => {
    const mb = (file.size / 1048576).toFixed(1);
    if (file.size > 100 * 1048576) return toast('Arquivo maior que 100MB (' + mb + ' MB)');
    const ph = {_loading: true, _id: pgId(), _name: file.name, _isVid: file.type.startsWith('video/'), _sizeMb: mb};
    f.imgs.push(ph); pgRefMid(f);
    try {
      const j = await pgJpg(file, feed);
      const url = await pjUploadToStorage(j.file, pasta), i = f.imgs.indexOf(ph);
      if (i >= 0) f.imgs[i] = url; else return;
    } catch (e) {
      const i = f.imgs.indexOf(ph); if (i >= 0) f.imgs.splice(i, 1);
      if (pgAberto(f)) toast('Falhou ao subir: ' + (e && e.message || e));
    }
    if (pgAberto(f)) pgRefMid(f);
  }));
}
/* com o formulário aberto, arquivo solto em qualquer ponto da tela sobe como arte (e não abre no navegador); em cima da
   capa do Reels, vira a capa. Só arquivo: texto arrastado de um campo pro outro segue normal */
const pgZona = e => pgAberto(pgF) && e.dataTransfer?.types?.includes('Files') ? e.target.closest?.('#gav [data-pgdrop]') || $('#gav [data-pgdrop="arq"]') : null;
const pgZonaSai = () => document.querySelectorAll('#gav [data-pgdrop].over').forEach(x => x.classList.remove('over'));
document.addEventListener('dragover', e => { const z = pgZona(e); if (!z) return; e.preventDefault(); if (!z.classList.contains('over')) { pgZonaSai(); z.classList.add('over'); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) pgZonaSai(); });
document.addEventListener('drop', e => { const z = pgZona(e); if (!z) return; e.preventDefault(); pgZonaSai(); const fs = [...e.dataTransfer.files]; if (!fs.length) return; z.dataset.pgdrop === 'capa' ? pgCapaSobe(pgF, fs[0]) : pgSobe(pgF, fs); });
document.addEventListener('paste', e => {
  if (!pgF || $('#gav').hidden || !$('#pg-mid')) return;
  const fs = [...(e.clipboardData?.files || [])].filter(x => /^(image|video)\//.test(x.type)); if (!fs.length) return;
  e.preventDefault(); toast(fs.length > 1 ? fs.length + ' artes coladas. Subindo.' : 'Arte colada. Subindo.'); pgSobe(pgF, fs);
});

SUB.pgPost = async fd => {
  const f = pgF; if (!f || f.salvando) return;
  const s = k => String(fd.get(k) || '').trim(), tipo = fd.get('tp');
  if (f.imgs.some(u => typeof u !== 'string')) return toast('Espere a arte terminar de subir.');
  const falta = [!s('c') && 'Cliente', !s('d') && 'Dia', !s('lg') && tipo !== 'STORY' && 'Legenda', !PG_T[tipo] && 'Formato'].filter(Boolean);
  if (falta.length) return toast('Falta preencher: ' + falta.join(', '));
  const x = pgIdx().l.find(y => norm(y.nome) === norm(s('c')));
  if (!x) return toast('Escolha um cliente da lista.');
  /* o post como está agora no banco: o robô pode ter mudado o ig depois que o formulário abriu */
  const o = (f.orig && posts.find(p => p.id === f.id)) || f.orig || {}, imgs = f.imgs.filter(u => !u.startsWith('blob:'));
  const igFim = !!(o.ig && PG_IG_FIM[o.ig.estado]), igOn = !igFim && !!fd.get('igOn');
  const mus = f.mus && s('mu') ? f.mus : null, lk = tipo === 'STORY' ? s('igLink') : '', av = igOn && (fd.get('igModo') === 'aviso' || tipo === 'STORY' && !!(lk || mus));
  const colab = tipo === 'STORY' ? [] : [...new Set(s('igColab').split(/[\s,;]+/).map(u => u.replace(/^@/, '').toLowerCase()).filter(Boolean))], ruim = colab.find(u => !/^[a-z0-9._]{1,30}$/.test(u));
  if (igOn && colab.length > 3) return toast('O Instagram aceita até 3 colaboradores.');
  if (igOn && ruim) return toast(`Confira o perfil do colaborador: @${ruim}`);
  if (igOn && tipo === 'REELS' && colab.length && s('igTeste')) return toast('Reels de teste não aceita colaboradores. Tire um dos dois.');
  pgSomPara(); f.salvando = true;
  const ie = igOn && await pgIgConfere(f, tipo, s, imgs, av);
  if (ie) { f.salvando = false; return toast(ie, 6000); }
  const a = igOn && f.igL.find(y => y.igId === s('igConta'));
  /* toda opção vai escrita, mesmo vazia: o salvar junta com o ig que já está no banco, e o valor velho ficaria */
  const igDe = d => ({estado: 'agendado', contaId: a.igId, conta: '@' + a.igUsername, quando: pgIgMs(d, s('h')), linkStory: lk || null, por: meuUid() || null, erro: null, avisoArte: false,
    aviso: av, colab: colab.length ? colab : null, alt: tipo === 'FOTO' && s('igAlt') || null, capa: tipo === 'REELS' && f.igCapa || null, capaMs: tipo === 'REELS' && !f.igCapa && f.igCapaMs > 0 ? f.igCapaMs : null, feed: tipo !== 'REELS' || !!fd.get('igFeed'), teste: tipo === 'REELS' && s('igTeste') || null, tentando: null, video: null});
  /* objetivo, tema, gancho, roteiro, referência e notas são do planejamento: passam do jeito que vieram */
  const doc = {...o, id: f.id, restaurante: x.nome, tipo, objetivo: f.obj || null, dataPublicacao: s('d'), horario: s('h') || null, pratoDestaque: f.prato || null, gancho: f.gancho || '', script: f.script || null, legenda: s('lg'), notasInternas: f.notas || null, musica: s('mu') || null, musicaIg: mus ? {...mus} : null, link: f.link || null, capa: tipo === 'REELS' && f.igCapa || null, capaMs: tipo === 'REELS' && !f.igCapa && f.igCapaMs > 0 ? f.igCapaMs : null, imagens: imgs.length ? imgs : null, criadoEm: o.criadoEm || Date.now()};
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
  if (igOn) { const v = lote.length > 1, q = doc.ig.aviso ? (v ? 'No horário de cada um' : 'No horário') + ' chega o aviso no seu celular' : (v ? 'O primeiro sai' : 'Sai') + ` sozinho ${pgIgHora(doc.ig.quando)} em ${doc.ig.conta}` + (mus && (tipo === 'FOTO' || tipo === 'CARROSSEL') ? ', como Reels com a música' : '');
    return pgOk(v ? lote.length + ' posts agendados' : f.modo === 'edita' ? 'Post atualizado' : doc.ig.aviso ? 'Aviso agendado' : 'Agendado no Instagram', q + '.' + (imgs.length || doc.ig.aviso ? '' : ' Falta a arte: 2 horas antes chega um lembrete.')); }
  toast(lote.length > 1 ? lote.length + ' posts recorrentes criados' : pgIde(doc) ? 'Sem arte e sem legenda ainda é ideia: ficou no Planejamento' : f.modo === 'edita' && !pgIde(o) ? 'Post atualizado' : 'Pronto, agora está em Postagens');
};
