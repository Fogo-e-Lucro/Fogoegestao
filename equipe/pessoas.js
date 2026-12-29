/* Equipe e Ajustes. Lê só o que o app já carregou e faz quatro gravações: a revisão automática do Max
   (app_config/revisor, os mesmos campos do app antigo, com merge), os acessos de cada pessoa
   (app_members e config/permissions, num lote só, só administrador),
   as chaves das integrações (app_config/secrets, com merge, só administrador) e o cliente de cada loja
   do Cardápio Web (pelo servidor, igual ao app antigo).
   Fora de propósito: e-mail, WhatsApp e senha temporária de ninguém, Convidar, Remover pessoa, Trocar foto,
   o WhatsApp das integrações (fica no app antigo), Avisos (o app não tem preferência de aviso que o servidor leia) e Nova lista. */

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
  {n: 'Métricas', i: 'chart-bar', c: '#15803d', k: ['metricas']},
  {n: 'Links', i: 'link', c: '#0e7490', k: ['links']}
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
A.ajustes = () => { fechaPops(); ajRevLig = undefined; ajCw = ajIa = ajWa = undefined; ajK = ajKD = ''; go('#ajustes'); };
A.ajEsp = v => eqAbrir('todas', v);

/* conexões: só conta quantos clientes têm o campo preenchido no cadastro. Não lê chave, token nem conta ligada */
const ajCad = [['instagram-logo', '#be185d', 'Instagram', 'ig'], ['google-logo', '#dc2d08', 'Google Maps', 'gmbLink'], ['storefront', '#b91c1c', 'iFood', 'ifoodUrl']];

/* chaves das integrações: os mesmos campos de app_config/secrets do app antigo, com merge, só administrador.
   A tela só diz se cada chave está guardada; o valor nunca volta pro campo nem aparece aqui */
let ajK = '', ajKD = '', ajKSalva = false;
const ajKeys = [
  ['claude', 'chat-circle-text', '#374151', 'Claude', 'Respostas e posts do Google escritos pela IA'],
  ['meta_token', 'instagram-logo', '#be185d', 'Meta', 'Métricas do Instagram e do Facebook'],
  ['google_places', 'map-pin', '#dc2d08', 'Google Places', 'Busca dos perfis no Google Maps'],
  ['dataforseo', 'target', '#0E7490', 'DataForSEO', 'Posição no Google Maps por bairro'],
  ['imagebb', 'image', '#A0660A', 'ImgBB', 'Imagens que sobem pelo app antigo'],
  ['fcm_vapid', 'bell', '#2F62EE', 'Aviso no celular', 'Notificação no celular pelo app antigo']];
A.ajKey = k => { ajK = ajK === k ? '' : k; ajKD = ''; redesenha(); if (ajK) sec('ajustes')?.querySelector('[data-in="ajKey"]')?.focus(); };
IN.ajKey = v => { ajKD = v; };
SUB.ajKey = async fd => {
  const k = ajK, v = String(fd.get('v') || '').trim(), n = ajKeys.find(x => x[0] === k)?.[3];
  if (!n || !userIsAdmin() || ajKSalva) return;
  if (!v) return toast('Cole a chave antes de salvar.');
  ajKSalva = true;
  try { await pjC('app_config').doc('secrets').set({[k]: v}, {merge: true}); }
  catch (e) { ajKSalva = false; toast('Não consegui salvar. Tente de novo.', 5000, 'error'); return; }
  window._appConfig = {...(window._appConfig || {}), [k]: v}; _appConfigToLS(window._appConfig);
  ajK = ajKD = ''; ajKSalva = false; toast(`Chave do ${n} guardada.`); pjScheduleRender();
  if (k === 'meta_token') mtGuardaToken(v); // as métricas leem primeiro o token do navegador, igual ao app antigo
};
const ajChaves = () => !userIsAdmin() ? '' : `<div class="card"><div class="ch"><h3>Chaves</h3><small>o valor nunca aparece aqui</small></div>${ajKeys.map(([k, i, c, n, u]) => { const ab = ajK === k, tem = !!getApiKey(k);
  return `<button class="ajl acb" data-a="ajKey" data-v="${k}" aria-expanded="${ab}"><span class="ajc" style="--c:${c}">${ic(i)}</span><div><b>${n}</b><small>${u}</small></div><span class="pill${tem ? '' : ' ruim'}">${tem ? 'Guardada' : 'Falta colocar'}</span>${ic(ab ? 'caret-down' : 'caret-right')}</button>`
    + (ab ? `<form class="ajk" data-f="ajKey"><input type="password" name="v" data-in="ajKey" value="${esc(ajKD)}" placeholder="Cole a chave nova" autocomplete="new-password" spellcheck="false" aria-label="Chave nova do ${n}"><button class="bt sec" type="button" data-a="ajKey" data-v="${k}">Cancelar</button><button class="bt pri" type="submit">Salvar</button></form>` : ''); }).join('')}</div>`;

