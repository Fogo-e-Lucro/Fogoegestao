/* Equipe e Ajustes. Lê só o que o app já carregou e faz uma gravação só: a revisão automática do Max
   (app_config/revisor, os mesmos campos do app antigo, com merge).
   Fora de propósito: e-mail, WhatsApp e senha temporária de ninguém, Convidar, Remover pessoa, Trocar foto,
   chaves e botões de reconectar, Avisos (o app não tem preferência de aviso que o servidor leia) e Nova lista. */

const eqUid = m => m.uid || m.id;
const eqLista = () => pjMembers.filter(m => m.email && !m.pending).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR'));
const eqPapel = m => (eqUid(m) === meuUid() ? userIsAdmin() : m.role === 'admin') ? 'Administrador' : 'Equipe';
const eqAbrir = (tq, tl = '') => { S.tq = tq; S.tl = tl; S.tc = ''; S.td = ''; go('#tarefas'); };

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
    : `<p class="vz">${ajRevLig === false ? 'Não consegui ler a revisão automática.' : 'Lendo a configuração do Max.'}</p>`;
  sec('ajustes').innerHTML = `<div class="topo"><div><h2>Ajustes</h2><p>Só o que muda o dia a dia.</p></div></div>
<div class="ajg">
<div class="card"><div class="ch"><h3>Seu perfil</h3></div><div class="ajp">${pa(eu, 56)}<div><b>${esc(nomeM(eu))}</b><small>${userIsAdmin() ? 'Administrador' : 'Equipe'}</small></div></div></div>
<div class="card"><div class="ch"><h3>Equipe e acesso</h3></div>${pes.map(m => `<div class="ajl">${pa(eqUid(m), 36)}<div><b>${esc(m.name || 'Sem nome')}</b></div><span class="pill">${eqPapel(m)}</span></div>`).join('')}</div>
<div class="card"><div class="ch"><h3>Conexões</h3><small>no cadastro dos clientes</small></div>${ajCad.map(([i, c, n, k]) => `<div class="ajl"><span class="ajc" style="--c:${c}">${ic(i)}</span><div><b>${n}</b><small>Cadastrado em ${_bdClientes.filter(x => String(x[k] || '').trim()).length} de ${tot} clientes</small></div></div>`).join('')}</div>
<div class="card"><div class="ch"><h3>Max</h3></div><div class="ajp"><img src="max.webp" alt=""><div><b>Revisão automática</b><small>Quando a tarefa da pessoa marcada vai pra Análise, o Max revisa sozinho as artes novas dela, mesmo com o app fechado. Se achar erro, a tarefa volta pra Em Andamento.</small></div></div>${rev}</div>
<div class="card"><div class="ch"><h3>Espaços e listas</h3></div>${sp.map(n => `<div class="ajl"><span class="ajc" style="--c:${esc(n.cor)}">${ic('folder')}</span><div><b>${esc(n.n)}</b><small>${nn(n.l.length, 'lista', 'listas')}</small></div><button class="lk" data-a="ajEsp" data-v="${esc(n.k)}">Abrir${ic('caret-right')}</button></div>`).join('') || '<p class="vz">Nenhum espaço liberado pra você.</p>'}</div>
</div>`;
};
