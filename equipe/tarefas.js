/* F&G novo: tela de Tarefas e janela da tarefa.
   Os dados e as gravações vêm do dados.js (pjUpdateTask, pjQuickCreateTask...); a casca vem do app.js. */
const PRIO = {urgent: ['#dc2626', 'lightning'], high: ['#c2410c', 'flag'], normal: ['#475569', 'flag'], low: ['#64748b', 'flag']};
const DIAS = [['', 'Qualquer dia'], ['atras', 'Atrasadas'], ['hoje', 'Hoje'], ['amanha', 'Amanhã'], ['semana', 'Esta semana'], ['prox', 'Próxima semana'], ['sem', 'Sem prazo']];
const ORDEM_ST = {pending: 0, active: 1, closed: 2};
const ICO_ST = {pending: 'clock', active: 'hourglass-medium', closed: 'check-circle'};
/* cor de cada grupo pela posição na ordem dos status, como as etapas do Comercial (só na tela; o status no banco não muda) */
/* cores do cartaz do BDN que o David aprovou: grafite, azul, petróleo, caramelo, brasa e vinho, mais oliva pro 7º grupo (sem roxo, que dá cara de IA) */
const COR_ORD = ['#374151', '#2F62EE', '#0E7490', '#A0660A', '#C8401F', '#BE185D', '#5F6B0B'];
const corOrdem = l => { let a = 0; l.forEach((g, i) => { g.i = i; g.oc = g.b !== 'closed' ? COR_ORD[a++ % COR_ORD.length] : /cancel|perd|recus/i.test(g.n) ? '#C9353A' : '#15803d'; }); return l; };
const cabG = (g, n) => `<span class="ki" style="--e:${esc(g.oc || g.cor)};--k:${g.i || 0}">${ic(ICO_ST[g.b] || 'clock')}</span><span class="kn"><b>${esc(g.n)}</b><small>${nn(n, 'tarefa', 'tarefas')}</small></span>`;
let _criando = false, _comUnsub = null, _respEra = false, _sujo = {}, _salvaT = 0, _etqAb = false, _cfAb = false;
try { const v = localStorage.getItem('fg_tv'); if (v === 'lista' || v === 'kanban') S.tv = v; } catch (e) {}

const meuUid = () => _auth.currentUser?.uid;
const listaDe = id => pjLists.find(l => l.id === id);
const stsLista = id => { const l = listaDe(id); return l?.statuses?.length ? l.statuses : PJ_DEFAULT_STATUSES; };
const stDe = t => { const ss = stsLista(t.listId); return ss.find(s => s.id === t.statusId) || ss[0]; };
const atrasada = t => !!t.dueDate && difDias(t.dueDate) < 0 && !pjIsDone(t);
const tAtual = () => pjAllTasks.find(t => t.id === ($('#gav').dataset.t || pjCurrentTaskId));
const primeiro = uid => String(nomeM(uid)).split(' ')[0];
const clientes = () => _bdClientes.slice().sort((a, b) => nomeCli(a).localeCompare(nomeCli(b), 'pt-BR'));
const cliDe = t => { const r = pjResolveTaskClient(t); return cliPorId(r) || cliPorNome(r); };
const cliKey = t => { const r = pjResolveTaskClient(t), c = cliPorId(r) || cliPorNome(r); return c ? c.id : r ? 'n_' + norm(r) : '_ag'; };
const cliT = t => { const c = cliDe(t); return (c ? avC(c, 20) : ic('storefront')) + '<span>' + esc(nomeCliT(t)) + '</span>'; };
const tamArq = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const recTxt = r => {
  const P = {daily: ['Todo dia', 'dias'], weekly: ['Toda semana', 'semanas'], monthly: ['Todo mês', 'meses'], yearly: ['Todo ano', 'anos']}[r?.pattern], n = +r?.interval || 1;
  return !P ? '' : n === 1 ? P[0] : `A cada ${n} ${P[1]}`;
};

/* quem já entrou no sistema: convite pendente não é pessoa ainda */
const gente = () => pjMembers.filter(m => !m.pending);
/* etiquetas da equipe na tarefa: t.tags guarda ids do pj_tags (o Criar tarefa grava assim); cor só se for hex */
const corTg = c => /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '#4A5B52';
const tagsDe = t => (Array.isArray(t.tags) ? t.tags : []).map(id => pjTags.find(x => x.id === id)).filter(Boolean);

/* pastas e listas que a pessoa pode ver, na ordem: espaço, listas soltas, pastas com suas listas */
function arvore() {
  const nos = [];
  pjSpaces.filter(s => userCanSeeSpace(s.id)).forEach(s => {
    const ls = pjLists.filter(l => l.spaceId === s.id), fs = pjFolders.filter(f => f.spaceId === s.id), cor = s.color || s.cor || '#8a8f98', ids = new Set(fs.map(f => f.id));
    const no = (k, n, tipo, nivel, l, cam) => nos.push({k, n, tipo, nivel, cor, l, cam});
    no('s:' + s.id, s.name, 'espaco', 1, ls.map(l => l.id), []);
    ls.filter(l => !ids.has(l.folderId)).forEach(l => no('l:' + l.id, l.name, 'lista', 2, [l.id], [s.name]));
    fs.forEach(f => {
      const dentro = ls.filter(l => l.folderId === f.id);
      no('f:' + f.id, f.name, 'pasta', 2, dentro.map(l => l.id), [s.name]);
      dentro.forEach(l => no('l:' + l.id, l.name, 'lista', 3, [l.id], [s.name, f.name]));
    });
  });
  return nos;
}
const visiveis = nos => { const ids = new Set(nos.filter(n => n.nivel === 1).flatMap(n => n.l)); return pjAllTasks.filter(t => ids.has(t.listId) && !t.archived && !pjIsArchived(t)); };
const caminho = t => { const n = arvore().find(x => x.k === 'l:' + t.listId); return n ? [...n.cam, n.n].join(' / ') : listaDe(t.listId)?.name || ''; };
function optLista(sel) {
  let h = '', ab = false;
  arvore().forEach(n => {
    if (n.nivel === 1) { h += (ab ? '</optgroup>' : '') + `<optgroup label="${esc(n.n)}">`; ab = true; }
    else if (n.tipo === 'lista') { const id = n.k.slice(2); h += `<option value="${esc(id)}"${id === sel ? ' selected' : ''}>${esc(n.cam[1] ? n.cam[1] + ' › ' : '')}${esc(n.n)}</option>`; }
  });
  return h + (ab ? '</optgroup>' : '');
}

/* uma lista só agrupa pelos status dela; várias juntam os status de mesmo nome */
function grupos(ids) {
  const unico = ids.length === 1, m = new Map();
  ids.forEach(id => stsLista(id).forEach(s => { const k = unico ? s.id : norm(s.name); if (!m.has(k)) m.set(k, {k, n: s.name, cor: s.color || '#64748b', b: pjStatusBucket(s)}); }));
  return {unico, g: corOrdem([...m.values()].sort((a, b) => (ORDEM_ST[a.b] ?? 1) - (ORDEM_ST[b.b] ?? 1)))};
}
function diaOk(t) {
  const v = S.td, d = t.dueDate;
  if (!v) return true;
  if (v === 'atras') return atrasada(t);
  if (v === 'sem') return !d;
  if (!d) return false;
  if (v === 'hoje') return difDias(d) === 0;
  if (v === 'amanha') return difDias(d) === 1;
  if (v === 'semana') return d <= semanaDia(6);
  if (v === 'prox') return d > semanaDia(6) && d <= semanaDia(13);
  return d === semanaDia(+v.slice(1));
}
function prazoT(t) {
  const d = t.dueDate; if (!d) return 'Sem prazo';
  const n = difDias(d), hr = t.dueTime ? ', ' + t.dueTime : '';
  if (n < 0 && !pjIsDone(t)) return 'Atrasada, ' + dataBR(d);
  return (n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : n > 1 && n < 7 ? cap(WD[(dia(d).getDay() + 6) % 7]) : dataBR(d)) + hr;
}
function selosT(t) {
  const d = pjRevDocs.get(t.id), p = d?.pedido, ck = t.subtasks || [], rec = recTxt(t.recurrence);
  let h = '';
  if (d?.artes?.length) { const s = pjRevSel(t); if (s.boas.length && !s.novas.length) h += `<span class="rv">${ic('check-circle')}Revisado</span>`; }
  if (p?.estado === 'pronto' && p.total > 0 && !pjIsDone(t)) h += `<span class="rv am">${ic('note-pencil')}Max pediu ${nn(p.total, 'ajuste', 'ajustes')}</span>`;
  if (rec) h += `<span class="rv gr">${ic('repeat')}${rec}</span>`;
  if (ck.length) h += `<span class="rv gr">${ck.filter(x => x.done).length}/${ck.length}</span>`;
  h += tagsDe(t).map(x => `<span class="rv etq" style="--c:${corTg(x.color)}">${esc(x.name || 'Etiqueta')}</span>`).join('');
  return h;
}
function rowT(t, ln, g) {
  const done = pjIsDone(t), st = stDe(t), as = (t.assignees || []).slice(0, 3), id = esc(t.id);
  return `<div class="tr${done ? ' feita' : ''}" role="button" tabindex="0" data-a="task" data-v="${id}"><button class="ckc${done ? ' ok' : ''}" data-a="tck" data-v="${id}" aria-label="${done ? 'Reabrir' : 'Concluir'}">${done ? ic('check') : ''}</button>
<div class="tx"><div class="t1"><b>${esc(t.title)}</b>${selosT(t)}</div>${ln ? `<p class="lnm">${ic('list')}${esc(listaDe(t.listId)?.name)}</p>` : ''}<p class="tm">${esc(nomeCliT(t))} · ${prazoT(t)}${as[0] ? ' · ' + esc(primeiro(as[0])) : ''}</p></div>
<span class="tc">${cliT(t)}</span><span class="tp${atrasada(t) ? ' ruim' : ''}">${prazoT(t)}</span><span class="ts"><span class="spl" style="--c:${esc(g?.oc || st.color || '#64748b')}" title="${esc(st.name)}"><span>${esc(st.name)}</span></span></span><span class="avs">${as.map(u => pa(u, 26)).join('')}</span></div>`;
}
function cardT(t) {
  const id = esc(t.id), sl = selosT(t), as = (t.assignees || []).slice(0, 3);
  return `<div class="ld${pjIsDone(t) ? ' feita' : ''}" draggable="true" role="button" tabindex="0" data-a="task" data-v="${id}" data-tk="${id}"><span class="tc">${cliT(t)}</span><b class="k-tt">${esc(t.title)}</b>${sl ? `<div class="k-sl">${sl}</div>` : ''}<div class="k-ft"><span class="tp${atrasada(t) ? ' ruim' : ''}">${prazoT(t)}</span><span class="avs">${as.map(u => pa(u, 22)).join('')}</span></div></div>`;
}

