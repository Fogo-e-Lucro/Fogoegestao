/* F&G novo: casca do app (entrada, rota, avisos, busca, escuta do Firestore).
   Tudo no nível de cima, porque o dados.js chama estas funções pelo nome. */
const R = {};
const A = {}, CH = {}, SUB = {}, IN = {};
let pjUnsubs = [], _bdClientes = [], posts = [], _fotoPorEmail = {}, pjTags = [];
const _deletedPostIds = new Set();

/* utilitários */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
const nn = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
const opts = (l, s) => l.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(s) ? ' selected' : ''}>${esc(n)}</option>`).join('');
const ic = n => `<i class="ph-bold ph-${n}"></i>`;
const sec = v => document.querySelector(`[data-view="${v}"]`);
const gh = (lead, t) => `<div class="gh">${lead}<span>${esc(t)}</span><button class="ib" data-a="fecha" aria-label="Fechar">${ic('x')}</button></div>`;
const WD = ['seg','ter','qua','qui','sex','sáb','dom'], MES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const hojeStr = () => pjDateStr(new Date());
const dia = s => { const [a, m, d] = String(s).slice(0,10).split('-').map(Number); return new Date(a, m - 1, d); };
const difDias = s => Math.round((dia(s) - dia(hojeStr())) / 864e5);
const dataBR = s => { const d = dia(s); return d.getDate() + ' ' + MES[d.getMonth()]; };
const segunda = () => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
const semanaDia = n => { const d = segunda(); d.setDate(d.getDate() + n); return pjDateStr(d); };
const tsMs = ts => typeof ts === 'number' ? ts : ts?.toMillis ? ts.toMillis() : ts?.seconds ? ts.seconds * 1000 : 0;
const EMO = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B50}]/gu;
const limpa = s => String(s ?? '').replace(EMO, '').replace(/\s+/g, ' ').replace(/…/g, '').trim();

/* estado: só S.tv vai pro localStorage (tarefas.js) */
const S = {cat:'todos', sel:null, aba:'feed', tq:'todas', tc:'', fechados:{}, cv:'kanban', seg:'todos', q:'', resp:'', etp:'', fech:false, tl:'', ga:'aval', gf:'todas', tv:'lista', td:'', rotaArg:null, tt:'tarefa'};

/* quem vê o quê: uma tela sem R fica escondida (na Fase A só Tarefas aparece) */
const PODE = { hoje: () => true, postagens: () => userCanSeeTab('entrada') || userCanSeeTab('visualizar'), tarefas: () => userCanSeeTab('projetos'), comercial: () => userIsAdmin(), google: () => userCanSeeTab('gmb'), metricas: () => userCanSeeTab('metricas'), links: () => userCanSeeTab('links'), clientes: () => userCanSeeTab('base'), equipe: () => userCanSeeTab('acesso'), ajustes: () => userIsAdmin() };
const pode = v => !!(R[v] && (PODE[v] ? PODE[v]() : true));

/* pessoas e clientes */
const PAL = ['#6366f1','#8b5cf6','#ec4899','#f97316','#22c55e','#3b82f6'];
const membro = uid => pjMembers.find(m => m.uid === uid || m.id === uid) || null;
const nomeCli = c => c?.nome || c?.razaoSocial || 'Cliente';
const cliPorId = id => _bdClientes.find(c => c.id === id) || null;
const cliPorNome = n => { const k = norm(n); return k ? _bdClientes.find(c => norm(nomeCli(c)) === k) || null : null; };
const nomeM = uid => membro(uid)?.name || 'Alguém';
const nomeCliT = t => { const raw = pjResolveTaskClient(t), c = cliPorId(raw) || cliPorNome(raw); return c ? nomeCli(c) : t.client || (raw ? 'Cliente' : 'Da agência'); };
const pa = (uid, s = 24) => { const m = membro(uid), n = m?.name || '?';
  return m?.photoUrl ? `<img class="pa" referrerpolicy="no-referrer" src="${esc(m.photoUrl)}" alt="" title="${esc(n)}" style="--s:${s}px">`
    : `<span class="pa" style="--pc:${PAL[[...String(uid)].reduce((a, c) => a + c.charCodeAt(0), 0) % PAL.length]};--s:${s}px" title="${esc(n)}">${esc(n.charAt(0).toUpperCase())}</span>`; };
const avC = (c, s = 32) => { const f = c?.logoDataUrl || c?.logoUrl || c?.fotoUrl;
  return f ? `<img class="av" referrerpolicy="no-referrer" src="${esc(f)}" style="width:${s}px;height:${s}px" alt="">`
    : `<span class="pa" style="--pc:${esc(c?.cor || PAL[0])};--s:${s}px">${esc(nomeCli(c).charAt(0).toUpperCase())}</span>`; };

/* aviso curto e showToast (o dados.js chama showToast com e sem emoji) */
let tt;
function toast(m, ms = 2600, k = '') { const t = $('#toast'); t.textContent = m; t.dataset.k = k; t.classList.remove('sai'); t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.classList.add('sai'); tt = setTimeout(() => { t.hidden = true; t.classList.remove('sai'); }, 180); }, ms); }
function showToast(a, b, c, d) { const T = ['success','error','warn','info']; let k = '', m = a, ms = 2600;
  if (T.includes(a)) { k = a; m = c ?? b; ms = d || (a === 'error' ? 5000 : 2600); } else if (T.includes(b) || b === 'ok') { k = b === 'ok' ? 'success' : b; ms = c || 2600; }
  m = limpa(m); if (m) toast(m, ms, k); }

/* ícones: o dados.js passa nomes antigos, aqui viram Phosphor */
const ICO = {file:'file', reply:'arrow-bend-up-left', smile:'smiley', trash:'trash', msg:'chat-circle', x:'x', flag:'flag', calendar:'calendar-blank', clock:'clock', pencil:'pencil-simple', user:'user', plusc:'plus-circle', clip:'paperclip', swap:'arrows-left-right', checksq:'check-square'};
const tjIco = (n, s = 16) => `<i class="ph-bold ph-${ICO[n] || n}" style="font-size:${s}px"></i>`, pjlIco = tjIco;

/* janelas do dados.js: confirmar, ver foto, baixar, aviso do Max */
function pjConfirmDanger(o = {}) {
  const d = $('#conf'), lixo = /apag|exclu|remov/i.test((o.title || '') + ' ' + (o.confirmLabel || ''));
  d.innerHTML = `<form method="dialog">${o.img ? `<img class="cf-img" src="${esc(o.img)}" alt="">` : `<span class="cf-ic${lixo ? ' perigo' : ''}">${ic(o.icone || (lixo ? 'trash' : 'warning'))}</span>`}<h3>${esc(limpa(o.title))}</h3><p>${esc(limpa(o.message))}</p><div class="cf-bts"><button class="bt sec" value="n" autofocus>${esc(limpa(o.cancelLabel) || 'Cancelar')}</button><button class="bt ${lixo ? 'perigo' : 'pri'}" value="s">${esc(limpa(o.confirmLabel) || 'Confirmar')}</button></div></form>`;
  d.returnValue = 'n';
  return new Promise(r => { d.addEventListener('close', () => r(d.returnValue === 's'), {once: true}); d.showModal(); });
}
function pjOpenLightbox(src, nome) { const d = $('#luz'); d.innerHTML = `<img src="${esc(src)}" alt="${esc(nome || '')}"><form method="dialog"><button class="bt sec">Fechar</button></form>`; d.onclick = e => { if (e.target === d || e.target.tagName === 'IMG') d.close(); }; d.showModal(); }
function pjDownloadFile(url, nome) { const a = document.createElement('a'); a.href = url; a.download = nome || ''; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }
const _avisoMax = id => document.querySelector(`#avisos .mx-av[data-t="${CSS.escape(String(id))}"]`);
function pjRevAvisoFechar(id) { _avisoMax(id)?.remove(); }
function pjRevAviso(id, estado, titulo, nome, msg) {
  const el = document.createElement('div'); el.className = 'mx-av'; el.dataset.t = id; el.dataset.e = estado === 'espera' ? 'fila' : estado;
  el.innerHTML = `<span class="pj-avatar pj-avatar-rev"></span><div class="mx-tx"><b>${esc(limpa(titulo))}</b><span>${limpa(nome)}${msg ? ' · ' + limpa(msg) : ''}</span></div><div class="mx-bt">${estado === 'pronto' ? `<button class="u" data-a="revver" data-v="${esc(id)}">Ver comentário</button>` : ''}<button class="ib" data-a="revx" data-v="${esc(id)}" aria-label="Fechar">${ic('x')}</button></div>`;
  const velho = _avisoMax(id); velho ? velho.replaceWith(el) : $('#avisos').prepend(el);
}
function pjRevVer(id) { pjRevAvisoFechar(id); abreTarefa(id, 'atividade'); }
A.revx = id => pjRevAvisoFechar(id);
A.revver = id => pjRevVer(id);

