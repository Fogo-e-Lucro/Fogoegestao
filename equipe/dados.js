/* dados.js: funções copiadas sem alteração do F&G atual (index.html, fg-v3.71.50, 79899f4).
   Gravam no Firestore exatamente como o app antigo. Não editar à mão. */
const _ADMIN = 'assessoria@fogoelucro.com.br';

let _currentUser = null;

const ALL_TABS = ['base','entrada','visualizar','acesso','social','lives','gmb','metricas','projetos','pop','contratos'];

let _permissions = {};

let _permissionsUnsub = null;

function _setupPermissionsListener() {
  if (typeof _db === 'undefined' || !_db) return;
  if (_permissionsUnsub) { try { _permissionsUnsub(); } catch(_) {} }
  _permissionsUnsub = _db.collection('config').doc('permissions').onSnapshot(snap => {
    if (!snap.exists) return;
    const data = snap.data() || {};
    if (data.map && typeof data.map === 'object') {
      _permissions = data.map;
      try { localStorage.setItem('pj_permissions', JSON.stringify(_permissions)); } catch(e){}
      try { applyTabVisibility(); } catch(_) {}
      try { if (typeof renderMemberList === 'function') renderMemberList(); } catch(_) {}
      // espaços e tarefas visíveis saem daqui: redesenha sem a pessoa ter que fechar o app
      try { if (typeof pjScheduleSidebar === 'function') { pjScheduleSidebar(); pjScheduleRender(); } } catch(_) {}
    }
  }, ()=>{});
}

function getCurrentEmail() { return _auth?.currentUser?.email || _currentUser?.email || ''; }

function userIsAdmin() {
  const email = getCurrentEmail();
  if (email === _ADMIN) return true;
  // Check if user has admin role in app_members
  if (typeof _acessoMembers !== 'undefined' && Array.isArray(_acessoMembers)) {
    const m = _acessoMembers.find(x => x.email === email);
    if (m && m.role === 'admin') return true;
  }
  return false;
}

function getUserPerms(email) {
  if (!email) return { tabs: [], spaces: [] };
  if (email === _ADMIN) return { tabs: ALL_TABS.slice(), spaces: '*' }; // admin tudo
  // Admin role from app_members also gets full access
  if (typeof _acessoMembers !== 'undefined' && Array.isArray(_acessoMembers)) {
    const m = _acessoMembers.find(x => x.email === email);
    if (m && m.role === 'admin') return { tabs: ALL_TABS.slice(), spaces: '*' };
  }
  const p = _permissions[email] || {};
  return { tabs: p.tabs || [], spaces: p.spaces || [] };
}

function userCanSeeTab(tab) {
  if (userIsAdmin()) return true;
  return getUserPerms(getCurrentEmail()).tabs.includes(tab);
}

function userCanSeeSpace(spaceId) {
  if (userIsAdmin()) return true;
  const sp = getUserPerms(getCurrentEmail()).spaces;
  if (sp === '*') return true;
  return Array.isArray(sp) && sp.includes(spaceId);
}

const APP_CFG_LS = 'app_config_cache';

function _appConfigFromLS() {
  try { return JSON.parse(localStorage.getItem(APP_CFG_LS) || '{}') || {}; } catch(e) { return {}; }
}

function _appConfigToLS(cfg) {
  try { localStorage.setItem(APP_CFG_LS, JSON.stringify(cfg||{})); } catch(e) {}
}

async function appConfigLoad() {
  // Inicia com cache local (rápido, offline-safe)
  window._appConfig = _appConfigFromLS();
  delete window._appConfig.gemini; delete window._appConfig.gemini_auto;
  // Migração de chaves antigas do localStorage para o cache
  const legacy = {
    claude:  localStorage.getItem('claude_api_key') || localStorage.getItem('anthropicKey') || localStorage.getItem('claudeApiKey') || '',
    imagebb: localStorage.getItem('imgbbKey') || '',
  };
  if (legacy.claude && !window._appConfig.claude) window._appConfig.claude = legacy.claude;
  if (legacy.imagebb && !window._appConfig.imagebb) window._appConfig.imagebb = legacy.imagebb;
  _appConfigToLS(window._appConfig);
  // Tenta Firestore (sobrescreve cache se disponível)
  try {
    if (_db && _auth?.currentUser) {
      const snap = await _db.collection('app_config').doc('secrets').get();
      if (snap.exists) {
        const remote = snap.data() || {};
        window._appConfig = { ...window._appConfig, ...remote };
        delete window._appConfig.gemini; delete window._appConfig.gemini_auto;
        _appConfigToLS(window._appConfig);
      } else if (userIsAdmin()) {
        // Primeira vez admin: sobe o cache local pro Firestore
        const seed = {};
        ['claude','imagebb','uazapi_url','uazapi_instance','uazapi_token']
          .forEach(k => { if (window._appConfig[k]) seed[k] = window._appConfig[k]; });
        if (Object.keys(seed).length) {
          try { await _db.collection('app_config').doc('secrets').set(seed, { merge: true }); } catch(e) {}
        }
      }
    }
  } catch(e) { /* offline ou rules bloqueando — cache local segue valendo */ }
  return window._appConfig;
}

function getApiKey(name) {
  const c = window._appConfig || {};
  return c[name] || '';
}

async function checkAccess(email) {
  if (email === _ADMIN) return true;
  try {
    // Verifica app_members (novo sistema)
    const docId = btoa(email).replace(/[^a-zA-Z0-9]/g,'_');
    const memberDoc = await _db.collection('app_members').doc(docId).get();
    if (memberDoc.exists) return true;
    // Fallback: allowedEmails (legado)
    const doc = await _db.collection('config').doc('auth').get();
    if (!doc.exists) return false;
    const list = doc.data().allowedEmails || [];
    if (list.length === 0) return false;
    return list.includes(email);
  } catch { return false; }
}

let _acessoMembers = [];

async function syncGoogleProfileToFirestore(user) {
  if (!user || typeof _db === 'undefined') return;
  const photoURL = user.photoURL || '';
  const displayName = user.displayName || '';
  const email = user.email || '';
  if (!photoURL && !displayName) return; // nada pra sincronizar
  try {
    const docId = btoa(email).replace(/[^a-zA-Z0-9]/g, '_');
    const ref = _db.collection('app_members').doc(docId);
    const cur = await ref.get();
    const data = cur.exists ? (cur.data() || {}) : {};
    const patch = {};
    // Foto: só sobrescreve se ainda não tem OU se veio diferente (Google
    // mudou avatar). Preserva foto customizada subida via acessoUploadAvatar
    // se ela não é URL do Google.
    const curPhoto = data.photoUrl || '';
    const isCustomPhoto = curPhoto && !/googleusercontent\.com|lh\d\.googleusercontent/i.test(curPhoto);
    // Cache da foto efetiva
    window._fgMyPhoto = isCustomPhoto ? curPhoto : photoURL;
    if (photoURL && !isCustomPhoto && curPhoto !== photoURL) patch.photoUrl = photoURL;
    if (displayName && !data.name) patch.name = displayName;
    if (email && !data.email) patch.email = email;
    if (user.uid && data.uid !== user.uid) patch.uid = user.uid;
    if (Object.keys(patch).length === 0) return;
    await ref.set(patch, { merge: true });
    // Espelha em pj_members (docs com esse uid) pra o resto do app pegar rapido
    try {
      const snap = await _db.collection('pj_members').where('uid', '==', user.uid).get();
      const writes = [];
      snap.forEach(d => {
        const cur2 = d.data() || {};
        const pjPatch = {};
        if (patch.photoUrl && cur2.photoUrl !== patch.photoUrl) pjPatch.photoUrl = patch.photoUrl;
        if (patch.name && !cur2.name) pjPatch.name = patch.name;
        if (Object.keys(pjPatch).length) writes.push(d.ref.update(pjPatch));
      });
      await Promise.all(writes);
    } catch(_){}
  } catch(e) {
    console.warn('[syncGoogleProfile] falhou:', e?.message);
  }
}