/* a tela */
const refaz = () => mantemFoco(sec('tarefas'), rTarefas);
function rTarefas() {
  const el = sec('tarefas');
  if (!pjSpaces.length) {
    // Passou de 12 s sem os espaços (internet fraca ou cópia travada) ou deu erro: avisa e oferece Tentar de novo.
    const aviso = _pjEspErro ? '<p class="vz">Não consegui carregar as listas. Confira a internet e toque em Tentar de novo.</p>'
      : _pjLento ? '<p class="vz spn">As listas estão demorando. Com a internet fraca pode levar mais um pouco.</p>' : '';
    el.innerHTML = aviso ? `<div class="tcol"><div class="tg"><div class="tvz">${aviso}<button class="bt sec" data-a="tentaDeNovo">${ic('arrows-clockwise')}Tentar de novo</button></div></div></div>`
      : '<div class="tcol"><div class="tg"><p class="vz tvz spn">Carregando as listas</p></div></div>';
    return;
  }
  const nos = arvore();
  if (!nos.length) { el.innerHTML = '<div class="tcol"><div class="tg"><p class="vz tvz">Nenhuma lista liberada pra você.</p></div></div>'; return; }
  const todas = visiveis(nos), mapa = new Map(nos.map(n => [n.k, n])), eu = meuUid();
  if (S.tl && !mapa.has(S.tl)) S.tl = '';
  const no = S.tl ? mapa.get(S.tl) : null, naLista = t => !no || no.l.includes(t.listId);
  /* clientes que aparecem nas tarefas */
  const cl = new Map(); todas.forEach(t => { const k = cliKey(t); if (!cl.has(k)) cl.set(k, nomeCliT(t)); });
  const cli = [...cl].filter(([k]) => k !== '_ag').sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')); if (cl.has('_ag')) cli.push(['_ag', 'Da agência']);
  if (S.tc && !cl.has(S.tc)) S.tc = '';
  /* pessoas */
  const chips = [['todas', 'Todas', ''], ['eu', 'Minhas', pa(eu, 20)], ...gente().filter(m => (m.uid || m.id) !== eu).map(m => [m.uid || m.id, String(m.name || '').split(' ')[0], pa(m.uid || m.id, 20)])];
  if (!chips.some(c => c[0] === S.tq)) S.tq = 'todas';
  const de = (q, t) => q === 'todas' || (t.assignees || []).includes(q === 'eu' ? eu : q);
  const f0 = todas.filter(t => (!S.tc || cliKey(t) === S.tc) && diaOk(t)), base = f0.filter(t => de(S.tq, t));
  const abertas = new Set(todas.filter(t => !pjIsDone(t)).map(t => t.id)), ab0 = base.filter(t => abertas.has(t.id));
  const vis = base.filter(naLista), ab = vis.filter(t => abertas.has(t.id)), at = ab.filter(atrasada).length;
  const qOpen = q => f0.filter(t => abertas.has(t.id) && de(q, t) && naLista(t)).length;
  const G = grupos(no ? no.l : nos.filter(n => n.nivel === 1).flatMap(n => n.l));
  const kd = t => t.dueDate || '9999';
  const grp = g => vis.filter(t => (G.unico ? stDe(t).id : norm(stDe(t).name)) === g.k).sort((a, b) => g.b === 'closed' ? kd(b).localeCompare(kd(a)) : kd(a).localeCompare(kd(b)));
  const filtro = S.tq !== 'todas' || S.tc || S.td, ln = !no || no.tipo !== 'lista';
  const corpo = no && !todas.some(naLista) ? `<div class="tg"><p class="vz tvz">Nenhuma tarefa nesta lista.${no.l.length ? ' <button class="u" data-a="novaT">Criar a primeira</button>' : ''}</p></div>`
    : S.tv === 'kanban' ? `<div class="kbw" data-sc><div class="kb">${G.g.map(g => { const l = grp(g); return `<div class="kc" data-drop="${esc(g.k)}"><div class="kh">${cabG(g, l.length)}</div>${l.map(cardT).join('') || '<p class="vz">Nada aqui.</p>'}</div>`; }).join('')}</div></div>`
    : G.g.map(g => { const l = grp(g), fe = S.fechados[g.k] ?? g.b === 'closed'; return `<div class="tg${fe ? ' fe' : ''}"><button class="tgh" data-a="tg" data-v="${esc(g.k)}" aria-expanded="${!fe}">${ic('caret-down')}${cabG(g, l.length)}</button>${fe ? '' : l.map(t => rowT(t, ln, g)).join('') || '<p class="vz tvz">Nada aqui.</p>'}</div>`; }).join('');
  const arv = `<nav class="arv" aria-label="Pastas e listas"><button class="no${S.tl ? '' : ' on'}" data-a="tl" data-v="">${ic('list-checks')}<span>Todas as tarefas</span><em>${ab0.length}</em></button>${nos.map(n => `<button class="no n${n.nivel}${S.tl === n.k ? ' on' : ''}" data-a="tl" data-v="${esc(n.k)}" style="--e:${esc(n.cor)}">${n.tipo === 'espaco' ? `<i class="dot" style="--e:${esc(n.cor)}"></i>` : ic(n.tipo === 'pasta' ? 'folder' : 'list')}<span>${esc(n.n)}</span><em>${ab0.filter(t => n.l.includes(t.listId)).length}</em></button>`).join('')}${userIsAdmin() ? `<button class="bt sec nl" data-a="pastas">${ic('folder')}Pastas e listas</button>` : ''}</nav>`;
  const optNo = `<option value="">Todas as listas</option>` + nos.map(n => `<option value="${esc(n.k)}"${S.tl === n.k ? ' selected' : ''}>${'&nbsp;&nbsp;'.repeat(n.nivel - 1)}${esc(n.n)}</option>`).join('');
  el.innerHTML = `<div class="tsk">${arv}<div class="tcol"><div class="topo"><div>${no ? `<p class="trilha">${['Tarefas', ...no.cam].map(esc).join(' › ')}</p><h2>${esc(no.n)}</h2>` : '<h2>Tarefas</h2>'}<p>${nn(ab.length, 'aberta', 'abertas')}, ${nn(at, 'atrasada', 'atrasadas')}${filtro ? ' · <button class="u" data-a="tlimpa">Limpar filtros</button>' : ''}</p></div><div class="mbar"><div class="segc" role="tablist" aria-label="Ver como">${[['lista', 'list', 'Lista'], ['kanban', 'kanban', 'Kanban']].map(([k, i, n]) => `<button class="${S.tv === k ? 'on' : ''}" role="tab" aria-selected="${S.tv === k}" data-a="tv" data-v="${k}">${ic(i)}${n}</button>`).join('')}</div><button class="bt pri" data-a="novaT">${ic('plus')}Nova tarefa</button></div></div>
<div class="tbar">${chips.map(([k, n, av]) => `<button class="chip${S.tq === k ? ' on' : ''}" data-a="tq" data-v="${esc(k)}">${av}${esc(n)}<span class="q">${qOpen(k)}</span></button>`).join('')}
<div class="k-fil"><select class="slc tsel" data-ch="tl" aria-label="Pasta e lista">${optNo}</select>${userIsAdmin() ? `<button class="bt sec tpl" data-a="pastas" aria-label="Pastas e listas" title="Pastas e listas">${ic('folder')}</button>` : ''}<select class="slc" data-ch="tc" aria-label="Cliente"><option value="">Todos os clientes</option>${opts(cli, S.tc)}</select><select class="slc" data-ch="td" aria-label="Dia">${opts(DIAS, S.td)}<optgroup label="Um dia desta semana">${opts([0, 1, 2, 3, 4, 5, 6].map(n => ['d' + n, cap(WD[n]) + ' ' + dataBR(semanaDia(n))]), S.td)}</optgroup></select></div></div>
${corpo}</div></div>`;
}
R.tarefas = rTarefas;

A.tq = v => { S.tq = v; refaz(); };
A.tv = v => { S.tv = v; try { localStorage.setItem('fg_tv', v); } catch (e) {} refaz(); };
A.tlimpa = () => { S.tq = 'todas'; S.tc = ''; S.td = ''; refaz(); const b = sec('tarefas').querySelector('[data-a="tq"][data-v="todas"]'); if (b) b.focus({preventScroll: true}); };
A.tl = v => { S.tl = v || ''; refaz(); };
A.tg = (v, el) => { S.fechados[v] = el.getAttribute('aria-expanded') === 'true'; refaz(); };
CH.tl = v => { S.tl = v; refaz(); };
CH.tc = v => { S.tc = v; refaz(); };
CH.td = v => { S.td = v; refaz(); };
A.task = v => { if (!location.hash.startsWith('#tarefas')) go('#tarefas'); abreTarefa(v); };