/* funções vazias ou simples que o dados.js espera */
function pjPlayMentionSound() {}
function pjOnTaskClosed() {}
const ensureFirebaseStorage = () => Promise.resolve();
function pjFireDesktopNotif(titulo, sub, taskId) {
  if (!window.Notification || Notification.permission !== 'granted' || !document.hidden) return;
  try { const n = new Notification(limpa(titulo), {body: limpa(sub)}); n.onclick = () => { window.focus(); if (taskId) abreTarefa(taskId); n.close(); }; } catch (_) {}
}
/* avisos de tarefa no aparelho: mesmo pj_push_tokens e mesmo fg-push do app antigo.
   No fogoegestao.com.br usa o sw.js da raiz (o do app antigo), assim o aviso não chega dobrado */
let _avTk = null, _abreTask = new URLSearchParams(location.search).get('task');
if (_abreTask) history.replaceState(history.state, '', location.pathname + location.hash);
navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.type === 'fg-open-task' && e.data.taskId) abreTarefa(e.data.taskId); });
function avEstado() {
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return /iPhone|iPad|iPod/.test(navigator.userAgent) && !app ? 'install' : null;
  return Notification.permission === 'denied' ? 'denied' : Notification.permission === 'granted' && _avTk ? 'ok' : 'ask';
}
const avScript = () => firebase.messaging ? Promise.resolve() : new Promise((ok, erro) => { const s = document.createElement('script'); s.src = 'https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js'; s.onload = ok; s.onerror = erro; document.head.append(s); });
async function avVapid() {
  try { const v = localStorage.getItem('pj_fcm_vapid'); if (v) return v; } catch (_) {}
  let v = '';
  try { v = (await pjC('app_config').doc('secrets').get()).data()?.fcm_vapid || ''; } catch (_) {}
  try { if (v) localStorage.setItem('pj_fcm_vapid', v); } catch (_) {}
  return v;
}
async function avLiga() {
  const u = _auth.currentUser;
  if (!u || !('serviceWorker' in navigator) || !('Notification' in window) || Notification.permission !== 'granted') return avBotao();
  try {
    await avScript(); if (!firebase.messaging.isSupported()) return avBotao();
    await navigator.serviceWorker.register(location.hostname === 'fogoegestao.com.br' ? '/sw.js' : 'sw.js');
    const reg = await navigator.serviceWorker.ready, v = await avVapid();
    _avTk = await firebase.messaging().getToken(v ? {vapidKey: v, serviceWorkerRegistration: reg} : {serviceWorkerRegistration: reg});
    const ua = navigator.userAgent || '', device = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : 'desktop';
    if (_avTk) await pjC('pj_push_tokens').doc(u.uid).set({tokens: {[_avTk]: {device, ua, updatedAt: firebase.firestore.FieldValue.serverTimestamp()}}}, {merge: true});
  } catch (e) { console.warn('[avisos]', e?.message || e); }
  avBotao();
}
const AV_TX = {install: 'No iPhone, adicione à Tela de Início', denied: 'Bloqueados neste navegador', ask: 'Ligar neste aparelho', ok: 'Ligados neste aparelho'};
function avBotao() { const b = $('#avisoCel'), st = avEstado(); if (!b) return; b.hidden = !st; if (st) b.querySelector('.pt span').textContent = AV_TX[st]; }
A.avisoCel = async () => {
  fechaPops(); const st = avEstado();
  if (st === 'install') return toast('No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. Abra o app pelo ícone novo e ligue os avisos por lá.', 7000);
  if (st === 'denied') return toast('Os avisos estão bloqueados. Libere as notificações deste site nas configurações do navegador e tente de novo.', 7000);
  if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') { avBotao(); return toast('Os avisos não foram liberados.'); }
  toast('Ligando os avisos', 9000); await avLiga();
  toast(_avTk ? 'Avisos ligados neste aparelho.' : 'Os avisos não ligaram. Confira a internet e tente de novo.');
};
function pjToggleAttach() { pjAttachOpen = true; pjScheduleRender(); }
function pjClearAttach() { pjPendingAttachment = null; const p = $('#pjCommentAttachPreview'); if (p) p.innerHTML = ''; }
function renderMemberList() { if (document.body.dataset.v === 'equipe') pjScheduleRender(); }

/* anexo no comentário: botão (#tmArqC) ou print colado */
let _subindo = false;
async function anexaComentario(file) {
  if (!file) return;
  _subindo = true;
  try {
    const url = await pjUploadToStorage(file, 'comment_attachments/' + (pjCurrentTaskId || '_general'));
    pjPendingAttachment = {name: file.name, type: file.type, url};
    $('#pjCommentAttachPreview').innerHTML = `<span class="pj-attach-chip">${tjIco('clip', 14)}<span>${esc(file.name)}</span><button type="button" data-a="anexoX" aria-label="Tirar anexo">${tjIco('x', 12)}</button></span>`;
  } catch (e) { showToast('error', '', 'Falha no upload: ' + (e?.message || '')); }
  _subindo = false;
}
CH.arqC = (v, el) => { anexaComentario(el.files[0]); el.value = ''; };
A.anexoX = () => pjClearAttach();
A.tcom = () => { if (_subindo) return showToast('warn', '', 'Espere o arquivo terminar de subir.'); pjSendComment(); };
document.addEventListener('paste', e => {
  if (e.target.id !== 'pjCommentInput') return;
  const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/')); if (!f) return;
  e.preventDefault();
  anexaComentario(new File([f], `print-${new Date().toISOString().replace(/[:.]/g, '-')}.${f.type.split('/')[1].replace('jpeg', 'jpg') || 'png'}`, {type: f.type}));
  showToast('success', '', 'Print anexado. Clica em Enviar.');
});

