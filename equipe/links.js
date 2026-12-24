/* Links: as páginas de link da bio dos clientes. Números e pixel vêm de /api/bio (serviço fgcron); período, comparação e
   desenhos são os da Métricas (metricas.js, carregado antes), só que aqui os atalhos incluem hoje. */
const LK_API = 'https://api.fogoegestao.com.br/api/bio';
document.head.insertAdjacentHTML('beforeend', `<style id="lk-css">
.lk-tb{width:100%;border-collapse:collapse;margin-top:14px;font-size:14.5px}
.lk-tb th,.lk-tb td{padding:10px 0 10px 14px;text-align:right;font-variant-numeric:tabular-nums}
.lk-tb th:first-child{text-align:left;padding-left:0;font-weight:500;width:99%;overflow-wrap:anywhere}
.lk-tb thead th{padding-top:0;font-size:12.5px;font-weight:500;color:var(--g1);white-space:nowrap}
.lk-tb tbody tr+tr>*{border-top:1px solid var(--ln)}.lk-tb td{font-weight:600}.lk-tb .mt-hb{margin-top:7px}
.lk-mp{display:grid;grid-template-columns:32px repeat(24,minmax(0,1fr));gap:2px;align-items:center;margin-top:18px}
.lk-mp span,.lk-mp small{font-size:11.5px;color:var(--g1);line-height:1}.lk-mp small{grid-column:span 6;margin-top:5px}
.lk-mp i{aspect-ratio:1;border-radius:3px;background:var(--s2,#ececf0)}.lk-mp i[style]{background:var(--mt-a);opacity:var(--o)}
.lk-mp i:hover{outline:2px solid var(--ink)}
.lk-h{overflow-wrap:anywhere}.lk-h4{margin:30px 0 0;font-size:14px;font-weight:600}
.lk-ev{margin:8px 0 0;padding:0;list-style:none;font-size:14px}.lk-ev li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--ln)}.lk-ev small{color:var(--g1)}
.lk-2c{align-items:start}.lk-2c>div{display:grid;grid-template-columns:minmax(0,1fr);gap:inherit}.lk-2c .mtc{margin:0}
@media(min-width:901px){.lk-ks{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:900px){.lk-ks>:last-child{grid-column:1/-1}}
@media(min-width:1101px){.mt-rr:has(.c4+.c4){grid-template-columns:28px 44px minmax(0,1.3fr) minmax(0,.9fr) minmax(0,.5fr) minmax(0,.5fr) 18px}}
.lk-ds{margin:10px 0 0;padding:0;list-style:none;font-size:14.5px}.lk-ds li{display:grid;grid-template-columns:128px minmax(0,1fr) auto;gap:4px 14px;align-items:baseline;padding:11px 0;border-top:1px solid var(--ln)}.lk-ds li:first-child{border:0}
.lk-ds b{font-weight:500}.lk-ds b small{margin-left:7px;font-weight:600;color:var(--mt-a)}.lk-ds p{margin:0;font-weight:600;overflow-wrap:anywhere}.lk-ds p+p{margin-top:6px}.lk-ds p small{display:block;font-weight:400;color:var(--g1)}.lk-ds .nada{font-weight:400;color:var(--g1);text-align:left}.lk-ds span{display:flex;align-items:baseline;gap:14px;white-space:nowrap}
.lk-nm{min-width:0;margin:0;padding:0;border:0}.lk-nm:not([hidden]){display:grid;gap:14px}.lk-des:empty{display:none}.lk-de{display:grid;gap:12px;min-width:0;margin:0 0 12px;padding:16px;border:1px solid var(--ln);border-radius:14px}.lk-de .u{justify-self:start}.lk-ft{display:grid;gap:8px}.lk-ft img{display:block;width:100%;max-height:230px;object-fit:contain;border-radius:12px;background:var(--s2,#ececf0)}
@media(max-width:560px){.lk-ds li{grid-template-columns:minmax(0,1fr) auto}.lk-ds li>div{grid-column:1/-1;grid-row:2}}
</style>`);
MT_KP.links = [['visitas', 'Visitas', 'eye', 1, 0], ['pessoas', 'Pessoas', 'users', 1, 0], ['pediu', 'Foram pedir', 'target', 1, 0], ['cardapio', 'Cliques no cardápio', 'fork-knife', 1, 0],
  ['whatsapp', 'Cliques no WhatsApp', 'whatsapp-logo', 1, 0], ['mapa', 'Cliques no mapa', 'map-pin', 1, 0], ['seg', 'Tempo na página', 'clock', 1, 0], ['saiu', 'Saíram sem tocar em nada', 'sign-out', 1, 1], ['credito', 'Clicaram no Fogo & Lucro', 'fire', 1, 0]];