/* Cardápio Web: as mesmas três chamadas do app antigo (lojas, autorizar e sincronizar), pelo _cwFetch do Google.
   ajCw: undefined = não leu, null = lendo, false = não consegui ler. ajCwFaz: '' ou o que está rodando.
   Depois de autorizar, o servidor devolve pra cá, no Ajustes (fgcron ede4b31, no ar desde 07/12 20h34), igual ao Google */
let ajCw, ajCwFaz = '';
function ajCwLe() {
  if (ajCw !== undefined) return;
  ajCw = null;
  _cwFetch('cw-lojas').then(d => { ajCw = d; }, () => { ajCw = false; }).then(pjScheduleRender);
}
A.ajCwLiga = async () => {
  if (!userIsAdmin() || ajCwFaz) return;
  ajCwFaz = 'liga'; pjScheduleRender();
  try { const {authorizeUrl: u} = await _cwFetch('cw-oauth-start', {method: 'POST', body: '{}'});
    if (!String(u).startsWith('https://')) throw new Error('Não consegui abrir a autorização do Cardápio Web.'); location.href = u; }
  catch (e) { ajCwFaz = ''; pjScheduleRender(); toast(e.message, 5000, 'error'); }
};
A.ajCwSync = async () => {
  if (!userIsAdmin() || ajCwFaz) return;
  ajCwFaz = 'sync'; pjScheduleRender();
  try { const r = await _cwFetch('cw-sync', {method: 'POST'});
    const p = [nn(r.lojas?.length || 0, 'loja', 'lojas'), nn(r.diasGravados || 0, 'dia', 'dias')];
    if (r.naoVinculadas?.length) p.push(r.naoVinculadas.length + ' sem cliente');
    if (r.alertas?.length) p.push(nn(r.alertas.length, 'alerta', 'alertas'));
    toast('Sincronizado: ' + p.join(', ') + '.'); ajCw = undefined; }
  catch (e) { toast(e.message, 5000, 'error'); }
  finally { ajCwFaz = ''; pjScheduleRender(); }
};
CH.ajCwCli = async (cli, el) => {
  const l = ajCw?.lojas?.find(x => String(x.id) === el.dataset.v); if (!l || !userIsAdmin()) return;
  const ant = l.clienteId || '';
  el.disabled = true;
  try { await _cwFetch('cw-lojas', {method: 'POST', body: JSON.stringify({lojaId: el.dataset.v, clienteId: cli || null})});
    l.clienteId = cli || null; l.vinculoAuto = false; toast('Vínculo salvo. Sincronize pra atualizar o painel.'); }
  catch (e) { el.value = ant; toast(e.message, 5000, 'error'); }
  finally { el.disabled = false; pjScheduleRender(); }
};
const ajCwCard = () => {
  if (!userIsAdmin()) return '';
  ajCwLe();
  const d = ajCw, lj = d?.lojas || [], cl = clientes();
  const corpo = d == null ? '<p class="vz spn">Lendo as lojas do Cardápio Web.</p>' : d === false ? '<p class="vz">Não consegui ler o Cardápio Web.</p>'
    : lj.map(l => `<label class="ajl ajs"><span class="ajc" style="--c:#b91c1c">${ic('storefront')}</span><div><b>${esc(l.nome || 'Loja sem nome')}</b>${l.vinculoAuto && l.clienteId ? '<small>Ligada sozinha pelo nome</small>' : ''}</div><select data-ch="ajCwCli" data-v="${esc(l.id)}" aria-label="Cliente da loja ${esc(l.nome || '')}"><option value="">Sem cliente</option>${cl.map(c => `<option value="${esc(c.id)}"${c.id === l.clienteId ? ' selected' : ''}>${esc(nomeCli(c))}</option>`).join('')}</select></label>`).join('') || '<p class="vz">Nenhuma loja ainda. Conecte e sincronize.</p>';
  return `<div class="card"><div class="ch"><h3>Cardápio Web</h3>${d ? `<small>${d.conectado ? 'Conectado' : 'Não conectado'} · ${nn(lj.length, 'loja', 'lojas')}</small>` : ''}</div><p class="sb">Faturamento de cada loja por dia, ligado ao cliente. Uma autorização cobre todas as lojas e a sincronização roda sozinha todo dia às 8h.</p>${corpo}<div class="mbar"><button class="bt pri" data-a="ajCwLiga"${ajCwFaz ? ' disabled' : ''}>${ic('plug')}${ajCwFaz === 'liga' ? 'Abrindo' : d?.conectado ? 'Reconectar' : 'Conectar'}</button><button class="bt sec" data-a="ajCwSync"${ajCwFaz ? ' disabled' : ''}>${ic('arrows-clockwise')}${ajCwFaz === 'sync' ? 'Sincronizando' : 'Sincronizar agora'}</button></div></div>`;
};