/* agenda de desenho: tudo que muda no Firestore pede um redesenho só por quadro */
let _agenda = 0, _arrastando = false;
function pjScheduleRender() { if (_agenda) return; _agenda = requestAnimationFrame(() => { _agenda = 0; redesenha(); }); }
function pjRenderMain() { pjScheduleRender(); } function pjRenderSidebar() { pjScheduleRender(); } function pjScheduleSidebar() { pjScheduleRender(); }
function mantemFoco(raiz, fn) {
  const f = document.activeElement, d = f?.dataset || {}, a = (k, v) => `[data-${k}="${CSS.escape(v)}"]`, v = d.v != null ? a('v', d.v) : '';
  const alvo = !raiz || !f || f === raiz || !raiz.contains(f) ? null
    : d.ch ? a('ch', d.ch) + v : d.in ? a('in', d.in) : d.a ? a('a', d.a) + v : d.mk ? a('mk', d.mk) : f.id ? '#' + CSS.escape(f.id)
    : f.name && f.form?.dataset.f ? `form${a('f', f.form.dataset.f)} [name="${CSS.escape(f.name)}"]` : null;
  let s0, s1; try { s0 = f.selectionStart; s1 = f.selectionEnd; } catch (_) {}
  const rolagens = () => [...(raiz || document).querySelectorAll('[data-sc]')], sc = rolagens().map(x => [x.scrollTop, x.scrollLeft]);
  fn();
  rolagens().forEach((x, i) => { if (sc[i]) { x.scrollTop = sc[i][0]; x.scrollLeft = sc[i][1]; } });
  const n = alvo && raiz.querySelector(alvo);
  if (n && n !== document.activeElement) { n.focus({preventScroll: true}); try { n.setSelectionRange(s0, s1); } catch (_) {} }
}
/* lista que pode estar aberta agora: redesenhar fecharia ela. Escolheu, ela fechou, e a tela muda na hora em vez de esperar um clique fora */
let _lista = null;
for (const t of ['pointerdown', 'keydown']) document.addEventListener(t, e => { _lista = e.target.tagName === 'SELECT' ? e.target : null; }, true);
function redesenha() {
  const v = document.body.dataset.v;
  if (document.body.dataset.auth !== 'dentro' || _arrastando || !R[v]) return;
  const s = sec(v), f = document.activeElement;
  if (f && f === _lista && s?.contains(f)) f.addEventListener('blur', pjScheduleRender, {once: true}); // não fecha a lista aberta
  else { mantemFoco(s, () => R[v](S.rotaArg)); contaNum(s); }
  const g = $('#gav'); if (!g.hidden && g.dataset.t) tarefaParcial();
  pjUpdateNotifBell();
}

/* Barra de baixo do celular, igual BDN e Cheflist: faixa de vidro branco com a bolinha que afunda, corre por baixo e sobe na aba nova.
   Só liga com nav.tabs.liq; sem o motor, o CSS pinta a barra parada. */