/* concluir e reabrir sem abrir a janela, igual ao app de hoje: concluir pede cliente (menos em lista sem cliente) */
A.tck = v => {
  const t = pjAllTasks.find(x => x.id === v); if (!t) return;
  const fica = !pjIsDone(t);
  if (fica && !(listaDe(t.listId)?.noClient || String(pjResolveTaskClient(t) || '').trim())) { toast('Escolha um cliente antes de concluir a tarefa.'); return abreTarefa(v); }
  const ss = stsLista(t.listId), s = fica ? ss.find(x => pjStatusBucket(x) === 'closed') || ss[ss.length - 1] : ss.find(x => pjStatusBucket(x) === 'pending') || ss.find(x => pjStatusBucket(x) !== 'closed') || ss[0];
  if (!s) return;
  const ord = [...sec('tarefas').querySelectorAll('[data-a="tck"]')].map(b => b.dataset.v), p = ord.indexOf(v);
  pjUpdateTask(v, {statusId: s.id}); refaz();
  const g = $('#gav');
  if (!g.hidden && g.dataset.t === v) tarefaParcial(true);
  else if (!document.activeElement || document.activeElement === document.body) {
    const r = sec('tarefas'), b = [...ord.slice(p + 1), ...ord.slice(0, Math.max(p, 0)).reverse(), v].map(x => r.querySelector(`[data-a="tck"][data-v="${CSS.escape(x)}"]`)).find(Boolean) || r.querySelector('.tgh');
    if (b) b.focus();
  }
  toast(fica ? 'Tarefa concluída' : 'Tarefa reaberta');
};

/* arrastar no kanban: a coluna é um status da própria lista da tarefa */
function soltaTarefa(id, k) {
  const t = pjAllTasks.find(x => x.id === id); if (!t) return;
  const s = stsLista(t.listId).find(x => x.id === k || norm(x.name) === k);
  if (!s) return toast('Essa lista não tem essa etapa.');
  if (s.id === stDe(t).id) return;
  pjUpdateTask(id, {statusId: s.id}); pjScheduleRender(); toast('Foi pra ' + limpa(s.name));
}

/* nova tarefa: em seções, com várias pessoas, hora, prioridade, repetição, checklist e anexos */
const NT_REP = [['', 'Não repete'], ...['daily', 'weekly', 'monthly', 'yearly'].map(p => [p, recTxt({pattern: p})])];
let ntArq = [];
const ntSts = lid => { const ss = stsLista(lid), p = ss.find(s => pjStatusBucket(s) === 'pending') || ss[0]; return opts(ss.map(s => [s.id, s.name]), p?.id); };
CH.ntl = v => { const s = $('#gav select[name="s"]'); if (s) s.innerHTML = ntSts(v); const cp = $('#ntCampos'); if (cp) { cp.innerHTML = ntCampos(v); cp.hidden = !cp.innerHTML; } }; const ntCampos = lid => { const fs = cfsVis(listaDe(lid)); return fs.length ? `<h4>Campos da lista</h4><div class="cf-g">${fs.map(f => cfCampo(f, '', 1)).join('')}</div>` : ''; };
const ntLinha = () => `<div class="nt-ckl"><span class="cb" aria-hidden="true"></span><input name="ck" maxlength="120" placeholder="Item do checklist" enterkeyhint="next" autocomplete="off" aria-label="Item do checklist"><button type="button" class="ib" data-a="ntckx" aria-label="Tirar item">${ic('x')}</button></div>`;
A.ntck = (v, el) => {
  const box = $('#ntCk'); if (!box) return;
  const r = el?.closest?.('.nt-ckl'), ult = box.lastElementChild?.querySelector('input');
  if (!r && ult && !ult.value.trim()) return ult.focus();
  if (r) r.insertAdjacentHTML('afterend', ntLinha()); else box.insertAdjacentHTML('beforeend', ntLinha());
  (r ? r.nextElementSibling : box.lastElementChild).querySelector('input').focus();
};
A.ntckx = (v, el) => { const r = el.closest('.nt-ckl'); if (r.parentElement.children.length > 1) r.remove(); else r.querySelector('input').value = ''; };
const ntArqLista = () => { const ul = $('#ntArqs'); if (ul) ul.innerHTML = ntArq.map((f, i) => `<li class="pg-mi">${ic('file')}<span class="pg-mn">${esc(f.name)}</span><small class="g">${tamArq(f.size)}</small><button type="button" class="ib" data-a="ntarqx" data-v="${i}" aria-label="Tirar ${esc(f.name)}">${ic('x')}</button></li>`).join(''); };
CH.ntanx = (v, el) => { ntArq.push(...[...el.files].filter(f => f.size)); el.value = ''; ntArqLista(); };
A.ntarqx = v => { ntArq.splice(+v, 1); ntArqLista(); };
/* Enter não cria a tarefa sem querer: no título pula pros detalhes, no checklist abre outro item; Ctrl ou Cmd + Enter cria */
document.addEventListener('keydown', e => {
  const f = e.key === 'Enter' && !e.isComposing && e.target.closest?.('form[data-f="novaT"]'); if (!f) return;
  if (e.metaKey || e.ctrlKey) { e.preventDefault(); f.requestSubmit(); return; }
  if (e.target.tagName !== 'INPUT') return;
  e.preventDefault();
  if (e.target.name === 'ck') { if (e.target.value.trim()) A.ntck(null, e.target); }
  else if (e.target.name === 't') f.querySelector('[name="det"]')?.focus();
});
A.novaT = () => {
  const no = S.tl ? arvore().find(n => n.k === S.tl) : null, l0 = no?.l[0] || arvore().find(n => n.tipo === 'lista')?.k.slice(2);
  if (!l0) return toast('Nenhuma lista liberada pra você.');
  const eu = meuUid(), quem = S.tq !== 'todas' && S.tq !== 'eu' && membro(S.tq) ? S.tq : eu;
  ntArq = [];
  const pess = gente().map(m => { const u = m.uid || m.id; return `<label class="fgc nt-p">${pa(u, 26)}<input type="checkbox" name="q" value="${esc(u)}"${u === quem ? ' checked' : ''}>${esc(primeiro(u))}</label>`; }).join('');
  const pri = PJ_PRIORITIES.map(p => `<label class="nt-op" style="--c:${PRIO[p.id][0]}">${ic(PRIO[p.id][1])}<input type="radio" name="p" value="${p.id}"${p.id === 'normal' ? ' checked' : ''}>${esc(p.label)}</label>`).join('');
  /* etiquetas da equipe (as mesmas do app antigo): só aparecem quando existe alguma */
  const tgs = pjTags.map(t => `<label class="nt-tg" style="--c:${corTg(t.color)}"><input type="checkbox" name="tg" value="${esc(t.id)}">${esc(t.name || 'Etiqueta')}</label>`).join(''); const cps = ntCampos(l0);
  abre(gh(ic('list-checks'), 'Tarefas') + `<h3>Nova tarefa</h3><p class="meta">Post não é tarefa: ele fica em Postagens.</p>
<form class="fm ntf" data-f="novaT"><div class="nt-corpo">
<section class="nt-sec"><h4>O que fazer</h4>
<label>Título<input name="t" required maxlength="80" placeholder="Ex.: Cardápio de bebidas" autocomplete="off" enterkeyhint="next"></label>
<label>Detalhes<textarea name="det" placeholder="O que precisa ficar pronto"></textarea></label></section>
<section class="nt-sec"><h4>Onde fica</h4>
<label>Lista<select name="l" data-ch="ntl">${optLista(l0)}</select></label>
<label>Cliente<select name="c"><option value="">Da agência</option>${opts(clientes().map(c => [c.id, nomeCli(c)]), '')}</select></label>
<label>Status<select name="s">${ntSts(l0)}</select></label></section><section class="nt-sec" id="ntCampos"${cps ? '' : ' hidden'}>${cps}</section>
<section class="nt-sec"><h4>Quem faz</h4><div class="nt-pes" role="group" aria-label="Quem faz">${pess || '<p class="fnota">Ninguém da equipe por aqui ainda.</p>'}</div></section>
<section class="nt-sec"><h4>Quando</h4>
<div class="two"><label>Data<input type="date" name="d"></label><label>Hora<input type="time" name="h"></label></div>
<label>Repetir<select name="r">${opts(NT_REP, '')}</select></label>
<p class="fnota">Hora e repetição valem quando a tarefa tem data.</p></section>
<section class="nt-sec"><h4>Prioridade</h4><div class="nt-pri" role="radiogroup" aria-label="Prioridade">${pri}</div></section>
${tgs ? `<section class="nt-sec"><h4>Etiquetas</h4><div class="nt-tgs" role="group" aria-label="Etiquetas">${tgs}</div></section>` : ''}
<section class="nt-sec"><h4>Checklist</h4><div id="ntCk" class="nt-ck">${ntLinha()}</div><button type="button" class="nt-mais" data-a="ntck">${ic('plus')}Adicionar item</button></section>
<section class="nt-sec"><h4>Anexos</h4><label class="pg-up">${ic('upload-simple')}<b>Escolher arquivos</b><span>Fotos, PDF e documentos</span><input type="file" class="pg-file" multiple data-ch="ntanx"></label><ul id="ntArqs" class="pg-ml"></ul></section>
</div><div class="nt-pe"><button class="bt pri w" type="submit">Criar tarefa</button></div></form>`, false, 'ntg');
  const f = $('#gav form'), foto = () => JSON.stringify([...new FormData(f)]) + ntArq.length, base = foto();
  $('#gav').sujo = () => f.isConnected && foto() !== base;
  $('#gav input[name="t"]').focus();
};
SUB.novaT = fd => {
  const titulo = String(fd.get('t') || '').trim(), lid = fd.get('l'), l = listaDe(lid); if (!titulo || !l) return;
  const ss = stsLista(lid), st = ss.find(s => s.id === fd.get('s')) || ss.find(s => pjStatusBucket(s) === 'pending') || ss[0], c = cliPorId(fd.get('c'));
  if (!c && !l.noClient) return toast('Essa lista pede cliente. Escolha um antes de criar.');
  const d = fd.get('d') || '', h = fd.get('h') || '', r = fd.get('r') || '';
  if ((h || r) && !d) return toast('Escolha a data pra usar hora ou repetição.');
  const cks = fd.getAll('ck').map(x => String(x).trim()).filter(Boolean), arqs = ntArq.slice(), agora = Date.now();
  /* o pjQuickCreateTask abre a janela sozinho, antes de gravar: seguro a abertura, pego o id e preencho */
  _criando = true; try { pjQuickCreateTask(lid, st.id)?.catch?.(() => {}); } finally { _criando = false; }
  const id = pjCurrentTaskId; pjCurrentTaskId = null;
  if (!id) return toast('Não deu pra criar a tarefa. Tente de novo.');
  /* hora, repetição e checklist só entram quando preenchidos: a tarefa fica com o mesmo formato da que o app antigo cria */
  const u = {title: titulo, description: String(fd.get('det') || '').trim(), client: c ? nomeCli(c) : '', clienteId: c ? c.id : '', assignees: fd.getAll('q'), dueDate: d || null, priority: fd.get('p') || 'normal'};
  if (d && h) u.dueTime = h;
  if (r) u.recurrence = {pattern: r, interval: 1};
  if (cks.length) u.subtasks = cks.map((t, i) => ({id: 'st_' + agora + '_' + i, title: t, done: false, doneAt: null}));
  const tgs = fd.getAll('tg').filter(x => pjTags.some(t => t.id === x));
  if (tgs.length) u.tags = tgs; const cfv = {}; cfsVis(l).forEach(f => { const x = String(fd.get('cf_' + f.id) || '').trim(); if (x) cfv[f.id] = x; }); if (Object.keys(cfv).length) u.customFieldValues = cfv;
  pjUpdateTask(id, u);
  /* o envio do anexo guarda o id da tarefa logo no começo, então dá pra soltar o pjCurrentTaskId em seguida */
  if (arqs.length) { pjCurrentTaskId = id; try { arqs.forEach(f => pjAddTaskAttachment(f)); } finally { pjCurrentTaskId = null; } }
  ntArq = [];
  S.tq = 'todas'; S.tc = ''; S.td = '';
  const no = S.tl ? arvore().find(n => n.k === S.tl) : null; if (no && !no.l.includes(lid)) S.tl = 'l:' + lid;
  fecha(); refaz(); toast('Tarefa criada em ' + limpa(l.name) + (arqs.length ? '. Os anexos estão subindo.' : ''));
};