function escHtml(s) {
  return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

const FG_WA_DEFAULTS = {
  url: 'https://evo.187-53-101-166.nip.io',
  key: '',
  instance: 'fogogestao',
};

function fgWaGetConfig() {
  return {
    url:      (localStorage.getItem('fg_evolution_url')      || FG_WA_DEFAULTS.url).replace(/\/+$/, ''),
    key:      (localStorage.getItem('fg_evolution_key') || (typeof getApiKey === 'function' ? getApiKey('evolution_key') : '') || ''),
    instance: (localStorage.getItem('fg_evolution_instance') || FG_WA_DEFAULTS.instance),
  };
}

let pjSpaces = [], pjFolders = [], pjLists = [], pjMembers = [];

let pjTasks = {};

let pjAllTasks = [];

let pjComments = [];

let pjCurrentView = { type:'dashboard', id:null };

let pjCurrentTaskId = null;

let pjNotifications = JSON.parse(localStorage.getItem('pj_notif')||'[]');

let pjNotifPanelOpen = false;

const PJ_PRIORITIES = [{id:'urgent',label:'Urgente'},{id:'high',label:'Alta'},{id:'normal',label:'Normal'},{id:'low',label:'Baixa'}];

const PJ_DEFAULT_STATUSES = [
  {id:'todo',   name:'A Fazer',      color:'#64748b', bucket:'pending'},
  {id:'inprog', name:'Em Andamento', color:'#6366f1', bucket:'active'},
  {id:'review', name:'Revisão',      color:'#f97316', bucket:'active'},
  {id:'done',   name:'Concluído',    color:'#22c55e', bucket:'closed'},
];

function pjStatusBucket(status) {
  if (!status) return 'active';
  if (status.bucket) return status.bucket;
  // Fallback por id/nome
  const id = (status.id || '').toLowerCase();
  const nm = (status.name || '').toLowerCase();
  if (id === 'todo' || nm.includes('fazer') || nm.includes('iniciar') || nm.includes('planeja')) return 'pending';
  if (id === 'done' || nm.includes('conclu') || nm.includes('aprovad') || nm.includes('agendad') || nm.includes('fechad') || nm.includes('respondid')) return 'closed';
  return 'active';
}

const pjC = n => _db.collection(n);

const pjNow = () => firebase.firestore.FieldValue.serverTimestamp();

function pjId() { return pjC('_').doc().id; }

async function pjAddNotification(notif) {
  const currentUid = _auth?.currentUser?.uid || _currentUser?.uid || null;
  const id = 'n_' + Date.now() + Math.random().toString(36).slice(2,6);
  const n = { id, read:false, ts:Date.now(), ...notif };

  // Se a notificação é PRA outro usuário → persiste no Firestore.
  // O listener do destinatário cuida de tocar som + atualizar sino.
  if (notif.forUid && notif.forUid !== currentUid) {
    try {
      const data = {
        type: notif.type || 'mention',
        title: notif.title || '',
        subtitle: notif.subtitle || '',
        taskId: notif.taskId || null,
        forUid: notif.forUid,
        senderUid: notif.senderUid || currentUid || null,
        senderName: notif.senderName || null,
        excerpt: notif.excerpt,
        taskTitle: notif.taskTitle,
        ts: pjNow(),
        read: false,
      };
      // Filtra undefineds (Firestore não aceita)
      Object.keys(data).forEach(k => { if (data[k] === undefined) delete data[k]; });
      await pjC('pj_notifications').doc(id).set(data);
      console.log('[pj] notif persistida no Firestore pra forUid:', notif.forUid, '— título:', notif.title);
    } catch(e) {
      console.error('[pj] ERRO ao persistir notif:', e, 'data:', notif);
      if (typeof showToast === 'function') {
        showToast('error','❌','Erro ao enviar notificação: '+(e.message||'permissão negada'));
      }
    }
    return;
  }

  // Notif local (pra mim mesmo) → guarda em cache + atualiza UI
  pjNotifications.unshift(n);
  if (pjNotifications.length > 50) pjNotifications = pjNotifications.slice(0,50);
  localStorage.setItem('pj_notif', JSON.stringify(pjNotifications));
  pjUpdateNotifBell();
  if (pjNotifPanelOpen) pjRenderNotifPanel();

  // 🔔 Pra notifs explícitas (automação, menção, atribuição) destinadas
  // a si mesmo: também toca som + sacode o sino + toast (mesma UX
  // de quando outro usuário te notifica).
  const RING_TYPES = new Set(['automation','mention','assigned']);
  if (RING_TYPES.has(notif.type)) {
    try { pjPlayMentionSound(); } catch(_) {}
    try { if (typeof pjRingNotifBell === 'function') pjRingNotifBell(); } catch(_) {}
    if (typeof showToast === 'function') {
      showToast('info', '🔔', notif.title || 'Nova notificação');
    }
    if (typeof pjFireDesktopNotif === 'function') {
      try { pjFireDesktopNotif(notif.title || 'Nova notificação', notif.subtitle || '', notif.taskId); } catch(_) {}
    }
  }
}

function pjNotifTime(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'agora';
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'há 1 dia' : `há ${d} dias`;
}

function fgAvatarDataUrl(name, seed) {
  // Cache como property da função, garante disponibilidade mesmo se
  // a função for chamada antes do bloco de const/let ser executado
  // (hoisting da declaração function é OK, mas const não é).
  if (!fgAvatarDataUrl._cache) fgAvatarDataUrl._cache = new Map();
  const _fgAvatarCache = fgAvatarDataUrl._cache;
  const key = (seed || name || '?').toString();
  if (_fgAvatarCache.has(key)) return _fgAvatarCache.get(key);
  let h = 0;
  for (let i = 0; i < key.length; i++) h = ((h << 5) - h) + key.charCodeAt(i) | 0;
  const palettes = [
    ['#1e40af', '#3b82f6'],
    ['#0f766e', '#14b8a6'],
    ['#7c2d12', '#f97316'],
    ['#831843', '#ec4899'],
    ['#4c1d95', '#8b5cf6'],
    ['#166534', '#22c55e'],
    ['#7f1d1d', '#ef4444'],
    ['#3f3f46', '#71717a'],
  ];
  const [a, b] = palettes[Math.abs(h) % palettes.length];
  const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  const rawInitials = (parts[0]?.[0] || '?').toUpperCase() +
                      (parts.length > 1 ? (parts[parts.length - 1]?.[0] || '').toUpperCase() : '');
  // Escape XML pra proteger contra name malicioso
  const initials = rawInitials.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs><rect width="128" height="128" fill="url(#g)"/><text x="64" y="82" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-weight="700" font-size="54" fill="rgba(255,255,255,.96)" letter-spacing="-1">${initials}</text></svg>`;
  // base64 é mais compatível que utf8 encodeURIComponent
  let b64;
  try { b64 = btoa(unescape(encodeURIComponent(svg))); } catch(_) { b64 = ''; }
  const url = b64 ? 'data:image/svg+xml;base64,' + b64 : 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  _fgAvatarCache.set(key, url);
  return url;
}

function pjAvatarHtml(key) {
  const k = key || '';
  const colors = ['#6366f1','#8b5cf6','#ec4899','#f97316','#22c55e','#3b82f6'];
  const color = k ? colors[String(k).charCodeAt(0) % colors.length] : '#9ca3af';

  // 1) Procura em pjMembers por uid, id ou email
  let m = pjMembers.find(x => x.uid === k)
       || pjMembers.find(x => x.id === k)
       || (k.includes('@') ? pjMembers.find(x => x.email === k) : null);

  // 2) Fallback: tenta auth.currentUser (resolve o "?" do próprio usuário logado)
  if (!m) {
    try {
      const u = _auth?.currentUser;
      if (u && (u.uid === k || u.email === k)) {
        m = { name: u.displayName || u.email, email: u.email, photoUrl: u.photoURL || null };
        const inList = pjMembers.find(x => x.email === u.email);
        if (inList) {
          if (!inList.uid) inList.uid = u.uid;
          if (!inList.photoUrl && u.photoURL) inList.photoUrl = u.photoURL;
        }
      }
    } catch(_) {}
  }
  // 3) Ainda sem foto, mas o member EH o proprio user logado? Usa photoURL do Auth.
  if (m && !m.photoUrl) {
    try {
      const u = _auth?.currentUser;
      if (u && u.photoURL && (m.uid === u.uid || m.email === u.email)) {
        m.photoUrl = u.photoURL;
      }
    } catch(_) {}
  }

  const title = m?.name || m?.email || k || '?';
  if (m?.photoUrl) {
    return `<div class="pj-avatar" style="background:${color};background-image:url('${String(m.photoUrl).replace(/'/g,"\\'")}');background-size:cover;background-position:center;" title="${escHtml(title)}"></div>`;
  }
  // Sem foto real: gera avatar SVG com iniciais + gradient (todos têm foto sempre)
  const seed = m?.email || m?.uid || m?.id || String(k) || title;
  const url = fgAvatarDataUrl(m?.name || m?.email || String(k), seed);
  return `<div class="pj-avatar" style="background-image:url('${url}');background-size:cover;background-position:center;" title="${escHtml(title)}"></div>`;
}

async function pjQuickCreateTask(listId, statusId) {
  const list = pjLists.find(l => l.id === listId);
  if (!list) return;
  // Memoriza pra próximo uso do FAB de qualquer tela
  if (typeof pjSetLastUsedListId === 'function') pjSetLastUsedListId(listId);
  const statuses = list.statuses || PJ_DEFAULT_STATUSES;
  const stId = statusId || statuses[0].id;
  const uid = _auth.currentUser?.uid || _currentUser?.uid;
  const id = (typeof pjId==='function') ? pjId() : ('tk_'+Date.now());
  const localTask = {
    id, title:'Nova tarefa', description:'', listId, spaceId:list.spaceId,
    statusId:stId, assignees:uid?[uid]:[], dueDate:null, startDate:null,
    priority:'normal', customFieldValues:{},
    createdBy:uid, order: Date.now(),
    createdAt:{ toMillis:()=>Date.now() }, updatedAt:{ toMillis:()=>Date.now() },
  };
  // Atualiza estado local imediatamente
  if (!pjTasks[listId]) pjTasks[listId] = [];
  pjTasks[listId].push(localTask);
  pjAllTasks = Object.values(pjTasks).flat();
  pjRenderMain(); pjRenderSidebar();

  // Som NÃO toca aqui (você está criando a tarefa).
  // Toca apenas quando outra pessoa marcar você → ver pjMaybeNotifyAssignment

  // ABRE O MODAL IMEDIATAMENTE — não espera Firestore. Se o sync demorar
  // (rede lenta, regra Firestore bloqueando, etc), o user já vê o editor
  // pra preencher enquanto o doc é criado em background.
  try { pjOpenTask(id); } catch(e) { console.warn('[pj] pjOpenTask falhou:', e); }

  // Sincroniza com Firestore em background (silencioso em modo demo/offline)
  try {
    const fsTask = { ...localTask, createdAt:pjNow(), updatedAt:pjNow() };
    delete fsTask.id;
    await pjC('pj_tasks').doc(id).set(fsTask);
  } catch(err){
    console.warn('[pj] sync Firestore falhou (tarefa local fica disponível):', err);
  }
  try { pjFireWebhook('task.created', pjTaskPayload(localTask)); } catch(_){}
}

function pjResolveTaskClient(t) {
  if (!t) return null;
  if (t.client) return t.client;
  if (t.clienteId) return t.clienteId;
  try {
    const fields = pjLists.find(l => l.id === t.listId)?.customFields || [];
    const clientField = fields.find(f => f.type === 'client' || /client/i.test(f.name||''));
    if (clientField) return t.customFieldValues?.[clientField.id] || null;
  } catch(e) {}
  return null;
}

function pjSetLastUsedListId(id) {
  try { if (id) localStorage.setItem('pj_last_list', id); } catch(_) {}
}

function pjAfterStatusChange(task, prevStatusId, newStatusId) {
  console.log('🔥 [pjAfterStatusChange] chamado:', { taskTitle:task?.title, prevStatusId, newStatusId });
  if (!task) return { willClose:false, wasClosed:false, extraFields:null };
  const list = pjLists.find(l => l.id === task.listId);
  const statuses = list?.statuses || PJ_DEFAULT_STATUSES;
  const newSt = statuses.find(s => s.id === newStatusId);
  const prevSt = statuses.find(s => s.id === prevStatusId);
  const willClose = !!(newSt && pjStatusBucket(newSt) === 'closed');
  const wasClosed = !!(prevSt && pjStatusBucket(prevSt) === 'closed');
  const willActive = !!(newSt && pjStatusBucket(newSt) === 'active');
  const wasActive  = !!(prevSt && pjStatusBucket(prevSt) === 'active');
  // Auto-tracking: entra em 'active' → marca autoTrackStart. Sai de 'active' →
  // fecha o intervalo em timeEntries. Se prevStatusId era null/undefined
  // (task recém criada direto em Em Andamento), wasActive=false → também inicia.
  let extraFields = null;
  if (willActive && !wasActive) {
    const start = Date.now();
    task.autoTrackStart = start;
    extraFields = { autoTrackStart: start };
  } else if (!willActive && wasActive && task.autoTrackStart) {
    const started = task.autoTrackStart;
    const ended = Date.now();
    const ms = ended - started;
    task.timeEntries = task.timeEntries || [];
    if (ms > 0) {
      const uid = (Array.isArray(task.assignees) && task.assignees[0]) || 'auto';
      task.timeEntries.push({ uid, startedAt: started, endedAt: ended, ms, auto: true });
    }
    delete task.autoTrackStart;
    extraFields = {
      autoTrackStart: firebase.firestore.FieldValue.delete(),
      timeEntries: task.timeEntries,
    };
  }
  if (willClose && !wasClosed) {
    if (!task.completedAt) task.completedAt = Date.now();
    if (task.recurrence?.pattern && task.dueDate) {
      // Roda em background sem bloquear o status update. Loga erros (era
      // silenciado com catch(_) e a função virou async — agora exige await
      // pra capturar rejections do Firestore.)
      pjSpawnNextRecurrence(task).catch(err => {
        console.error('[pj-recur] erro em pjSpawnNextRecurrence:', err);
        if (typeof showToast === 'function') showToast('error','⚠️','Recorrência falhou: '+(err?.message||'erro desconhecido'));
      });
    }
    try { pjOnTaskClosed(task); } catch(_) {}
    try { pjFireWebhook('task.completed', pjTaskPayload(task)); } catch(_) {}
  } else if (!willClose && wasClosed) {
    delete task.completedAt;
    delete task.archived;
  }
  // Log da mudança de status (se realmente mudou)
  if (prevStatusId !== newStatusId) {
    try {
      pjLogActivity(task.id, {
        type: 'status',
        fromName: prevSt?.name || null,
        toName:   newSt?.name  || null,
        fromColor: prevSt?.color || null,
        toColor:   newSt?.color  || null,
      });
    } catch(_) {}
    // ⚡ AUTOMAÇÕES da lista — dispara regras quando status muda
    try { pjRunAutomations({ event:'status_changed', task, prevStatusId, newStatusId, list }); } catch(e) { console.warn('[automation]', e); }
    // Análise/Revisão: NÃO dispara daqui — quem cuida é o pj-auto-watcher
    // server-side (regra "Avisar grupo TIME quando for pra Análise").
    // Manter esse gatilho no client duplicaria mensagem.
  }
  return { willClose, wasClosed, extraFields };
}

async function pjRunAutomations(ctx) {
  const { event, task, list, prevStatusId, newStatusId } = ctx;
  console.log('[automation] pjRunAutomations chamado:', { event, taskId: task?.id, listName: list?.name, regras: list?.automations?.length || 0, newStatusId });
  if (!list) { console.warn('[automation] sem list — abortando'); return; }
  if (!Array.isArray(list.automations) || !list.automations.length) {
    console.log('[automation] lista sem automações configuradas — saindo');
    return;
  }
  const myUid = _auth?.currentUser?.uid || _currentUser?.uid;
  for (const a of list.automations) {
    if (!a || a.enabled === false) continue;
    // Match do trigger
    const tr = a.trigger || {};
    let matched = false;
    if (event === 'status_changed' && tr.type === 'status_changed') {
      // 'any' ou statusId específico
      if (!tr.statusId || tr.statusId === 'any' || tr.statusId === newStatusId) {
        matched = true;
      }
    }
    if (!matched) {
      console.log('[automation] regra "' + (a.name||'sem nome') + '" não combinou com o evento — pulando');
      continue;
    }
    console.log('[automation] regra MATCH:', a.name, '— executando', (a.actions||[]).length, 'ação(ões)');
    // Toast visual pra usuário SABER que rodou
    if (typeof showToast === 'function') {
      showToast('info', '⚡', `Automação: ${a.name || 'regra'}`);
    }
    // Executa ações
    for (const ac of (a.actions||[])) {
      try { await pjExecAutomationAction(ac, { task, list, automation:a, prevStatusId, newStatusId, myUid }); }
      catch(e) { console.error('[automation action] erro:', e); }
    }
  }
}