/* Custos da IA, só administrador. A mesma conta do app antigo: um documento por mês em pj_ia_custos (AAAA-MM) com usd, chamadas,
   dias, por (origem) e modelos. O Revisor grava pelo servidor junto com o dólar do dia (cotacao); o resto grava pelo fgIaCusto (google_dados.js).
   Lê uma vez por abertura do Ajustes. ajIa: undefined = não leu, null = lendo, false = não conseguiu, lista = meses do mais novo pro mais velho. */
let ajIa;
function ajIaLe() {
  if (ajIa !== undefined) return;
  ajIa = null;
  pjC('pj_ia_custos').get().then(s => { ajIa = s.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => b.id.localeCompare(a.id)); }, () => { ajIa = false; }).then(pjScheduleRender);
}
const IA_ORIG = {revisor: 'Max, revisor das artes', conteudo: 'Ganchos, legendas e roteiros', metricas: 'Métricas', google: 'Google Meu Negócio', tarefa: 'Tarefa rápida com IA', pergunte: 'Pergunte à IA'};
/* nome do modelo pela chave gravada (no banco o ponto vira _): gemini-3_8-flash = Gemini 3.8 Flash, claude-haiku-4-5-<data> = Claude Haiku 4.5 */
const iaModelo = k => k.replace(/-\d{6,}$/, '').replace(/_/g, '.').replace(/(\d)-(?=\d)/g, '$1.').split('-').map(p => p && p[0].toUpperCase() + p.slice(1)).join(' ');
const ajIaCard = () => {
  if (!userIsAdmin()) return '';
  ajIaLe();
  const ms = ajIa, topo = '<div class="card ia"><div class="ch"><h3>Custos da IA</h3>';
  if (!Array.isArray(ms)) return `${topo}</div><p class="vz${ms === false ? '' : ' spn'}">${ms === false ? 'Não consegui ler os gastos da IA.' : 'Lendo os gastos da IA.'}</p></div>`;
  const d = new Date(), mm = String(d.getMonth() + 1).padStart(2, '0'), mesId = `${d.getFullYear()}-${mm}`, hoje = d.getDate(), noMes = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const mes = ms.find(m => m.id === mesId) || {id: mesId}, cot = mes.cotacao || ms.find(m => m.cotacao)?.cotacao || 0;
  const brl = v => v.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
  const usd = v => 'US$ ' + (v || 0).toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const valor = (v, c) => { if (!c) return usd(v); const r = (v || 0) * c; return r > 0 && r < 0.01 ? 'menos de R$ 0,01' : brl(r); }; // sem cotação ainda, fica em dólar
  const usos = n => nn(n || 0, 'uso', 'usos');
  const nomeMes = (id, ano) => { const [a, m] = id.split('-').map(Number), t = new Date(a, m - 1, 1).toLocaleDateString('pt-BR', ano ? {month: 'long', year: 'numeric'} : {month: 'long'}); return t[0].toUpperCase() + t.slice(1); };
  const lista = (o, nome) => { const es = Object.entries(o || {}).filter(([, x]) => x?.usd > 0).sort((a, b) => b[1].usd - a[1].usd), max = es[0]?.[1].usd || 1;
    return es.map(([k, x]) => `<div class="ajl"><div><b>${esc(nome(k))}</b><small>${usos(x.chamadas)}</small><div class="barra"><span style="width:${Math.max(2, x.usd / max * 100).toFixed(1)}%"></span></div></div><b>${valor(x.usd, cot)}</b></div>`).join(''); };
  const dias = mes.dias || {}, com = Object.keys(dias).filter(k => dias[k] > 0).map(Number), desde = com.length ? Math.min(...com) : 0, contados = desde ? hoje - desde + 1 : 0;
  const maxDia = Math.max(0, ...Object.values(dias).map(Number).filter(v => v > 0)) || 1;
  const barras = Array.from({length: noMes}, (_, i) => { const k = String(i + 1).padStart(2, '0'), v = +dias[k] || 0;
    return `<span${i + 1 === hoje ? ' class="hj"' : ''} title="${k}/${mm}: ${v ? valor(v, cot) : 'sem uso'}"><i${v ? ` style="height:${Math.max(4, v / maxDia * 100).toFixed(1)}%"` : ' class="z"'}></i></span>`; }).join('');
  // o primeiro mês sem dia nenhum daria Math.min() = Infinity; sem dia, a nota do começo some
  const antes = ms.filter(x => x.id < mesId && x.usd > 0), prim = ms[ms.length - 1], ks = Object.keys(prim?.dias || {}).map(Number), diaIni = ks.length ? Math.min(...ks) : 0;
  return `${topo}<small>${nomeMes(mesId)} até agora</small></div>
<div class="iat">${mes.usd > 0 ? (cot ? '≈ ' : '') + valor(mes.usd, cot) : cot ? 'R$ 0,00' : 'US$ 0,00'}</div>
<div class="ias">${[mes.usd > 0 && cot && usd(mes.usd), usos(mes.chamadas), cot && 'dólar a ' + brl(cot)].filter(Boolean).join(' · ')}</div>
${contados >= 3 ? `<p class="iap">No ritmo de agora, o mês fecha perto de <b>${valor(mes.usd / contados * noMes, cot)}</b>.</p>` : ''}
<div class="iad" role="img" aria-label="Gasto por dia em ${nomeMes(mesId).toLowerCase()}">${barras}</div><div class="iae"><span>01/${mm}</span><span>${noMes}/${mm}</span></div>
${mes.usd > 0 ? `<h4>Onde gastou</h4>${lista(mes.por, k => IA_ORIG[k] || k)}<h4>Por modelo de IA</h4>${lista(mes.modelos, iaModelo)}` : '<p class="vz">Nenhum uso da IA neste mês ainda.</p>'}
${antes.length ? `<h4>Meses anteriores</h4>${antes.map(x => `<div class="ajl"><div><b>${nomeMes(x.id, 1)}</b><small>${usos(x.chamadas)}</small></div><b>${valor(x.usd, x.cotacao || cot)}</b></div>`).join('')}` : ''}
<p class="ian">${diaIni ? `A conta começou em ${String(diaIni).padStart(2, '0')}/${prim.id.slice(5)}/${prim.id.slice(0, 4)}. Antes disso o Gemini era grátis e o gasto do Claude não era anotado. ` : ''}Valores estimados pela tabela de preço do Google e da Anthropic. A cobrança de verdade aparece no AI Studio (Gemini) e no Console da Anthropic (Claude).</p></div>`;
};

