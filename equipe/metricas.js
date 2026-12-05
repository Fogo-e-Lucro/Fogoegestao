/* Métricas: Instagram, anúncios e Google numa tela só.
   Instagram e anúncios: funções de metricas_dados.js (copiadas do app de hoje, só leitura na Meta).
   Google: reaproveita google.js e google_dados.js, sem redeclarar nada. Todo nome novo começa com mt/MT.
   Nada é lido antes de abrir a tela. Grava só o instantâneo diário de seguidores (ig_follower_history),
   que o mtrFetchIg já faz, igual ao app de hoje. Nenhuma escrita na Meta, nenhuma análise por IA. */

/* estado de leitura em MT.d[chave]: undefined = não pediu, null = lendo, false = falhou (erro em d[chave+'E']) */
const MT = {aba: 'ig', per: 30, cli: '', st: undefined, erro: '', contas: [], d: {}, ger: 0, esc: '', logando: false, aviso: '', sdk: false};
const MT_ABAS = [['ig', 'Instagram'], ['ads', 'Anúncios'], ['google', 'Google']];
const MT_ANT = {7: 'a semana anterior', 30: 'os 30 dias anteriores', 90: 'os 90 dias anteriores'};
const MT_FMT = {Feed: ['image', '#0d9488'], Carrossel: ['images', '#2563eb'], Reels: ['film-reel', '#be185d'], Story: ['device-mobile', '#b45309']};
/* tipos de ação da Meta: os mesmos que o app de hoje soma (conversas) ou procura em ordem (seguidores) */
const MT_CONV = ['onsite_conversion.messaging_conversation_started_7d', 'onsite_conversion.total_messaging_connection'];
const MT_SEGUE = ['onsite_conversion.follow', 'follow', 'omni_follow', 'onsite_conversion.flow_complete', 'page_like', 'like'];