async function pjExecAutomationAction(action, ctx) {
  const { task, list, automation, myUid } = ctx;
  if (!action?.type) return;
  console.log('[automation] executando', { action, taskId: task?.id, automation: automation?.name });
  // Substitui placeholders na mensagem: {title}, {list}, {status}, {client}
  const fmt = (s) => String(s||'')
    .replace(/\{title\}/g, task.title || '')
    .replace(/\{list\}/g, list?.name || '')
    .replace(/\{status\}/g, (list?.statuses||PJ_DEFAULT_STATUSES).find(s => s.id === task.statusId)?.name || '')
    .replace(/\{client\}/g, task.client || '')
    .replace(/\{cliente\}/g, task.client || '');

  if (action.type === 'notify_user') {
    if (!action.userId) {
      console.warn('[automation] notify_user SEM userId — automação ignorada');
      return;
    }
    // Acha o membro: tenta uid, depois id, depois email (fallback robusto)
    const member = pjMembers.find(m => m.uid === action.userId)
                || pjMembers.find(m => m.id === action.userId)
                || pjMembers.find(m => m.email === action.userId);
    if (!member) {
      console.warn('[automation] membro não encontrado pra userId:', action.userId, '— pjMembers:', pjMembers.map(m=>({uid:m.uid,id:m.id,email:m.email})));
      return;
    }
    // Pra entregar via Firestore precisamos do uid REAL (não id do doc)
    const targetUid = member.uid;
    if (!targetUid) {
      console.warn('[automation] membro encontrado mas SEM uid (provavelmente nunca logou):', member);
      if (typeof showToast === 'function') {
        showToast('warn','⚠️',`${member.name||member.email} ainda não logou e não pode receber notificação automática.`);
      }
      return;
    }
    // OBS: SEM trava de auto-notificação. O usuário configurou a regra
    // pra notificar a Eduarda — se a própria Eduarda mudar o status, ELA
    // ainda deve ser notificada (lembrete pessoal). pjAddNotification cuida
    // de criar local OU remoto dependendo se forUid === currentUid.
    const defaultMsg = `${list?.name || 'Lista'}: "${task.title || 'Tarefa'}" foi pra "${fmt('{status}')}"`;
    console.log('[automation] notify_user → forUid:', targetUid, 'currentUid:', myUid, '(será', targetUid===myUid?'LOCAL':'REMOTA via Firestore', ')');
    pjAddNotification({
      type: 'automation',
      title: action.message ? fmt(action.message) : defaultMsg,
      subtitle: `🔔 Automação: ${automation.name || 'Regra'}`,
      taskId: task.id,
      forUid: targetUid,
      senderUid: myUid,
      senderName: 'Sistema',
    });
  } else if (action.type === 'assign_user') {
    if (!action.userId) return;
    const cur = Array.isArray(task.assignees) ? [...task.assignees] : [];
    if (cur.includes(action.userId)) return; // já está
    cur.push(action.userId);
    try { await pjUpdateTask(task.id, { assignees: cur }); } catch(_) {}
  } else if (action.type === 'add_comment') {
    if (!action.message) return;
    const text = fmt(action.message);
    try {
      await pjC('pj_comments').add({
        taskId: task.id,
        userId: 'automation',
        text,
        type: 'comment',
        isAutomation: true,
        automationName: automation.name || '',
        createdAt: pjNow(),
      });
    } catch(_) {}
  } else if (action.type === 'send_whatsapp') {
    // Delegado 100% pro server-side watcher (pj-auto-watcher no VPS Contabo).
    // Client NÃO envia mais — evita duplicação com browsers em cache antigo
    // e centraliza envios num único lugar (rastreável via pm2 logs).
    // Se o server estiver offline, o banner global do WhatsApp Central alerta o admin.
    console.log('[automation] send_whatsapp: delegado ao server-side watcher');
    return;
    const cfg = (typeof fgWaGetConfig === 'function') ? fgWaGetConfig() : null;
    if (!cfg || !cfg.key || !cfg.url || !cfg.instance) {
      console.warn('[automation] WhatsApp Central sem config');
      const isAdm = (typeof userIsAdmin === 'function') && userIsAdmin();
      if (isAdm && typeof showToast === 'function') showToast('warn', '⚠️', 'Automação WhatsApp: Central sem config');
      logActivity('fail','sem config');
      return;
    }
    let number, dest;
    if ((action.waDestType||'group') === 'group') {
      if (!action.waGroupJid) { logActivity('skip','sem grupo'); return; }
      number = action.waGroupJid; dest = action.waGroupName || action.waGroupJid;
    } else {
      if (!action.waNumber) { logActivity('skip','sem número'); return; }
      const digits = String(action.waNumber).replace(/\D+/g, '');
      if (!digits) return;
      number = digits.length > 11 ? digits : ('55' + digits);
      dest = action.waNumber;
    }
    const text = fmt(action.message);
    const doSend = async () => {
      const r = await fetch(`${cfg.url}/message/sendText/${encodeURIComponent(cfg.instance)}`, {
        method: 'POST',
        headers: { apikey: cfg.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ number, text })
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        throw new Error('HTTP ' + r.status + ': ' + (err?.response?.message?.[0] || err?.message || JSON.stringify(err).slice(0,120)));
      }
      return r.json();
    };
    try {
      await doSend();
      console.log('[automation] send_whatsapp OK →', number);
      logActivity('ok', dest);
    } catch(e1) {
      console.warn('[automation] send_whatsapp tentativa 1 falhou, retry em 2s:', e1?.message);
      await new Promise(r => setTimeout(r, 2000));
      try {
        await doSend();
        console.log('[automation] send_whatsapp OK no retry →', number);
        logActivity('ok', dest + ' (retry)');
      } catch(e2) {
        console.warn('[automation] send_whatsapp falhou definitivo:', e2?.message);
        logActivity('fail', (e2?.message || 'erro').slice(0,180));
        const isAdm = (typeof userIsAdmin === 'function') && userIsAdmin();
        if (isAdm && typeof showToast === 'function') showToast('error', '❌', 'Automação WhatsApp falhou: ' + (e2?.message || 'erro rede').slice(0,80));
      }
    }
  }
}

function pjLogActivity(taskId, entry) {
  try {
    const task = pjAllTasks.find(t => t.id === taskId);
    if (!task) return;
    const uid = (typeof _currentUser !== 'undefined' && _currentUser?.uid)
              || (typeof _auth !== 'undefined' && _auth?.currentUser?.uid)
              || 'system';
    // taskId no payload pra defesa contra activity vazado entre tarefas
    const e = { ts: Date.now(), by: uid, taskId, ...entry };
    if (!Array.isArray(task.activity)) task.activity = [];

    // 🧹 COALESCÊNCIA: tipos que mudam rapidamente (rename letra a letra,
    // ajuste de horário, prioridade, etc) viram UMA entrada se vierem em
    // sequência do mesmo usuário em < 5min. Mostra só o estado FINAL.
    const COALESCE_MS = 5 * 60 * 1000; // 5 min
    const COALESCE_TYPES = new Set(['title', 'duetime', 'due', 'priority']);
    const last = task.activity[task.activity.length - 1];
    let coalesced = false;
    if (last && COALESCE_TYPES.has(e.type) && last.type === e.type &&
        last.by === e.by && (e.ts - (last.ts || 0)) < COALESCE_MS) {
      // Atualiza a última entrada: mantém 'from' original (início da edição),
      // atualiza 'to' e 'ts' pra refletir o estado atual
      last.ts = e.ts;
      if ('to' in e) last.to = e.to;
      if ('toName' in e)  last.toName  = e.toName;
      if ('toColor' in e) last.toColor = e.toColor;
      coalesced = true;
    }
    if (!coalesced) {
      task.activity.push(e);
      if (task.activity.length > 60) task.activity = task.activity.slice(-60);
    }

    // Persiste em background
    try {
      if (typeof firebase !== 'undefined' && firebase?.firestore?.FieldValue) {
        if (coalesced) {
          // Foi merge na última entry — escreve o array INTEIRO pra
          // refletir a mudança (arrayUnion duplicaria em vez de atualizar)
          pjC('pj_tasks').doc(taskId).update({ activity: task.activity }).catch(()=>{});
        } else {
          pjC('pj_tasks').doc(taskId).update({
            activity: firebase.firestore.FieldValue.arrayUnion(e)
          }).catch(()=>{});
        }
      }
    } catch(_) {}
    // Re-renderiza atividade no modal se for a tarefa aberta
    if (typeof pjCurrentTaskId !== 'undefined' && pjCurrentTaskId === taskId
        && typeof pjRenderActivity === 'function') {
      try { pjRenderActivity(); } catch(_) {}
    }
  } catch(_) {}
}

const PJ_ARCHIVE_DAYS = 30;

function pjIsArchived(t) {
  if (!t || !pjIsDone(t)) return false;
  if (t.archived) return true;
  const completedMs = t.completedAt
    ? (typeof t.completedAt === 'number' ? t.completedAt : (t.completedAt.toMillis ? t.completedAt.toMillis() : null))
    : null;
  if (!completedMs) return false;
  return (Date.now() - completedMs) > PJ_ARCHIVE_DAYS * 24 * 60 * 60 * 1000;
}

function pjGetWebhookConfig() {
  try { return JSON.parse(localStorage.getItem('pj_webhook_config') || '{}'); } catch(e) { return {}; }
}

async function pjFireWebhook(eventId, payload) {
  const cfg = pjGetWebhookConfig();
  // Per-event override (Projetos) > global do app (⚙️ Configurações)
  const url = cfg.urls?.[eventId] || cfg.urls?.['*'] || (window._appConfig?.n8n_global_url) || '';
  if (!url) return;
  const body = {
    event: eventId,
    timestamp: new Date().toISOString(),
    workspace: 'Fogo & Gestão',
    ...payload,
  };
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    pjLogWebhookEvent(eventId, url, body);
  } catch(err) {
    pjLogWebhookEvent(eventId, url, body, String(err));
  }
}

function pjTaskPayload(task) {
  const list = pjLists.find(l => l.id === task.listId);
  const sp   = pjSpaces.find(s => s.id === task.spaceId);
  const statuses = list?.statuses || PJ_DEFAULT_STATUSES;
  const st = statuses.find(s => s.id === task.statusId) || statuses[0];
  const assigneeNames = (task.assignees||[]).map(uid => {
    const m = pjMembers.find(x => x.uid === uid);
    return m?.name || m?.email || uid;
  });
  return {
    task: {
      id: task.id,
      title: task.title,
      description: task.description,
      status: st?.name,
      priority: task.priority,
      list: list?.name,
      space: sp?.name,
      assignees: assigneeNames,
      dueDate: task.dueDate,
      createdAt: task.createdAt ? new Date(typeof task.createdAt === 'number' ? task.createdAt : task.createdAt.toMillis?.() || Date.now()).toISOString() : null,
      url: window.location.origin + window.location.pathname + '?task=' + task.id,
    }
  };
}

let _pjWebhookLog = [];

function pjLogWebhookEvent(eventId, url, body, error) {
  _pjWebhookLog.unshift({ eventId, url: url.slice(0, 60) + (url.length > 60 ? '…' : ''), ts: Date.now(), ok: !error, error });
  if (_pjWebhookLog.length > 20) _pjWebhookLog = _pjWebhookLog.slice(0, 20);
  // Refresh panel if open
  if (pjCurrentView.type === 'integracoes') pjRenderMain();
}

function pjClosePopups() {
  document.querySelectorAll('.pj-popup-menu, .pj-popup-bd').forEach(el => el.remove());
  document.getElementById('pjDatePicker')?.classList.remove('open');
  document.getElementById('pjTimePicker')?.classList.remove('open');
}

function pjToqueFora(pop, fechar) {
  let z = parseInt(getComputedStyle(pop).zIndex, 10);
  if (!(z > 1)) { z = 10000; pop.style.zIndex = z; }
  const bd = document.createElement('div');
  bd.className = 'pj-popup-bd';
  bd.style.cssText = `position:fixed;inset:0;z-index:${z - 1}`;
  bd.addEventListener('click', (e) => { e.stopPropagation(); bd.remove(); fechar(); });
  pop.parentNode.insertBefore(bd, pop);
  const aberto = () => pop.isConnected && (!pop.id || pop.classList.contains('open'));
  const mo = new MutationObserver(() => { if (!aberto()) { bd.remove(); mo.disconnect(); } });
  mo.observe(pop.parentNode, { childList: true });
  mo.observe(pop, { attributes: true, attributeFilter: ['class'] });
}