const liq = (() => {
  const nav = $('.tabs.liq'); if (!nav) return null;
  const TOPO = 32, RAIO = 20, MAIOR = 1.2, VAO = 5, AFUNDA = 40, DUR = 760, CURVA = 26, VALE = {cy: -18, rh: 42, f: 36};
  const lerp = (a, b, t) => a + (b - a) * t, n2 = v => Math.round(v * 100) / 100;
  const CURVAS = {entra: t => t * t, sai: t => 1 - (1 - t) * (1 - t), vai: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, sobe: t => { const u = t * t * (3 - 2 * t) - 1; return 1 + 2.25 * u * u * u + 1.25 * u * u; }};
  nav.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" focusable="false"><defs><filter id="liq-s" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#18181f" flood-opacity=".2"/></filter><linearGradient id="liq-v" gradientUnits="userSpaceOnUse" x1="0" y1="32" x2="0" y2="100"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#f6f7fa" stop-opacity=".58"/><stop offset="1" stop-color="#e8ebf1" stop-opacity=".5"/></linearGradient><radialGradient id="liq-b" fx=".36" fy=".26"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fcfcfd"/><stop offset="1" stop-color="#dde1e9"/></radialGradient><clipPath id="liq-c"><path/></clipPath></defs><circle r="0" fill="url(#liq-b)" stroke="#fff" stroke-width="1.5" filter="url(#liq-s)"/><path fill="url(#liq-v)" stroke="#18181f" stroke-opacity=".14"/><path fill="none" stroke="#fff" stroke-opacity=".95" stroke-width="3" clip-path="url(#liq-c)"/></svg><div class="vidro"></div>');
  const svg = nav.firstElementChild, bola = svg.querySelector('circle'), [corte, barra, brilho] = svg.querySelectorAll('path'); // corte: só o lado de dentro do brilho da borda
  const vidro = svg.nextElementSibling, mais = nav.querySelector('.mais'), folha = $('#p-mais');
  const est = {x: 0, s: 1, v: 0, w: 0, g: 1}; // g: tamanho da bolinha (MAIOR na Tarefas)
  let fila = [], seg = null, t0 = 0, raf = 0, chave;
  function caminho(w, cx, cy, rh, f, T0 = TOPO) {
    const ini = `M-10 ${T0 + 400}L-10 ${T0}`, fim = `L${w + 10} ${T0}L${w + 10} ${T0 + 400}Z`;
    if (rh + cy <= .05) return ini + fim;
    const dx = Math.sqrt((rh + f) ** 2 - (f - cy) ** 2), hy = T0 + cy, k = rh / (rh + f), px = dx * k, py = hy + (f - cy) * k;
    return `${ini}L${n2(cx - dx)} ${T0}A${n2(f)} ${n2(f)} 0 0 1 ${n2(cx - px)} ${n2(py)}A${n2(rh)} ${n2(rh)} 0 ${py < hy ? 1 : 0} 0 ${n2(cx + px)} ${n2(py)}A${n2(f)} ${n2(f)} 0 0 1 ${n2(cx + dx)} ${T0}${fim}`;
  }
  const centro = k => { let a = k && nav.querySelector(`[data-r="${k}"]`); if (a?.classList.contains('fora')) a = mais; if (!a || a.hidden) return null; const r = a.getBoundingClientRect(); return r.left - nav.getBoundingClientRect().left + r.width / 2; };
  function desenhar() {
    const s = est.s, k = Math.min(Math.max(s, 0), 1), by = lerp(0, AFUNDA, s);
    const fundo = s < 0 ? by : lerp(0, VALE.cy, k), rh = lerp(RAIO * est.g + VAO, VALE.rh, k) + 12 * est.w, f = lerp(CURVA, VALE.f, k);
    bola.setAttribute('cx', n2(est.x)); bola.setAttribute('cy', n2(TOPO + by)); bola.setAttribute('r', est.v > 0 ? n2(RAIO * est.g * (1 - .45 * k)) : 0);
    const args = [nav.clientWidth, est.x, lerp(-rh, fundo - 8 * est.w, est.v), rh, f];
    const d = caminho(...args); [corte, barra, brilho].forEach(p => p.setAttribute('d', d)); vidro.style.clipPath = `path('${caminho(...args, 0)}')`; // o vidro fica só na caixa da barra e acompanha o recorte da bolinha
  }
  function quadro(agora) {
    raf = 0; if (t0 < 0) t0 = agora; // começa no 1º quadro: a tela nova pode demorar pra montar
    for (;;) {
      if (!seg) { seg = fila.shift(); if (!seg) break; seg.de = est[seg.p]; seg.w0 = est.w; }
      const p = seg.dur > 0 ? Math.min(1, Math.max(0, (agora - t0) / seg.dur)) : 1;
      est[seg.p] = lerp(seg.de, seg.para, CURVAS[seg.c](p));
      est.w = seg.w0 * (1 - p) + (seg.p === 'x' ? Math.sin(Math.PI * p) : 0);
      if (p < 1) break;
      t0 += seg.dur; seg = null;
    }
    desenhar();
    if (seg || fila.length) raf = requestAnimationFrame(quadro);
  }
  function irPara(nova, ja) {
    if (nova === chave && !ja) return;
    chave = nova;
    mais?.classList.toggle('on', !!nova && !!nav.querySelector(`[data-r="${nova}"].fora`));
    const x = centro(nova), g = nova === 'tarefas' ? MAIOR : 1;
    cancelAnimationFrame(raf); raf = 0; seg = null; fila = [];
    if (ja || calmo() || !svg.getBoundingClientRect().width) { Object.assign(est, x == null ? {s: 1, v: 0} : {x, s: 0, v: 1, g}); est.w = 0; desenhar(); return; }
    const vai = (p, para, dur, c) => fila.push({p, para, dur, c});
    const afundar = () => { if (est.s < 1) vai('s', 1, .22 * DUR * (1 - Math.max(0, est.s)), 'entra'); };
    if (x == null) { afundar(); if (est.v > 0) vai('v', 0, .3 * DUR * est.v, 'sai'); }
    else if (est.v < .01) { Object.assign(est, {x, s: 1, g}); vai('v', 1, .3 * DUR, 'sai'); vai('s', 0, .42 * DUR, 'sobe'); }
    else {
      if (Math.abs(x - est.x) > .5) { afundar(); if (est.v < 1) vai('v', 1, .3 * DUR * (1 - est.v), 'sai'); vai('x', x, .36 * DUR, 'vai'); }
      else if (est.v < 1) vai('v', 1, .3 * DUR * (1 - est.v), 'sai');
      vai('g', g, 0, 'vai'); // troca o tamanho com a bolinha afundada
      vai('s', 0, .42 * DUR * Math.max(.3, Math.min(1, est.s)), 'sobe');
    }
    t0 = -1; raf = requestAnimationFrame(quadro);
  }
  desenhar(); nav.dataset.pronta = '';
  new ResizeObserver(() => irPara(chave, true)).observe(nav);
  /* Tarefas fica no meio: as outras abas se dividem meio a meio dos lados dela (até 2 de cada lado; o Mais conta como uma e fica no fim).
     Quem tem data-guarda (Clientes) vai sempre pra folha do Mais. Sem Tarefas: as 4 primeiras e o resto no Mais, igual BDN e Cheflist */
  function dividir() {
    if (!mais || !folha) return;
    const abas = [...nav.querySelectorAll('a[data-r]')], vis = abas.filter(a => !a.hidden), tar = vis.find(a => a.dataset.r === 'tarefas');
    const guarda = vis.filter(a => a.hasAttribute('data-guarda')), livres = vis.filter(a => a !== tar && !a.hasAttribute('data-guarda'));
    const n = tar ? 4 : 5, cabe = guarda.length || livres.length > n ? n - 1 : n, sobra = [...livres.slice(cabe), ...guarda];
    const lado = [...livres.slice(0, cabe), ...(sobra.length ? [mais] : [])], e = Math.ceil(lado.length / 2), d = lado.length - e;
    if (tar && e) lado[e - 1].after(tar); // muda de lugar de verdade, pra ordem do teclado bater com a tela
    nav.style.gridTemplateColumns = tar && e ? [...Array(e).fill(2 / e + 'fr'), '1.3fr', ...(d ? Array(d).fill(2 / d + 'fr') : ['2fr'])].join(' ') : '';
    abas.forEach(a => a.classList.toggle('fora', sobra.includes(a)));
    mais.hidden = !sobra.length;
    folha.innerHTML = sobra.map(a => `<a class="pi${a.dataset.r === document.body.dataset.v ? ' on' : ''}" href="#${a.dataset.r}" data-r="${a.dataset.r}"><span class="ico"><i class="ph-bold ${a.querySelector('.aba-vazado').classList[1]}"></i></span><span class="pt"><b>${a.textContent.trim()}</b></span></a>`).join('');
  }
  dividir();
  return {irPara, ajustar: () => { dividir(); irPara(chave, true); }};
})();
/* rota e permissão */
const inicio = () => matchMedia('(max-width:860px)').matches ? 'tarefas' : 'hoje'; // no celular o app abre em Tarefas, a aba principal
function rota() {
  if (document.body.dataset.auth !== 'dentro') return;
  if (!$('#gav').hidden) fecha(true);
  fechaPops();
  const h = location.hash.slice(1) || inicio(), i = h.indexOf('-'), v0 = i < 0 ? h : h.slice(0, i);
  const v = pode(v0) ? v0 : Object.keys(PODE).find(pode);
  S.rotaArg = i < 0 ? null : h.slice(i + 1);
  document.body.dataset.v = v || '';
  document.querySelectorAll('[data-view]').forEach(s => { s.hidden = s.dataset.view !== v; });
  document.querySelectorAll('[data-r]').forEach(a => { const on = a.dataset.r === v; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  liq?.irPara(v || null);
  if (!v) return toast('Você ainda não tem acesso a nenhuma tela. Fale com o administrador.', 5000);
  scrollTo(0, 0); R[v](S.rotaArg); contados = new Set(); vemTela(sec(v)); contaNum(sec(v));
}

/* movimento: nada roda com "reduzir movimento" ligado */
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
addEventListener('touchstart', () => {}, {passive: true}); // :active no iPhone
/* entrada da tela: só na troca de rota. Web Animations: o redesenho troca os elementos e a animação some junto, sem repetir */
const VEM_G = '.bento,.vit,.eq,.ajg,.kpis,.ple,.two,.grid3,.gpf,.mtop,.pgb,.pl';
const vemL = (p, l) => { for (const c of p.children) c.matches(VEM_G) ? vemL(c, l) : l.push(c); return l; };
function vemTela(s) {
  if (!s || calmo()) return;
  vemL(s, []).filter(el => el.getBoundingClientRect().top < innerHeight)
    .forEach((el, i) => el.animate([{opacity: 0, transform: 'translateY(12px)'}, {opacity: 1, transform: 'none'}], {duration: 320, delay: Math.min(i, 8) * 40, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards'}));
}
/* números contando: a primeira vez que cada número aparece depois de abrir a tela (vale pro que chega depois do Google e da Meta) */
let contados = new Set();
function contaNum(s) {
  if (!s || calmo()) return;
  const v = document.body.dataset.v;
  s.querySelectorAll('.kpi b, .ch .n, [data-ck]').forEach((el, i) => {
    const k = el.dataset.ck || v + i, tx = el.textContent, m = el.childNodes.length === 1 && el.firstChild.nodeType === 3 && !/[:\/]/.test(tx) && tx.match(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?/);
    if (!m || contados.has(k)) return; contados.add(k);
    const fim = +(m[1].replace(/\./g, '') + '.' + (m[2] || '0')), d = m[2] ? m[2].length : 0, a = tx.slice(0, m.index), b = tx.slice(m.index + m[0].length);
    if (fim <= 1) return;
    const t0 = performance.now(), passo = t => { if (!el.isConnected) return; const p = Math.min(1, (t - t0) / 600), e = 1 - (1 - p) ** 3;
      el.textContent = p < 1 ? a + (fim * e).toLocaleString('pt-BR', {minimumFractionDigits: d, maximumFractionDigits: d}) + b : tx; if (p < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  });
}
/* fechar a janela: um clone sai animado por cima e a janela de verdade some na hora, porque o resto do código lê #gav.hidden logo depois */
function fantasma(g) {
  const c = g.cloneNode(true), v = document.createElement('div');
  c.removeAttribute('id'); c.querySelectorAll('video,audio,iframe').forEach(n => n.remove());
  c.inert = true; c.setAttribute('aria-hidden', 'true'); c.classList.add('sai'); v.className = 'veu sai';
  document.body.append(v, c); setTimeout(() => { c.remove(); v.remove(); }, 220);
}
function applyTabVisibility() {
  document.querySelectorAll('[data-r]').forEach(a => { a.hidden = !pode(a.dataset.r); });
  document.querySelectorAll('[data-pode]').forEach(a => { a.hidden = !pode(a.dataset.pode); });
  liq?.ajustar();
  if (document.body.dataset.auth !== 'dentro') return;
  const quer = (location.hash.slice(1) || inicio()).split('-')[0];
  if (document.body.dataset.v !== quer && pode(quer) || !pode(document.body.dataset.v)) rota();
}
const go = h => { if (!$('#gav').hidden) fecha(); if (location.hash !== h) try { history[history.state?.gav ? 'replaceState' : 'pushState'](null, '', location.href.split('#')[0] + h); } catch (e) { location.hash = h; return; } rota(); };

/* casca: pops, janela lateral, voltar do navegador */
let volta = null, voltando = false;
/* fechar pela mão (X, fundo, Esc, voltar do navegador): janela com coisa sem salvar pergunta antes */
async function fechaMao() {
  const g = $('#gav');
  if ($('#conf').open) return;
  if (!g.hidden && g.sujo?.() && !await pjConfirmDanger({title: 'Fechar sem salvar?', message: 'O que você preencheu aqui vai se perder.', cancelLabel: 'Continuar editando', confirmLabel: 'Fechar sem salvar'})) return;
  fecha();
}
A.fecha = () => fechaMao();
A.pop = v => { const p = $('#p-' + v), abrir = p.hidden; fechaPops(); p.hidden = !abrir; pjNotifPanelOpen = abrir && v === 'sino';
  if (pjNotifPanelOpen) pjRenderNotifPanel();
  if (abrir && v === 'busca') { const i = p.querySelector('input'); i.value = ''; $('#br').innerHTML = ''; i.focus(); } };
function fechaPops() { document.querySelectorAll('.pop').forEach(p => { p.hidden = true; }); pjNotifPanelOpen = false; }
function abre(html, foco = true, cls = '') { const g = $('#gav'); if (g.hidden) { volta = document.activeElement; if (!history.state?.gav) try { history.pushState({gav: 1}, ''); } catch (e) {} } g.className = 'gav' + (cls ? ' ' + cls : ''); g.innerHTML = html; g.sujo = null; g.hidden = false; $('#veu').hidden = false; delete g.dataset.t; delete g.dataset.l; if (foco) { const b = g.querySelector('[data-a="fecha"]'); if (b) b.focus({preventScroll: true}); } }
function fecha(semVoltar) { const g = $('#gav'), aberta = !g.hidden, t = g.dataset.t; if (aberta && !calmo()) fantasma(g); g.hidden = true; $('#veu').hidden = true;
  if (t) { salvaTextosT(); limpaTarefa(); }
  delete g.dataset.t; delete g.dataset.l;
  const v = volta?.dataset; if (volta?.isConnected) volta.focus(); volta = null;
  // a lista pode ter sido redesenhada com a janela aberta: o foco volta pra mesma tarefa, ou pro item que abriu a janela
  const fa = document.activeElement, de = t ? ['task', t] : v?.a && v.v ? [v.a, v.v] : null; if (aberta && de && (!fa || fa === document.body || g.contains(fa))) (sec(document.body.dataset.v) || document).querySelector(`[data-a="${de[0]}"][data-v="${CSS.escape(de[1])}"]`)?.focus({preventScroll: !t});
  if (aberta && !semVoltar) setTimeout(() => { if (history.state?.gav && $('#gav').hidden && !voltando) { voltando = true; history.back(); } }, 0); }
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!e.target.closest('.pop') && !(el && el.dataset.a === 'pop')) fechaPops();
  const ln = e.target.closest('a[href^="#"]');
  if (ln && !(el && A[el.dataset.a])) { e.preventDefault(); go(ln.getAttribute('href')); return; }
  if (!el || !A[el.dataset.a]) return;
  e.preventDefault(); A[el.dataset.a](el.dataset.v, el);
  if (el.closest('.pop') && !el.closest('.tm-pop') && el.dataset.a !== 'pop') fechaPops(); // a lista de responsáveis fica aberta pra marcar vários
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#conf').open || $('#luz').open) return; if ([...document.querySelectorAll('.pop')].some(p => !p.hidden)) { fechaPops(); return; } if (!$('#gav').hidden) { e.preventDefault(); fechaMao(); } return; } // sem o preventDefault, o mesmo Esc fecha na hora o "Fechar sem salvar?" que o fechaMao abre
  if (e.key === 'Enter' && e.target.matches?.('[data-in="busca"]')) { $('#br .pi')?.click(); return; }
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && e.target.id === 'pjCommentInput') { e.preventDefault(); A.tcom(); return; }
  const el = e.target.closest?.('[data-a][tabindex]');
  if (el && el === e.target && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); el.click(); }
});
document.addEventListener('change', e => { if (e.target === _lista) { _lista = null; if (matchMedia('(pointer: coarse)').matches) e.target.blur(); } // no celular solta o foco, pra lista não abrir de novo
  const el = e.target.closest('[data-ch]'); if (el && CH[el.dataset.ch]) CH[el.dataset.ch](el.value, el); });
document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && IN[el.dataset.in]) IN[el.dataset.in](el.value, el); });
document.addEventListener('submit', e => { const f = e.target.closest('form[data-f]'); if (!f || !SUB[f.dataset.f]) return; e.preventDefault(); SUB[f.dataset.f](new FormData(f)); });
document.addEventListener('dragstart', e => { const c = e.target.closest?.('[data-tk]'), l = !c && e.target.closest?.('[data-lead]'), id = c ? 'tk:' + c.dataset.tk : l ? 'ld:' + l.dataset.lead : ''; if (id) { _arrastando = true; e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; } });
document.addEventListener('dragover', e => { const k = e.target.closest?.('[data-drop]');
  if (k) { e.preventDefault(); document.querySelectorAll('.kc.over').forEach(x => { if (x !== k) x.classList.remove('over'); }); k.classList.add('over'); } else if (e.target.closest?.('.tm-esq')) e.preventDefault(); });