/* WhatsApp da Central (só administrador): estado da conexão e QR pra conectar de novo, como a aba do app antigo, sem o campo da chave.
   Usa só fgWaGetConfig (chave da instância, guardada atrás do login), nunca a chave geral; só lê o estado e pede o QR, nunca desconecta.
   ajWa: undefined = não leu, null = lendo, false = não consegui, '' = sem chave, ou o estado ('open', 'close', 'connecting') */
let ajWa, ajWaQr = '', ajWaQrEm = 0, ajWaFaz = '', ajWaT = 0;
const ajWaApi = p => { const c = fgWaGetConfig(); return c.key ? fetch(`${String(c.url).replace(/\/+$/, '')}/instance/${p}/${encodeURIComponent(c.instance)}`, {headers: {apikey: c.key}}).then(r => r.ok ? r.json() : Promise.reject(new Error('http ' + r.status))) : Promise.reject(new Error('sem chave')); };
function ajWaLe() {
  const antes = ajWa + '|' + ajWaQr;
  const fim = s => { if (s === 'open') { if (ajWa && ajWa !== 'open') toast('WhatsApp conectado.'); ajWaQr = ''; }
    if (ajWaQr && Date.now() - ajWaQrEm > 45000) ajWaQr = '';
    ajWa = s; if (ajWa + '|' + ajWaQr !== antes) pjScheduleRender(); };
  if (!fgWaGetConfig().key) return Promise.resolve(fim(''));
  if (ajWa === undefined) ajWa = null;
  return ajWaApi('connectionState').then(j => fim(j?.instance?.state || 'close'), () => fim(ajWaQr ? ajWa : false));
}
function ajWaVai() {
  clearInterval(ajWaT);
  ajWaT = setInterval(() => { if (document.body.dataset.v !== 'ajustes') { clearInterval(ajWaT); ajWa = undefined; ajWaQr = ''; return; } if (!document.hidden && !ajWaFaz) ajWaLe(); }, 5000);
  ajWaLe();
}
A.ajWaQr = async () => {
  if (!userIsAdmin() || ajWaFaz) return;
  ajWaFaz = 'qr'; pjScheduleRender();
  try { const j = await ajWaApi('connect'), b = String(j?.base64 || '');
    if (/^data:image\/png;base64,[\w+/=]+$/.test(b)) { ajWaQr = b; ajWaQrEm = Date.now(); }
    else if (j?.instance?.state === 'open') { ajWa = 'open'; toast('O WhatsApp já está conectado.'); }
    else toast('O código não veio. Tente de novo em alguns segundos.', 5000, 'error'); }
  catch (e) { toast('Não consegui gerar o código. Tente de novo.', 5000, 'error'); }
  finally { ajWaFaz = ''; pjScheduleRender(); }
};
A.ajWaAtu = async () => { if (!userIsAdmin() || ajWaFaz) return; ajWaFaz = 'atu'; pjScheduleRender(); await ajWaLe(); ajWaFaz = ''; pjScheduleRender(); };
const ajWaCard = () => {
  if (!userIsAdmin()) return '';
  if (ajWa === undefined) ajWaVai();
  const s = ajWa, ok = s === 'open', dis = ajWaFaz ? ' disabled' : '';
  const pill = ok ? '<span class="pill bom">Conectado</span>' : s === 'close' ? '<span class="pill ruim">Desconectado</span>' : s === 'connecting' ? '<span class="pill">Conectando</span>' : '';
  const corpo = s == null ? '<p class="vz spn">Lendo o estado do WhatsApp.</p>'
    : s === false ? '<p class="vz">Não consegui ver o WhatsApp agora. Tente Atualizar em alguns segundos.</p>'
    : s === '' ? '<p class="vz">A chave do WhatsApp não está guardada.</p>'
    : ok ? '<p class="vz">Tudo certo. Se a conexão cair, aparece aqui o botão pra gerar o código.</p>'
    : `<div class="waq">${ajWaQr ? `<img src="${ajWaQr}" alt="Código QR do WhatsApp">` : `<div class="wav">${ic('device-mobile')}<span>O código aparece aqui</span></div>`}<div><ol><li>Abra o WhatsApp no celular da Central</li><li>Vá em Dispositivos conectados e toque em Conectar dispositivo</li><li>Aponte a câmera pro código</li></ol>${ajWaQr ? '<small>Vale uns 40 segundos. Se expirar, gere outro.</small>' : ''}</div></div>`;
  const qr = s && !ok ? `<button class="bt tm-wa" data-a="ajWaQr"${dis}>${ic('whatsapp-logo')}${ajWaFaz === 'qr' ? 'Gerando' : 'Gerar novo QR'}</button>` : '';
  return `<div class="card"><div class="ch"><h3>WhatsApp da Central</h3>${pill}</div><p class="sb">O relatório das 6h e os alertas de "vence em 1h" saem por este número. O estado atualiza sozinho a cada 5 segundos.</p>${corpo}<div class="mbar">${qr}<button class="bt sec" data-a="ajWaAtu"${dis}>${ic('arrows-clockwise')}${ajWaFaz === 'atu' ? 'Atualizando' : 'Atualizar'}</button></div></div>`;
};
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
<div class="card"><div class="ch"><h3>Métricas</h3></div><div class="ajl"><div><b>Esconder porcentagens</b><small>Tira as porcentagens dos cartões de Métricas, de Links e do PDF. Vale só neste aparelho.</small></div><input type="checkbox" class="sw" data-ch="mtsp" aria-label="Esconder porcentagens"${MT.sp ? ' checked' : ''}></div></div>
<div class="card"><div class="ch"><h3>Espaços e listas</h3></div>${sp.map(n => `<div class="ajl"><span class="ajc" style="--c:${esc(n.cor)}">${ic('folder')}</span><div><b>${esc(n.n)}</b><small>${nn(n.l.length, 'lista', 'listas')}</small></div><button class="lk" data-a="ajEsp" data-v="${esc(n.k)}">Abrir${ic('caret-right')}</button></div>`).join('') || '<p class="vz">Nenhum espaço liberado pra você.</p>'}</div>${ajChaves()}${ajCwCard()}${ajWaCard()}${ajIaCard()}
</div>`;
};