/* janela da tarefa */
function abreTarefa(id, aba) {
  if (!pjAllTasks.some(t => t.id === id)) return toast('Essa tarefa não existe mais.');
  pjOpenTask(id, aba);
}
function pjOpenTask(id, aba) {
  if (_criando) { pjCurrentTaskId = id; return; }
  const t = pjAllTasks.find(x => x.id === id); if (!t) return;
  const g = $('#gav');
  if (!g.hidden && g.dataset.t) salvaTextosT();
  if (_comUnsub) { _comUnsub(); _comUnsub = null; }
  if (id !== pjCurrentTaskId) { pjComments = []; pjReplyTo = null; pjClearAttach(); }
  pjCurrentTaskId = id; S.tt = aba || 'tarefa'; _etqAb = false; _cfAb = false;
  abre(janelaT(t), true, 'tmod'); g.dataset.t = id;
  pjRevBotao(id); pjRenderActivity(); pjRenderTaskAttachments(id);
  const l = $('#pjActivityList'); if (l) l.scrollTop = l.scrollHeight;
  _comUnsub = pjC('pj_comments').where('taskId', '==', id).onSnapshot(snap => {
    if (pjCurrentTaskId !== id) return;
    pjComments = snap.docs.map(d => ({id: d.id, ...d.data({serverTimestamps: 'estimate'})})).sort((a, b) => tsMs(a.createdAt) - tsMs(b.createdAt));
    const c = $('#pjActivityList'), fim = !c || c.scrollHeight - c.scrollTop - c.clientHeight < 40;
    pjRenderActivity(); if (fim && c) c.scrollTop = c.scrollHeight;
  }, () => {});
}
function pjCloseTaskModal() { const g = $('#gav'); if (!g.hidden && g.dataset.t) fecha(); else limpaTarefa(); }
function limpaTarefa() {
  if (_comUnsub) { _comUnsub(); _comUnsub = null; }
  clearTimeout(_salvaT); _sujo = {}; pjComments = []; pjReplyTo = null; pjClearAttach(); pjCurrentTaskId = null;
}

/* título e descrição: gravo 0,8 s depois da última tecla, e de novo ao fechar */
const agendaSalva = () => { clearTimeout(_salvaT); _salvaT = setTimeout(salvaTextosT, 800); };
IN.ttit = v => { _sujo.tit = v; agendaSalva(); };
IN.tdesc = v => { _sujo.desc = v; agendaSalva(); };
function salvaTextosT() {
  clearTimeout(_salvaT);
  const id = $('#gav').dataset.t || pjCurrentTaskId, t = pjAllTasks.find(x => x.id === id), s = _sujo; _sujo = {};
  if (!t) return;
  const up = {}, tit = String(s.tit ?? '').replace(/\s*\n\s*/g, ' ').trim();
  if ('tit' in s && tit && tit !== t.title) up.title = tit;
  if ('desc' in s && s.desc !== (t.description || '')) up.description = s.desc;
  if (Object.keys(up).length) { pjUpdateTask(id, up); pjScheduleRender(); }
}

/* cada mudança da janela grava na hora e redesenha só o que mudou */
const salva = d => { const t = tAtual(); if (!t) return; pjUpdateTask(t.id, d); tarefaParcial(true); pjScheduleRender(); };
const poe = (el, v, k) => { if (el && document.activeElement !== el && !(k in _sujo) && el.value !== v) el.value = v; };
function tarefaParcial(forca) {
  const g = $('#gav'), id = g.dataset.t, t = pjAllTasks.find(x => x.id === id);
  if (!t) { fecha(); toast('Essa tarefa foi apagada.'); return; }
  const f = document.activeElement, meta = $('#tmMeta'), preso = !forca && f && meta.contains(f) && /^(INPUT|SELECT)$/.test(f.tagName);
  if (preso) f.addEventListener('blur', pjScheduleRender, {once: true}); // não fecha o seletor aberto
  mantemFoco(g, () => {
    if (!preso) { const p = meta.querySelector('.pop'); meta.innerHTML = metaT(t, p && !p.hidden); }
    $('#tmCkl').innerHTML = cklT(t); $('#tmCklN').textContent = cklN(t); const cp = $('#tmCampos'); if (cp && (forca || !cp.contains(f))) cp.innerHTML = camposT(t);
    pjRenderTaskAttachments(id); pjRevBotao(id); pjRenderActivity();
    const de = g.querySelector('[data-in="tdesc"]'), ed = g.querySelector('.tm-ed');
    poe(g.querySelector('.tm-tit'), t.title, 'tit'); poe(de, t.description || '', 'desc');
    if (ed?.classList.contains('pre')) ed.querySelector('.tm-md').innerHTML = pjMd(de.value);
  });
}

