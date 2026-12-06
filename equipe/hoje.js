/* Hoje: o plano do dia, só com o que o app já carregou (posts, tarefas, revisões do Max e clientes).
   Nada aqui manda mensagem: o lembrete pelo WhatsApp do protótipo não entrou. */

const hjSaud = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };
const hjLin = p => `<div class="lin" role="button" tabindex="0" data-a="post" data-v="${esc(p.id)}"><div class="th">${pgThumb(p)}</div><div class="tt"><b>${p.horario ? `<em>${esc(p.horario)}</em>` : ''}${esc(pgTit(p))}</b><span>${esc(p.restaurante || 'Sem cliente')}, ${esc(pgT(p).n)}</span><small>${ic('target')}${esc(p.objetivo || 'Sem objetivo')}</small></div><div class="acoes">${pgPill(pgMid(p).length ? ['s-ok', 'Com arte'] : ['s-risco', 'Sem arte'])}</div></div>`;
const hjMais = (l, n) => l.length > n ? `<p class="vz">E mais ${l.length - n}.</p>` : '';

/* só as tarefas dos espaços que a pessoa pode ver, igual à tela Tarefas */
const hjVis = () => visiveis(arvore());
/* tarefas paradas esperando o cliente: pelo nome do status, já que o app não tem um campo só pra isso */
const hjEsp = () => hjVis().filter(t => !pjIsDone(t) && /cliente|aprova/.test(norm(stDe(t)?.name || ''))).sort((a, b) => tsMs(a.updatedAt) - tsMs(b.updatedAt));
const hjDias = t => { const ms = tsMs(t.updatedAt); return ms ? Math.max(0, Math.floor((Date.now() - ms) / 864e5)) : -1; };
const hjEr = t => { const d = hjDias(t);
  return `<div class="er${d >= 3 ? ' tarde' : ''}" role="button" tabindex="0" data-a="task" data-v="${esc(t.id)}">${avC(cliDe(t) || {nome: nomeCliT(t)}, 32)}<div><b>${esc(t.title)}</b><p>${esc(nomeCliT(t))}, ${esc(stDe(t).name)}</p></div><em>${d < 0 ? '' : d === 0 ? 'desde hoje' : d === 1 ? 'há 1 dia' : 'há ' + d + ' dias'}</em></div>`; };

/* revisões do Max: prontas hoje e quantas ainda estão na fila */
function hjMax() {
  const ini = +dia(hojeStr()), l = [], vis = new Map(hjVis().map(t => [t.id, t])); let fila = 0;
  pjRevDocs.forEach((d, id) => { const p = d && d.pedido, t = vis.get(id); if (!p || !t) return;
    if (['novo', 'fila', 'rodando', 'espera'].includes(p.estado)) fila++;
    else if (p.estado === 'pronto' && pjRevMs(p.criadoEm) >= ini) l.push({t, p}); });
  return {fila, l: l.sort((a, b) => pjRevMs(b.p.criadoEm) - pjRevMs(a.p.criadoEm))};
}

/* clientes que postaram nos últimos 45 dias e não têm nada marcado até domingo (ou até o fim pedido) */
function hjSemPost(ix, fim = semanaDia(6)) {
  const h = hojeStr(), d = dia(h); d.setDate(d.getDate() - 45); const lim = pjDateStr(d);
  return ix.l.map(x => ({x, ult: x.ps.filter(p => pgData(p) < h && pgData(p) >= lim).pop()}))
    .filter(o => o.ult && !o.x.ps.some(p => pgData(p) >= h && pgData(p) <= fim))
    .sort((a, b) => pgData(a.ult).localeCompare(pgData(b.ult)));
}

/* saúde por cliente, só pelo que dá pra medir: tarefa atrasada (1 ou 2 atenção, 3 ou mais risco). Vale pro Hoje e pra tela Clientes */
function hjSaude(ix) {
  const h = hojeStr(), d = dia(h); d.setDate(d.getDate() - 45); const lim = pjDateStr(d), n = new Map(), abertas = new Set();
  hjVis().forEach(t => { if (pjIsDone(t)) return; const k = cliKey(t); abertas.add(k); if (atrasada(t) && ix.porK.has(k)) n.set(k, (n.get(k) || 0) + 1); });
  const ruim = [...n].map(([k, c]) => ({x: ix.porK.get(k), c})).sort((a, b) => b.c - a.c || a.x.nome.localeCompare(b.x.nome, 'pt-BR'));
  const ok = ix.l.filter(x => !n.has(x.k) && (abertas.has(x.k) || x.ps.some(p => pgData(p) >= lim)));
  return {n, ruim, ok, nr: ruim.filter(o => o.c >= 3).length};
}
function hjClientes(ix) {
  const {ruim, ok, nr} = hjSaude(ix);
  return `<div class="card"><div class="ch"><h3>Clientes</h3></div><p class="sb">${ruim.length ? nr + ' em risco, ' + (ruim.length - nr) + ' em atenção' : 'Nenhum cliente com tarefa atrasada.'}</p>
<div class="lista">${ruim.slice(0, 6).map(o => `<a class="cl1" href="${pgH(o.x.k)}" data-a="cli" data-v="${esc(o.x.k)}"><span class="avd s-${o.c >= 3 ? 'risco' : 'atencao'}">${pgAv(o.x, 34)}<i class="dot"></i></span><span class="pt"><b>${esc(o.x.nome)}</b><span>${nn(o.c, 'tarefa atrasada', 'tarefas atrasadas')}</span></span></a>`).join('')}${hjMais(ruim, 6)}</div>
${ok.length ? `<div class="oks">${ok.slice(0, 12).map(x => `<a class="avd s-ok" href="${pgH(x.k)}" data-a="cli" data-v="${esc(x.k)}" title="${esc(x.nome)}" aria-label="${esc(x.nome)}">${pgAv(x, 30)}<i class="dot"></i></a>`).join('')}<em>${ok.length} em dia</em></div>` : ''}</div>`;
}