function pjShowPopupMenu(ev, items, current, onSelect) {
  ev.stopPropagation();
  pjClosePopups();
  const menu = document.createElement('div');
  menu.className = 'pj-popup-menu';
  items.forEach((o, idx) => {
    // Cabeçalho de seção (não selecionável)
    if (o.header) {
      const h = document.createElement('div');
      h.className = 'pj-popup-header';
      h.textContent = o.label || '';
      menu.appendChild(h);
      return;
    }
    // Divisor visual
    if (o.divider) {
      const d = document.createElement('div');
      d.className = 'pj-popup-divider';
      menu.appendChild(d);
      return;
    }
    const item = document.createElement('div');
    item.className = 'pj-popup-item' + (current===o.id?' active':'');
    item.innerHTML = `
      <span class="pj-popup-icon" ${o.color?`style="color:${o.color}"` : ''}>${o.icon||''}</span>
      <span>${escHtml(o.label)}</span>
      ${current===o.id?'<span class="pj-popup-check">✓</span>':''}`;
    item.onclick = (e) => { e.stopPropagation(); onSelect(o.id); pjClosePopups(); };
    menu.appendChild(item);
  });
  const rect = ev.currentTarget.getBoundingClientRect();
  const GAP = 8;
  const vw = window.innerWidth;
  // Usa visualViewport no mobile (considera teclado virtual)
  const vh = (window.visualViewport ? window.visualViewport.height : window.innerHeight);
  const spaceBelow = vh - rect.bottom - GAP;
  const spaceAbove = rect.top - GAP;

  // Define max-height ANTES de inserir no DOM, pra não ter flash
  const maxH = Math.max(160, Math.max(spaceBelow, spaceAbove));
  menu.style.maxHeight = maxH + 'px';
  menu.style.position = 'fixed';
  document.body.appendChild(menu);
  pjToqueFora(menu, pjClosePopups);

  // Posição horizontal — alinha à esquerda, ajusta se sair da tela
  const menuW = Math.min(320, vw - 24);
  const left = Math.min(Math.max(GAP, rect.left), vw - menuW - GAP);
  menu.style.left = left + 'px';
  menu.style.width = menuW + 'px';

  // Posição vertical — prefere baixo se tiver mais espaço
  if (spaceBelow >= spaceAbove || spaceBelow >= 160) {
    menu.style.top = (rect.bottom + GAP) + 'px';
    menu.style.maxHeight = Math.max(160, spaceBelow) + 'px';
  } else {
    menu.style.maxHeight = Math.max(160, spaceAbove) + 'px';
    // Recalcula posição top após ter max-height definido
    const actualH = Math.min(menu.scrollHeight, Math.max(160, spaceAbove));
    menu.style.top = (rect.top - GAP - actualH) + 'px';
  }
  setTimeout(() => {
    const onDocClick = (e) => {
      if (!menu.isConnected) return document.removeEventListener('click', onDocClick); // já fechou pelo fundo
      if (!menu.contains(e.target)) { pjClosePopups(); document.removeEventListener('click', onDocClick); }
    };
    document.addEventListener('click', onDocClick);
  }, 10);
}

function pjFmtDateShort(yyyymmdd) {
  if (!yyyymmdd) return '';
  const [y,m,d] = yyyymmdd.split('-');
  const months = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  return `${parseInt(d)} ${months[parseInt(m)-1]}`;
}

async function pjSpawnNextRecurrence(t) {
  // RECORRÊNCIA com IMPORT DE HISTÓRICO:
  // - Cria uma nova tarefa-clone com próxima data (cada ciclo é uma tarefa
  //   separada — útil pra otimizações de tráfego onde cada mês é uma campanha).
  // - DUPLICA comentários, descrição e anexos da tarefa anterior, pra que a
  //   nova ocorrência abra com o contexto completo do que foi conversado.
  // - Marca os comentários copiados como historical:true (mantém autor original
  //   e timestamp), permitindo distinguir conversa antiga × atual.
  console.warn('[pj-recur] pjSpawnNextRecurrence chamado:', { id: t?.id, title: t?.title, dueDate: t?.dueDate, recurrence: t?.recurrence });
  const r = t.recurrence;
  if (!r?.pattern || !t.dueDate) {
    console.warn('[pj-recur] saiu cedo: sem pattern ou dueDate', { pattern: r?.pattern, dueDate: t?.dueDate });
    if (typeof showToast === 'function') showToast('warn','⚠️','Recorrência: sem pattern ou dueDate definidos.');
    return;
  }
  const interval = r.interval || 1;
  // Calcula próxima data preservando o "dia da semana / mês / ano"
  const d = new Date(t.dueDate + 'T00:00:00');
  if (r.pattern === 'daily')        d.setDate(d.getDate() + interval);
  else if (r.pattern === 'weekly')  d.setDate(d.getDate() + 7 * interval);
  else if (r.pattern === 'monthly') d.setMonth(d.getMonth() + interval);
  else if (r.pattern === 'yearly')  d.setFullYear(d.getFullYear() + interval);
  const nextDate = pjDateStr(d);

  // 🛡️ Anti-duplicação: se já existe uma tarefa-clone pra essa data, não cria
  const dup = (pjAllTasks||[]).find(x =>
    x.id !== t.id &&
    x.listId === t.listId &&
    x.title === t.title &&
    x.dueDate === nextDate &&
    x.recurrence?.pattern === r.pattern
  );
  if (dup) {
    console.warn('[pj-recur] duplicata já existe, abortando:', dup.id);
    if (typeof showToast === 'function') showToast('info','ℹ️','Próxima ocorrência já existe pra essa data.');
    return;
  }
  console.warn('[pj-recur] nextDate=', nextDate, 'criando clone...');

  const id = (typeof pjId === 'function') ? pjId() : ('tk_' + Date.now());
  const list = pjLists.find(l => l.id === t.listId);
  const firstStatus = (list?.statuses || PJ_DEFAULT_STATUSES)[0];

  // Clone — herda configuração, anexos e descrição. Limpa estado de fechada.
  const clone = {
    ...t,
    id,
    dueDate: nextDate,
    statusId: firstStatus?.id || 'todo',
    createdAt: { toMillis: () => Date.now() },
    updatedAt: { toMillis: () => Date.now() },
    parentTaskId: t.id, // referência pra rastrear ocorrências
  };
  delete clone.completedAt;
  delete clone.archived;
  delete clone.activity;
  // Anexos: HERDA da tarefa anterior (campanha continua referenciando os
  // mesmos criativos/briefings). Se não quiser, comente a linha abaixo.
  clone.attachments = Array.isArray(t.attachments) ? [...t.attachments] : [];

  if (!pjTasks[t.listId]) pjTasks[t.listId] = [];
  pjTasks[t.listId].push(clone);
  pjAllTasks.push(clone);

  // Persiste a nova tarefa no Firestore
  try {
    const persistData = { ...clone };
    delete persistData.completedAt;
    delete persistData.archived;
    delete persistData.activity;
    persistData.createdAt = pjNow();
    persistData.updatedAt = pjNow();
    await pjC('pj_tasks').doc(id).set(persistData);
  } catch(e) { console.warn('[pj] erro ao salvar próxima recorrência:', e); }

  // 📋 IMPORTA HISTÓRICO de comentários da tarefa anterior pra nova ocorrência.
  // Faz async em background pra não bloquear a UI — comentários aparecem
  // gradualmente conforme são persistidos no Firestore.
  try {
    const snap = await pjC('pj_comments').where('taskId', '==', t.id).get();
    const oldComments = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => {
        const tsA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt || 0);
        const tsB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt || 0);
        return tsA - tsB;
      });
    if (oldComments.length) {
      // Cabeçalho marcando início do histórico importado
      const [_yy, mm, dd] = t.dueDate.split('-');
      const headerText = `📋 **Histórico da ocorrência anterior (${dd}/${mm})**: ${oldComments.length} mensagem${oldComments.length!==1?'s':''} importada${oldComments.length!==1?'s':''} abaixo.`;
      const headerDoc = {
        taskId: id,
        text: headerText,
        createdBy: 'system',
        senderName: 'Sistema',
        createdAt: pjNow(),
        type: 'comment',
        system: true,
        historical: true,
      };
      try { await pjC('pj_comments').add(headerDoc); } catch(_){}
      // Copia cada comentário pra nova tarefa (preserva timestamp e autor)
      for (const c of oldComments) {
        const copy = { ...c };
        delete copy.id;
        copy.taskId = id;
        copy.historical = true;
        copy.originalTaskId = t.id;
        copy.originalCommentId = c.id;
        try { await pjC('pj_comments').add(copy); } catch(_){}
      }
    }
  } catch(e) { console.warn('[pj] erro ao importar histórico:', e); }

  // Re-render
  if (typeof pjRenderMain === 'function') pjRenderMain();
  if (typeof pjRenderSidebar === 'function') pjRenderSidebar();

  if (typeof showToast === 'function') {
    const [yyyy, mm, dd] = nextDate.split('-');
    const dayLabels = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
    const weekday = dayLabels[d.getDay()];
    showToast('info', '🔁', `Nova ocorrência criada para ${weekday}, ${dd}/${mm} (com histórico)`);
  }
}

let pjAttachOpen = false;

async function pjUploadToStorage(file, pathPrefix) {
  await ensureFirebaseStorage();
  if (typeof firebase === 'undefined' || !firebase.storage) {
    throw new Error('Firebase Storage não inicializado');
  }
  const origName = file.name || 'file';
  const safeName = origName.replace(/[^\w.\-]/g, '_');
  const ts = Date.now();
  const rand = Math.random().toString(36).slice(2, 8);
  const path = `${pathPrefix}/${ts}_${rand}_${safeName}`;
  const ref = firebase.storage().ref().child(path);
  // contentDisposition: attachment força o browser a BAIXAR em vez de abrir
  // (essencial pra vídeos/PSDs que senão tocam/abrem inline em vez de baixar).
  // RFC 5987: filename* usa UTF-8 pra preservar acentos.
  const utf8Name = encodeURIComponent(origName);
  const snap = await ref.put(file, {
    contentType: file.type || 'application/octet-stream',
    contentDisposition: `attachment; filename="${safeName}"; filename*=UTF-8''${utf8Name}`,
  });
  return await snap.ref.getDownloadURL();
}

function pjGetFirstName() {
  try {
    const u = (typeof _auth !== 'undefined' && _auth?.currentUser) || (typeof _currentUser !== 'undefined' && _currentUser) || null;
    const uid = u?.uid;
    const m = (typeof pjMembers !== 'undefined' && Array.isArray(pjMembers)) ? pjMembers.find(x => x.uid === uid) : null;
    const nome = (m?.name || u?.displayName || u?.email || '').toString();
    if (!nome) return 'Você';
    const first = nome.split(/\s+|@/)[0] || nome;
    return first.charAt(0).toUpperCase() + first.slice(1);
  } catch(_) { return 'Você'; }
}

