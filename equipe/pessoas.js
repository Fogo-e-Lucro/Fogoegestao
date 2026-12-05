/* Equipe e Ajustes. Lê só o que o app já carregou e faz duas gravações: a revisão automática do Max
   (app_config/revisor, os mesmos campos do app antigo, com merge) e os acessos de cada pessoa
   (app_members e config/permissions, num lote só, só administrador).
   Fora de propósito: e-mail, WhatsApp e senha temporária de ninguém, Convidar, Remover pessoa, Trocar foto,
   chaves e botões de reconectar, Avisos (o app não tem preferência de aviso que o servidor leia) e Nova lista. */

const eqUid = m => m.uid || m.id;
const eqLista = () => pjMembers.filter(m => m.email && !m.pending).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR'));
/* administrador pela mesma regra de getUserPerms: o e-mail principal ou papel admin no app_members */
const acAdm = e => !!e && (e === _ADMIN || _acessoMembers.some(x => x.email === e && x.role === 'admin'));
const eqPapel = m => (eqUid(m) === meuUid() ? userIsAdmin() : acAdm(m.email)) ? 'Administrador' : 'Equipe';
const eqAbrir = (tq, tl = '') => { S.tq = tq; S.tl = tl; S.tc = ''; S.td = ''; go('#tarefas'); };

/* acessos de cada pessoa: as mesmas chaves do app antigo (config/permissions e app_members), gravadas juntas.
   Hoje fica aberto pra todos; Comercial e Ajustes só com administrador; as chaves que não aparecem aqui ficam como estão */
const AC = [
  {n: 'Postagens', i: 'image-square', c: '#be185d', k: ['entrada', 'visualizar']},
  {n: 'Tarefas', i: 'list-checks', c: '#1d1d1f', k: ['projetos']},
  {n: 'Clientes', i: 'storefront', c: '#b45309', k: ['base']},
  {n: 'Google', i: 'google-logo', c: '#dc2d08', k: ['gmb']},
  {n: 'Métricas', i: 'chart-bar', c: '#15803d', k: ['metricas']}
];
const AC_K = AC.flatMap(a => a.k);
const acTem = (a, tabs) => a.k.some(k => tabs.includes(k));
const acResumo = e => { const t = getUserPerms(e).tabs, on = AC.filter(a => acTem(a, t)).map(a => a.n);
  return !on.length ? 'Só o Hoje' : on.length === AC.length ? 'Todas as telas' : on.length === 1 ? on[0] : on.slice(0, -1).join(', ') + ' e ' + on.at(-1); };