R.hoje = () => {
  const h = hojeStr(), ix = pgIdx(), hoje = posts.filter(p => pgData(p) === h).sort(pgOrd), sa = hoje.filter(p => !pgMid(p).length).length;
  const eu = meuUid(), nome = eu && membro(eu) ? primeiro(eu) : '';
  const frase = !hoje.length ? 'Hoje não tem post.' : (hoje.length === 1 ? 'Hoje é 1 post' : 'Hoje são ' + hoje.length + ' posts') + (sa ? ', ' + sa + ' sem arte.' : '.');
  const amd = dia(h); amd.setDate(amd.getDate() + 1);
  const am = posts.filter(p => pgData(p) === pjDateStr(amd)), amSa = am.filter(p => !pgMid(p).length).length;
  const esp = hjEsp(), mx = hjMax(), sp = hjSemPost(ix);
  sec('hoje').innerHTML = `<div class="topo"><div><h2>${hjSaud()}${nome ? ', ' + esc(nome) : ''}. <span>${esc(frase)}</span></h2></div></div>
<div class="bento">
<div class="card a"><div class="ch"><h3>Vai pro ar hoje</h3><small>${esc(dia(h).toLocaleDateString('pt-BR', {weekday: 'long', day: 'numeric', month: 'long'}))}</small></div>
<div class="vai">${hoje.map(hjLin).join('') || '<p class="vz">Nada marcado pra hoje.</p>'}</div>
<div class="pe"><span><b>Amanhã, ${WD[(amd.getDay() + 6) % 7]} ${amd.getDate()}:</b> ${nn(am.length, 'post', 'posts')}${amSa ? ', ' + amSa + ' sem arte' : ''}</span><a class="lk" href="#postagens" data-a="hjSemana">Ver a semana${ic('arrow-right')}</a></div></div>
<div class="card"><div class="ch"><h3>Esperando o cliente</h3><span class="n">${esp.length}</span></div><p class="sb">Tarefas paradas até ele dar o ok</p>
<div class="lista">${esp.slice(0, 6).map(hjEr).join('') || '<p class="vz">Nada esperando o cliente.</p>'}${hjMais(esp, 6)}</div></div>
<div class="card"><div class="ch"><h3>Max revisou hoje</h3><img class="av" src="max.webp" style="width:34px;height:34px" alt="Max"></div><p class="sb">${mx.l.length ? nn(mx.l.length, 'revisão', 'revisões') : 'Nenhuma revisão'}${mx.fila ? ', ' + mx.fila + ' na fila' : ''}</p>
<div class="lista">${mx.l.slice(0, 4).map(o => `<div class="er" role="button" tabindex="0" data-a="task" data-v="${esc(o.t.id)}">${avC(cliDe(o.t) || {nome: nomeCliT(o.t)}, 32)}<div><b>${esc(o.t.title)}</b><p>${esc(nomeCliT(o.t))}</p></div><em>${o.p.total > 0 ? nn(o.p.total, 'ajuste', 'ajustes') : 'Sem ajustes'}</em></div>`).join('') || '<p class="vz">O Max ainda não revisou nada hoje.</p>'}${hjMais(mx.l, 4)}</div></div>
<div class="card d"><div class="ch"><h3>${sp.length ? nn(sp.length, 'cliente sem post', 'clientes sem post') : 'Todo cliente tem post'}</h3></div><p class="sb">${sp.length ? 'até domingo' : 'Marcado até domingo, pra quem postou nos últimos 45 dias.'}</p>
${sp.length ? `<div class="lista">${sp.slice(0, 3).map(o => `<div class="er vg" role="button" tabindex="0" data-a="novoPost" data-v="${esc(o.x.k)}">${pgAv(o.x, 32)}<div><b>${esc(o.x.nome)}</b><p>Último post: ${esc(dataBR(pgData(o.ult)))}</p></div><em>${ic('plus')}</em></div>`).join('')}${hjMais(sp, 3)}</div>` : ''}
<button class="bt pri w" data-a="novoPost">${ic('plus')}Nova postagem</button></div>
${hjClientes(ix)}
</div>`;
};

A.hjSemana = () => { pgV = 'oper'; go('#postagens'); };