MT_GR.links = [['visitas', 'Visitas'], ['pediu', 'Foram pedir'], ['cardapio', 'Cardápio'], ['whatsapp', 'WhatsApp'], ['mapa', 'Mapa'], ['credito', 'Fogo & Lucro']];
MT.gm.links = 'visitas';
Object.assign(MT_UN, {visitas: ['visita', 'visitas'], pediu: ['visita foi pedir', 'visitas foram pedir'], cardapio: ['clique no cardápio', 'cliques no cardápio'], whatsapp: ['clique no WhatsApp', 'cliques no WhatsApp'], mapa: ['clique no mapa', 'cliques no mapa'], credito: ['pessoa clicou no Fogo & Lucro', 'pessoas clicaram no Fogo & Lucro']});
let _lkLs = []; // última lista de páginas, pra tela não piscar ao trocar o período

async function lkApi(q, corpo) {
  const r = await fetch(LK_API + (q ? '?' + new URLSearchParams(q) : ''), {method: corpo ? 'POST' : 'GET',
    headers: {'x-firebase-id-token': await _auth.currentUser.getIdToken(), ...(corpo && {'Content-Type': 'application/json'})}, body: corpo && JSON.stringify(corpo)})
    .catch(() => { throw Error('Sem conexão com os números das páginas. Confira a internet e tente de novo.'); });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw Error(j?.mensagem || (r.status === 401 ? 'Você ainda não tem acesso aos números das páginas. Fale com o administrador.' : 'Não deu pra ler os números das páginas agora.'));
  return j;
}
/* com hoje no meio, o período comparado para na mesma hora. O corte sai na hora de ler, nunca na chave (senão redesenha sem parar) */
const lkAgora = dia => Date.parse(dia + 'T' + new Date().toLocaleTimeString('sv-SE', {timeZone: 'America/Fortaleza'}) + '-03:00');
const lkCh = (host, p, corta) => `lk|${host}|${p.since}~${p.until}${corta ? '|c' : ''}`;
const lkLe = (host, p, corta) => mtLe(lkCh(host, p, corta), () => lkApi({...(host && {host}), de: p.since, ate: p.until, ...(corta && {corte: lkAgora(p.until)})}), false);
function lkZera() { for (const k of Object.keys(MT.d)) if (k.startsWith('lk|')) delete MT.d[k]; }
function lkP() {
  const P = mtP(), h = mtHoje();
  if (MT.ini) { const hoje = MT.ini === h && MT.fim === h; return {...P, hoje, corta: MT.fim === h, rot: hoje ? 'hoje' : P.rot}; }
  const since = gmbMaisDias(h, 1 - MT.per);
  return {...P, since, until: h, corta: true, ant: mtCmpDe(since, h, P.cm, MT.cmpIni)};
}
const lkCli = l => cliPorId(l.cliente), lkNome = l => lkCli(l) ? nomeCli(lkCli(l)) : l.host;
/* pixel = {loja: número}, loja vazia = página toda; os campos por loja só aparecem se a página tem mais de uma */
const lkNums = l => new Set(Object.values(l.pixel || {})).size, lkE = ls => new Intl.ListFormat('pt-BR').format(ls);
const lkLojas = l => { const com = Object.keys(l.pixel || {}).filter(Boolean), ls = [...new Set([...(l.lojas || []), ...com])]; return com.length || ls.length > 1 ? ls : []; };
const lkOnde = l => {
  const px = l.pixel, ls = lkLojas(l), com = ls.filter(x => px[x]), sem = px[''] ? [] : ls.filter(x => !px[x]);
  return esc(com.length ? `Pixel instalado ${px[''] ? 'na página toda e ' : ''}em ${lkE(com)}.${sem.length ? ` ${lkE(sem)} ${sem.length > 1 ? 'estão' : 'está'} sem.` : ''}` : `Pixel ${px['']} instalado${ls.length ? ' na página toda' : ''}.`);
};
const lkTempo = s => { s = Math.round(s); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ` ${s % 60} s` : ''); };
const lkHa = ms => { const m = Math.round((Date.now() - ms) / 6e4), f = new Intl.RelativeTimeFormat('pt-BR'); return m < 1 ? 'agora' : m < 60 ? f.format(-m, 'minute') : m < 1440 ? f.format(-Math.round(m / 60), 'hour') : f.format(-Math.round(m / 1440), 'day'); };
const lkV = (t, k) => k === 'seg' ? Math.round(t.seg || 0) : k === 'saiu' ? (t.visitas ? Math.round((t.visitas - t.mexeu) / t.visitas * 100) : 0) : t[k] || 0;
const lkF = k => k === 'seg' ? lkTempo : k === 'saiu' ? mtPct : mtFmt;
const lkK = (k, t, b, r, o = {}) => mtKpi('links', k, t ? lkF(k)(lkV(t, k)) : r === false ? '-' : gmCarr, {a: t ? lkV(t, k) : 0, b: t && b ? lkV(b, k) : undefined, fb: lkF(k), ...o});
const lkC = (id, r, tit, dir, corpo) => `<div class="mtc" data-an="${id}|${MT.fk}|${mtOk(r)}" data-an-t="graf"><div class="mtc-h"><h3>${tit}</h3>${dir}</div>${mtOk(r) ? corpo() : r === false ? '<p class="vz">Sem resposta agora.</p>' : mtSk}</div>`;
/* tabela com barra embaixo do nome, a maior no laranja. ls: [{n, v, c: [textos]}] já em ordem */
const lkTab = (cab, ls, key) => { const mx = Math.max(1, ...ls.map(x => x.v)); return `<table class="lk-tb"><thead><tr>${cab.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${ls.map((x, i) => `<tr><th scope="row">${esc(x.n)}${mtHb(x.v / mx, `hb|${key}|${MT.fk}|${i}`, i ? '' : ' ac')}</th>${x.c.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`; };
/* dia da semana x hora, numa cor só: mais forte = mais visitas. A frase embaixo muda com o mouse ou o dedo */
function lkMapa(hs) {
  const g = Array.from({length: 7}, () => Array(24).fill(0)); hs.forEach(h => { g[(h.sem + 6) % 7][h.hora] += h.n; });
  const mx = Math.max(...g.flat()); if (!mx) return '<p class="vz">Nenhuma visita nesse período.</p>';
  const d = g.findIndex(l => l.includes(mx)), qd = `${cap(MT_WDL[d])} às ${g[d].indexOf(mx)}h`, fr = `<b>${qd}</b> é o horário com mais visitas.`;
  return `<div class="lk-mp" role="img" aria-label="Visitas por dia da semana e hora. ${qd} é o horário com mais visitas." data-fr="${esc(fr)}">${g.map((l, i) => `<span>${WD[i]}</span>` + l.map((n, j) => `<i data-d="${i}" data-h="${j}" data-n="${n}"${n ? ` style="--o:${(.15 + .85 * n / mx).toFixed(2)}"` : ''}></i>`).join('')).join('')}<span></span>${[0, 6, 12, 18].map(h => `<small>${h}h</small>`).join('')}</div><p class="mt-ins">${fr}</p>`;
}
for (const t of ['pointermove', 'pointerdown', 'pointerout']) document.addEventListener(t, e => {
  const m = e.target.closest?.('.lk-mp'); if (!m || (t === 'pointerout' && e.pointerType !== 'mouse')) return;
  const c = t !== 'pointerout' && e.target.closest('i');
  m.nextElementSibling.innerHTML = c ? `<b>${cap(MT_WDL[c.dataset.d])} às ${c.dataset.h}h</b>: ${mtComUn('visitas', mtFmt)(+c.dataset.n)}` : m.dataset.fr;
});
const lkNota = P => P.corta && P.ant ? '<p class="fnota">Hoje ainda está em andamento: a comparação vai só até a mesma hora.</p>' : '';

function lkTodas(l0, P) {
  const ks = ['visitas', 'pediu', 'whatsapp', 'credito'], a = P.ant ? lkLe('', P.ant, P.corta) : null, som = xs => Object.fromEntries(ks.map(k => [k, xs.reduce((s, l) => s + (l[k] || 0), 0)]));
  const t = mtOk(l0) ? som(l0) : null, b = mtOk(a) ? som(a) : null, mx = t ? Math.max(1, ...l0.map(l => l.visitas || 0)) : 1;
  return mtFiltros(P) + mtPend([lkCh('', P), ...(P.ant ? [lkCh('', P.ant, P.corta)] : [])], 'das páginas')
    + `<div class="mtks">${ks.map(k => lkK(k, t, b, l0)).join('')}</div>` + lkNota(P)
    + lkC('lkr', l0, 'Por cliente', '', () => mtRank(l0.map(l => ({href: '#links-' + esc(l.host), id: l.host, nome: lkNome(l), av: avC(lkCli(l) || {nome: l.host}, 40), sub: `${esc(l.host)} · ${lkNums(l) > 1 ? lkNums(l) + ' pixels instalados' : lkNums(l) ? 'pixel instalado' : 'sem pixel'}`,
      k1: 'Visitas', n1: mtFmt(l.visitas || 0), w: (l.visitas || 0) / mx, ok: l.visitas > 0, k2: 'Foram pedir', n2: l.visitas ? mtPct(l.pediu / l.visitas * 100) : '-', k3: 'Fogo & Lucro', n3: mtFmt(l.credito || 0)}))));
}
function lkPagina(pg, P) {
  const r = lkLe(pg.host, P), a = P.ant ? lkLe(pg.host, P.ant, P.corta) : null, t = mtOk(r) ? r.tot : null, com = mtOk(a), b = com ? a.tot : null, gk = MT.gm.links, h = esc(pg.host), ct = P.ant ? mtCmpTxt(P) : '';
  const por = (campo, ts) => { const m = Object.create(null); (t ? r.det : []).forEach(d => { if (!ts.includes(d.tipo)) return; const n = d.det.split('|')[0].trim(), x = m[n] ||= {n, v: 0, k: {}}; x.k[d.tipo] = (x.k[d.tipo] || 0) + d[campo]; x.v += d[campo]; /* 'Del Paseo|iFood': a loja vem antes da barra */ }); return Object.values(m).sort((x, y) => y.v - x.v); };
  const lojas = por('n', ['pedir', 'whatsapp', 'mapa']);
  const prod = por('v', ['produto', 'abrir']).map(x => ({n: x.n, v: x.k.produto || 0, c: [mtFmt(x.k.produto || 0), mtFmt(x.k.abrir || 0)]})).sort((x, y) => y.v - x.v).slice(0, 12);
  const botoes = por('n', ['outro']).slice(0, 12); // reservar mesa, ingressos, loja mais próxima: cada página tem os seus
  const H = [...Array(24).keys()], h24 = x => { const v = Array(24).fill(0); x.horas.forEach(q => { v[q.hora] += q.n; }); return v; }, eixo = v => v % 1 ? '' : mtFmt(v);
  const ds = mtDiasDe(P.since, P.until), da = P.ant ? mtDiasDe(P.ant.since, P.ant.until) : [], serie = (x, dd) => { const m = new Map(x.dias.map(d => [d.dia, d[gk]])); return dd.map(d => m.get(d) || 0); };
  const graf = () => P.n === 1 ? mtCols(h24(r), H, {cv: com ? h24(a) : undefined, cd: H, fmt: mtComUn('visitas', mtFmt), eixo, lab: x => x + 'h', tl: x => `${x}h às ${x + 1}h`, titulo: 'Visitas por hora', rot: P.rot, crot: ct})
    : mtCols(serie(r, ds), ds, {cv: com ? serie(a, da) : undefined, cd: da, fmt: mtComUn(gk, mtFmt), eixo, titulo: `${MT_GR.links.find(x => x[0] === gk)[1]} ${mtPor(P.n)}`, rot: P.rot, crot: ct});
  const quem = lkC('lkq', r, 'Quem abre', '', () => t.visitas ? mtRosca(r.ap.map(x => ({n: x.nome, v: x.visitas, t: mtFmt(x.visitas)})), mtFmt(t.visitas), 'visitas') + `<div class="mt-sps">${mtDivide('Primeira vez', t.novos, 'Já tinham vindo', Math.max(0, t.pessoas - t.novos), 'pessoas', `sp|lk|${MT.fk}`)}</div>` : '<p class="vz">Nenhuma visita nesse período.</p>');
  return mtFiltros(P, `<a class="mt-fb" href="https://${h}/" target="_blank" rel="noopener">${ic('arrow-square-out')}Abrir página</a><button class="mt-fb" data-a="lkcop" data-v="https://${h}">${ic('copy')}Copiar endereço</button>`)
    + mtPend([lkCh(pg.host, P), ...(P.ant ? [lkCh(pg.host, P.ant, P.corta)] : [])], 'da página')
    + (lkNums(pg) ? '' : mtCard('target', 'Esta página está sem pixel', `Com ele a Meta fica sabendo quem abriu a página, quem foi pedir e quem chamou no WhatsApp.${lkLojas(pg).length ? ' Dá pra pôr um em cada loja.' : ''}`, `<button class="bt pri" data-a="lkpx" data-v="${h}">Instalar pixel</button>`))
    + `<div class="mtks lk-ks">${MT_KP.links.map(([k]) => lkK(k, t, b, r, P.n > 1 && MT_GR.links.some(x => x[0] === k) ? {gm: 1, on: gk === k} : {})).join('')}</div>`
    + lkC('lkg', r, P.n === 1 ? 'Hora a hora' : P.n > 31 ? 'Semana a semana' : 'Dia a dia', P.n === 1 ? '<small>visitas</small>' : mtChips('links', gk), graf) + lkNota(P)
    + (pg.dias || pg.paginas?.length ? lkDias(pg) : '')
    + `<div class="mt-du par lk-2c"><div>${lkC('lkf', r, 'Do clique ao pedido', '', () => mtFunil([['Abriram a página', t.visitas, ''], ...(t.abriu ? [['Tocaram em Pedir agora', t.abriu, 'de quem abriu a página']] : []), ['Foram pro cardápio ou WhatsApp', t.pediu, t.abriu ? 'de quem tocou em pedir' : 'de quem abriu a página']], 'lk'))}${lkC('lko', r, 'De onde vêm', '', () => r.orig.length ? lkTab(['Origem', 'Visitas', 'Foram pedir'], r.orig.map(o => ({n: o.nome, v: o.visitas, c: [mtFmt(o.visitas), mtPct(o.pediu / o.visitas * 100)]})), 'or') : '<p class="vz">Nenhuma visita nesse período.</p>')}${r?.pags?.some(x => x.nome) ? lkC('lkq', r, 'Páginas', '', () => lkTab(['Página', 'Visitas', 'Foram pedir'], r.pags.map(x => ({n: x.nome ? lkPag(pg, x.nome) : 'A de sempre', v: x.visitas, c: [mtFmt(x.visitas), mtPct(x.pediu / x.visitas * 100)]})), 'pg')) : ''}${quem}</div><div>${lkLojas(pg).length || lojas.length ? lkC('lkl', r, 'Por loja', '<small>cliques</small>', () => lojas.length ? lkTab(['Loja', 'Cardápio', 'WhatsApp', 'Mapa'], lojas.map(l => ({...l, c: ['pedir', 'whatsapp', 'mapa'].map(k => mtFmt(l.k[k] || 0))})), 'lj') : '<p class="vz">Ninguém escolheu uma loja nesse período.</p>') : ''}${botoes.length ? lkC('lkb', r, 'Botões', '<small>cliques</small>', () => lkTab(['Botão', 'Cliques'], botoes.map(x => ({...x, c: [mtFmt(x.v)]})), 'bt')) : ''}${lkC('lkh', r, 'Quando abrem', '<small>visitas por dia e hora</small>', () => lkMapa(r.horas))}${prod.length ? lkC('lkp', r, 'Produtos', '<small>visitas</small>', () => lkTab(['Produto', 'Viram', 'Na tela ao pedir'], prod, 'pr')) : ''}</div></div>`
    + (lkNums(pg) ? `<p class="fnota">${lkOnde(pg)} ${pg.sinal ? `Último aviso pra Meta ${lkHa(pg.sinal)}.` : 'Nenhum aviso saiu ainda.'} <button class="u" data-a="lkpx" data-v="${h}">Editar</button></p>` : '');
}
R.links = arg => {
  if (MT.tela !== 'links') lkZera(); // ao entrar, números novos
  mtEntrou('links');
  const s = sec('links'), P = lkP(), l0 = lkLe('', P), ls = mtOk(l0) ? (_lkLs = l0) : _lkLs, pg = ls.find(l => l.host === arg), dt = !!MT.ini && !P.hoje;
  MT.fk = `lk${pg ? pg.host : ''}|${P.since}~${P.until}|${P.ant ? P.ant.since : ''}`;
  const bt = (on, at, t) => `<button class="${on ? 'on' : ''}" role="tab" aria-selected="${on}" ${at}>${t}</button>`;
  const corpo = pg ? lkPagina(pg, P) : mtOk(l0) && !l0.length ? mtCard('link', 'Nenhuma página ainda', 'A página aparece aqui sozinha na primeira visita.', '') : lkTodas(l0, P);
  s.innerHTML = `<div class="topo mt-topo"><div><h2>Links</h2><p>${esc(pg ? lkNome(pg) : 'Todos os clientes')} · ${esc(P.rot)}</p></div><div class="mbar">${ls.length ? `<select class="slc" data-ch="lkpg" aria-label="Cliente">${opts([['', 'Todos os clientes'], ...ls.map(l => [l.host, lkNome(l)])], pg ? pg.host : '')}</select>` : ''}<div class="mt-seg" data-ind="per" role="tablist" aria-label="Período">${bt(!!P.hoje, 'data-a="mtpre" data-v="hoje"', 'Hoje')}${[7, 30, 90].map(n => bt(!MT.ini && MT.per === n, `data-a="mp" data-v="${n}"`, n + ' dias')).join('')}<button class="${dt ? 'on' : ''}" data-a="mtpop" data-v="cal" data-pop="cal" aria-haspopup="dialog" aria-expanded="${MT.pop === 'cal'}">${ic('calendar-blank')}${dt ? esc(P.rot) : 'Escolher datas'}</button><i class="mt-ind" aria-hidden="true"></i></div><button class="bt sec" data-a="lkatu">${ic('arrows-clockwise')}Atualizar</button></div></div><div class="mt-c">${corpo}</div>${mtPop(P)}`;
  mtPos(s); mtAnima(s); mtHist();
};
CH.lkpg = v => go('#links' + (v ? '-' + v : ''));
A.lkatu = () => { lkZera(); pjScheduleRender(); };
A.lkcop = v => clCopia(v, 'Endereço copiado.');
A.lkpx = host => {
  const l = _lkLs.find(x => x.host === host) || {host}, px = l.pixel || {}, lojas = lkLojas(l);
  abre(`${gh(ic('target'), 'Pixel da página')}<h3 class="lk-h">${esc(l.host).replaceAll('.', '.<wbr>')}</h3><p class="meta">Vale na página em até 5 minutos, sem mexer em mais nada.</p><form class="fm" data-f="lkpx"><input type="hidden" name="host" value="${esc(l.host)}"><label>Cliente<select name="cliente">${opts([['', 'Escolha o cliente'], ..._bdClientes.map(c => [c.id, nomeCli(c)]).sort((a, b) => a[1].localeCompare(b[1]))], l.cliente || '')}</select></label>${lojas.length ? '<p class="meta">Um pixel pra página toda ou um pra cada loja. O de uma loja recebe quem abriu a página e só os cliques dela.</p>' : ''}${['', ...lojas].map(x => `<label>${x ? esc(x) : lojas.length ? 'Página toda' : 'Número do pixel'}<input name="pixel:${esc(x)}" inputmode="numeric" autocomplete="off" pattern="\\s*\\d{10,20}\\s*" title="Só números, de 10 a 20" value="${esc(px[x] || '')}"></label>`).join('')}<button class="bt pri w" type="submit">${lkNums(l) ? 'Salvar' : 'Instalar pixel'}</button></form><h4 class="lk-h4">O que a Meta passa a saber</h4><ul class="lk-ev">${[['Quem abriu a página', 'PageView'], ['Quem foi pro cardápio pedir', 'InitiateCheckout'], ['Quem chamou no WhatsApp', 'Contact'], ['Quem abriu o mapa', 'FindLocation'], ['Que produto a pessoa viu', 'ViewContent']].map(([a, b]) => `<li>${a}<small>${b}</small></li>`).join('')}</ul>`);
};
SUB.lkpx = async fd => {
  const host = fd.get('host'), antes = _lkLs.find(x => x.host === host)?.pixel || {}, btn = $('#gav button[type=submit]');
  const pixel = Object.fromEntries([...fd].filter(([k, v]) => k.startsWith('pixel:') && v.trim()).map(([k, v]) => [k.slice(6), v.trim()]));
  const sai = Object.keys(antes).filter(k => antes[k] !== pixel[k]), verbo = sai.some(k => pixel[k]) ? 'Trocar' : 'Tirar', novos = Object.keys(pixel).filter(k => antes[k] !== pixel[k]).length;
  if (sai.length && !await pjConfirmDanger({title: verbo + ' o pixel?', message: sai.map(k => `${k || 'A página ' + host} deixa de avisar o pixel ${antes[k]}.`).join(' '), confirmLabel: verbo, cancelLabel: 'Voltar'})) return;
  btn.disabled = true;
  try { await lkApi(null, {host, cliente: fd.get('cliente'), pixel}); showToast('success', novos ? `${novos > 1 ? novos + ' pixels instalados. Valem' : 'Pixel instalado. Vale'} em até 5 minutos.` : 'Página salva.'); fecha(); A.lkatu(); }
  catch (e) { btn.disabled = false; showToast('warn', e.message); }
};

// Destaque por dia da semana: quem escolhe é a equipe, aqui; a página do cliente final lê na hora (/c?dias) e muda sozinha.
// No dia o link também pode abrir outra página inteira do cliente (pg.vai); quem leva até ela é o /c.js do contador.
// No banco 0 = domingo; na tela a semana começa na segunda, como no resto do sistema
const lkDiaN = d => MT_WDL[(d + 6) % 7], lkHoje = () => 'SunMonTueWedThuFriSat'.indexOf(new Date().toLocaleDateString('en-US', {timeZone: 'America/Fortaleza', weekday: 'short'})) / 3;
const lkPag = (pg, p) => pg.paginas?.find(x => x.p === p)?.n || p;
function lkDias(pg) {
  const h = esc(pg.host), hj = lkHoje();
  return `<div class="mtc"><div class="mtc-h"><h3>Destaque por dia</h3><small>a página muda sozinha</small></div><ul class="lk-ds">${[1, 2, 3, 4, 5, 6, 0].map(d => {
    const xs = (pg.dias || []).filter(x => x.dia === d), n = lkDiaN(d), vai = pg.vai?.[d], tem = vai || xs.length;
    return `<li><b>${cap(n)}${d === hj ? '<small>hoje</small>' : ''}</b><div>${vai ? `<p>${esc(lkPag(pg, vai))}<small>Abre outra página</small></p>` : xs.map(x => `<p>${esc(x.chamada || x.produto)}${x.chamada && x.produto || x.texto ? `<small>${esc(x.chamada && x.produto || x.texto)}</small>` : ''}</p>`).join('') || `<p class="nada">${pg.dias ? 'Sem destaque' : 'A página de sempre'}</p>`}</div><span>${tem ? `<a class="u" href="https://${h}/?dia=${d}" target="_blank" rel="noopener" aria-label="Ver como fica: ${n}">Ver como fica</a>` : ''}<button class="u" data-a="lkdia" data-v="${h}|${d}" aria-label="${tem ? 'Editar' : 'Escolher'}: ${n}">${tem ? 'Editar' : 'Escolher'}</button></span></li>`;
  }).join('')}</ul></div>`;
}
// o destaque é livre, porque cada cliente tem uma página de um jeito: produto só aparece em página que tem produtos, e é opcional
const lkFt = u => `<input type="hidden" name="foto" value="${esc(u)}">${u ? `<img src="${esc(u)}" alt="Foto do destaque"><button class="u" type="button" data-a="lksemft">Tirar foto</button>` : `<label class="pg-up">${ic('upload-simple')}<b>Enviar foto</b><span>JPG ou PNG (opcional)</span><input type="file" class="pg-file" accept="image/*" data-ch="lkft"></label>`}`;
const lkDest = (prods, x = {}) => `<fieldset class="lk-de"><label>Título, até 28 letras<input name="chamada" maxlength="28" autocomplete="off"${prods.length ? '' : ' required'} value="${esc(x.chamada || '')}"></label><label>Texto, até 120 letras (opcional)<textarea name="texto" maxlength="120" rows="3">${esc(x.texto || '')}</textarea></label><div class="lk-ft">${lkFt(x.foto || '')}</div><div class="two"><label>Botão (opcional)<input name="botao" maxlength="24" autocomplete="off" value="${esc(x.botao || '')}"></label><label>Link do botão<input name="link" inputmode="url" maxlength="500" autocomplete="off" autocapitalize="off" value="${esc(x.link || '')}"></label></div>${prods.length ? `<label>Produto da página (opcional)<select name="produto">${opts([['', 'Nenhum'], ...prods.map(p => [p, p])], x.produto || '')}</select></label>` : '<input type="hidden" name="produto">'}<button class="u" type="button" data-a="lkmenos">Tirar destaque</button></fieldset>`;
A.lkdia = v => {
  const [host, dia] = v.split('|'), l = _lkLs.find(x => x.host === host) || {}, xs = (l.dias || []).filter(x => x.dia === +dia), pags = l.paginas || [], vai = l.vai?.[dia] || '';
  abre(`${gh(ic('calendar-blank'), 'Destaque do dia')}<h3 class="lk-h">${cap(lkDiaN(+dia))}</h3><p class="meta">${pags.length ? `Toda semana, nesse dia, o link pode abrir outra página inteira ou a de sempre${l.dias ? ' com um destaque' : ''}.` : 'É o que aparece primeiro na página nesse dia, toda semana. Pode ser um evento, uma promoção, um aviso, o que você quiser.'}</p><form class="fm" data-f="lkdia"><input type="hidden" name="host" value="${esc(host)}"><input type="hidden" name="dia" value="${+dia}">${pags.length ? `<label>Página que abre nesse dia<select name="pagina" data-ch="lkqual">${opts([['', 'A de sempre'], ...pags.map(p => [p.p, p.n])], vai)}</select></label>` : ''}${l.dias ? `<fieldset class="lk-nm"${vai ? ' hidden disabled' : ''}><div class="lk-des">${(xs.length || pags.length ? xs : [{}]).map(x => lkDest(l.produtos || [], x)).join('')}</div><button class="bt w" type="button" data-a="lkmais" data-v="${esc(host)}">Adicionar destaque</button></fieldset>` : ''}<button class="bt pri w" type="submit">Salvar</button></form>`);
};
// desligado, e não só escondido: campo obrigatório escondido trava o Salvar sem dizer por quê
CH.lkqual = (v, el) => { const f = el.form.querySelector('.lk-nm'); if (f) f.hidden = f.disabled = !!v; };
A.lkmais = host => {
  const c = $('#gav .lk-des');
  if (c.childElementCount > 3) return showToast('warn', 'Cada dia pode ter até 4 destaques.');
  c.insertAdjacentHTML('beforeend', lkDest(_lkLs.find(x => x.host === host)?.produtos || [])); c.lastElementChild.querySelector('input').focus();
};
A.lkmenos = (_, el) => el.closest('.lk-de').remove(); // só vale depois do Salvar
A.lksemft = (_, el) => { el.closest('.lk-ft').innerHTML = lkFt(''); };
// a foto sai daqui já no tamanho de celular, pra página do cliente continuar abrindo rápido
async function lkFoto(f) {
  const b = await createImageBitmap(f).catch(() => { throw new Error('Essa foto não abriu. Mande em JPG ou PNG.'); }), k = Math.min(1, 1080 / b.width), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  const x = await new Promise(r => c.toBlob(r, f.type === 'image/png' ? 'image/webp' : 'image/jpeg', .85)); // PNG pode ter fundo transparente, que em JPG vira preto
  return new File([x], 'foto', {type: x.type});
}
CH.lkft = async (_, el) => {
  const f = el.files?.[0], cx = el.closest('.lk-ft'), salvar = el.form.querySelector('[type=submit]');
  if (!f) return;
  cx.querySelector('b').textContent = 'Enviando foto'; el.disabled = salvar.disabled = true;
  try { cx.innerHTML = lkFt(await pjUploadToStorage(await lkFoto(f), 'task_attachments/links-' + el.form.elements.host.value)); }
  catch (e) { cx.innerHTML = lkFt(''); showToast('warn', /^Essa foto/.test(e.message) ? e.message : 'A foto não subiu. Confira a internet e tente de novo.'); }
  finally { salvar.disabled = false; }
};
SUB.lkdia = async fd => {
  const dia = +fd.get('dia'), pagina = fd.get('pagina') || '', quando = dia === lkHoje() ? '' : ` ${dia % 6 ? 'toda' : 'todo'} ${lkDiaN(dia)}`, cs = ['chamada', 'texto', 'foto', 'botao', 'link', 'produto'], destaques = fd.getAll('chamada').map((_, i) => Object.fromEntries(cs.map(c => [c, fd.getAll(c)[i]]))), btn = $('#gav button[type=submit]');
  btn.disabled = true;
  try { await lkApi(null, {host: fd.get('host'), dia, destaques, pagina}); showToast('success', pagina ? (quando ? `Salvo. O link abre essa página${quando}.` : 'Salvo. O link já abre essa página.') : destaques.length ? (quando ? `Salvo. Aparece na página${quando}.` : 'Salvo. Já está valendo na página.') : fd.has('pagina') ? 'Salvo. O link abre a página de sempre.' : 'Dia sem destaque.'); fecha(); A.lkatu(); }
  catch (e) { btn.disabled = false; showToast('warn', e.message); }
};
