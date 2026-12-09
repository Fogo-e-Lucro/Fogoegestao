/* A lista de clientes mostra a saúde do Hoje (hjSaude), a pauta do mês e o próximo post.
   A área de Contratos usa a permissão própria e só carrega quando aberta. */

const clLin = ({x, c, st}, h, mes, nomeMes) => {
  const pauta = x.ps.filter(p => pgData(p).startsWith(mes)).length, pr = x.ps.find(p => pgData(p) >= h);
  const dot = st ? `<i class="dot s-${st}"></i>` : '<i class="dot" style="--e:var(--g2)"></i>';
  return `<a class="clr" href="${pgH(x.k)}" data-a="cli" data-v="${esc(x.k)}">${pgAv(x, 44)}<div class="c2"><b>${esc(x.nome)}</b><p>${dot}${c ? nn(c, 'tarefa atrasada', 'tarefas atrasadas') : st ? 'Em dia' : 'Sem tarefa nem post há 45 dias'}</p></div><div class="c3"><small>Pauta de ${esc(nomeMes)}</small><span class="num">${pauta ? nn(pauta, 'post', 'posts') : 'nenhum post'}</span></div><div class="c4"><small>Próximo post</small><span>${pr ? esc(pgQuando(pr)) : 'nada marcado'}</span></div><span class="lk">Postagens${ic('caret-right')}</span></a>`;
};

R.clientes = (area) => {
  const podeLista = userCanSeeTab('base');
  const podeContratos = userCanSeeTab('contratos');
  const verContratos = podeContratos && (area === 'contratos' || !podeLista);
  const resumo = $('#cl-resumo');
  const lista = $('#cl-lista');
  $('#cl-abas').hidden = !podeContratos;
  for (const link of $('#cl-abas').querySelectorAll('a')) {
    const contratos = link.hash === '#clientes-contratos';
    link.hidden = contratos ? !podeContratos : !podeLista;
    if (contratos === verContratos) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const verLista = podeLista && !verContratos;
  resumo.hidden = lista.hidden = !verLista;
  $('#cl-contratos').hidden = !verContratos;
  if (verContratos) {
    lista.replaceChildren();
    contratosAbrir();
    return;
  }
  contratosSair();
  if (!verLista) { lista.replaceChildren(); return; }
  const h = hojeStr(), ix = pgIdx(), s = hjSaude(ix), okS = new Set(s.ok.map(x => x.k)), nomeMes = dia(h).toLocaleDateString('pt-BR', {month: 'long'});
  const l = ix.l.filter(x => x.c).map(x => { const c = s.n.get(x.k) || 0; return {x, c, st: c >= 3 ? 'risco' : c ? 'atencao' : okS.has(x.k) ? 'ok' : ''}; }).sort((a, b) => b.c - a.c);
  const nr = l.filter(o => o.st === 'risco').length, na = l.filter(o => o.st === 'atencao').length;
  resumo.textContent = `${nn(l.length, 'cliente', 'clientes')}, ${nr} em risco, ${na} em atenção`;
  lista.innerHTML = l.map(o => clLin(o, h, h.slice(0, 7), nomeMes)).join('') || '<p class="vz">Nenhum cliente cadastrado.</p>';
};