A.acVer = u => {
  const m = membro(u); if (!userIsAdmin() || !m?.email || acAdm(m.email)) return;
  const p = getUserPerms(m.email);
  const sw = (nome, v, on, rot) => `<input type="checkbox" class="sw" name="${nome}" value="${esc(v)}" aria-label="${esc(rot)}"${on ? ' checked' : ''}>`;
  const linha = (cor, icone, nome, input) => `<label class="ajl"><span class="ajc" style="--c:${esc(cor)}">${ic(icone)}</span><div><b>${esc(nome)}</b></div>${input}</label>`;
  abre(gh(ic('lock-simple'), 'Acessos') + `<h3>${esc(m.name || 'Sem nome')}</h3><p class="meta">Escolha o que essa pessoa vê no sistema.</p>
<form class="fm" data-f="acesso"><input type="hidden" name="u" value="${esc(u)}">
<div><p class="acg">Telas</p>${AC.map(a => linha(a.c, a.i, a.n, sw('t', a.n, acTem(a, p.tabs), a.n))).join('')}</div>
<div><p class="acg">Espaços das tarefas</p>${pjSpaces.map(s => linha(s.color || s.cor || '#8a8f98', 'folder', s.name, sw('s', s.id, p.spaces === '*' || p.spaces.includes(s.id), s.name))).join('') || '<p class="vz">Nenhum espaço criado.</p>'}</div>
<p class="meta">Hoje fica aberto pra todos. Comercial e Ajustes ficam só com administrador.</p>
<button class="bt pri w" type="submit">Salvar acessos</button></form>`, false);
};
/* app_members antes, no mesmo lote: o app antigo copia de lá pro config/permissions quando o administrador abre o Acesso */
SUB.acesso = async fd => {
  const u = fd.get('u'), m = membro(u), e = m?.email, b = $('#gav form[data-f="acesso"] [type="submit"]');
  if (!userIsAdmin() || !e || acAdm(e) || b?.disabled) return;
  const ant = getUserPerms(e), tl = fd.getAll('t'), sl = fd.getAll('s');
  /* área que já estava ligada guarda as chaves que tinha: quem só via o calendário continua só vendo */
  const tabs = ant.tabs.filter(k => !AC_K.includes(k));
  AC.filter(a => tl.includes(a.n)).forEach(a => { const tem = a.k.filter(k => ant.tabs.includes(k)); tabs.push(...(tem.length ? tem : a.k)); });
  const spaces = ant.spaces === '*' && pjSpaces.every(s => sl.includes(s.id)) ? '*' : sl, v = {tabs, spaces};
  const ref = _db.collection('config').doc('permissions'), am = _acessoMembers.filter(x => x.id && String(x.email).toLowerCase() === e.toLowerCase());
  /* update e nunca set no app_members: não recria a ficha de quem foi removido */
  const grava = novo => { const bt = _db.batch(); am.forEach(x => bt.update(_db.collection('app_members').doc(x.id), v));
    if (novo) bt.set(ref, {map: {[e]: v}}, {merge: true}); else bt.update(ref, new firebase.firestore.FieldPath('map', e), v); return bt.commit(); };
  if (b) b.disabled = true;
  try {
    try { await grava(false); } catch (x) { if (x?.code !== 'not-found') throw x; await grava(true); }
    _permissions[e] = v; am.forEach(x => Object.assign(x, v));
    fecha(); pjScheduleRender(); toast('Acessos de ' + primeiro(u) + ' salvos.');
  } catch (x) { if (b) b.disabled = false; toast('Não consegui salvar os acessos. Tente de novo.', 5000, 'error'); }
};

R.equipe = () => {
  const ab = visiveis(arvore()).filter(t => !pjIsDone(t)), mx = hjMax();
  sec('equipe').innerHTML = `<div class="topo"><div><h2>Equipe</h2><p>Quem está no sistema e o que cada um tem aberto</p></div></div>
<div class="eq">${eqLista().map(m => { const u = eqUid(m), a = ab.filter(t => (t.assignees || []).includes(u)), at = a.filter(atrasada).length;
    return `<button class="pc" data-a="eqVer" data-v="${esc(u)}">${pa(u, 52)}<b>${esc(m.name || 'Sem nome')}</b><span>${eqPapel(m)}</span><em>${nn(a.length, 'aberta', 'abertas')}</em>${at ? `<em class="ruim">${nn(at, 'atrasada', 'atrasadas')}</em>` : '<em class="g">nada atrasado</em>'}</button>`; }).join('')}
<div class="pc"><img src="max.webp" alt=""><b>Max</b><span>Revisa as tarefas e avisa no sino</span><em>${nn(mx.l.length, 'revisão', 'revisões')} hoje</em><em class="g">${mx.fila} na fila</em></div></div>`;
};
A.eqVer = v => eqAbrir(v === meuUid() ? 'eu' : v);

/* revisão automática do Max: uids ligados em app_config/revisor.auto. undefined = não leu, null = lendo, false = não consegui ler */
let ajRevLig;
function ajRevLe() {
  if (ajRevLig !== undefined) return;
  ajRevLig = null;
  pjC('app_config').doc('revisor').get().then(s => { ajRevLig = s.data()?.auto || []; }, () => { ajRevLig = false; }).then(pjScheduleRender);
}
CH.ajRev = async (uid, el) => {
  const liga = el.checked, FV = firebase.firestore.FieldValue, ant = ajRevLig;
  ajRevLig = liga ? [...new Set([...ant, uid])] : ant.filter(x => x !== uid);
  el.disabled = true;
  try {
    await pjC('app_config').doc('revisor').set(liga ? {auto: FV.arrayUnion(uid), ligadoEm: {[uid]: FV.serverTimestamp()}} : {auto: FV.arrayRemove(uid)}, {merge: true});
    toast((liga ? 'Revisão automática ligada pra ' : 'Revisão automática desligada pra ') + primeiro(uid));
  } catch (e) { ajRevLig = ant; el.checked = !liga; toast('Não consegui salvar. Tente de novo.', 5000, 'error'); }
  finally { el.disabled = false; }
};
A.ajustes = () => { fechaPops(); ajRevLig = undefined; go('#ajustes'); };
A.ajEsp = v => eqAbrir('todas', v);