function metaT(t, aberto) {
  const l = listaDe(t.listId), st = stDe(t), as = t.assignees || [], pr = PRIO[t.priority] || PRIO.normal, c = cliDe(t), raw = pjResolveTaskClient(t), rec = recTxt(t.recurrence);
  const nomes = as.slice(0, 2).map(primeiro).join(', ') + (as.length > 2 ? ' +' + (as.length - 2) : '');
  const rotulos = (t.labels || []).map(x => typeof x === 'string' ? x : x?.name || '').filter(Boolean);
  return `<label class="tm-ch tm-st" style="--c:${esc(st.color || '#64748b')}"><i class="dot" style="--e:#fff"></i><select data-ch="tst" aria-label="Status">${opts(stsLista(t.listId).map(s => [s.id, s.name]), st.id)}</select></label>
<div class="tm-pop"><button class="tm-ch" data-a="tresp" aria-haspopup="true" aria-expanded="${!!aberto}">${as.length ? `<span class="avs">${as.slice(0, 3).map(u => pa(u, 20)).join('')}</span><span>${esc(nomes)}</span>` : `${ic('user')}<span>Quem faz</span>`}</button><div class="pop"${aberto ? '' : ' hidden'}>${gente().map(m => { const u = m.uid || m.id, on = as.includes(u); return `<button class="pi sel${on ? ' on' : ''}" data-a="tresp1" data-v="${esc(u)}" aria-pressed="${on}"><span class="ck-box">${on ? ic('check') : ''}</span>${pa(u, 24)}<span>${esc(m.name || 'Sem nome')}</span></button>`; }).join('')}</div></div>
<label class="tm-ch${atrasada(t) ? ' ruim' : ''}">${ic('calendar-blank')}<input type="date" data-ch="tdue" aria-label="Data de entrega" value="${esc(t.dueDate || '')}"></label>
<label class="tm-ch">${ic('clock')}<input type="time" data-ch="ttime" aria-label="Hora" value="${esc(t.dueTime || '')}"></label>
<label class="tm-ch tm-pr" style="--c:${pr[0]}">${ic(pr[1])}<select data-ch="tpri" aria-label="Prioridade">${opts(PJ_PRIORITIES.map(p => [p.id, p.label]), t.priority || 'normal')}</select></label>
<label class="tm-ch">${c ? avC(c, 20) : ic('storefront')}<select data-ch="tcli" aria-label="Cliente"><option value="">${l?.noClient ? 'Da agência' : 'Escolher cliente'}</option>${opts(clientes().map(x => [x.id, nomeCli(x)]), c?.id)}${!c && raw ? `<option value="__x" selected>${esc(nomeCliT(t))}</option>` : ''}</select></label>
<label class="tm-ch">${ic('list')}<select data-ch="tli" aria-label="Lista">${optLista(t.listId)}</select></label><button class="tm-ch" data-a="pomo" title="Iniciar uma sessão de Pomodoro nesta tarefa">${ic('timer')}<span>Pomodoro</span></button>`
    + (rec ? `<span class="tm-ch">${ic('repeat')}<span>${rec}</span></span>` : '') + rotulos.map(n => `<span class="tm-ch">${ic('tag')}<span>${esc(n)}</span></span>`).join('')
    + tagsDe(t).map(x => `<span class="tm-ch etq" style="--c:${corTg(x.color)}">${ic('tag')}<span>${esc(x.name || 'Etiqueta')}</span></span>`).join('')
    + etqT(t);
}
/* escolher etiqueta na janela: as mesmas do Criar tarefa, marca e desmarca na hora; id que sumiu do pj_tags continua guardado */
function etqT(t) {
  const l = Array.isArray(t.tags) ? t.tags : [], tem = tagsDe(t).length;
  return `<button class="tm-ch" data-a="tetq" aria-expanded="${_etqAb}"${tem ? ' aria-label="Editar etiquetas" title="Editar etiquetas">' + ic('pencil-simple') : '>' + ic('tag') + '<span>Etiquetas</span>'}</button>`
    + (_etqAb ? `<div class="nt-tgs tm-etq" role="group" aria-label="Etiquetas">${pjTags.map(x => `<button class="nt-tg" data-a="tetq1" data-v="${esc(x.id)}" aria-pressed="${l.includes(x.id)}" style="--c:${corTg(x.color)}">${esc(x.name || 'Etiqueta')}</button>`).join('')}<form class="tm-etq-novo" data-f="etqnova"><input name="x" maxlength="40" placeholder="Nova etiqueta" aria-label="Nome da etiqueta nova" autocomplete="off"><button class="bt sec" type="submit">${ic('plus')}Criar</button></form></div>` : '');
}
const cklN = t => { const s = t.subtasks || []; return s.length ? s.filter(x => x.done).length + '/' + s.length : ''; };
const cklT = t => (t.subtasks || []).map((s, i) => `<div class="ck-row"><button class="ck${s.done ? ' ok' : ''}" role="checkbox" aria-checked="${!!s.done}" data-a="cki" data-v="${i}"><span class="cb">${s.done ? ic('check') : ''}</span><span class="ck-l">${esc(s.title)}</span></button><button class="ck-x" data-a="ckx" data-v="${i}" aria-label="Tirar item">${ic('x')}</button></div>`).join('');
function janelaT(t) {
  return `<div class="tm-top"><button class="ib" data-a="fecha" aria-label="Fechar">${ic('x')}</button><p class="tm-tri ell">${esc(caminho(t))}</p><span class="tm-salvo">Salvo automaticamente</span>
<button id="pjRevisorBtn" class="tm-max" data-a="maxrev" hidden><span>Chamar o Max</span><i class="pj-rev-ponto tm-dot"></i></button>
<button class="ib tm-a" data-a="tdup" aria-label="Duplicar">${ic('copy')}</button><button class="ib tm-a tm-exc" data-a="texc" aria-label="Excluir">${ic('trash')}</button>
<button class="bt tm-wa tm-a" data-a="twa">${ic('whatsapp-logo')}WhatsApp</button><button class="bt pri tm-a" data-a="tsalva">Salvar e fechar</button></div>
<div class="tm-abas" role="tablist"><button role="tab" data-a="ttab" data-v="tarefa" aria-selected="${S.tt === 'tarefa'}">Tarefa</button><button role="tab" data-a="ttab" data-v="atividade" aria-selected="${S.tt === 'atividade'}">Atividade <em id="pjMTabCount"></em></button></div>
<div class="tm-corpo" data-tab="${S.tt}"><div class="tm-esq" data-sc><textarea class="tm-tit" rows="1" data-in="ttit" aria-label="Nome da tarefa" placeholder="Nome da tarefa">${esc(t.title)}</textarea>
<div class="tm-meta" id="tmMeta">${metaT(t)}</div>
<section class="tm-sec"><h4>Descrição</h4><div class="tm-ed"><div class="tm-fb"><button class="ib" data-a="tfmt" data-v="b" aria-label="Negrito">${ic('text-b')}</button><button class="ib" data-a="tfmt" data-v="i" aria-label="Itálico">${ic('text-italic')}</button><span class="tm-sep"></span><button class="ib" data-a="tfmt" data-v="l" aria-label="Link">${ic('link')}</button><button class="tm-pv" data-a="tfmt" data-v="p" aria-pressed="false">${ic('eye')}Pré-visualizar</button></div><textarea data-in="tdesc" aria-label="Descrição" placeholder="Escreva o que precisa ser feito">${esc(t.description)}</textarea><div class="tm-md"></div></div></section>
<section class="tm-sec" id="tmCampos">${camposT(t)}</section><section class="tm-sec"><h4>Checklist <em id="tmCklN">${cklN(t)}</em></h4><div class="ckl" id="tmCkl">${cklT(t)}</div><form class="ck-novo" data-f="ckadd"><input name="x" maxlength="120" placeholder="Novo item" aria-label="Novo item da checklist" autocomplete="off"><button class="bt sec" type="submit">Adicionar</button></form></section>
<section class="tm-sec"><h4>Anexos <em id="tmAnxN">0</em><button class="u tm-add" data-a="tanexo">${ic('plus')}Adicionar</button></h4><div id="pjTaskAttachments"></div><button class="tm-drop" data-a="tanexo">${ic('upload-simple')}<b>Enviar arquivo</b><span>Escolha no aparelho ou arraste pra cá</span></button><input type="file" id="tmArq" data-ch="arqT" multiple hidden></section></div>
<div class="tm-dir"><h4 class="tm-at-t">Atividade</h4><div id="pjActivityList" class="tm-at" data-sc></div><div id="pjReplyBanner" style="display:none"></div>
<div class="tm-cx"><div id="pjCommentAttachPreview"></div><textarea id="pjCommentInput" rows="2" aria-label="Comentário" placeholder="Escreva um comentário. Use @ pra mencionar."></textarea><div><button class="ib" data-a="at" aria-label="Mencionar">${ic('at')}</button><button class="ib" data-a="tanexoC" aria-label="Anexar">${ic('paperclip')}</button><button class="bt pri" data-a="tcom">Enviar</button></div></div><input type="file" id="tmArqC" data-ch="arqC" hidden></div></div>
<div class="tm-pe"><button class="bt sec" data-a="fecha">Fechar</button><button class="bt tm-wa" data-a="twa">${ic('whatsapp-logo')}WhatsApp</button><button class="bt pri" data-a="tsalva">Salvar e fechar</button></div>`;
}

/* anexos da tarefa (o envio e a remoção são do dados.js) */
function pjRenderTaskAttachments(taskId) {
  const t = pjAllTasks.find(x => x.id === taskId), box = $('#pjTaskAttachments'); if (!t || !box) return;
  const l = Array.isArray(t.attachments) ? t.attachments : [];
  box.innerHTML = l.map((a, i) => { const src = a.url || a.dataUrl, img = String(a.type || '').startsWith('image/') && src;
    return `<div class="tm-anx${a.uploading ? ' sobe' : ''}"><button class="tm-an" data-a="anxver" data-v="${i}">${img ? `<img class="tm-anx-img" src="${esc(src)}" alt="">` : `<span class="tm-anx-ic">${ic('file')}</span>`}<span><b>${esc(a.name)}</b><small>${a.size ? tamArq(a.size) : ''}</small></span></button>${a.uploading ? '' : `<button class="ib" data-a="anxbx" data-v="${i}" aria-label="Baixar">${ic('download-simple')}</button><button class="ib" data-a="anxrm" data-v="${i}" aria-label="Tirar anexo">${ic('trash')}</button>`}</div>`; }).join('');
  const n = $('#tmAnxN'); if (n) n.textContent = l.length;
}
const anx = i => (tAtual()?.attachments || [])[+i];
A.anxver = v => { const a = anx(v), src = a?.url || a?.dataUrl; if (!src) return; if (String(a.type || '').startsWith('image/')) pjOpenLightbox(src, a.name); else window.open(src, '_blank', 'noopener'); };
A.anxbx = v => { const a = anx(v); if (a?.url) pjDownloadFile(a.url, a.name); };
A.anxrm = v => pjRemoveTaskAttachment(+v);
A.tanexo = () => $('#tmArq').click();
A.tanexoC = () => $('#tmArqC').click();
CH.arqT = (v, el) => { [...el.files].forEach(f => pjAddTaskAttachment(f)); el.value = ''; };