async function pjAddTaskAttachment(file) {
  if (!pjCurrentTaskId) return;
  const taskId = pjCurrentTaskId;
  // Preview otimista: cria entrada local com dataUrl temporário pra
  // aparecer imediato na lista de anexos enquanto o upload roda em background.
  // (Sem compressão: arquivos sobem ORIGINAIS pra preservar qualidade
  // máxima — necessário pra uso em social media.)
  const uid = _auth?.currentUser?.uid || _currentUser?.uid || null;
  const tempId = '_tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2,6);
  let tempDataUrl = null;
  if ((file.type||'').startsWith('image/') && file.size < 5*1024*1024) {
    try { tempDataUrl = await new Promise(r => { const fr=new FileReader(); fr.onload=()=>r(fr.result); fr.onerror=()=>r(null); fr.readAsDataURL(file); }); } catch(_){}
  }
  const tempAtt = {
    tempId,
    name: file.name, type: file.type, size: file.size,
    uploadedAt: Date.now(), uploadedBy: uid,
    ...(tempDataUrl ? { dataUrl: tempDataUrl } : {}),
    uploading: true,
  };
  const taskLocal = pjAllTasks.find(t => t.id === taskId);
  if (taskLocal) {
    if (!Array.isArray(taskLocal.attachments)) taskLocal.attachments = [];
    taskLocal.attachments.push(tempAtt);
    pjRenderTaskAttachments(taskId);
  }
  // Upload do arquivo ORIGINAL pro Storage — sem mexer em qualidade
  const toUpload = file;
  let url = null;
  try {
    url = await pjUploadToStorage(toUpload, `task_attachments/${taskId}`);
  } catch(e) {
    // Remove o preview otimista que falhou
    if (taskLocal && Array.isArray(taskLocal.attachments)) {
      taskLocal.attachments = taskLocal.attachments.filter(a => a.tempId !== tempId);
      // Só re-renderiza se o user ainda está na tarefa original
      if (pjCurrentTaskId === taskId) pjRenderTaskAttachments(taskId);
    }
    if (typeof showToast === 'function') showToast('error','❌','Falha no upload: '+(e?.message||''));
    return;
  }
  // 4) Substitui o tempAtt pelo definitivo (mantém ordem)
  if (taskLocal && Array.isArray(taskLocal.attachments)) {
    const idx = taskLocal.attachments.findIndex(a => a.tempId === tempId);
    if (idx >= 0) taskLocal.attachments.splice(idx, 1);
  }
  const att = {
    name: file.name,
    type: file.type,
    size: file.size,
    uploadedAt: Date.now(),
    uploadedBy: uid,
    url,
  };
  // Update local — usa taskId capturado no início (NÃO pjCurrentTaskId).
  // Uploads grandes (video/PSD) demoram, e se o user trocou de tarefa
  // o pjCurrentTaskId mudou — escrever em pjCurrentTaskId aqui salva o
  // anexo na tarefa errada e faz sumir da tarefa original.
  const task = pjAllTasks.find(t => t.id === taskId);
  if (!task) {
    // Tarefa original sumiu da memória (raríssimo) — ainda assim persiste
    // no Firestore pra não perder o arquivo já enviado pro Storage.
    try {
      if (typeof firebase !== 'undefined' && firebase?.firestore?.FieldValue) {
        await pjC('pj_tasks').doc(taskId).update({
          attachments: firebase.firestore.FieldValue.arrayUnion(att),
          updatedAt: pjNow(),
        });
      }
    } catch(e) { console.warn('[pj] erro ao salvar anexo (task local sumiu):', e); }
    return;
  }
  if (!Array.isArray(task.attachments)) task.attachments = [];
  task.attachments.push(att);
  // Só re-renderiza se o user ainda está nessa mesma tarefa
  if (pjCurrentTaskId === taskId) {
    pjRenderTaskAttachments(taskId);
    if (!pjAttachOpen) pjToggleAttach();
  }
  // Persiste no Firestore — sempre na tarefa onde o upload começou
  try {
    if (typeof firebase !== 'undefined' && firebase?.firestore?.FieldValue) {
      await pjC('pj_tasks').doc(taskId).update({
        attachments: firebase.firestore.FieldValue.arrayUnion(att),
        updatedAt: pjNow(),
      });
    } else {
      await pjC('pj_tasks').doc(taskId).update({
        attachments: task.attachments, updatedAt: pjNow()
      });
    }
  } catch(e) { console.warn('[pj] erro ao salvar anexo:', e); }
  // Log de atividade na tarefa correta
  if (typeof pjLogActivity === 'function') {
    pjLogActivity(taskId, { type:'attach', action:'add', name:file.name });
  }
  if (typeof showToast === 'function') showToast('success','📎','Anexo adicionado.');
  return { taskId, att };
}

async function pjRemoveTaskAttachment(idx) {
  if (!pjCurrentTaskId) return;
  const task = pjAllTasks.find(t => t.id === pjCurrentTaskId);
  if (!task || !Array.isArray(task.attachments)) return;
  const target = task.attachments[idx];
  const nome = pjGetFirstName();
  const arqNome = target?.name ? ` "${target.name}"` : '';
  const ok = await pjConfirmDanger({
    icon: '🗑️',
    title: 'Excluir anexo',
    message: `${nome}, tem certeza que deseja apagar${arqNome}?`,
    confirmLabel: 'Sim, apagar',
    cancelLabel: 'Cancelar',
  });
  if (!ok) return;
  const removed = task.attachments[idx];
  task.attachments.splice(idx, 1);
  pjRenderTaskAttachments(pjCurrentTaskId);
  try {
    await pjC('pj_tasks').doc(pjCurrentTaskId).update({
      attachments: task.attachments, updatedAt: pjNow(),
    });
  } catch(e) { console.warn('[pj] erro ao remover anexo:', e); }
  if (typeof pjLogActivity === 'function' && removed) {
    pjLogActivity(pjCurrentTaskId, { type:'attach', action:'remove', name:removed.name });
  }
}