const mtFmt = n => { n = Math.round(n || 0); return n >= 10000 ? (n / 1000).toLocaleString('pt-BR', {maximumFractionDigits: 1}) + ' mil' : n.toLocaleString('pt-BR'); };
const mtNota = v => Number(v).toFixed(1).replace('.', ',');
const mtBrl = v => v >= 10000 ? 'R$ ' + (v / 1000).toLocaleString('pt-BR', {maximumFractionDigits: 1}) + ' mil' : 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const mtRs = v => 'R$ ' + v.toFixed(2).replace('.', ',');
const mtUser = s => String(s || '').trim().toLowerCase().replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/^@/, '').split(/[/?#\s]/)[0];
const mtOk = x => !!x && typeof x === 'object';
const mtSm = (xs, f) => xs.filter(mtOk).reduce((s, x) => s + (Number(f(x)) || 0), 0);
const mtRz = (n, d) => d > 0 ? n / d : 0;
const mtAv = (e, s) => avC(e.c || {nome: e.nome, logoUrl: e.conta?.pic || ''}, s);
const mtLab = (iso, sem) => sem ? cap(WD[(new Date(iso + 'T12:00:00').getDay() + 6) % 7]) : gmbDiaMes(iso);
const mtTokOk = () => { try { const e = +localStorage.getItem('metaTokenExpiry') || 0; return !!getSpToken() && (!e || e > Date.now()); } catch (_) { return false; } };
const mtErro = e => { const m = String(e?.message || e || '');
  return /failed to fetch|networkerror|load failed/i.test(m) ? 'Sem conexão com a Meta. Confira a internet e tente de novo.'
    : /token|session|oauth|expired|permission/i.test(m) ? 'A Meta recusou o acesso: ' + m + ' Se continuar, conecte de novo.' : 'A Meta respondeu: ' + m; };

/* leitura única por chave, no máximo 3 ao mesmo tempo (o Todos pede uma conta por vez pra não estourar o limite da Meta) */
let _mtAtivas = 0; const _mtFila = [];
function mtLe(k, fn, meta = true) {
  const d = MT.d; if (d[k] !== undefined) return d[k];
  d[k] = null;
  const fim = () => { _mtAtivas--; _mtFila.shift()?.(); pjScheduleRender(); };
  const roda = () => { _mtAtivas++; fn().then(v => { d[k] = v; }, e => { d[k] = false; d[k + 'E'] = meta ? mtErro(e) : String(e?.message || e); }).then(fim); };
  _mtAtivas < 3 ? roda() : _mtFila.push(roda);
  return d[k];
}
function mtZera() { MT.ger++; MT.st = undefined; MT.erro = ''; MT.contas = []; MT.d = {}; MT.esc = ''; _mtFila.length = 0; }

/* conectar a Meta: o mesmo caminho do app de hoje (SDK do Facebook, troca pelo token longo, token no navegador) */
async function mtGuardaToken(curto) {
  MT.aviso = '';
  try {
    const {token, expiresIn} = await spExchangeForLongLived(curto);
    localStorage.setItem('metaAccessToken', token);
    localStorage.setItem('metaTokenExpiry', String(Date.now() + expiresIn * 1000));
  } catch (e) { // igual ao app de hoje: se a troca falhar, guarda o token curto mesmo assim
    localStorage.setItem('metaAccessToken', curto);
    localStorage.removeItem('metaTokenExpiry');
    MT.aviso = 'Conectou, mas a troca pelo acesso de longa duração falhou. Esse acesso vale por poucas horas.';
  }
  mtZera();
}
async function mtLogin() {
  MT.logando = true; pjScheduleRender();
  try {
    await ensureFbSdk();
    if (!window.FB) throw new Error('O Facebook não carregou. Confira a internet e tente de novo.');
    FB.login(async r => {
      if (r.authResponse) { try { await mtGuardaToken(r.authResponse.accessToken); } catch (e) { showToast('error', e.message); } }
      else toast('Login cancelado ou negado.', 3500, 'warn');
      MT.logando = false; pjScheduleRender();
    }, {scope: SP_SCOPES, return_scopes: true, auth_type: 'rerequest'}); // rerequest reabre a escolha de páginas
  } catch (e) { MT.logando = false; showToast('error', e.message); pjScheduleRender(); }
}

/* páginas com Instagram profissional da conta conectada: a mesma chamada do app de hoje, sem o token das páginas (a tela não usa) */
async function mtCarregaContas() {
  const ger = MT.ger; MT.st = null; MT.erro = '';
  try {
    const r = await fetch(`https://graph.facebook.com/v25.0/me/accounts?fields=id,name,instagram_business_account{id,name,username,profile_picture_url}&limit=50&access_token=${getSpToken()}`);
    const d = await r.json();
    if (d.error) throw new Error(d.error.message);
    if (ger !== MT.ger) return;
    MT.contas = (d.data || []).filter(p => p.instagram_business_account).map(p => { const ig = p.instagram_business_account; return {pageName: p.name, igId: ig.id, igUsername: ig.username || ig.name || p.name, pic: ig.profile_picture_url || ''}; });
    MT.st = true;
  } catch (e) { if (ger !== MT.ger) return; MT.st = false; MT.erro = mtErro(e); }
  pjScheduleRender();
}

/* cliente do app que combina com a conta: @ do cadastro (campo ig) ou o mesmo nome */
const mtCliDe = a => { const u = mtUser(a.igUsername); return (u && _bdClientes.find(c => mtUser(c.ig) === u)) || cliPorNome(a.pageName) || cliPorNome(a.igUsername) || null; };

/* uma linha por cliente (ou por conta/perfil sem cliente): é o que o seletor mostra */
function mtEnts() {
  const g = MT.aba === 'google', usado = new Set(), out = [];
  const nova = (c, ig, o) => { const id = c && !usado.has(c.id) ? c.id : ig; if (c) usado.add(c.id); out.push({id, c, ...o, nome: c ? nomeCli(c) : o.nome}); };
  if (g) GM.perfis.forEach(l => nova(cliPorNome(l.title), 'g:' + gmId(l), {nome: l.title || 'Perfil', loc: l}));
  else MT.contas.forEach(a => nova(mtCliDe(a), 'ig:' + a.igId, {nome: '@' + a.igUsername, conta: a}));
  const c = MT.cli && !out.some(e => e.id === MT.cli) ? cliPorId(MT.cli) : null; // cliente escolhido que não tem conta nesta aba
  if (c) out.push({id: c.id, nome: nomeCli(c), c});
  return out.sort((a, b) => a.nome.localeCompare(b.nome));
}

/* ---------- peças ---------- */
/* md: 0 = quanto mais, melhor; 1 = quanto menos, melhor; 2 = neutro. b indefinido = sem período anterior pra comparar */
function mtKpi(rot, val, a, b, md = 0, extra) {
  const p = b > 0 ? Math.round((a - b) / b * 100) : null, cl = p === null || md === 2 || !p ? '' : (md === 1 ? p < 0 : p > 0) ? 'bom' : 'ruim';
  const d = extra !== undefined ? extra : b === undefined ? '' : p === null ? (a || b ? 'antes: ' + mtFmt(b) : '') : p === 0 ? 'sem mudança' : (p > 0 ? '+' : '') + p + '% sobre ' + MT_ANT[MT.per];
  return `<div class="kpi"><div><span>${rot}</span><b>${val}</b><small${cl ? ` class="${cl}"` : ''}>${d}</small></div></div>`;
}
const mtCard = (cor, ico, t, p, bt) => `<div class="card gcx"><span class="ajc" style="--c:${cor}">${ic(ico)}</span><div><h3>${t}</h3><p>${esc(p)}</p></div>${bt}</div>`;
/* aviso do que ainda está chegando e do que falhou, com "Tentar de novo" */
function mtPend(ks, onde) {
  const xs = ks.map(k => MT.d[k]), pend = xs.filter(x => x === null || x === undefined).length, fal = ks.find(k => MT.d[k] === false);
  return (pend ? `<p class="fnota spn">Buscando os números ${onde} (${ks.length - pend} de ${ks.length}).</p>` : '')
    + (fal ? `<p class="fnota">${esc(MT.d[fal + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>` : '');
}

/* gráfico de barras: aceita valores negativos; a última barra é a destacada */
function mtBarras(v, lab, titulo) {
  const W = 600, H = 210, L = 52, Rr = 8, T = 14, B = 28, n = v.length, hi = Math.max(1, ...v), lo = Math.min(0, ...v);
  const p = 10 ** Math.floor(Math.log10((hi - lo) / 3)), st = Math.max(1, [1, 2, 5, 10].map(k => k * p).find(s => (hi - lo) / s <= 4));
  const mx = Math.ceil(hi / st) * st, mn = Math.floor(lo / st) * st, y = q => T + (mx - q) / (mx - mn) * (H - T - B), tk = [];
  for (let q = mn; q <= mx; q += st) tk.push(q);
  const bw = (W - L - Rr) / n, gap = Math.min(bw * .28, 10), cada = Math.max(1, Math.ceil((Math.max(...lab.map(s => s.length)) * 7 + 8) / bw));
  return `<svg class="gn" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}">${tk.map(q => `<line x1="${L}" x2="${W - Rr}" y1="${y(q).toFixed(1)}" y2="${y(q).toFixed(1)}"/><text x="${L - 8}" y="${(y(q) + 4).toFixed(1)}" text-anchor="end">${mtFmt(q)}</text>`).join('')}${v.map((x, i) => `<rect${i === n - 1 ? ' class="ul"' : ''} x="${(L + i * bw + gap / 2).toFixed(1)}" y="${Math.min(y(x), y(0)).toFixed(1)}" width="${(bw - gap).toFixed(1)}" height="${Math.abs(y(0) - y(x)).toFixed(1)}" rx="3"/>`).join('')}${lab.map((s, i) => (n - 1 - i) % cada ? '' : `<text x="${(L + (i + .5) * bw).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(s)}</text>`).join('')}</svg>`;
}

/* ---------- Instagram ---------- */
/* ganho de seguidores por dia: [[dia, ganho]]. Com histórico próprio (períodos longos) os pontos são a contagem do dia, então o ganho é a diferença */
function mtSerie(fc) {
  const vs = fc?.values || [], dia = x => String(x.end_time).slice(0, 10);
  return fc?.source === 'history' ? vs.slice(1).map((x, i) => [dia(x), x.value - vs[i].value]) : vs.map(x => [dia(x), x.value || 0]);
}
const mtJunta = ls => { const m = {}; ls.forEach(s => s.forEach(([d, v]) => { m[d] = (m[d] || 0) + v; })); return Object.entries(m).sort((a, b) => a[0] < b[0] ? -1 : 1); };
const mtAgrupa = (s, g = Math.ceil(s.length / 14)) => s.length <= 31 ? [s, 1] : [Array.from({length: Math.ceil(s.length / g)}, (_, i) => { const c = s.slice(i * g, i * g + g); return [c[c.length - 1][0], c.reduce((t, x) => t + x[1], 0)]; }), g];
const mtForma = p => p.media_product_type === 'REELS' ? 'Reels' : p.media_product_type === 'STORY' ? 'Story' : p.media_type === 'CAROUSEL_ALBUM' ? 'Carrossel' : 'Feed';

function mtIgK(e, ant) {
  const r = mtrGetDateRange(MT.per, ant ? MT.per : 0), k = `ig|${e.conta.igId}|${MT.per}|${ant ? 'a' : 'p'}`;
  mtLe(k, () => mtrFetchIg(e.conta.igId, getSpToken(), r.since, r.until));
  return k;
}
function mtVIg(ents, sel) {
  if (sel && !sel.conta) return `<p class="vz">${esc(sel.nome)} não tem Instagram ligado à conta da Meta conectada.</p>`;
  const L = sel ? [sel] : ents.filter(e => e.conta);
  if (!L.length) return '<p class="vz">A conta da Meta conectada não tem nenhum Instagram profissional ligado a uma página.</p>';
  const kp = L.map(e => mtIgK(e, false)), ka = L.map(e => mtIgK(e, true)), X = kp.map(k => MT.d[k]), Y = ka.map(k => MT.d[k]);
  const tot = (xs, k) => mtSm(xs, x => x[k]?.total), todos = X.every(mtOk) && Y.every(mtOk), vi = k => X.some(mtOk) ? mtFmt(tot(X, k)) : X.includes(false) ? '-' : gmCarr;
  const kpi = (rot, k) => mtKpi(rot, vi(k), tot(X, k), todos ? tot(Y, k) : undefined);
  const seg = tot(X, 'followers_count'), gan = tot(X, 'follower_count'), temGan = X.some(x => x?.follower_count?.values?.length);
  const parcial = X.some(x => x?.follower_count?._partial || x?.follower_count?.source === 'api_partial'), pg = seg - gan > 0 ? gan / (seg - gan) * 100 : null;
  const kSeg = `<div class="kpi"><div><span>Seguidores</span><b>${vi('followers_count')}</b><small class="${gan > 0 ? 'bom' : gan < 0 ? 'ruim' : ''}">${temGan && pg !== null ? (gan > 0 ? '+' : '') + mtNota(pg) + '% no período' : ''}</small></div></div>`;
  const kGan = mtKpi('Seguidores ganhos', X.some(mtOk) ? (gan > 0 ? '+' : '') + mtFmt(gan) : vi('x'), gan, todos && !parcial && Y.some(y => y.follower_count?.values?.length) ? tot(Y, 'follower_count') : undefined, 0,
    X.some(mtOk) && !temGan ? 'sem número no Instagram' : parcial ? 'só parte do período' : undefined);
  const [serie, g] = mtAgrupa(mtJunta(X.filter(mtOk).map(x => mtSerie(x.follower_count)))), tg = g > 1 ? `Ganho de seguidores a cada ${g} dias` : 'Ganho de seguidores por dia';
  const graf = serie.length > 1 ? mtBarras(serie.map(s => s[1]), serie.map(s => mtLab(s[0], MT.per === 7 && g === 1)), tg)
    : `<p class="vz">${X.some(mtOk) ? 'O Instagram não devolveu o ganho por dia. Contas com menos de 100 seguidores não têm esse número.' : 'Buscando os números.'}</p>`;
  let corpo = `<div class="kpis">${kSeg}${kGan}${kpi('Alcance', 'reach')}${kpi('Contas engajadas', 'accounts_engaged')}${kpi('Interações', 'total_interactions')}${kpi('Visualizações', 'views')}${kpi('Visitas ao perfil', 'profile_views')}${kpi('Cliques no link', 'website_clicks')}</div>`;
  const cg = `<div class="card"><div class="ch"><h3>${tg}</h3><small>últimos ${MT.per} dias</small></div>${graf}</div>`;
  if (sel) {
    const r = mtrGetDateRange(MT.per), kpo = `po|${sel.conta.igId}|${MT.per}`, po = mtLe(kpo, () => mtrFetchPostsAndStories(sel.conta.igId, getSpToken(), r.since, r.until));
    const itens = mtOk(po) ? [...po.posts, ...po.stories].filter(p => p.insights?.reach != null) : [];
    const med = Object.keys(MT_FMT).map(f => { const l = itens.filter(p => mtForma(p) === f); return [f, l.length ? l.reduce((s, p) => s + p.insights.reach, 0) / l.length : null]; }).filter(x => x[1] !== null), mx = Math.max(1, ...med.map(x => x[1]));
    const fm = po === undefined || po === null ? '<p class="vz spn">Buscando os posts.</p>' : po === false ? `<p class="vz">${esc(MT.d[kpo + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>`
      : med.length ? `<p class="sb">Quanto cada post alcança, em média</p><div class="mfm">${med.map(([f, v]) => `<div><span>${ic(MT_FMT[f][0])}${f}</span><div class="barra"><span style="width:${Math.round(v / mx * 100)}%;--c:${MT_FMT[f][1]}"></span></div><b>${mtFmt(v)}</b></div>`).join('')}</div>` : '<p class="vz">Nenhum post com número nesse período.</p>';
    const top = mtOk(po) ? po.posts.filter(p => p.insights?.reach != null && (p.thumbnail_url || p.media_url)).sort((a, b) => b.insights.reach - a.insights.reach).slice(0, 4) : [];
    corpo += `<div class="mdu">${cg}<div class="card"><div class="ch"><h3>Alcance médio por formato</h3></div>${fm}</div></div>
<div class="card"><div class="ch"><h3>Posts que mais alcançaram</h3><small>últimos ${MT.per} dias</small></div>${top.length ? `<div class="mtop">${top.map(p => `<a class="mfc" href="${esc(p.permalink)}" target="_blank" rel="noopener"><img src="${esc(p.thumbnail_url || p.media_url)}" alt="" referrerpolicy="no-referrer" loading="lazy"><span class="pill">${ic(MT_FMT[mtForma(p)][0])}${mtForma(p)}</span><b>${esc((p.caption || '').split('\n')[0].slice(0, 70) || 'Sem legenda')}</b><small>${mtFmt(p.insights.reach)} de alcance · ${gmbDiaMes(String(p.timestamp).slice(0, 10))}</small></a>`).join('')}</div>` : `<p class="vz">${po ? 'Nenhum post no ar nesse período.' : 'Buscando os posts.'}</p>`}</div>`;
  } else {
    const al = i => mtOk(X[i]) ? X[i].reach?.total || 0 : -1, ord = L.map((e, i) => i).sort((a, b) => al(b) - al(a) || L[a].nome.localeCompare(L[b].nome)), mx = Math.max(1, ...L.map((e, i) => al(i)));
    corpo += cg + `<div><div class="sep"><b>Por cliente</b><span>últimos ${MT.per} dias</span></div><div class="cls mrk">${ord.map(i => { const e = L[i], x = X[i], ok = mtOk(x);
      return `<a class="clr" href="#metricas" data-a="mcli" data-v="${esc(e.id)}">${mtAv(e, 44)}<div class="c2"><b>${esc(e.nome)}</b><p>${ok ? mtFmt(x.followers_count?.total) + ' seguidores' : x === false ? 'Não veio' : 'Buscando'}</p></div><div class="c3"><small>Alcance</small><span class="num">${ok ? mtFmt(al(i)) : '-'}</span><div class="barra"><span style="width:${ok ? Math.round(al(i) / mx * 100) : 0}%"></span></div></div><div class="c4"><small>Seguidores ganhos</small><span class="num">${ok && x.follower_count?.values?.length ? (x.follower_count.total > 0 ? '+' : '') + mtFmt(x.follower_count.total) : '-'}</span></div><span class="lk">Ver${ic('caret-right')}</span></a>`; }).join('')}</div></div>`;
  }
  return corpo + mtPend([...kp, ...ka], 'na Meta') + (parcial ? '<p class="fnota">O Instagram só entrega o ganho de seguidores dos últimos 30 dias. Nos períodos maiores, o número vem do histórico que o app guarda a cada dia e fica completo com o uso.</p>' : '');
}

/* ---------- Anúncios ---------- */
const mtAc = (r, ts) => ts.reduce((s, t) => s + (parseFloat((r.actions || []).find(a => a.action_type === t)?.value) || 0), 0);
const mtAdN = r => ({inv: +r.spend || 0, alc: +r.reach || 0, imp: +r.impressions || 0, cli: +r.inline_link_clicks || 0, con: mtAc(r, MT_CONV), seg: MT_SEGUE.map(t => mtAc(r, [t])).find(v => v) || 0});
const mtObj = o => /MESSAGE|ENGAGEMENT/.test(o) ? ['chat-circle-text', '#15803d'] : /TRAFFIC|SALES|CONVERSION|LINK/.test(o) ? ['storefront', '#2563eb'] : /AWARENESS|REACH|VIDEO|FOLLOW|PROFILE/.test(o) ? ['instagram-logo', '#be185d'] : ['megaphone', '#475569'];
function mtAdK(e, adId, ant) {
  const r = mtrGetDateRange(MT.per, ant ? MT.per : 0), k = `ad|${adId}|${MT.per}|${ant ? 'a' : 'p'}`;
  mtLe(k, () => mtrFetchAds(adId, getSpToken(), r.since, r.until).then(v => v || {}));
  return k;
}
/* escolher a conta de anúncios de um Instagram: guarda no navegador, igual ao app de hoje (mtrAdDoIg) */
function mtEscolhe(e) {
  const k = 'adc', cs = mtLe(k, () => mtrFetchAdAccounts(getSpToken()));
  if (cs === null || cs === undefined) return '<p class="vz spn">Buscando as contas de anúncios.</p>';
  if (cs === false) return `<p class="vz">${esc(MT.d[k + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>`;
  return cs.length ? `<select class="slc" data-ch="mtad" data-ig="${esc(e.conta.igId)}" aria-label="Conta de anúncios"><option value="">Escolher a conta de anúncios</option>${opts(cs.map(a => [a.id, a.name]), mtrPorIg('mtrAdDoIg')[e.conta.igId])}</select>`
    : '<p class="vz">A conta da Meta conectada não tem conta de anúncios ativa.</p>';
}
function mtVAds(ents, sel) {
  if (sel && !sel.conta) return `<p class="vz">${esc(sel.nome)} não tem Instagram ligado à conta da Meta conectada.</p>`;
  const mapa = mtrPorIg('mtrAdDoIg'), L = sel ? [sel] : ents.filter(e => e.conta), com = L.filter(e => mapa[e.conta.igId]), sem = L.filter(e => !mapa[e.conta.igId]);
  if (sel && !com.length) return `<div class="card gcx"><span class="ajc" style="--c:#2563eb">${ic('megaphone')}</span><div><h3>Sem conta de anúncios</h3><p>${esc(sel.nome)} ainda não tem conta de anúncios ligada.</p></div>${MT.esc === sel.conta.igId ? mtEscolhe(sel) : `<button class="bt pri" data-a="mads" data-v="${esc(sel.conta.igId)}">${ic('plug')}Conectar conta</button>`}</div>`;
  if (!com.length) return '<p class="vz">Nenhum cliente tem conta de anúncios ligada ainda. Escolha um cliente pra ligar a conta dele.</p>';
  const kp = com.map(e => mtAdK(e, mapa[e.conta.igId], false)), ka = com.map(e => mtAdK(e, mapa[e.conta.igId], true)), X = kp.map(k => MT.d[k]), Y = ka.map(k => MT.d[k]);
  const N = xs => xs.filter(mtOk).map(mtAdN), sm = (xs, k) => N(xs).reduce((s, n) => s + n[k], 0), todos = X.every(mtOk) && Y.every(mtOk), ok = X.some(mtOk);
  const f = (xs, k) => ok || xs !== X ? sm(xs, k) : 0, v = (fmt, a, c) => ok ? (c === undefined ? fmt(a) : c) : X.includes(false) ? '-' : gmCarr;
  const T = {inv: sm(X, 'inv'), alc: sm(X, 'alc'), imp: sm(X, 'imp'), cli: sm(X, 'cli'), con: sm(X, 'con'), seg: sm(X, 'seg')}, P = {inv: sm(Y, 'inv'), alc: sm(Y, 'alc'), imp: sm(Y, 'imp'), cli: sm(Y, 'cli'), con: sm(Y, 'con'), seg: sm(Y, 'seg')};
  const kk = (rot, a, b, txt, md = 0) => mtKpi(rot, ok ? txt : X.includes(false) ? '-' : gmCarr, a, todos ? b : undefined, md);
  let corpo = `<div class="kpis">${kk('Investido', T.inv, P.inv, mtBrl(T.inv), 2)}${kk('Pessoas alcançadas', T.alc, P.alc, mtFmt(T.alc))}${kk('Cliques no link', T.cli, P.cli, mtFmt(T.cli))}${kk('Custo por clique', mtRz(T.inv, T.cli), mtRz(P.inv, P.cli), T.cli ? mtRs(T.inv / T.cli) : '-', 1)}${kk('Conversas no WhatsApp', T.con, P.con, mtFmt(T.con))}${kk('Custo por conversa', mtRz(T.inv, T.con), mtRz(P.inv, P.con), T.con ? mtRs(T.inv / T.con) : '-', 1)}${kk('Taxa de clique', mtRz(T.cli, T.imp) * 100, mtRz(P.cli, P.imp) * 100, mtNota(mtRz(T.cli, T.imp) * 100) + '%')}${kk('Seguidores pelos anúncios', T.seg, P.seg, mtFmt(T.seg))}</div>`;
  if (sel) {
    const adId = mapa[sel.conta.igId], r = mtrGetDateRange(MT.per), kc = `cp|${adId}|${MT.per}`, cp = mtLe(kc, () => mtrFetchCampaigns(adId, getSpToken(), r.since, r.until));
    // ponytail: mostra as 10 campanhas que mais gastaram; o app de hoje lista até 50 e deixa fixar, filtrar e abrir cada uma
    const ls = mtOk(cp) ? cp.filter(c => c.insights || c.effective_status === 'ACTIVE').sort((a, b) => (+b.insights?.spend || 0) - (+a.insights?.spend || 0)).slice(0, 10) : [];
    corpo += `<div><div class="sep"><b>Campanhas</b><span>últimos ${MT.per} dias</span></div>${MT.esc === sel.conta.igId ? `<div class="card gcx"><div><h3>Conta de anúncios</h3><p>Escolha qual conta de anúncios é de ${esc(sel.nome)}.</p></div>${mtEscolhe(sel)}</div>` : ''}${cp === undefined || cp === null ? '<p class="vz spn">Buscando as campanhas.</p>' : cp === false ? `<p class="vz">${esc(MT.d[kc + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>`
      : ls.length ? `<div class="cls">${ls.map(c => { const n = c.insights ? mtAdN(c.insights) : {inv: 0, con: 0, seg: 0, cli: 0}, [i, cor] = mtObj(c.objective || ''), at = c.effective_status === 'ACTIVE', q = n.con ? ['Conversas', n.con] : n.seg ? ['Seguidores', n.seg] : ['Cliques no link', n.cli];
        return `<div class="clr"><span class="ajc" style="--c:${cor}">${ic(i)}</span><div class="c2"><b>${esc(c.name)}</b><p><i class="dot" style="--e:${at ? '#15803d' : '#86868b'}"></i>${at ? 'Ativa' : 'Pausada'}</p></div><div class="c3"><small>Investido</small><span class="num">${mtBrl(n.inv)}</span></div><div class="c4"><small>${q[0]}</small><span class="num">${mtFmt(q[1])}</span>${q[1] ? `<small>${mtRs(n.inv / q[1])} cada</small>` : ''}</div><span></span></div>`; }).join('')}</div>` : '<p class="vz">Nenhuma campanha com gasto nesse período.</p>'}
<p class="fnota"><button class="u" data-a="mads" data-v="${esc(sel.conta.igId)}">Trocar a conta de anúncios</button></p></div>`;
  } else {
    const inv = i => mtOk(X[i]) ? mtAdN(X[i]).inv : -1, ord = com.map((e, i) => i).sort((a, b) => inv(b) - inv(a) || com[a].nome.localeCompare(com[b].nome));
    corpo += `<div><div class="sep"><b>Por cliente</b><span>últimos ${MT.per} dias</span></div><div class="cls mrk">${ord.map(i => { const e = com[i], x = X[i], n = mtOk(x) ? mtAdN(x) : null;
      return `<a class="clr" href="#metricas" data-a="mcli" data-v="${esc(e.id)}">${mtAv(e, 44)}<div class="c2"><b>${esc(e.nome)}</b><p>${n ? mtFmt(n.alc) + ' pessoas alcançadas' : x === false ? 'Não veio' : 'Buscando'}</p></div><div class="c3"><small>Investido</small><span class="num">${n ? mtBrl(n.inv) : '-'}</span></div><div class="c4"><small>Custo por conversa</small><span class="num">${n && n.con ? mtRs(n.inv / n.con) : '-'}</span></div><span class="lk">Ver${ic('caret-right')}</span></a>`; }).join('')}</div>${sem.length ? `<p class="vz">Sem conta de anúncios ligada: ${esc(sem.map(e => e.nome).join(', '))}. Escolha o cliente pra ligar a conta.</p>` : ''}</div>`;
  }
  return corpo + mtPend([...kp, ...ka], 'na Meta');
}

/* ---------- Google ---------- */
/* os números vêm de gmNumDados com o mesmo período do Google em google.js, então as duas telas dividem a leitura guardada */
function mtVGoogle(ents, sel) {
  if (sel && !sel.loc) return `<p class="vz">${esc(sel.nome)} não tem perfil no Google ligado.</p>`;
  const L = sel ? [sel] : ents.filter(e => e.loc), N = MT.per, ontem = gmbMaisDias(mtrFmtLocalDate(new Date()), -1), desde = gmbMaisDias(ontem, -(2 * N + 5));
  const ks = L.map(e => { const k = `gn|${gmId(e.loc)}|${N}`; mtLe(k, () => gmNumDados(e.loc, desde, ontem).catch(er => { throw new Error(gmbErroNumeros(er, e.loc)); }), false); return k; });
  const V = ks.map(k => { const x = MT.d[k]; if (!mtOk(x)) return null; const fim = gmbUltimoDia(x, ontem), ini = gmbMaisDias(fim, 1 - N); return {a: gmbSomar(x, ini, fim), b: gmbSomar(x, gmbMaisDias(ini, -N), gmbMaisDias(ini, -1))}; });
  const tem = V.filter(Boolean), todos = tem.length === L.length, t = (k, w) => tem.reduce((s, y) => s + y[w][k], 0);
  const kg = (rot, k) => mtKpi(rot, tem.length ? mtFmt(t(k, 'a')) : ks.some(q => MT.d[q] === false) ? '-' : gmCarr, t(k, 'a'), todos ? t(k, 'b') : undefined);
  let corpo = `<div class="kpis">${kg('Visualizações do perfil', 'views')}${kg('Ligações', 'callClicks')}${kg('Pedidos de rota', 'directionRequests')}${kg('Cliques no site', 'websiteClicks')}</div>`;
  if (sel) corpo += `<div class="card"><div class="ch"><h3>Evolução da nota</h3><a class="u" href="#google-${esc(gmId(sel.loc))}">Abrir o perfil no Google</a></div>${gmGrafNota(sel.loc)}</div>`;
  else corpo += `<div><div class="sep"><b>Por perfil</b><span>últimos ${N} dias</span></div><div class="cls">${L.map((e, i) => { const r = gmRes(e.loc), y = V[i];
    return `<a class="clr" href="#google-${esc(gmId(e.loc))}">${mtAv(e, 44)}<div class="c2"><b>${esc(e.nome)}</b><p>${r.media ? mtNota(r.media) + ' ' + gmEst(r.media) : 'Sem nota'}</p></div><div class="c3"><small>Visualizações</small><span class="num">${y ? mtFmt(y.a.views) : '-'}</span></div><div class="c4"><small>Ligações</small><span class="num">${y ? mtFmt(y.a.callClicks) : '-'}</span></div><span class="lk">Abrir${ic('caret-right')}</span></a>`; }).join('')}</div></div>`;
  return corpo + mtPend(ks, 'no Google') + '<p class="fnota">O Google fecha cada dia com uns 3 dias de atraso.</p>';
}

/* ---------- a tela ---------- */
function mtConexao(g, tok) {
  if (g) return GM.st !== false ? '<p class="vz spn">Buscando os perfis da conta Google.</p>'
    : mtCard('#2563eb', 'google-logo', 'Conta Google', GM.erro || 'Conecte a conta Google que administra os perfis.', `<button class="bt sec" data-a="mtatu">${ic('arrows-clockwise')}Tentar de novo</button><button class="bt pri" data-a="gconectar">${ic('plug')}Conectar conta Google</button>`);
  const bt = `<button class="bt pri" data-a="mtlogin"${MT.logando ? ' disabled' : ''}>${ic('plug')}${MT.logando ? 'Conectando' : tok ? 'Conectar de novo' : 'Conectar com a Meta'}</button>`;
  if (!tok) return mtCard('#2563eb', 'instagram-logo', 'Conta da Meta', MT.aviso || 'Conecte a conta da Meta que administra as páginas e os anúncios dos clientes. Cada pessoa conecta uma vez em cada navegador.', bt);
  return MT.st !== false ? '<p class="vz spn">Buscando as contas do Instagram.</p>'
    : mtCard('#2563eb', 'instagram-logo', 'Conta da Meta', MT.erro, `<button class="bt sec" data-a="mttent">${ic('arrows-clockwise')}Tentar de novo</button>${bt}`);
}

R.metricas = () => {
  const g = MT.aba === 'google', tok = mtTokOk();
  if (g) { if (GM.st === undefined) gmCarregaPerfis(); }
  else if (tok && MT.st === undefined) mtCarregaContas();
  if (!g && !tok && !MT.sdk) { MT.sdk = true; ensureFbSdk().catch(() => {}); } // o popup do Facebook abre mais rápido com o SDK já carregado
  const pronto = g ? GM.st === true : tok && MT.st === true, ents = pronto ? mtEnts() : [], sel = ents.find(e => e.id === MT.cli) || null;
  const corpo = !pronto ? mtConexao(g, tok) : g ? mtVGoogle(ents, sel) : MT.aba === 'ig' ? mtVIg(ents, sel) : mtVAds(ents, sel);
  sec('metricas').innerHTML = `<div class="topo"><div><h2>Métricas</h2><p>${esc(sel ? sel.nome : 'Todos os clientes')}, últimos ${MT.per} dias</p></div>${pronto ? `<div class="mbar"><select class="slc" data-ch="mc" aria-label="Cliente"><option value="">Todos os clientes</option>${opts(ents.map(e => [e.id, e.nome]), sel?.id)}</select><div class="segc" role="tablist">${[7, 30, 90].map(d => `<button class="${MT.per === d ? 'on' : ''}" role="tab" aria-selected="${MT.per === d}" data-a="mp" data-v="${d}">${d} dias</button>`).join('')}</div><button class="bt sec" data-a="mtatu">${ic('arrows-clockwise')}Atualizar</button></div>` : ''}</div>
<div class="abas-w"><div class="abas" role="tablist">${MT_ABAS.map(([k, n]) => `<button class="${MT.aba === k ? 'on' : ''}" role="tab" aria-selected="${MT.aba === k}" data-a="mab" data-v="${k}">${n}</button>`).join('')}</div></div>
<div class="mgr">${corpo}</div>`;
};

A.mp = v => { MT.per = +v; pjScheduleRender(); };
A.mab = v => { MT.aba = v; pjScheduleRender(); };
CH.mc = v => { MT.cli = v; pjScheduleRender(); };
A.mcli = v => { MT.cli = v; pjScheduleRender(); scrollTo(0, 0); };
A.mads = v => { MT.esc = v; pjScheduleRender(); };
CH.mtad = (v, el) => { if (v) mtrGuardarPorIg('mtrAdDoIg', el.dataset.ig, v); MT.esc = ''; pjScheduleRender(); };
A.mtlogin = () => { if (!MT.logando) mtLogin(); };
A.mttent = () => { for (const k of Object.keys(MT.d)) if (MT.d[k] === false) { delete MT.d[k]; delete MT.d[k + 'E']; } if (MT.st === false) MT.st = undefined; pjScheduleRender(); };
A.mtatu = () => { if (MT.aba === 'google') A.gatu(); else { mtZera(); pjScheduleRender(); } };