/* ações da janela */
A.ttab = v => {
  S.tt = v; const c = $('#gav .tm-corpo'); if (c) c.dataset.tab = v;
  document.querySelectorAll('#gav [data-a="ttab"]').forEach(b => b.setAttribute('aria-selected', b.dataset.v === v));
  if (v === 'atividade') { const l = $('#pjActivityList'); if (l) l.scrollTop = l.scrollHeight; }
};
A.tsalva = () => { fecha(); toast('Tarefa salva'); };
A.twa = (v, el) => pjSendTaskWhatsApp(pjCurrentTaskId, el);
A.maxrev = () => pjRevisar(pjCurrentTaskId, 'manual');
A.tdup = () => pjDuplicateTask(pjCurrentTaskId);
A.texc = () => pjDeleteTaskModal(pjCurrentTaskId);
A.at = () => {
  const ta = $('#pjCommentInput'); if (!ta) return;
  const eu = meuUid(), u = (tAtual()?.assignees || []).find(x => x !== eu) || gente().map(m => m.uid || m.id).find(x => x !== eu);
  ta.setRangeText('@' + (u ? primeiro(u) + ' ' : ''), ta.selectionStart, ta.selectionEnd, 'end'); ta.focus();
};
A.tfmt = (v, el) => {
  const ed = el.closest('.tm-ed'), ta = ed.querySelector('textarea');
  if (v === 'p') { const on = ed.classList.toggle('pre'); el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); if (on) ed.querySelector('.tm-md').innerHTML = pjMd(ta.value); return; }
  const [a, b] = v === 'b' ? ['**', '**'] : v === 'i' ? ['*', '*'] : ['[', '](https://)'], s = ta.selectionStart, e = ta.selectionEnd;
  ta.setRangeText(a + (ta.value.slice(s, e) || 'texto') + b, s, e, 'select'); ta.focus(); IN.tdesc(ta.value);
};
/* o app.js fecha os popovers antes do clique chegar aqui: guardo se o de responsáveis estava aberto */
document.addEventListener('click', () => { const p = $('#tmMeta .pop'); _respEra = !!p && !p.hidden; }, true);
A.tresp = (v, el) => { const p = $('#tmMeta .pop'); if (!p) return; p.hidden = _respEra; el.setAttribute('aria-expanded', !_respEra); };
A.tresp1 = v => { const as = tAtual()?.assignees || []; salva({assignees: as.includes(v) ? as.filter(x => x !== v) : [...as, v]}); };
A.tetq = () => { _etqAb = !_etqAb; tarefaParcial(true); };
A.tetq1 = v => { const l = tAtual()?.tags, a = Array.isArray(l) ? l : []; salva({tags: a.includes(v) ? a.filter(x => x !== v) : [...a, v]}); };
CH.tst = v => { const t = tAtual(), s = t && stsLista(t.listId).find(x => x.id === v); if (!s) return; salva({statusId: v}); toast('Foi pra ' + limpa(s.name)); };
CH.tdue = v => salva({dueDate: v || null});
CH.ttime = v => salva({dueTime: v || null});
CH.tpri = v => salva({priority: v});
CH.tcli = v => {
  const t = tAtual(), c = cliPorId(v); if (!t || v === '__x') return;
  if (c) salva({client: nomeCli(c), clienteId: c.id});
  else if (!v && listaDe(t.listId)?.noClient) salva({client: '', clienteId: ''});
  else tarefaParcial(true); // lista que exige cliente: a escolha vazia volta pro que estava
};
CH.tli = v => {
  const t = tAtual(), l = listaDe(v); if (!t || !l || l.id === t.listId) return;
  const ss = stsLista(v), s = ss.find(x => norm(x.name) === norm(stDe(t).name)) || ss[0];
  salva({listId: v, spaceId: l.spaceId, statusId: s.id}); toast('Foi pra ' + limpa(l.name));
};
A.cki = v => { const t = tAtual(); if (t) salva({subtasks: (t.subtasks || []).map((s, i) => i === +v ? {...s, done: !s.done, doneAt: s.done ? null : Date.now()} : s)}); };
A.ckx = v => { const t = tAtual(); if (t) salva({subtasks: (t.subtasks || []).filter((s, i) => i !== +v)}); };
SUB.ckadd = fd => {
  const x = String(fd.get('x') || '').trim(), t = tAtual(), i = $('#gav .ck-novo input'); if (!x || !t) return;
  const l = t.subtasks || []; salva({subtasks: [...l, {id: 'st_' + Date.now() + '_' + l.length, title: x, done: false, doneAt: null}]});
  i.value = ''; i.focus();
};