function pjRenderActivityComment(c, isReply) {
  const m = pjMembers.find(m => m.uid === c.userId);
  const rev = !!c.revisor; // comentário do Revisor das artes: userId é quem pediu
  let revHtml = pjMd((rev ? String(c.text || '').replace(/\n\*Revisão [^*\n]*Gemini[^*\n]*\*\s*$/, '') : c.text) || ''); // tira a linha do Gemini das revisões antigas
  if (rev && !String(c.id).startsWith('c_')) {
    let i = 0; const feitos = c.revisor.resolvidos || [];
    revHtml = revHtml.replace(/<li>([\s\S]*?)<\/li>/g, (m, x) => { const k = i++, ok = feitos.includes(k);
      return `<li class="pj-rev-li${ok ? ' ok' : ''}"><input type="checkbox" class="pj-rev-check"${ok ? ' checked' : ''} onchange="pjRevResolver(this,'${c.id}',${k})" aria-label="Marcar como resolvido"><span>${x}</span></li>`; });
  }
  const name = rev ? 'Max revisou' : (m?.name || m?.email || 'Alguém');
  const time = c.createdAt?.toDate ? pjRelTime(c.createdAt.toDate()) : (c.createdAt?.toMillis ? pjRelTime(new Date(c.createdAt.toMillis())) : '');
  const _me = _auth?.currentUser?.uid || _currentUser?.uid;
  // Autor ou admin podem apagar; id 'c_' é o otimista ainda não salvo
  const canDel = !String(c.id).startsWith('c_') && (c.userId === _me || (typeof userIsAdmin === 'function' && userIsAdmin()));
  let attachHtml = '';
  if (c.attachment) {
    const a = c.attachment;
    const src = a.url || a.dataUrl || '';
    const safeSrc = (src||'').replace(/'/g,'&#39;');
    const safeName = escHtml(a.name||'');
    const safeNameJs = (a.name||'').replace(/'/g,'&#39;');
    const isImg = (a.type||'').startsWith('image/');
    attachHtml = `<div class="pj-comment-attach">${isImg
      ? `<img src="${src}" alt="${safeName}" loading="lazy" onclick="event.stopPropagation();pjOpenLightbox('${safeSrc}','${safeName}')">`
      : `<button type="button" class="pj-comment-attach-doc" onclick="event.stopPropagation();pjDownloadFile('${safeSrc}','${safeNameJs}')" style="display:inline-flex;align-items:center;gap:6px;">${tjIco('file', 16)}${escHtml(a.name||'Arquivo')}</button>`}${canDel
      ? `<button type="button" class="pj-comment-attach-del" onclick="event.stopPropagation();pjRemoveCommentAttachment('${c.id}')" aria-label="Remover ${isImg?'foto':'arquivo'}" title="Remover ${isImg?'foto':'arquivo'}">×</button>` : ''}</div>`;
  }
  const reactions = c.reactions || {};
  const uid = _auth?.currentUser?.uid || _currentUser?.uid;
  const reacHtml = Object.keys(reactions).length
    ? `<div class="pj-reactions">${Object.entries(reactions).map(([emo, uids]) =>
        uids.length ? `<button class="pj-reaction ${uids.includes(uid)?'mine':''}" onclick="pjToggleReaction('${c.id}','${emo}')">${emo} ${uids.length}</button>` : ''
      ).join('')}</div>` : '';
  const replies = pjComments.filter(x => x.parentId === c.id && x.taskId === pjCurrentTaskId);
  const repliesHtml = replies.length
    ? `<div class="pj-comment-replies">${replies.map(r => pjRenderActivityComment(r, true)).join('')}</div>` : '';
  // Estilo sutil pra mensagens históricas (importadas de ocorrência anterior)
  const histClass = c.historical ? ' pj-historical' : '';
  const histStyle = c.historical ? 'style="opacity:0.78;border-left:2px solid var(--border);padding-left:10px;margin-left:-12px;"' : '';
  return `<div class="pj-activity-item ${isReply?'reply':''}${histClass}${rev ? ' pj-rev' : ''}" ${histStyle}>
    ${rev ? PJ_REV_AVATAR : pjAvatarHtml(c.userId)}
    <div style="flex:1;min-width:0;">
      <div class="pj-activity-text"><strong${rev ? ' class="pj-rev-nome"' : ''}>${escHtml(name)}</strong>${rev ? `<span class="pj-rev-por">${c.revisor?.auto ? 'automaticamente' : 'a pedido de ' + escHtml(m?.name || m?.email || 'alguém')}</span><br>` : ''}${c.historical?' <span class="pj-hist-pill" style="font-size:11px;color:var(--text2);font-weight:600;background:var(--card);border:1px solid var(--border);padding:0 6px;border-radius:999px;margin-left:4px;">histórico</span>':''} <span class="pj-md">${revHtml}</span></div>
      ${attachHtml}
      ${reacHtml}
      <div class="pj-comment-actions">
        <span class="pj-activity-time">${time}</span>
        ${!isReply?`<button class="pj-cact" aria-label="Responder" onclick="pjStartReply('${c.id}')" style="display:inline-flex;align-items:center;gap:4px;">${tjIco('reply', 15)}Responder</button>`:''}
        <button class="pj-cact" aria-label="Reagir" onclick="pjShowReactionPicker(event,'${c.id}')" style="display:inline-flex;align-items:center;gap:4px;">${tjIco('smile', 15)}Reagir</button>
        ${canDel ? `<button class="pj-cact pj-comment-del" aria-label="Excluir comentário" onclick="pjDeleteComment('${c.id}')" style="display:inline-flex;align-items:center;gap:4px;">${tjIco('trash', 15)}Excluir</button>` : ''}
      </div>
      ${repliesHtml}
    </div>
  </div>`;
}

async function _pjDeleteStorageFile(url) {
  if (!url || !/firebasestorage\.googleapis\.com/.test(url)) return;
  try { await ensureFirebaseStorage(); await firebase.storage().refFromURL(url).delete(); }
  catch (e) { console.warn('[pj] arquivo do comentário ficou no Storage:', e?.message); }
}

async function pjRemoveCommentAttachment(commentId) {
  const c = pjComments.find(x => x.id === commentId);
  if (!c?.attachment) return;
  const isImg = (c.attachment.type || '').startsWith('image/');
  const oQue = isImg ? 'a foto' : 'o arquivo';
  const hasText = !!(c.text || '').trim();
  const hasReplies = pjComments.some(x => x.parentId === commentId);
  const ok = await pjConfirmDanger({
    icon: '🗑️',
    title: isImg ? 'Remover foto' : 'Remover arquivo',
    message: (hasText || hasReplies)
      ? `${pjGetFirstName()}, ${oQue} sai do comentário e o texto continua.`
      : `${pjGetFirstName()}, esse comentário só tem ${isImg ? 'essa foto' : 'esse arquivo'}, então ele vai ser apagado.`,
    confirmLabel: 'Sim, remover',
    cancelLabel: 'Cancelar',
  });
  if (!ok) return;
  if (!hasText && !hasReplies) return _pjDeleteCommentDocs([c]);
  const saved = c.attachment;
  delete c.attachment;
  pjRenderActivity();
  try {
    await pjC('pj_comments').doc(commentId).update({ attachment: firebase.firestore.FieldValue.delete() });
  } catch (e) {
    c.attachment = saved;
    pjRenderActivity();
    showToast('error', '❌', 'Não deu pra remover: ' + (e?.message || 'erro'));
    return;
  }
  _pjDeleteStorageFile(saved.url);
  showToast('success', '🗑️', isImg ? 'Foto removida' : 'Arquivo removido');
}

async function pjDeleteComment(commentId) {
  const c = pjComments.find(x => x.id === commentId);
  if (!c) return;
  const replies = pjComments.filter(x => x.parentId === commentId);
  const ok = await pjConfirmDanger({
    icon: '🗑️',
    title: 'Excluir comentário',
    message: replies.length
      ? `${pjGetFirstName()}, o comentário e ${replies.length === 1 ? 'a resposta dele' : `as ${replies.length} respostas dele`} vão ser apagados.`
      : `${pjGetFirstName()}, tem certeza que quer apagar esse comentário?`,
    confirmLabel: 'Sim, apagar',
    cancelLabel: 'Cancelar',
  });
  if (!ok) return;
  _pjDeleteCommentDocs([c, ...replies]);
}

async function _pjDeleteCommentDocs(list) {
  const ids = new Set(list.map(x => x.id));
  const before = pjComments;
  pjComments = pjComments.filter(x => !ids.has(x.id));
  pjRenderActivity();
  try {
    const batch = _db.batch();
    list.forEach(x => batch.delete(pjC('pj_comments').doc(x.id)));
    await batch.commit();
  } catch (e) {
    pjComments = before;
    pjRenderActivity();
    showToast('error', '❌', 'Não deu pra excluir: ' + (e?.message || 'erro'));
    return;
  }
  list.forEach(x => _pjDeleteStorageFile(x.attachment?.url));
  showToast('success', '🗑️', list.length > 1 ? 'Comentário e respostas excluídos' : 'Comentário excluído');
}

function pjRenderActivityLogItem(a) {
  if (!a) return '';
  const m = pjMembers.find(x => x.uid === a.by);
  const who = a.by === 'revisor' ? 'Max' : (m?.name || m?.email || 'Alguém');
  const time = a.ts ? pjRelTime(new Date(a.ts)) : '';
  const PRIO_LABEL = { urgent:'Urgente', high:'Alta', medium:'Média', low:'Baixa' };

  let icon = 'pencil';
  let body = '';

  if (a.type === 'status') {
    icon = 'swap';
    const fromTxt = a.fromName ? `<span class="pj-log-pill" style="--c:${a.fromColor||'#94a3b8'}">${escHtml(a.fromName)}</span>` : '<em>sem status</em>';
    const toTxt   = a.toName   ? `<span class="pj-log-pill" style="--c:${a.toColor||'#94a3b8'}">${escHtml(a.toName)}</span>`     : '<em>sem status</em>';
    body = `mudou status de ${fromTxt} pra ${toTxt}`;
  } else if (a.type === 'priority') {
    icon = 'flag';
    const fromTxt = a.from ? `<span class="pj-priority ${a.from}">${PRIO_LABEL[a.from]||a.from}</span>` : '<em>nenhuma</em>';
    const toTxt   = a.to   ? `<span class="pj-priority ${a.to}">${PRIO_LABEL[a.to]||a.to}</span>`         : '<em>nenhuma</em>';
    body = `mudou prioridade de ${fromTxt} pra ${toTxt}`;
  } else if (a.type === 'due') {
    icon = 'calendar';
    const fromTxt = a.from ? `<strong>${escHtml(typeof pjFmtDateShort==='function' ? pjFmtDateShort(a.from) : a.from)}</strong>` : '<em>sem data</em>';
    const toTxt   = a.to   ? `<strong>${escHtml(typeof pjFmtDateShort==='function' ? pjFmtDateShort(a.to)   : a.to)}</strong>`   : '<em>sem data</em>';
    body = `mudou vencimento de ${fromTxt} pra ${toTxt}`;
  } else if (a.type === 'duetime') {
    icon = 'clock';
    const fromTxt = a.from ? `<strong>${escHtml(a.from)}</strong>` : '<em>sem horário</em>';
    const toTxt   = a.to   ? `<strong>${escHtml(a.to)}</strong>`   : '<em>sem horário</em>';
    body = `ajustou horário de ${fromTxt} pra ${toTxt}`;
  } else if (a.type === 'title') {
    icon = 'pencil';
    body = `renomeou para <strong>${escHtml(a.to||'(vazio)')}</strong>`;
  } else if (a.type === 'assignee') {
    icon = 'user';
    const added = (a.added||[]).map(uid => {
      const mm = pjMembers.find(x => x.uid === uid);
      return `<strong>${escHtml(mm?.name || mm?.email || 'alguém')}</strong>`;
    });
    const removed = (a.removed||[]).map(uid => {
      const mm = pjMembers.find(x => x.uid === uid);
      return `<strong>${escHtml(mm?.name || mm?.email || 'alguém')}</strong>`;
    });
    const parts = [];
    if (added.length)   parts.push(`atribuiu para ${added.join(', ')}`);
    if (removed.length) parts.push(`removeu ${removed.join(', ')}`);
    body = parts.join(' e ') || 'mexeu nas atribuições';
  } else if (a.type === 'created') {
    icon = 'plusc';
    body = 'criou a tarefa';
  } else if (a.type === 'attach') {
    icon = 'clip';
    if (a.action === 'add') body = `anexou <strong>${escHtml(a.name||'arquivo')}</strong>`;
    else if (a.action === 'remove') body = `removeu o anexo <strong>${escHtml(a.name||'arquivo')}</strong>`;
    else body = `mexeu nos anexos`;
  } else {
    body = `fez uma alteração (${escHtml(a.type||'')})`;
  }

  return `<div class="pj-activity-log-item" title="${time}">
    <span class="pj-activity-log-icon" aria-hidden="true">${tjIco(icon, 14)}</span>
    <span class="pj-activity-log-body">
      <strong>${escHtml(who)}</strong> ${body}
    </span>
    <span class="pj-activity-log-time">${time}</span>
  </div>`;
}

function pjRenderActivity() {
  const el = document.getElementById('pjActivityList');
  if (!el) return;
  // CRÍTICO: filtra por tarefa atual ANTES de tudo, pra blindar contra
  // comentário de outra tarefa vazar (ex: snapshot atrasado, optimistic
  // push antigo, etc).
  const tid = pjCurrentTaskId;
  const top = pjComments.filter(c => !c.parentId && c.taskId === tid);
  // Mescla: comentários top-level + log de mudanças (task.activity), ordenado por ts
  const task = pjAllTasks.find(x => x.id === tid);
  // 🛡️ Defesa contra log polui­do (cópia/recorrência antigas que compartilharam
  // referência do array activity): filtra entradas com ts ANTERIOR à criação
  // da tarefa atual. Uma tarefa não pode ter histórico antes de existir.
  let taskCreatedMs = 0;
  if (task?.createdAt) {
    if (task.createdAt.toMillis) taskCreatedMs = task.createdAt.toMillis();
    else if (task.createdAt.toDate) taskCreatedMs = task.createdAt.toDate().getTime();
    else if (typeof task.createdAt === 'number') taskCreatedMs = task.createdAt;
  }
  const activityLog = (Array.isArray(task?.activity) ? task.activity : [])
    // ts >= criação da tarefa (com 5s de tolerância) — uma tarefa não pode ter
    // histórico ANTES de existir; se tiver, é lixo de bug antigo
    .filter(a => !taskCreatedMs || (a.ts || 0) >= taskCreatedMs - 5000)
    // Se a entrada tiver taskId explícito, deve bater com a task atual
    // (defesa contra activity vazado de cópia/recorrência antigas)
    .filter(a => !a.taskId || a.taskId === tid);
  const merged = [
    ...top.map(c => ({
      _kind: 'comment',
      _ts: c.createdAt?.toMillis ? c.createdAt.toMillis()
         : (c.createdAt?.toDate ? c.createdAt.toDate().getTime() : 0),
      data: c
    })),
    ...activityLog.map(a => ({ _kind:'log', _ts: a.ts || 0, data: a })),
  ].sort((a, b) => (a._ts || 0) - (b._ts || 0));

  const items = merged.map(it => {
    if (it._kind === 'comment') return pjRenderActivityComment(it.data, false);
    return pjRenderActivityLogItem(it.data);
  }).join('');

  el.innerHTML = items || `<div class="pj-activity-empty">
    <span class="pj-activity-empty-icon">${tjIco('msg', 22)}</span>
    <span class="pj-activity-empty-title">Sem atividade ainda</span>
    <span>Escreva o primeiro comentário.</span>
  </div>`;
  // Contador da aba "Conversa" (celular): comentários + respostas dessa tarefa
  const cnt = document.getElementById('pjMTabCount');
  if (cnt) {
    const n = pjComments.filter(c => c.taskId === tid).length;
    cnt.textContent = n ? String(n) : '';
  }
  if (pjReplyTo) {
    const target = pjComments.find(c => c.id === pjReplyTo);
    const banner = document.getElementById('pjReplyBanner');
    if (banner) {
      const m = target ? pjMembers.find(mm => mm.uid === target.userId) : null;
      banner.style.display = target ? 'flex' : 'none';
      if (target) banner.innerHTML = `${tjIco('reply', 15)} Respondendo a <strong>${escHtml(m?.name||m?.email||'Alguém')}</strong> <button onclick="pjCancelReply()" title="Cancelar resposta" aria-label="Cancelar resposta">${tjIco('x', 16)}</button>`;
    }
  } else {
    const banner = document.getElementById('pjReplyBanner');
    if (banner) banner.style.display = 'none';
  }
}

let pjPendingAttachment = null;

async function pjSendComment() {
  const input = document.getElementById('pjCommentInput');
  const text = input?.value.trim();
  if (!text && !pjPendingAttachment) return;
  if (!pjCurrentTaskId) return;
  const uid = _auth?.currentUser?.uid || _currentUser?.uid;
  const senderMember = pjMembers.find(m => m.uid === uid);
  const senderName = senderMember?.name || senderMember?.email || _currentUser?.displayName || _currentUser?.email || 'Alguém';
  const data = { taskId:pjCurrentTaskId, userId:uid, text:text||'', type:'comment', createdAt:pjNow() };
  if (pjPendingAttachment) data.attachment = pjPendingAttachment;
  if (pjReplyTo) data.parentId = pjReplyTo;
  // Optimistic local update (funciona em demo/offline)
  pjComments.push({ ...data, id:'c_'+Date.now(), createdAt:{ toDate:()=>new Date(), toMillis:()=>Date.now() } });
  pjReplyTo = null;
  pjRenderActivity();
  if (input) { input.value = ''; input.style.height = 'auto'; }
  pjClearAttach();
  // Detectar @menções e criar notificações
  if (text) pjProcessMentionNotifs(text, senderName, uid);
  if (text && /(^|\s)@(max|revisor)\b/i.test(text)) pjRevisar(data.taskId, 'mencao', text.slice(0, 500));
  // Webhook de comentário
  const task = pjAllTasks.find(t => t.id === pjCurrentTaskId);
  if (task) pjFireWebhook('comment.added', { ...pjTaskPayload(task), comment: { text: text||'', author: senderName } });
  try { await pjC('pj_comments').add(data); } catch(e){}
}

const PJ_REV_OK = ['image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'];

const PJ_REV_AVATAR = '<div class="pj-avatar pj-avatar-rev" title="Max" aria-hidden="true"></div>';

const pjRevDocs = new Map(), pjRevVisto = new Map();

let pjRevDesde = 0;

function pjRevMime(a) {
  let t = String(a?.type || '').toLowerCase().split(';')[0].trim();
  if (!t || t === 'application/octet-stream') {
    const ext = String(a?.name || '').toLowerCase().split('.').pop();
    t = { png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', webp:'image/webp', pdf:'application/pdf', gif:'image/gif', heic:'image/heic' }[ext] || t;
  }
  return t === 'image/jpg' ? 'image/jpeg' : t;
}

const pjRevMs = v => !v ? 0 : typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) || 0
  : v.toMillis ? v.toMillis() : v.toDate ? +v.toDate() : ((v.seconds ?? v._seconds) || 0) * 1000;

const pjRevK = a => a.url ? String(a.url).slice(-48) : 'd' + pjRevMs(a.uploadedAt) + String(a.name || '').slice(0, 30);

const pjRevAtivo = p => !!p && ['novo', 'fila', 'rodando'].includes(p.estado);

function pjRevSel(task) {
  const itens = (Array.isArray(task?.attachments) ? task.attachments : []).filter(a => !a.tempId && !a.uploading && PJ_REV_OK.includes(pjRevMime(a)));
  const resp = task?.assignees || [], soResp = itens.some(a => resp.includes(a.uploadedBy));
  const boas = itens.filter(a => (a.url || a.dataUrl) && (a.size || 0) <= 15 * 1024 * 1024 && !(soResp && a.uploadedBy && !resp.includes(a.uploadedBy)));
  const feitas = new Set((pjRevDocs.get(task?.id)?.artes || []).map(x => x.k));
  return { itens, boas, novas: boas.filter(a => !feitas.has(pjRevK(a))) };
}

function pjRevFalta(task) {
  const resp = task?.assignees || [], desde = Math.max(pjRevDesde, Date.now() - 45 * 864e5);
  return pjRevSel(task).novas.some(a => pjRevMs(a.uploadedAt) >= desde && (!resp.length || resp.includes(a.uploadedBy)));
}

function pjRevSeloHtml(task) {
  const s = pjRevSel(task);
  return pjRevDocs.get(task.id)?.artes?.length && s.boas.length && !s.novas.length
    ? `<span class="pj-rev-selo" title="As artes desta tarefa já passaram pelo Max">${pjlIco('checksq', 12)}Revisado</span>` : '';
}

function pjRevBotao(taskId) {
  const b = document.getElementById('pjRevisorBtn');
  if (!b) return;
  const task = pjAllTasks.find(t => t.id === taskId), s = pjRevSel(task), d = pjRevDocs.get(taskId), p = d?.pedido, ativo = pjRevAtivo(p);
  b.hidden = !s.itens.length;
  b.classList.toggle('carregando', ativo);
  b.setAttribute('aria-busy', ativo ? 'true' : 'false');
  b.querySelector('span').textContent = p?.estado === 'rodando' ? 'Revisando' : ativo ? 'Na fila'
    : d?.artes?.length && s.boas.length && !s.novas.length ? 'Revisar de novo' : 'Chamar o Max';
  const ponto = b.querySelector('.pj-rev-ponto');
  if (ponto) ponto.hidden = ativo || !pjRevFalta(task);
}

function pjRevOuvir() {
  pjRevDocs.clear();
  pjC('app_config').doc('revisor').get().then(s => { pjRevDesde = pjRevMs(s.data()?.desde); pjScheduleRender(); }).catch(() => {});
  let primeiro = true;
  return pjC('pj_revisor').where('atualizado', '>=', new Date(Date.now() - 45 * 864e5)).onSnapshot(snap => {
    snap.docChanges().forEach(ch => {
      if (ch.type === 'removed') { pjRevDocs.delete(ch.doc.id); return; }
      pjRevAplicar(ch.doc.id, ch.doc.data({ serverTimestamps: 'estimate' }), primeiro);
    });
    primeiro = false;
    pjScheduleRender();
  }, e => console.warn('[pj] pj_revisor', e.code));
}

function pjRevAplicar(taskId, d, primeiro) {
  pjRevDocs.set(taskId, d);
  if (taskId === pjCurrentTaskId) pjRevBotao(taskId);
  const p = d?.pedido, eu = _auth?.currentUser?.uid || _currentUser?.uid;
  if (!p || !eu || p.uid !== eu) return;
  const chave = p.estado + '|' + pjRevMs(p.criadoEm) + '|' + (p.qtd || 0) + '|' + (p.tentativa || 0);
  if (pjRevVisto.get(taskId) === chave) return;
  pjRevVisto.set(taskId, chave);
  if (primeiro && !['novo', 'fila', 'rodando', 'espera'].includes(p.estado)) return;
  const task = pjAllTasks.find(t => t.id === taskId), nome = escHtml(task?.title || 'Tarefa');
  const qtd = p.qtd ? `${p.qtd} ${p.qtd === 1 ? 'arte' : 'artes'}` : 'as artes', ante = p.tipo === 'auto' ? 'Revisão automática' : 'Revisão';
  if (p.estado === 'novo') pjRevAviso(taskId, 'rodando', 'Pedindo a revisão', nome);
  else if (p.estado === 'fila') pjRevAviso(taskId, 'rodando', 'Na fila do Max', nome, 'Ele começa assim que terminar a revisão anterior.');
  else if (p.estado === 'espera') pjRevAviso(taskId, 'espera', `O Max vai revisar ${qtd}`, nome, escHtml(p.msg || 'Começa em alguns segundos.'));
  else if (p.estado === 'rodando') pjRevAviso(taskId, 'rodando', `Revisando ${qtd}`, nome, 'Leva 1 a 2 minutos. Pode fechar o app, o comentário aparece aqui na tarefa.');
  else if (p.estado === 'pronto') pjRevAviso(taskId, 'pronto',
    p.igual ? 'Não revisei de novo' : `${ante} pronta: ${p.total ? `${p.total} ${p.total === 1 ? 'erro' : 'erros'} pra corrigir` : 'nenhum erro encontrado'}`, nome,
    p.igual ? 'As artes são iguais às que já foram revisadas.' : [p.volta ? `A tarefa voltou pra ${escHtml(p.volta)}.` : '', p.faltou ? `${p.faltou} ${p.faltou === 1 ? 'arte ficou' : 'artes ficaram'} sem revisão.` : ''].filter(Boolean).join(' '));
  else if (p.estado === 'erro') pjRevAviso(taskId, 'erro', `${ante} não terminou`, nome, escHtml(p.msg || 'Tente de novo em alguns minutos.'));
  else if (p.estado === 'pulado') pjRevAvisoFechar(taskId);
}

async function pjRevisar(taskId = pjCurrentTaskId, tipo = 'manual', texto = '') {
  if (!taskId) return;
  const antes = pjRevDocs.get(taskId), task = pjAllTasks.find(t => t.id === taskId), nome = escHtml(task?.title || 'Tarefa');
  if (pjRevAtivo(antes?.pedido)) { showToast('warn', '', tipo === 'mencao' ? 'O Max já está revisando esta tarefa. Chame de novo quando ele terminar.' : 'A revisão desta tarefa já está na fila.', 5000); return; }
  if (!pjRevSel(task).itens.length) { showToast('warn', '', 'Nenhuma arte em imagem ou PDF pra revisar.', 5000); return; }
  const uid = _auth?.currentUser?.uid || _currentUser?.uid;
  const pedido = { uid, tipo, estado: 'novo', criadoEm: pjNow(), ...(texto ? { texto } : {}) };
  pjRevAplicar(taskId, { ...(antes || {}), pedido: { ...pedido, criadoEm: Date.now() } }, false);
  setTimeout(() => { const p = pjRevDocs.get(taskId)?.pedido;
    if (p?.estado === 'novo' && p.uid === uid) pjRevAviso(taskId, 'espera', 'O Max ainda não pegou o pedido', nome, 'Assim que ele voltar, revisa e comenta aqui.'); }, 45000);
  // atualizado com a hora do aparelho: hora do servidor pendente não entra no where('atualizado','>=') local
  try { await pjC('pj_revisor').doc(taskId).set({ pedido, atualizado: new Date() }, { mergeFields: ['pedido', 'atualizado'] }); }
  catch (e) {
    if (antes) pjRevDocs.set(taskId, antes); else pjRevDocs.delete(taskId);
    pjRevVisto.delete(taskId);
    if (taskId === pjCurrentTaskId) pjRevBotao(taskId);
    pjRevAviso(taskId, 'erro', 'Não consegui pedir a revisão', nome, escHtml(e?.message || String(e)));
  }
}

async function pjRevResolver(cb, id, k) {
  const li = cb.closest('li'), c = pjComments.find(x => x.id === id), FV = firebase.firestore.FieldValue, on = cb.checked;
  const marca = v => { li?.classList.toggle('ok', v); if (c?.revisor) { const r = new Set(c.revisor.resolvidos || []); v ? r.add(k) : r.delete(k); c.revisor.resolvidos = [...r]; } };
  marca(on);
  try { await pjC('pj_comments').doc(id).update({ 'revisor.resolvidos': on ? FV.arrayUnion(k) : FV.arrayRemove(k) }); }
  catch (e) { cb.checked = !on; marca(!on); showToast('error', '', 'Não consegui marcar o ponto: ' + escHtml(e?.message || String(e)), 6000); }
}

function pjProcessMentionNotifs(text, senderName, senderUid) {
  const regex = /@([\w\u00C0-\u017F.\-]+)/g;
  let match;
  const task = pjAllTasks.find(t => t.id === pjCurrentTaskId);
  const taskTitle = task?.title || 'uma tarefa';
  const mentioned = new Set();
  while ((match = regex.exec(text)) !== null) {
    const handle = match[1].toLowerCase();
    // Find member by name or email prefix
    const member = pjMembers.find(m =>
      (m.name||'').toLowerCase().replace(/\s+/g,'') === handle ||
      (m.name||'').toLowerCase().split(' ')[0] === handle ||
      (m.email||'').toLowerCase().split('@')[0] === handle
    );
    // Só notifica se achou o membro com UID válido — sem UID não dá pra
    // entregar a notif via listener (forUid precisa ser UID real)
    if (!member || !member.uid) continue;
    const targetUid = member.uid;
    if (mentioned.has(targetUid)) continue;
    mentioned.add(targetUid);
    pjAddNotification({
      type: 'mention',
      title: `${senderName} te mencionou`,
      subtitle: `"${text.slice(0,60)}${text.length>60?'…':''}" em "${taskTitle}"`,
      excerpt: text.slice(0, 200),
      taskTitle,
      taskId: pjCurrentTaskId,
      forUid: targetUid,
      senderUid,
      senderName,
    });
  }
}

function pjMd(text) {
  if (!text) return '';
  let s = escHtml(text);
  // headings #, ##, ###
  s = s.replace(/^### (.+)$/gm, '<h4>$1</h4>')
       .replace(/^## (.+)$/gm, '<h3>$1</h3>')
       .replace(/^# (.+)$/gm, '<h2>$1</h2>');
  // bold ** **, italic * *, code ` `
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
       .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
       .replace(/`([^`\n]+)`/g, '<code>$1</code>');
  // links [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, t, u) => /^(https?:\/\/|mailto:|tel:)/i.test(u.replace(/[\u0000- \u007f]/g, '')) ? `<a href="${u.trim()}" target="_blank" rel="noopener">${t}</a>` : t);
  // simple bullet lists
  s = s.replace(/(^|\n)([-*] .+(?:\n[-*] .+)*)/g, (m, p, list) => {
    const items = list.split(/\n/).map(x => x.replace(/^[-*] /, '')).map(x => `<li>${x}</li>`).join('');
    return p + '<ul>' + items + '</ul>';
  });
  // @mentions
  s = s.replace(/(^|[\s(>])@([\wÀ-ſ.\-]+)/g, '$1<span class="pj-mention">@$2</span>');
  // line breaks
  s = s.replace(/\n/g, '<br>');
  return s;
}

let pjReplyTo = null;

function pjStartReply(commentId) {
  pjReplyTo = commentId;
  const inp = document.getElementById('pjCommentInput');
  if (inp) { inp.focus(); }
  pjRenderActivity();
}

function pjCancelReply() { pjReplyTo = null; pjRenderActivity(); }

async function pjToggleReaction(commentId, emoji) {
  const c = pjComments.find(x => x.id === commentId); if (!c) return;
  const uid = _auth.currentUser?.uid || _currentUser?.uid; if (!uid) return;
  c.reactions = c.reactions || {};
  c.reactions[emoji] = c.reactions[emoji] || [];
  const i = c.reactions[emoji].indexOf(uid);
  if (i >= 0) c.reactions[emoji].splice(i, 1); else c.reactions[emoji].push(uid);
  if (!c.reactions[emoji].length) delete c.reactions[emoji];
  pjRenderActivity();
  try { await pjC('pj_comments').doc(commentId).update({ reactions: c.reactions }); } catch(e){}
}

function pjShowReactionPicker(ev, commentId) {
  ev.stopPropagation();
  pjShowPopupMenu(ev, [
    { id:'👍', label:'👍 Curtir' },
    { id:'❤️', label:'❤️ Amar' },
    { id:'😄', label:'😄 Sorrir' },
    { id:'🎉', label:'🎉 Celebrar' },
    { id:'🚀', label:'🚀 Bombar' },
  ], null, (id) => pjToggleReaction(commentId, id));
}

async function pjUpdateTask(taskId, data) {
  // Snapshot pra log de atividade + transição de bucket
  const _prevTask = pjAllTasks.find(t => t.id === taskId);
  const _prevStatusId = _prevTask?.statusId;
  const _prev = {
    priority:  _prevTask?.priority  || null,
    dueDate:   _prevTask?.dueDate   || null,
    dueTime:   _prevTask?.dueTime   || null,
    title:     _prevTask?.title     || '',
    assignees: Array.isArray(_prevTask?.assignees) ? [..._prevTask.assignees] : [],
  };
  // Optimistic local update
  const idx = pjAllTasks.findIndex(t=>t.id===taskId);
  if (idx >= 0) pjAllTasks[idx] = {...pjAllTasks[idx], ...data};
  for (const lid in pjTasks) {
    const i = pjTasks[lid].findIndex(t => t.id === taskId);
    if (i >= 0) pjTasks[lid][i] = { ...pjTasks[lid][i], ...data };
  }
  // Transição de status: completedAt + popup + recorrência + webhook task.completed
  let _stTrans = { willClose:false, wasClosed:false };
  if (data.statusId && data.statusId !== _prevStatusId) {
    const tNow = pjAllTasks.find(x => x.id === taskId);
    _stTrans = pjAfterStatusChange(tNow, _prevStatusId, data.statusId);
  }
  // Log de mudanças por campo (não inclui status — pjAfterStatusChange já loga)
  try {
    if ('priority' in data && data.priority !== _prev.priority) {
      pjLogActivity(taskId, { type:'priority', from:_prev.priority, to:data.priority || null });
    }
    if ('dueDate' in data && data.dueDate !== _prev.dueDate) {
      pjLogActivity(taskId, { type:'due', from:_prev.dueDate, to:data.dueDate || null });
    }
    if ('dueTime' in data && data.dueTime !== _prev.dueTime) {
      pjLogActivity(taskId, { type:'duetime', from:_prev.dueTime, to:data.dueTime || null });
    }
    if ('title' in data && (data.title || '') !== _prev.title) {
      pjLogActivity(taskId, { type:'title', from:_prev.title, to:data.title || '' });
    }
    if ('assignees' in data && Array.isArray(data.assignees)) {
      const prevSet = new Set(_prev.assignees);
      const newSet  = new Set(data.assignees);
      const added   = data.assignees.filter(u => !prevSet.has(u));
      const removed = _prev.assignees.filter(u => !newSet.has(u));
      if (added.length || removed.length) {
        pjLogActivity(taskId, { type:'assignee', added, removed });
      }
      // 🔔 Cria notificação no Firestore pra cada usuário recém-atribuído
      // (que NÃO seja o próprio remetente). O listener do destinatário
      // vai pegar e tocar som + atualizar sino.
      const myUid = _auth?.currentUser?.uid || _currentUser?.uid;
      const me = pjMembers.find(m => m.uid === myUid);
      const senderName = me?.name || me?.email?.split('@')[0] || 'Alguém';
      const t = pjAllTasks.find(x => x.id === taskId);
      const taskTitle = t?.title || 'uma tarefa';
      const listName = pjLists.find(l => l.id === t?.listId)?.name || '';
      added.forEach(targetUid => {
        if (targetUid === myUid) return; // não notifica a si mesmo
        pjAddNotification({
          type: 'assigned',
          title: `${senderName} te atribuiu a "${taskTitle}"`,
          subtitle: listName,
          taskId,
          forUid: targetUid,
          senderUid: myUid,
          senderName,
        });
        // Manda WhatsApp pro celular cadastrado (se tiver)
        try { fgNotifyWhatsAppTaskAssigned(targetUid, t); } catch(_) {}
      });
    }
  } catch(_) {}
  // Fire webhook for status change
  if (data.statusId) {
    const t = pjAllTasks.find(x => x.id === taskId);
    if (t) pjFireWebhook('task.status_changed', { ...pjTaskPayload(t), previousStatusId: _prevStatusId });
  }
  // Fire webhook for assignee change
  if (data.assignees) {
    const t = pjAllTasks.find(x => x.id === taskId);
    if (t) pjFireWebhook('task.assigned', pjTaskPayload(t));
  }
  // Persistência: inclui completedAt/archived se houve transição
  const persist = {...data, updatedAt:pjNow()};
  if (_stTrans.willClose && !_stTrans.wasClosed) persist.completedAt = pjNow();
  else if (!_stTrans.willClose && _stTrans.wasClosed) {
    persist.completedAt = firebase.firestore.FieldValue.delete();
    persist.archived = firebase.firestore.FieldValue.delete();
  }
  if (_stTrans.extraFields) Object.assign(persist, _stTrans.extraFields);
  try { await pjC('pj_tasks').doc(taskId).update(persist); } catch(e){}
}

async function pjUpdateTaskField(taskId, fieldId, value) {
  const t = pjAllTasks.find(x=>x.id===taskId) || {};
  const vals = {...(t.customFieldValues||{}), [fieldId]: value};
  await pjUpdateTask(taskId, {customFieldValues: vals});
}

async function pjDuplicateTask(taskId) {
  const orig = pjAllTasks.find(t => t.id === taskId);
  if (!orig) return;
  const uid = _auth?.currentUser?.uid || _currentUser?.uid;
  const newId = (typeof pjId === 'function') ? pjId() : ('tk_' + Date.now());
  const copy = {
    ...orig,
    id: newId,
    title: (orig.title || 'Tarefa') + ' (cópia)',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    completedAt: null,
    archived: false,
    startedAt: null,
    timeEntries: [],
    order: Date.now(),
    createdBy: uid,
  };
  // 🛡️ CRÍTICO: o spread '...orig' compartilha REFERÊNCIA dos arrays
  // entre a cópia e a original. Qualquer push em uma vaza pra outra. Mesma
  // raiz do bug em pjSpawnNextRecurrence — limpa explicitamente.
  delete copy.activity;       // log fica só na original
  // Anexos: faz CÓPIA do array (não compartilha referência) — assim a
  // cópia tem seus próprios anexos mas começa com os da original
  if (Array.isArray(orig.attachments)) {
    copy.attachments = orig.attachments.map(a => ({...a}));
  } else {
    delete copy.attachments;
  }
  // Sanity: se algo escapou, garante array vazio em activity
  if (Array.isArray(copy.activity)) copy.activity = [];

  // Local first
  if (!pjTasks[copy.listId]) pjTasks[copy.listId] = [];
  pjTasks[copy.listId].push(copy);
  pjAllTasks = Object.values(pjTasks).flat();
  pjRenderMain(); pjRenderSidebar();
  showToast('Tarefa duplicada!', 'ok');
  // Persist
  try {
    const { id, ...data } = copy;
    // convert fake createdAt to Firestore
    data.createdAt = pjNow(); data.updatedAt = pjNow();
    // Garantia extra: nunca persiste activity da original na cópia
    delete data.activity;
    // attachments: persiste o array clonado (já é cópia independente)
    await pjC('pj_tasks').doc(newId).set(data);
  } catch(e) {}
  // Open the copy
  pjCloseTaskModal();
  setTimeout(() => pjOpenTask(newId), 80);
}

async function fgNotifyWhatsAppTaskAssigned(uid, task) {
  try {
    if (!uid || !task) return false;
    const m = (Array.isArray(pjMembers) ? pjMembers.find(x => x.uid === uid) : null);
    const email = m?.email;
    if (!email) return false;
    const myUid = _auth?.currentUser?.uid || _currentUser?.uid;
    const me = pjMembers.find(x => x.uid === myUid);
    const senderName = me?.name || me?.email?.split('@')[0] || 'Alguém';
    const listName = pjLists.find(l => l.id === task.listId)?.name || '';
    // Formata a data pra pt-BR
    let dueDate = task.dueDate || '';
    if (dueDate && /^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      const [y,mo,d] = dueDate.split('-');
      dueDate = `${d}/${mo}/${y}`;
    }
    const cfg = JSON.parse(localStorage.getItem('fg_live_backend') || '{}');
    const apiUrl = (cfg.url || 'https://fg-live.187-53-101-166.nip.io').replace(/\/+$/,'');
    const apiTok = cfg.token || (typeof getApiKey === 'function' ? getApiKey('live_token') : '') || '';
    const res = await fetch(apiUrl + '/notify/task-assigned', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiTok },
      body: JSON.stringify({
        assigneeEmail: email,
        title: task.title || '(sem título)',
        client: task.client || (typeof pjResolveTaskClient === 'function' ? pjResolveTaskClient(task) : ''),
        dueDate,
        dueTime: task.dueTime || '',
        senderName,
        listName,
      }),
    }).catch(e => { console.warn('[notifyWA] fetch falhou:', e.message); return null; });
    return !!(res && res.ok);
  } catch(e) { console.warn('[notifyWA]', e); return false; }
}

function pjIsDone(task) {
  if (!task) return false;
  const list = pjLists.find(l=>l.id===task.listId);
  const statuses = list?.statuses || PJ_DEFAULT_STATUSES;
  const st = statuses.find(s=>s.id===task.statusId);
  // Tarefa "concluída" = status pertence ao bucket 'closed'
  // (compat: pjStatusBucket infere bucket pra dados antigos)
  return st ? pjStatusBucket(st) === 'closed' : false;
}

function pjDateStr(d) {
  // CRÍTICO: usa data LOCAL (não UTC). toISOString() retorna UTC e
  // no fim do dia, em fusos negativos como BRT (-3), o UTC já está no
  // dia seguinte. Isso fazia tarefas criadas pra "hoje" virarem
  // "atrasadas" depois das 21h local. A data local é o que o usuário vê.
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function pjRelTime(date) { return pjNotifTime(date.getTime()); }

async function fgNotifyWhatsAppTaskAnalysis(task, newSt, list) {
  try {
    if (!task) { console.warn('[notifyAnalysis] sem task'); return false; }
    const uid = (Array.isArray(task.assignees) && task.assignees[0]) || null;
    const m = uid && Array.isArray(pjMembers) ? pjMembers.find(x => x.uid === uid) : null;
    console.log('[notifyAnalysis] enviando pra grupo | task:', task.title, '| responsavel:', m?.name || '(sem)', '| status:', newSt?.name);
    const myUid = _auth?.currentUser?.uid || _currentUser?.uid;
    const me = pjMembers.find(x => x.uid === myUid);
    const senderName = me?.name || me?.email?.split('@')[0] || 'Alguém';
    const cfg = JSON.parse(localStorage.getItem('fg_live_backend') || '{}');
    const apiUrl = (cfg.url || 'https://fg-live.187-53-101-166.nip.io').replace(/\/+$/,'');
    const apiTok = cfg.token || (typeof getApiKey === 'function' ? getApiKey('live_token') : '') || '';
    const res = await fetch(apiUrl + '/notify/task-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiTok },
      body: JSON.stringify({
        title: task.title || '(sem título)',
        client: task.client || (typeof pjResolveTaskClient === 'function' ? pjResolveTaskClient(task) : ''),
        listName: list?.name || pjLists.find(l => l.id === task.listId)?.name || '',
        assigneeName: m?.name || (m?.email ? m.email.split('@')[0] : ''),
        assigneeEmail: m?.email || '',
        senderName,
        statusName: newSt?.name || 'Análise',
      }),
    }).catch(e => { console.warn('[notifyAnalysis] fetch falhou:', e.message); return null; });
    return !!(res && res.ok);
  } catch(e) { console.warn('[notifyAnalysis]', e); return false; }
}

async function pjSendTaskWhatsApp(taskId, btn) {
  if (!taskId) return;
  const task = pjAllTasks.find(t => t.id === taskId);
  if (!task) { showToast('warn','⚠️','Tarefa não encontrada'); return; }
  const uid = (Array.isArray(task.assignees) && task.assignees[0]) || null;
  if (!uid) { showToast('warn','⚠️','Atribua um responsável antes de mandar'); return; }
  const m = pjMembers.find(x => x.uid === uid);
  if (!m?.email) { showToast('warn','⚠️','Responsável sem e-mail cadastrado'); return; }
  // Guarda o conteúdo do botão (ícone + rótulo) pra devolver depois
  const _btnHtml = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.textContent = 'Enviando'; }
  try {
    if (!(await fgNotifyWhatsAppTaskAssigned(uid, task))) throw new Error('o WhatsApp não respondeu');
    // Se estiver em status análise/revisão, avisa no grupo com o formato de análise
    const list = pjLists.find(l => l.id === task.listId);
    const statuses = list?.statuses || PJ_DEFAULT_STATUSES;
    const st = statuses.find(s => s.id === task.statusId);
    if (st && /an[aá]lise|revis[aã]o|review/i.test(st.name || '')) {
      if (!(await fgNotifyWhatsAppTaskAnalysis(task, st, list))) throw new Error('o grupo não recebeu');
    }
    showToast('success','📤','Mensagem enviada no WhatsApp');
  } catch(e) {
    console.warn('[pjSendTaskWhatsApp]', e);
    showToast('error','❌','Falha ao enviar: '+(e?.message||'erro'));
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = _btnHtml; }
  }
}