document.addEventListener('drop', e => {
  const k = e.target.closest?.('[data-drop]');
  if (k) { e.preventDefault(); k.classList.remove('over'); const v = e.dataTransfer.getData('text/plain'); if (v.startsWith('tk:')) soltaTarefa(v.slice(3), k.dataset.drop); else if (v.startsWith('ld:')) cmSolta(v.slice(3), k.dataset.drop); return; }
  if (e.target.closest?.('.tm-esq') && e.dataTransfer.files.length) { e.preventDefault(); $('#gav').dataset.t === '__nova' ? ntPoe(e.dataTransfer.files) : [...e.dataTransfer.files].forEach(pjAddTaskAttachment); }
});
document.addEventListener('dragend', () => { document.querySelectorAll('.kc.over').forEach(x => x.classList.remove('over')); _arrastando = false; pjScheduleRender(); });
addEventListener('hashchange', rota);
addEventListener('popstate', e => {
  const aberta = !$('#gav').hidden;
  if (voltando) { voltando = false; if (aberta) try { history.pushState({gav: 1}, ''); } catch (e) {} return; }
  if (e.state?.gav) { if (!aberta) { voltando = true; history.back(); } }
  else if (aberta) { if ($('#gav').sujo?.()) { try { history.pushState({gav: 1}, ''); } catch (e) {} fechaMao(); } else fecha(true); }
});