/* conexões: só conta quantos clientes têm o campo preenchido no cadastro. Não lê chave, token nem conta ligada */
const ajCad = [['instagram-logo', '#be185d', 'Instagram', 'ig'], ['google-logo', '#dc2d08', 'Google Maps', 'gmbLink'], ['storefront', '#b91c1c', 'iFood', 'ifoodUrl']];

R.ajustes = () => {
  ajRevLe();
  const eu = meuUid(), tot = _bdClientes.length, sp = arvore().filter(n => n.nivel === 1), pes = eqLista();
  const rev = Array.isArray(ajRevLig) ? pes.map(m => { const u = eqUid(m); return `<div class="ajl"><div><b>Revisar sozinho as tarefas de ${esc(primeiro(u))}</b></div><input type="checkbox" class="sw" data-ch="ajRev" value="${esc(u)}" aria-label="Revisão automática de ${esc(m.name || 'Sem nome')}"${ajRevLig.includes(u) ? ' checked' : ''}></div>`; }).join('')
    : (ajRevLig === false ? '<p class="vz">Não consegui ler a revisão automática.</p>' : '<p class="vz spn">Lendo a configuração do Max.</p>');
  sec('ajustes').innerHTML = `<div class="topo"><div><h2>Ajustes</h2><p>Só o que muda o dia a dia.</p></div></div>
<div class="ajg">
<div class="card"><div class="ch"><h3>Seu perfil</h3></div><div class="ajp">${pa(eu, 56)}<div><b>${esc(nomeM(eu))}</b><small>${userIsAdmin() ? 'Administrador' : 'Equipe'}</small></div></div></div>
<div class="card"><div class="ch"><h3>Equipe e acesso</h3><small>toque na pessoa pra mudar o que ela vê</small></div>${pes.map(m => { const u = eqUid(m), nm = esc(m.name || 'Sem nome');
    return eqPapel(m) === 'Administrador' ? `<div class="ajl">${pa(u, 36)}<div><b>${nm}</b><small>Vê tudo</small></div><span class="pill">Administrador</span></div>`
      : `<button class="ajl acb" data-a="acVer" data-v="${esc(u)}">${pa(u, 36)}<div><b>${nm}</b><small>${esc(acResumo(m.email))}</small></div><span class="pill">Equipe</span>${ic('caret-right')}</button>`; }).join('')}</div>
<div class="card"><div class="ch"><h3>Conexões</h3><small>no cadastro dos clientes</small></div>${ajCad.map(([i, c, n, k]) => `<div class="ajl"><span class="ajc" style="--c:${c}">${ic(i)}</span><div><b>${n}</b><small>Cadastrado em ${_bdClientes.filter(x => String(x[k] || '').trim()).length} de ${tot} clientes</small></div></div>`).join('')}</div>
<div class="card"><div class="ch"><h3>Max</h3></div><div class="ajp"><img src="max.webp" alt=""><div><b>Revisão automática</b><small>Quando a tarefa da pessoa marcada vai pra Análise, o Max revisa sozinho as artes novas dela, mesmo com o app fechado. Se achar erro, a tarefa volta pra Em Andamento.</small></div></div>${rev}</div>
<div class="card"><div class="ch"><h3>Espaços e listas</h3></div>${sp.map(n => `<div class="ajl"><span class="ajc" style="--c:${esc(n.cor)}">${ic('folder')}</span><div><b>${esc(n.n)}</b><small>${nn(n.l.length, 'lista', 'listas')}</small></div><button class="lk" data-a="ajEsp" data-v="${esc(n.k)}">Abrir${ic('caret-right')}</button></div>`).join('') || '<p class="vz">Nenhum espaço liberado pra você.</p>'}</div>
</div>`;
};