/* campos personalizados da lista: preencher na tarefa; em Gerenciar, criar, renomear, trocar o tipo e remover (vale pra lista toda) */
const CF_TIPOS = [['text', 'Texto'], ['number', 'Número'], ['date', 'Data'], ['link', 'Link'], ['address', 'Endereço'], ['select', 'Opções']];
const cfsDe = l => Array.isArray(l?.customFields) ? l.customFields : [];
// o campo de cliente fica de fora: já aparece no chip de Cliente e é por ele que a tarefa acha o cliente
const cfsVis = l => cfsDe(l).filter(f => f.type !== 'client');
function cfCampo(f, val, nt) { // nt: campo da Nova tarefa, vai no formulário e grava ao criar
  const v = esc(f.id), n = esc(f.name || 'Campo'), x = val == null ? '' : String(val), at = (nt ? `name="cf_${v}"` : `data-ch="tcf" data-v="${v}"`) + ` aria-label="${n}"`;
  let c;
  if (f.type === 'select') { const os = Array.isArray(f.options) ? f.options : []; c = `<select ${at}>${opts([['', 'Selecione'], ...os.map(o => [o, o]), ...(x && !os.includes(x) ? [[x, x]] : [])], x)}</select>`; }
  else if (f.type === 'link') c = `<input inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" ${at} value="${esc(x)}" placeholder="https://"><button type="button" class="ib" data-a="cfab" data-v="${v}" aria-label="Abrir ${n}" title="Abrir">${ic('arrow-square-out')}</button>`;
  else if (f.type === 'address') c = `<input ${at} value="${esc(x)}" placeholder="Rua, número e cidade"><button type="button" class="ib" data-a="cfmapa" data-v="${v}" aria-label="Ver ${n} no mapa" title="Ver no mapa">${ic('map-pin')}</button>`;
  else c = `<input type="${f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}" ${at} value="${esc(x)}">`;
  return `<div class="cf"><span>${n}</span><span class="cf-v">${c}</span></div>`;
}
function camposT(t) {
  const l = listaDe(t.listId); if (!l) return '';
  const fs = cfsVis(l), vs = t.customFieldValues || {};
  const [ac, i, r] = _cfAb ? ['cfger', 'check', 'Pronto'] : fs.length ? ['cfger', 'sliders-horizontal', 'Gerenciar'] : ['cfadd', 'plus', 'Adicionar campo'];
  const h = `<h4>Campos<button class="u tm-add" data-a="${ac}">${ic(i)}${r}</button></h4>`;
  if (_cfAb) return h + `<div class="cf-ed">${fs.map(f => { const v = esc(f.id), n = esc(f.name || 'campo'); return `<div class="cf-r"><input data-ch="cfn" data-v="${v}" value="${esc(f.name || '')}" maxlength="40" placeholder="Nome do campo" aria-label="Nome do campo"><select data-ch="cft" data-v="${v}" aria-label="Tipo de ${n}">${opts(CF_TIPOS, f.type)}</select><button class="ib" data-a="cfx" data-v="${v}" aria-label="Remover ${n}" title="Remover">${ic('trash')}</button>${f.type === 'select' ? `<input data-ch="cfo" data-v="${v}" value="${esc((Array.isArray(f.options) ? f.options : []).join(', '))}" placeholder="Opções separadas por vírgula" aria-label="Opções de ${n}">` : ''}</div>`; }).join('')}<button class="bt sec cf-add" data-a="cfadd">${ic('plus')}Adicionar campo</button></div>`;
  return h + (fs.length ? `<div class="cf-g">${fs.map(f => cfCampo(f, vs[f.id])).join('')}</div>` : '');
}
// sem redesenhar: o valor já está na tela e o foco segue pro próximo campo
CH.tcf = (val, el) => { const t = tAtual(); if (t) { pjUpdateTaskField(t.id, el.dataset.v, val); pjScheduleRender(); } };
A.cfab = (v, el) => { const x = el.parentNode.querySelector('input')?.value.trim(); if (x) window.open(/^https?:\/\//i.test(x) ? x : 'https://' + x, '_blank', 'noopener'); };
A.cfmapa = (v, el) => { const x = el.parentNode.querySelector('input')?.value.trim(); if (x) window.open('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(x), '_blank', 'noopener'); };
function cfSalva(fs, redesenha = true) {
  const l = listaDe(tAtual()?.listId); if (!l) return;
  l.customFields = fs;
  pjC('pj_lists').doc(l.id).update({customFields: fs}).catch(() => toast('Não deu pra salvar os campos. Tente de novo.', 4000, 'error'));
  if (redesenha) tarefaParcial(true);
}
const cfMuda = (id, fn, redesenha) => cfSalva(cfsDe(listaDe(tAtual()?.listId)).map(f => f.id === id ? fn(f) : f), redesenha);
A.cfger = () => { _cfAb = !_cfAb; tarefaParcial(true); };
A.cfadd = () => {
  const l = listaDe(tAtual()?.listId); if (!l) return;
  const id = 'cf_' + Date.now();
  _cfAb = true; cfSalva([...cfsDe(l), {id, name: 'Novo campo', type: 'text'}]);
  const n = $(`#tmCampos [data-ch="cfn"][data-v="${id}"]`); if (n) { n.focus(); n.select(); }
};
A.cfx = async v => {
  const f = cfsDe(listaDe(tAtual()?.listId)).find(x => x.id === v); if (!f) return;
  if (!await pjConfirmDanger({title: 'Remover campo', message: `O campo "${f.name}" sai de todas as tarefas desta lista, junto com o que foi preenchido nele.`, confirmLabel: 'Remover'})) return;
  cfSalva(cfsDe(listaDe(tAtual()?.listId)).filter(x => x.id !== v)); toast(`Campo "${f.name}" removido`);
};
CH.cfn = (val, el) => { const x = val.trim().slice(0, 40), f = cfsDe(listaDe(tAtual()?.listId)).find(y => y.id === el.dataset.v); if (!f) return; if (!x) { el.value = f.name || ''; return; } if (x !== f.name) cfMuda(f.id, g => ({...g, name: x}), false); };
CH.cft = (val, el) => cfMuda(el.dataset.v, ({options, ...g}) => val === 'select' ? {...g, type: val, options: options || []} : {...g, type: val});
CH.cfo = (val, el) => cfMuda(el.dataset.v, g => ({...g, options: val.split(',').map(s => s.trim()).filter(Boolean)}), false);

/* etiqueta nova pela janela: mesmo nome (sem acento e maiúscula) reaproveita a que já existe */
const COR_ETQ = ['#6366f1', '#8b5cf6', '#ec4899', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#ef4444', '#64748b', '#a855f7', '#0ea5e9'];
SUB.etqnova = async fd => {
  const nome = String(fd.get('x') || '').trim().slice(0, 40), id = tAtual()?.id; if (!id || !nome) return;
  let g = pjTags.find(x => norm(x.name).trim() === norm(nome));
  if (!g) {
    g = {id: pjId(), name: nome, color: COR_ETQ[Math.floor(Math.random() * COR_ETQ.length)], createdAt: Date.now()};
    try { await pjC('pj_tags').doc(g.id).set(g); } catch (_) { toast('Não deu pra criar a etiqueta. Tente de novo.', 4000, 'error'); return; }
    if (!pjTags.some(x => x.id === g.id)) pjTags.push(g);
  }
  const t = tAtual(); if (t?.id !== id) return;
  const l = Array.isArray(t.tags) ? t.tags : [];
  if (l.includes(g.id)) tarefaParcial(true); else salva({tags: [...l, g.id]});
};

/* Pomodoro: 25 min de foco, 5 de pausa, 15 de pausa longa a cada 4 focos; o foco numa tarefa entra no tempo dela */
const POMO = {foco: [1500, 'Foco'], curta: [300, 'Pausa curta'], longa: [900, 'Pausa longa']};
let _pomo = null;
const pomoMS = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
function pomoT() {
  const p = _pomo, vai = !!p.iv, t = pjAllTasks.find(x => x.id === p.t);
  return `<div class="pm-top"><b class="pm-m">${POMO[p.modo][1]}</b><span class="pm-c" role="img" aria-label="${p.ciclo} de 4 focos">${[0, 1, 2, 3].map(i => `<i${i < p.ciclo ? ' class="ok"' : ''}></i>`).join('')}</span><button class="ib" data-a="pomox" aria-label="Fechar o Pomodoro" title="Fechar">${ic('x')}</button></div>`
    + `<p class="pm-t" role="timer">${pomoMS(p.seg)}</p>` + (t ? `<p class="pm-n">${esc(t.title || 'Sem título')}</p>` : '')
    + `<div class="pm-b"><button class="bt pri" data-a="pomoir">${ic(vai ? 'pause' : 'play')}${vai ? 'Pausar' : 'Iniciar'}</button><button class="ib" data-a="pomore" aria-label="Recomeçar" title="Recomeçar">${ic('arrow-counter-clockwise')}</button><button class="ib" data-a="pomopula" aria-label="Pular sessão" title="Pular sessão">${ic('skip-forward')}</button></div>`;
}
function pomoDesenha() {
  let w = $('#pomo');
  if (!_pomo) { w?.remove(); return; }
  if (!w) { w = document.createElement('div'); w.id = 'pomo'; w.className = 'pomo'; w.setAttribute('role', 'region'); w.setAttribute('aria-label', 'Pomodoro'); document.body.append(w); }
  mantemFoco(w, () => { w.innerHTML = pomoT(); });
}
/* conta pela hora de terminar, não por desconto: aba em segundo plano atrasa o relógio */
function pomoTick() { const p = _pomo; if (!p?.iv) return; p.seg = Math.max(0, Math.round((p.fim - Date.now()) / 1000)); const el = $('#pomo .pm-t'); if (el) el.textContent = pomoMS(p.seg); if (!p.seg) pomoFim(); }
function pomoVai() { const p = _pomo; p.ini = Date.now(); p.fim = p.ini + p.seg * 1000; p.iv = setInterval(pomoTick, 1000); pomoDesenha(); }
function pomoPara() {
  const p = _pomo; if (!p?.iv) return;
  clearInterval(p.iv); p.iv = 0;
  const agora = Date.now(), ms = agora - p.ini, t = p.modo === 'foco' && pjAllTasks.find(x => x.id === p.t);
  p.seg = Math.max(0, Math.round((p.fim - agora) / 1000));
  // ponytail: menos de 1 min não entra no tempo da tarefa, pra clique sem querer não encher o relatório de horas
  if (t && ms >= 60000) pjUpdateTask(t.id, {timeEntries: [...(Array.isArray(t.timeEntries) ? t.timeEntries : []), {uid: meuUid(), startedAt: p.ini, endedAt: agora, ms}]});
}
function pomoFim(pulou) {
  const p = _pomo, foco = p.modo === 'foco';
  pomoPara();
  if (foco) { p.ciclo++; p.modo = p.ciclo >= 4 ? 'longa' : 'curta'; } else { if (p.ciclo >= 4) p.ciclo = 0; p.modo = 'foco'; }
  p.seg = POMO[p.modo][0];
  if (!pulou) {
    const m = foco ? 'Foco encerrado. Hora da pausa.' : 'A pausa acabou. Hora de focar.';
    toast(m, 6000);
    // só avisa no sistema quando a permissão já foi dada; aqui não pede
    try { if (document.hidden && Notification.permission === 'granted') new Notification('Pomodoro', {body: m}); } catch (_) {}
  }
  pomoDesenha();
}
A.pomo = () => {
  const t = tAtual(); if (!t) return;
  if (!_pomo) _pomo = {modo: 'foco', seg: POMO.foco[0], ciclo: 0, t: t.id, iv: 0};
  else if (_pomo.t !== t.id) { const vai = !!_pomo.iv; pomoPara(); _pomo.t = t.id; if (vai) { pomoVai(); return; } }
  pomoDesenha(); $('#pomo [data-a="pomoir"]')?.focus();
};
A.pomoir = () => { if (!_pomo) return; if (_pomo.iv) { pomoPara(); pomoDesenha(); } else pomoVai(); };
A.pomore = () => { if (!_pomo) return; const vai = !!_pomo.iv; pomoPara(); _pomo.seg = POMO[_pomo.modo][0]; if (vai) pomoVai(); else pomoDesenha(); };
A.pomopula = () => { if (_pomo) pomoFim(true); };
A.pomox = () => { pomoPara(); _pomo = null; pomoDesenha(); };

/* excluir tarefa */
async function pjDeleteTaskModal(taskId) {
  if (!taskId) return;
  const task = pjAllTasks.find(t => t.id === taskId);
  const ok = await pjConfirmDanger({ title: 'Excluir tarefa', message: `Excluir "${task?.title||'esta tarefa'}"? Não dá pra desfazer.`, confirmLabel: 'Excluir' });
  if (!ok) return;
  try {
    await pjC('pj_tasks').doc(taskId).delete();
    pjAllTasks = pjAllTasks.filter(t => t.id !== taskId);
    if (task?.listId && pjTasks[task.listId]) pjTasks[task.listId] = pjTasks[task.listId].filter(t => t.id !== taskId);
    pjCloseTaskModal();
    pjRenderMain();
    showToast('success','','Tarefa excluída');
  } catch(e) { showToast('error','','Erro ao excluir'); }
}

/* Pastas e listas (pedido de 08/12): só o administrador cria, renomeia, muda lista de pasta e exclui. Grava igual ao app antigo.
   Mudar lista de pasta é novo (o antigo não tinha): só troca o folderId da lista; as tarefas guardam só a lista. */
const plTar = lid => pjAllTasks.filter(t => t.listId === lid).length;
const plSo = () => { if (userIsAdmin()) return true; showToast('warn', '', 'Só o administrador pode mudar pastas e listas.'); return false; };
const plTopo = (t, sub) => gh(ic('folder'), 'Tarefas') + `<h3>${esc(t)}</h3>` + (sub ? `<p class="meta">${esc(sub)}</p>` : '');
const plTrava = () => { const b = $('#gav button[type=submit]'); if (b) b.disabled = true; return b; };
A.pastas = () => {
  if (!plSo()) return;
  const lin = (l, dentro) => `<div class="gpl-l${dentro ? ' gpl-in' : ''}">${ic('list')}<span class="gpl-n">${esc(l.name || 'Lista')}</span>${l.noClient ? '<span class="gpl-t">Sem cliente</span>' : ''}<span class="gpl-q">${nn(plTar(l.id), 'tarefa', 'tarefas')}</span><button class="ib" data-a="plLista" data-v="${esc(l.id)}" aria-label="Editar ${esc(l.name || 'lista')}" title="Editar">${ic('pencil-simple')}</button><button class="ib gpl-x" data-a="plEx" data-v="l:${esc(l.id)}" aria-label="Excluir ${esc(l.name || 'lista')}" title="Excluir">${ic('trash')}</button></div>`;
  const secs = pjSpaces.map(s => {
    const ls = pjLists.filter(l => l.spaceId === s.id), fs = pjFolders.filter(f => f.spaceId === s.id), ids = new Set(fs.map(f => f.id));
    // mesma ordem do menu lateral: listas soltas, depois as pastas com as listas de dentro
    const pas = fs.map(f => `<div class="gpl-l gpl-f">${ic('folder')}<span class="gpl-n">${esc(f.name || 'Pasta')}</span><button class="ib" data-a="plLista" data-v="n:${esc(s.id)}:${esc(f.id)}" aria-label="Nova lista em ${esc(f.name || 'pasta')}" title="Nova lista nesta pasta">${ic('plus')}</button><button class="ib" data-a="plPasta" data-v="${esc(f.id)}" aria-label="Renomear ${esc(f.name || 'pasta')}" title="Renomear">${ic('pencil-simple')}</button><button class="ib gpl-x" data-a="plEx" data-v="f:${esc(f.id)}" aria-label="Excluir ${esc(f.name || 'pasta')}" title="Excluir">${ic('trash')}</button></div>` + ls.filter(l => l.folderId === f.id).map(l => lin(l, true)).join('')).join('');
    return `<section class="gpl-s" style="--e:${esc(s.color || s.cor || '#8a8f98')}"><div class="gpl-h"><i class="dot"></i><b>${esc(s.name || 'Espaço')}</b><button class="bt sec" data-a="plPasta" data-v="n:${esc(s.id)}">${ic('plus')}Pasta</button><button class="bt sec" data-a="plLista" data-v="n:${esc(s.id)}">${ic('plus')}Lista</button></div>${ls.filter(l => !ids.has(l.folderId)).map(l => lin(l)).join('')}${pas}${ls.length || fs.length ? '' : '<p class="meta">Nada aqui ainda.</p>'}</section>`;
  }).join('');
  abre(plTopo('Pastas e listas', 'Crie, renomeie, mude uma lista de pasta ou exclua. Só o administrador vê esta tela.') + `<div class="gpl">${secs || '<p class="meta">Nenhum espaço ainda.</p>'}</div>`, false);
};
A.plPasta = v => {
  if (!plSo()) return;
  const novo = String(v).startsWith('n:'), f = novo ? null : pjFolders.find(x => x.id === v), sid = novo ? v.slice(2) : f?.spaceId, s = pjSpaces.find(x => x.id === sid);
  if (!s) return;
  abre(plTopo(novo ? 'Nova pasta' : 'Renomear pasta', s.name || 'Espaço') + `<form class="fm" data-f="plPasta"><input type="hidden" name="id" value="${esc(f?.id || '')}"><input type="hidden" name="s" value="${esc(sid)}"><label>Nome da pasta<input name="n" required maxlength="80" placeholder="Ex.: Social" value="${esc(f?.name || '')}"></label><div class="bts"><button class="bt sec" type="button" data-a="pastas">Voltar</button><button class="bt pri" type="submit">${novo ? 'Criar pasta' : 'Salvar'}</button></div></form>`);
};
SUB.plPasta = async fd => {
  if (!plSo()) return;
  const id = fd.get('id'), name = limpa(fd.get('n')), spaceId = fd.get('s');
  if (!name) return showToast('warn', '', 'Escreva o nome da pasta.');
  const nid = id || pjId(), b = plTrava();
  try {
    if (id) await pjC('pj_folders').doc(id).update({name});
    else await pjC('pj_folders').doc(nid).set({name, spaceId, order: pjFolders.length, createdAt: pjNow()});
  } catch (e) { console.warn('[pj] pasta', e.code); if (b) b.disabled = false; return showToast('error', '', 'Não consegui salvar a pasta. Tente de novo.'); }
  // o ouvinte troca a lista inteira (no banco real antes, no de teste depois); aqui só adianta a tela, sem duplicar
  if (id) pjFolders = pjFolders.map(f => f.id === id ? {...f, name} : f);
  else if (!pjFolders.some(f => f.id === nid)) pjFolders = [...pjFolders, {id: nid, name, spaceId, order: pjFolders.length}];
  showToast('success', '', id ? 'Pasta renomeada' : 'Pasta criada'); A.pastas();
};
A.plLista = v => {
  if (!plSo()) return;
  const novo = String(v).startsWith('n:'), [, sN, fN] = novo ? v.split(':') : [], l = novo ? null : pjLists.find(x => x.id === v);
  const sid = novo ? sN : l?.spaceId, s = pjSpaces.find(x => x.id === sid); if (!s) return;
  const fid = novo ? (fN || '') : (l.folderId || ''), pas = pjFolders.filter(f => f.spaceId === sid);
  abre(plTopo(novo ? 'Nova lista' : 'Editar lista', s.name || 'Espaço') + `<form class="fm" data-f="plLista"><input type="hidden" name="id" value="${esc(l?.id || '')}"><input type="hidden" name="s" value="${esc(sid)}"><label>Nome da lista<input name="n" required maxlength="80" placeholder="Ex.: Posts da semana" value="${esc(l?.name || '')}"></label>${pas.length ? `<label>Pasta<select name="f">${opts([['', 'Sem pasta'], ...pas.map(f => [f.id, f.name || 'Pasta'])], fid)}</select></label>` : ''}<label class="ckx"><input type="checkbox" name="nc"${l?.noClient ? ' checked' : ''}>Não precisa de cliente</label><p class="meta">Para listas internas (ideias, referências, RH): as tarefas não pedem cliente e podem ser concluídas sem escolher restaurante.</p><div class="bts"><button class="bt sec" type="button" data-a="pastas">Voltar</button><button class="bt pri" type="submit">${novo ? 'Criar lista' : 'Salvar'}</button></div></form>`);
};
SUB.plLista = async fd => {
  if (!plSo()) return;
  const id = fd.get('id'), name = limpa(fd.get('n')), spaceId = fd.get('s'), folderId = fd.get('f') || null, noClient = fd.has('nc');
  if (!name) return showToast('warn', '', 'Escreva o nome da lista.');
  const nid = id || pjId(), b = plTrava(), st = () => PJ_DEFAULT_STATUSES.map(x => ({...x}));
  try {
    if (id) await pjC('pj_lists').doc(id).update({name, noClient, folderId});
    else await pjC('pj_lists').doc(nid).set({name, noClient, spaceId, folderId, statuses: st(), customFields: [], order: pjLists.length, createdAt: pjNow()});
  } catch (e) { console.warn('[pj] lista', e.code); if (b) b.disabled = false; return showToast('error', '', 'Não consegui salvar a lista. Tente de novo.'); }
  if (id) pjLists = pjLists.map(l => l.id === id ? {...l, name, noClient, folderId} : l);
  else if (!pjLists.some(l => l.id === nid)) pjLists = [...pjLists, {id: nid, name, noClient, spaceId, folderId, statuses: st(), customFields: [], order: pjLists.length}];
  showToast('success', '', id ? 'Lista salva' : 'Lista criada'); A.pastas();
};
A.plEx = async v => {
  if (!plSo()) return;
  const [tp, id] = String(v).split(':'), pasta = tp === 'f', it = (pasta ? pjFolders : pjLists).find(x => x.id === id); if (!it) return;
  const ls = pasta ? pjLists.filter(l => l.folderId === id) : [it], q = ls.reduce((n, l) => n + plTar(l.id), 0), nome = it.name || (pasta ? 'Pasta' : 'Lista');
  // vazia: só a confirmação; com coisa dentro: digitar o nome
  if (pasta ? !ls.length : !q) { if (await pjConfirmDanger({title: pasta ? 'Excluir pasta' : 'Excluir lista', message: `Excluir "${nome}"? Não dá pra desfazer.`, confirmLabel: 'Excluir'})) await plApaga(tp, id); return; }
  const junto = [pasta && nn(ls.length, 'lista', 'listas'), q && nn(q, 'tarefa', 'tarefas')].filter(Boolean).join(' e ');
  abre(plTopo(pasta ? 'Excluir pasta' : 'Excluir lista', nome) + `<form class="fm" data-f="plEx"><input type="hidden" name="k" value="${esc(v)}"><p class="gpl-av">${ic('warning')}<span>Isso também exclui ${junto}. Não dá pra desfazer.${pasta ? ' Para manter uma lista, mude ela de pasta antes.' : ''}</span></p><label>Digite "${esc(nome)}" para confirmar<input name="n" autocomplete="off" required></label><div class="bts"><button class="bt sec" type="button" data-a="pastas">Voltar</button><button class="bt perigo" type="submit">${ic('trash')}Excluir</button></div></form>`);
};
SUB.plEx = async fd => {
  if (!plSo()) return;
  const [tp, id] = String(fd.get('k') || '').split(':'), it = (tp === 'f' ? pjFolders : pjLists).find(x => x.id === id); if (!it) return A.pastas();
  if (norm(limpa(fd.get('n'))) !== norm(limpa(it.name || (tp === 'f' ? 'Pasta' : 'Lista')))) return showToast('warn', '', 'O nome não bate. Nada foi excluído.');
  plTrava(); await plApaga(tp, id);
};
async function plApaga(tp, id) {
  const pasta = tp === 'f', ls = pjLists.filter(l => pasta ? l.folderId === id : l.id === id);
  try {
    for (const l of ls) {
      const s = await pjC('pj_tasks').where('listId', '==', l.id).get();
      await Promise.all(s.docs.map(d => pjC('pj_tasks').doc(d.id).delete()));
      await pjC('pj_lists').doc(l.id).delete(); pjTasks[l.id] = [];
    }
    if (pasta) await pjC('pj_folders').doc(id).delete();
  } catch (e) { console.warn('[pj] excluir', e.code); showToast('error', '', 'Não consegui excluir. Tente de novo.'); return A.pastas(); }
  const fora = new Set(ls.map(l => l.id));
  pjAllTasks = pjAllTasks.filter(t => !fora.has(t.listId)); pjLists = pjLists.filter(l => !fora.has(l.id)); if (pasta) pjFolders = pjFolders.filter(f => f.id !== id);
  showToast('success', '', pasta ? 'Pasta excluída' : 'Lista excluída'); A.pastas(); refaz();
}