/* sino: notificações não lidas, minhas tarefas de hoje ou atrasadas, revisões do Max prontas */
function avisosSino() {
  const me = _auth.currentUser?.uid, hoje = hojeStr(), r = [];
  const item = (a, v, lead, t, s) => `<button class="pi" data-a="${a}" data-v="${esc(v)}">${lead}<span class="pt"><b>${esc(limpa(t))}</b><span>${esc(limpa(s))}</span></span></button>`;
  pjNotifications.filter(n => !n.read).forEach(n => r.push(item('notif', n.id, `<span class="ico">${ic('bell')}</span>`, n.title || 'Aviso', n.subtitle || '')));
  pjAllTasks.filter(t => (t.assignees || []).includes(me) && t.dueDate && String(t.dueDate).slice(0, 10) <= hoje && !pjIsDone(t) && !pjIsArchived(t))
    .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
    .forEach(t => r.push(item('task', t.id, `<span class="ico">${ic('clock')}</span>`, t.title, (difDias(t.dueDate) < 0 ? 'Atrasada, ' : 'Vence hoje, ') + nomeCliT(t))));
  pjRevDocs.forEach((d, id) => { const p = d.pedido, t = pjAllTasks.find(x => x.id === id);
    if (p?.estado === 'pronto' && p.uid === me && p.total > 0 && t && !pjIsDone(t) && Date.now() - pjRevMs(p.criadoEm) < 2 * 864e5)
      r.push(item('task', id, '<img class="av" src="max.webp" style="width:36px;height:36px" alt="">', 'Max revisou ' + t.title, nn(p.total, 'ajuste', 'ajustes'))); });
  return r;
}
function pjRenderNotifPanel() {
  const l = avisosSino();
  $('#p-sino').innerHTML = '<h4>Avisos de hoje</h4>' + (l.join('') || '<p class="vz pvz">Nenhum aviso agora.</p>') + (pjNotifications.some(n => !n.read) ? '<button class="u" data-a="notifTodas">Marcar tudo como lido</button>' : '');
}
function pjUpdateNotifBell() { const b = $('[data-v="sino"] .bd'); if (b) b.hidden = !avisosSino().length; if (pjNotifPanelOpen) pjRenderNotifPanel(); }
function pjRingNotifBell() { pjUpdateNotifBell(); }
const _salvaNotifs = () => { localStorage.setItem('pj_notif', JSON.stringify(pjNotifications)); pjUpdateNotifBell(); };
const _leu = n => { n.read = true; if (n.id) pjC('pj_notifications').doc(n.id).update({read: true}).catch(() => {}); };
A.notif = id => { const n = pjNotifications.find(x => x.id === id); if (!n) return; _leu(n); _salvaNotifs();
  if (n.taskId) abreTarefa(n.taskId); else if (/^gmb_(review|post)$/.test(n.type)) go('#google'); };
A.notifTodas = () => { pjNotifications.forEach(n => { if (!n.read) _leu(n); }); _salvaNotifs(); };

/* busca: cliente, tarefa (posts entram na Fase B) */
IN.busca = q => {
  const box = $('#br'), n = norm(q.trim()), r = [];
  if (n.length < 2) { box.innerHTML = ''; return; }
  const item = (a, v, lead, t, s) => `<button class="pi" data-a="${a}" data-v="${esc(v)}">${lead}<span class="pt"><b>${esc(t)}</b><span>${esc(s)}</span></span></button>`;
  if (A.cli) _bdClientes.forEach(c => { if (norm(nomeCli(c)).includes(n)) r.push(item('cli', c.id, avC(c, 32), nomeCli(c), 'Cliente')); });
  pjAllTasks.forEach(t => { if (!pjIsArchived(t) && norm(t.title).includes(n)) r.push(item('task', t.id, `<span class="ico">${ic('list-checks')}</span>`, t.title || 'Sem título', 'Tarefa, ' + nomeCliT(t))); });
  box.innerHTML = r.slice(0, 8).join('') || '<p class="vz pvz">Nada com esse nome.</p>';
};

