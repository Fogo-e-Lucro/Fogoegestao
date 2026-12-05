/* Clientes: os cadastrados, com a saúde do Hoje (hjSaude), a pauta do mês e o próximo post.
   Só nome, foto e posts. Nada de senha, valor, mensalidade ou contrato, e nada é gravado aqui.
   Sem "Novo cliente": criar cliente é gravar um documento novo em clientes_base e fica pra quando o David liberar. */

const clLin = ({x, c, st}, h, mes, nomeMes) => {
  const pauta = x.ps.filter(p => pgData(p).startsWith(mes)).length, pr = x.ps.find(p => pgData(p) >= h);
  const dot = st ? `<i class="dot s-${st}"></i>` : '<i class="dot" style="--e:var(--g2)"></i>';
  return `<a class="clr" href="${pgH(x.k)}" data-a="cli" data-v="${esc(x.k)}">${pgAv(x, 44)}<div class="c2"><b>${esc(x.nome)}</b><p>${dot}${c ? nn(c, 'tarefa atrasada', 'tarefas atrasadas') : st ? 'Em dia' : 'Sem tarefa nem post há 45 dias'}</p></div><div class="c3"><small>Pauta de ${esc(nomeMes)}</small><span class="num">${pauta ? nn(pauta, 'post', 'posts') : 'nenhum post'}</span></div><div class="c4"><small>Próximo post</small><span>${pr ? esc(pgQuando(pr)) : 'nada marcado'}</span></div><span class="lk">Postagens${ic('caret-right')}</span></a>`;
};

R.clientes = () => {
  const h = hojeStr(), ix = pgIdx(), s = hjSaude(ix), okS = new Set(s.ok.map(x => x.k)), nomeMes = dia(h).toLocaleDateString('pt-BR', {month: 'long'});
  const l = ix.l.filter(x => x.c).map(x => { const c = s.n.get(x.k) || 0; return {x, c, st: c >= 3 ? 'risco' : c ? 'atencao' : okS.has(x.k) ? 'ok' : ''}; }).sort((a, b) => b.c - a.c);
  const nr = l.filter(o => o.st === 'risco').length, na = l.filter(o => o.st === 'atencao').length;
  sec('clientes').innerHTML = `<div class="topo"><div><h2>Clientes</h2><p>${nn(l.length, 'cliente', 'clientes')}, ${nr} em risco, ${na} em atenção</p></div></div>
<div class="cls">${l.map(o => clLin(o, h, h.slice(0, 7), nomeMes)).join('') || '<p class="vz">Nenhum cliente cadastrado.</p>'}</div>`;
};