/* notificações (pj_notifications): copiadas do app antigo */
let pjNotifUnsub = null; const _pjNotifSeen = new Set();
function ouveNotifs(uid) {
  if (!uid) return;
  if (pjNotifUnsub) { try { pjNotifUnsub(); } catch(_){} pjNotifUnsub = null; }
  pjNotifications.forEach(n => _pjNotifSeen.add(n.id));
  try {
    pjNotifUnsub = pjC('pj_notifications').where('forUid','==',uid)
      .onSnapshot(snap => {
        let newOnes = 0;
        snap.docChanges().forEach(ch => {
          if (ch.type !== 'added') return;
          const d = { id: ch.doc.id, ...ch.doc.data() };
          if (_pjNotifSeen.has(d.id)) return;
          _pjNotifSeen.add(d.id);
          const ts = d.ts?.toMillis ? d.ts.toMillis() : (d.ts?.toDate ? d.ts.toDate().getTime() : Date.now());
          const isFresh = (Date.now() - ts) < 60_000;
          if (!pjNotifications.find(x => x.id === d.id)) {
            pjNotifications.unshift({ ...d, ts });
            if (pjNotifications.length > 50) pjNotifications = pjNotifications.slice(0,50);
          }
          if (isFresh) newOnes++;
        });
        localStorage.setItem('pj_notif', JSON.stringify(pjNotifications));
        pjUpdateNotifBell();
        if (pjNotifPanelOpen) pjRenderNotifPanel();
        if (newOnes > 0) {
          try { pjPlayMentionSound(); } catch(_) {}
          try { pjRingNotifBell(); } catch(_) {}
          const latest = pjNotifications[0];
          if (latest && typeof pjFireDesktopNotif === 'function') pjFireDesktopNotif(latest.title || 'Nova notificação', latest.subtitle || '', latest.taskId);
          if (typeof showToast === 'function') showToast('info', '', latest?.title || 'Nova notificação');
        }
      }, (err) => { console.warn('[pj] erro listener notifs:', err); });
  } catch(e) { console.warn('[pj] não foi possível iniciar listener notifs:', e); }
}

/* escuta do Firestore */
const aplicaFotos = l => l.map(m => ({...m, photoUrl: _fotoPorEmail[String(m.email || '').toLowerCase()] || m.photoUrl || (m.uid && m.uid === _auth.currentUser?.uid ? _auth.currentUser.photoURL : '') || ''}));
const docs = s => s.docs.map(d => ({id: d.id, ...d.data()}));
let _pjLento = false, _pjEspErro = '', _pjLentoT = 0;
function ouveTudo() {
  _pjLento = false; _pjEspErro = ''; clearTimeout(_pjLentoT); _pjLentoT = setTimeout(() => { _pjLento = true; pjScheduleRender(); }, 12000);
  const on = (q, f, nome, erro) => pjUnsubs.push(q.onSnapshot(f, e => { console.warn('[pj]', nome, e.code); erro?.(e); }));
  const ordem = (a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.name || '').localeCompare(String(b.name || ''));
  on(pjC('pj_members'), s => { pjMembers = aplicaFotos(docs(s)); pjScheduleRender(); renderMemberList(); if (_auth.currentUser) preencheEu(_auth.currentUser); }, 'pj_members');
  on(pjC('pj_spaces').orderBy('order'), s => { pjSpaces = docs(s); pjScheduleRender(); }, 'pj_spaces', e => { _pjEspErro = e.code || 'erro'; pjScheduleRender(); });
  on(pjC('pj_folders'), s => { pjFolders = docs(s).sort(ordem); pjScheduleRender(); }, 'pj_folders');
  on(pjC('pj_lists'), s => { pjLists = s.docs.map(d => ({folderId: null, ...d.data(), id: d.id})).sort(ordem); pjScheduleRender(); }, 'pj_lists');
  on(pjC('pj_tags'), s => { pjTags = docs(s).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))); pjScheduleRender(); }, 'pj_tags');
  const desde = Date.now() - 60000;
  const ms = ts => typeof ts === 'number' ? ts : (ts && ts.toMillis ? ts.toMillis() : (ts && ts.seconds ? ts.seconds * 1000 : 0));
  const recente = (t, tipo) => tipo === 'added' ? ms(t.createdAt) > desde : (!ms(t.updatedAt) || ms(t.updatedAt) > desde);
  let primeiroRetrato = true;
  pjUnsubs.push(pjC('pj_tasks').onSnapshot(snap => {
    const myUid = _auth.currentUser?.uid;
    const isFirstLoad = primeiroRetrato || pjAllTasks.length === 0; primeiroRetrato = false;
    const byId = new Map(pjAllTasks.map(t => [t.id, t]));
    snap.docChanges().forEach(ch => {
      const id = ch.doc.id;
      if (ch.type === 'removed') { byId.delete(id); return; }
      const newT = { id, ...ch.doc.data() }, prevT = byId.get(id);
      if (!isFirstLoad && myUid && (ch.type==='added'||ch.type==='modified') && recente(newT, ch.type)) {
        const wasAssigned = prevT && (prevT.assignees||[]).includes(myUid);
        const isAssigned = (newT.assignees||[]).includes(myUid);
        const createdByMe = newT.createdBy === myUid && ch.type === 'added';
        if (!wasAssigned && isAssigned && !createdByMe) showToast(`Você foi marcado em "${newT.title}"`, 'info');
        const byOther = newT.updatedBy && newT.updatedBy !== myUid;
        if (byOther) { const updater = pjMembers.find(m => m.uid === newT.updatedBy || m.uid === newT.createdBy); const name = updater?.name || 'Alguém';
          if (ch.type==='added' && !createdByMe) showToast('info','',`${name} criou "${newT.title||'uma tarefa'}"`);
          else if (ch.type==='modified') showToast('info','',`${name} atualizou "${newT.title||'uma tarefa'}"`); }
      }
      byId.set(id, newT);
    });
    pjAllTasks = Array.from(byId.values());
    pjTasks = {}; pjAllTasks.forEach(t => { (pjTasks[t.listId] ||= []).push(t); });
    pjScheduleRender();
    if (_abreTask) { const id = _abreTask; _abreTask = null; abreTarefa(id); }
  }, e => console.warn('[pj] pj_tasks', e.code)));
  pjUnsubs.push(pjRevOuvir());
  on(pjC('clientes_base'), s => { _bdClientes = docs(s).sort((a, b) => (a.nome || '').localeCompare(b.nome || '')); pjScheduleRender(); }, 'clientes_base',
    e => { if (e.code === 'permission-denied') showToast('error', '', 'Sessão expirada. Faça login de novo pra ver os clientes.'); });
  on(pjC('posts'), s => { posts = docs(s).filter(p => !_deletedPostIds.has(p.id)); pjScheduleRender(); pgAbrePend(); pgIgVigia(); }, 'posts');
}
/* Tentar de novo, na tela das listas. Listas chegaram e os espaços não: é a cópia do aparelho travada (como no app antigo em 20/11),
   então apaga só a cópia (o login fica) e recarrega. Senão só recarrega. */
A.tentaDeNovo = async () => {
  if (pjLists.length) {
    // Só apaga se nada ficou por enviar (o que foi feito sem internet se perderia); se ficou, só recarrega.
    const enviado = await Promise.race([_db.waitForPendingWrites().then(() => true), new Promise(r => setTimeout(r, 3000, false))]).catch(() => false);
    if (enviado) { try { await _db.terminate(); await _db.clearPersistence(); } catch (e) { console.warn('[pj] limpar cópia', e.code); } }
  }
  location.reload();
};
function paraTudo() {
  pjUnsubs.forEach(f => { try { f(); } catch (_) {} }); pjUnsubs = [];
  if (pjNotifUnsub) { try { pjNotifUnsub(); } catch (_) {} pjNotifUnsub = null; }
  clearInterval(_pres); _pres = null;
  pjSpaces = []; pjFolders = []; pjLists = []; pjMembers = []; pjAllTasks = []; pjTasks = {}; _bdClientes = []; posts = []; pjTags = [];
  if (typeof cmSair === 'function') cmSair();
}

/* membros do app (app_members): foto e permissão. Nunca mostrar senha provisória nem WhatsApp */
async function carregaMembros() {
  try { _acessoMembers = docs(await _db.collection('app_members').get()); } catch (e) { _acessoMembers = []; }
  if (!_acessoMembers.some(m => String(m.email).toLowerCase() === _ADMIN.toLowerCase())) _acessoMembers.push({email: _ADMIN, name: 'Administrador', role: 'admin'});
  _fotoPorEmail = {}; _acessoMembers.forEach(m => { if (m.email && m.photoUrl) _fotoPorEmail[String(m.email).toLowerCase()] = m.photoUrl; });
}
/* saudação do topo: segunda de manhã, sexta à noite e fim de semana têm a sua; vale também pro título do Hoje */
const saudacao = (d = new Date()) => { const h = d.getHours(), w = d.getDay(); return w === 1 && h >= 5 && h < 12 ? 'Bom início de semana' : (w === 5 && h >= 17) || w === 6 || w === 0 ? 'Bom final de semana' : h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };
let _ola = '';
const ola = () => { const e = $('#ola'); if (e) e.innerHTML = esc(saudacao()) + (_ola ? `, <b>${esc(_ola)}</b>` : ''); };
setInterval(ola, 60000);
function preencheEu(u) {
  const f = window._fgMyPhoto || u.photoURL, n = membro(u.uid)?.name || u.displayName || 'Você';
  $('#euBt').innerHTML = $('#euAv').innerHTML = f ? `<img src="${esc(f)}" alt="" referrerpolicy="no-referrer">` : esc(n.charAt(0).toUpperCase());
  $('#euNome').textContent = n;
  _ola = n === 'Você' ? '' : n.split(' ')[0]; ola(); avBotao();
}

/* presença: a cada 60 s, ao voltar pra aba, e offline ao sair */
let _pres = null;
async function presenca(on = true) {
  const u = _auth.currentUser; if (!u || (on && document.hidden)) return;
  const r = _db.collection('app_presence').doc(u.uid);
  try { await (on ? r.set({uid: u.uid, name: u.displayName || (u.email || '').split('@')[0], email: u.email, photoUrl: window._fgMyPhoto || u.photoURL || '', lastSeen: firebase.firestore.FieldValue.serverTimestamp(), online: true}, {merge: true}) : r.update({online: false})); } catch (_) {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) presenca(); });

/* entrada */
const msgEntrada = (m, ok) => { const e = $('.ent-er'); e.textContent = m || ''; e.hidden = !m; e.classList.toggle('ok', !!ok); if (m && !ok && !calmo()) e.parentNode.animate([{transform: 'none'}, {transform: 'translateX(-8px)'}, {transform: 'translateX(7px)'}, {transform: 'translateX(-4px)'}, {transform: 'none'}], {duration: 380, easing: 'ease-out'}); };
function erroEntrada(e) {
  const c = String(e?.code || '');
  if (/popup-closed-by-user|cancelled-popup-request/.test(c)) return;
  msgEntrada(/popup-blocked/.test(c) ? 'O navegador bloqueou a janela do Google. Libere as janelas deste site e tente de novo.'
    : /network-request-failed/.test(c) ? 'Sem conexão. Confira a internet e tente de novo.'
    : /wrong-password|user-not-found|invalid-credential|invalid-email|invalid-login/.test(c) ? 'E-mail ou senha não conferem.'
    : /too-many-requests/.test(c) ? 'Muitas tentativas. Espere alguns minutos e tente de novo.' : 'Erro ao entrar. Tente novamente.');
}
A.entrarG = () => { localStorage.fg_last_login = Date.now(); msgEntrada(); const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({prompt: 'select_account'}); _auth.signInWithPopup(p).catch(erroEntrada); };
SUB.entrar = f => { localStorage.fg_last_login = Date.now(); msgEntrada(); _auth.signInWithEmailAndPassword(String(f.get('email')).trim(), f.get('senha')).catch(erroEntrada); };
A.esqueci = () => { const m = $('[data-f="entrar"] [name="email"]').value.trim(); if (!m) return msgEntrada('Escreva seu e-mail primeiro.');
  _auth.sendPasswordResetEmail(m).then(() => msgEntrada('Mandamos um link pra trocar a senha no seu e-mail.', true)).catch(erroEntrada); };
A.sair = async () => { fechaPops(); if (!$('#gav').hidden) fecha(true); await presenca(false); paraTudo(); _permissionsUnsub?.(); _permissionsUnsub = null; _currentUser = null; _auth.signOut(); };
const temaBt = () => { const b = document.querySelector('[data-a="tema"]'), e = document.documentElement.dataset.tema === 'escuro'; if (b) { b.querySelector('i').className = 'ph-bold ph-' + (e ? 'sun' : 'moon'); b.querySelector('b').textContent = e ? 'Modo claro' : 'Modo noturno'; } };
A.tema = () => { const e = document.documentElement.dataset.tema !== 'escuro'; if (e) document.documentElement.dataset.tema = 'escuro'; else delete document.documentElement.dataset.tema; try { localStorage.fg_tema = e ? 'escuro' : 'claro'; } catch (_) {} temaBt(); };
temaBt();
async function saidaForcada() {
  try {
    const f = Number((await _db.doc('config/auth').get()).data()?.forceLogout) || 0;
    if (f <= Number(localStorage.fg_last_login || 0)) return false;
    localStorage.fg_last_login = Date.now(); await _auth.signOut(); return true;
  } catch (e) { return false; }
}
let _tk = 0;
addEventListener('DOMContentLoaded', () => _auth.onAuthStateChanged(async user => {
  const tk = ++_tk, estado = s => { document.body.dataset.auth = s; };
  if (!user) { paraTudo(); estado('fora'); return; }
  estado('carregando');
  if (await saidaForcada() || tk !== _tk) return;
  if (!(await checkAccess(user.email))) { msgEntrada(`${user.email} não tem acesso. Fale com o administrador.`); await _auth.signOut(); return; }
  if (tk !== _tk) return;
  localStorage.fg_last_login = Date.now();
  paraTudo();
  pjUnsubs.push(_db.doc('config/auth').onSnapshot(s => { const f = Number(s.data()?.forceLogout) || 0;
    if (f > Number(localStorage.fg_last_login || 0)) { localStorage.fg_last_login = Date.now(); toast('Sessão renovada pelo administrador. Fazendo login de novo'); setTimeout(() => _auth.signOut(), 1200); } }, () => {}));
  _currentUser = user;
  try { _permissions = JSON.parse(localStorage.getItem('pj_permissions') || '{}') || {}; } catch (_) {}
  syncGoogleProfileToFirestore(user).catch(() => {});
  _setupPermissionsListener();
  appConfigLoad().catch(() => {});
  await carregaMembros();
  if (tk !== _tk) return;
  preencheEu(user);
  estado('dentro');
  ouveTudo(); presenca(); _pres = setInterval(presenca, 60000); ouveNotifs(user.uid); avLiga();
  applyTabVisibility(); if (!document.body.dataset.v) rota();
}));
