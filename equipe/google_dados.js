/* google_dados.js: funções do módulo Google copiadas sem alteração do F&G atual (index.html, fg-v3.71.50, 79899f4).
   Chamadas ao Google, à IA e ao servidor saem iguais às do app antigo. Gerado por script, não editar à mão.
   O que fica de fora (tela, demonstração, aviso de saldo) está em google.js. */
function getClaudeKey() {
  // Prefere o config global; cai pra localStorage legacy se não houver
  return getApiKey('claude') || localStorage.getItem('claude_api_key') || localStorage.getItem('anthropicKey') || localStorage.getItem('claudeApiKey') || '';
}

const fgIaMes = (d = new Date()) => [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, String(d.getDate()).padStart(2, '0')];

function fgIaCusto(origem, d) {
  const u = d?.usage || {}, v = ((u.input_tokens || 0) + (u.output_tokens || 0) * 5) / 1e6;
  if (!(v > 0)) return;
  const [mes, dia] = fgIaMes(), FV = firebase.firestore.FieldValue, inc = n => FV.increment(n);
  pjC('pj_ia_custos').doc(mes).set({ usd: inc(v), chamadas: inc(1), dias: { [dia]: inc(v) }, por: { [origem]: { usd: inc(v), chamadas: inc(1) } },
    modelos: { [String(d.model || 'claude').replace(/\./g, '_')]: { usd: inc(v), chamadas: inc(1), entrada: inc(u.input_tokens || 0), saida: inc(u.output_tokens || 0) } }, em: FV.serverTimestamp() }, { merge: true })
    .catch(e => console.warn('[ia] gasto não gravou:', e?.message));
}

function mtrFmtLocalDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const GMB_RANK_KM_OPTIONS  = [0.5, 1, 1.5, 2, 3, 5, 8];

const GMB_RANK_GRID_OPTIONS = [3, 5, 7, 9, 11, 13, 15, 17, 21];

const GMB_RANK_ACC_OPTIONS  = ['Rápido','Médio','Preciso'];

function gmbRankGridPoints(centerLat, centerLng, gridSize, kmSpacing) {
  const half = Math.floor(gridSize / 2);
  const dLat = kmSpacing / 111; // ~111km por grau
  const dLng = kmSpacing / (111 * Math.cos(centerLat * Math.PI / 180));
  const pts = [];
  for (let row = -half; row <= half; row++) {
    for (let col = -half; col <= half; col++) {
      pts.push({ lat: centerLat + row * dLat, lng: centerLng + col * dLng, row, col });
    }
  }
  return pts;
}

function gmbRankColor(pos) {
  if (!pos || pos < 1) return '#6b7280';   // cinza: não rankeou
  if (pos <= 3)  return '#22c55e';          // verde: top 3
  if (pos <= 7)  return '#eab308';          // amarelo: 4-7
  if (pos <= 12) return '#f97316';          // laranja: 8-12
  return '#ef4444';                          // vermelho: 13+
}

async function gmbRankFetchPos(keyword, businessName, lat, lng) {
  const key = getApiKey('dataforseo');
  if (!key) return null;
  try {
    const auth = btoa(key);
    const body = JSON.stringify([{
      keyword,
      location_coordinate: `${lat.toFixed(6)},${lng.toFixed(6)},9km`,
      language_code: 'pt',
      device: 'desktop',
      depth: 20
    }]);
    const res = await fetch('https://api.dataforseo.com/v3/serp/google/maps/live/advanced', {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body
    });
    // Detecta billing insuficiente (status 402 ou código de erro DataForSEO)
    if (res.status === 402 || res.status === 403) {
      gmbShowBillingAlert('dataforseo');
      throw new Error('Créditos DataForSEO esgotados.');
    }
    const json = await res.json();
    const statusCode = json?.tasks?.[0]?.status_code;
    if (statusCode === 40006 || statusCode === 40015) { // insufficient funds / suspended
      gmbShowBillingAlert('dataforseo');
      throw new Error('Créditos DataForSEO insuficientes. Recarregue para continuar.');
    }
    const items = json?.tasks?.[0]?.result?.[0]?.items || [];
    const bn = (businessName || '').toLowerCase();
    const mapItems = items.filter(it => it.type === 'maps_search');
    const found = mapItems.find(it =>
      (it.title || '').toLowerCase().includes(bn.split(' ')[0].toLowerCase())
    );
    // Retorna posição + top 5 nomes para o popup de clique
    const top5 = mapItems.slice(0, 5).map(it => ({
      pos: it.rank_absolute,
      name: it.title || '-',
      rating: it.rating?.value || null,
      reviews: it.rating?.votes_count || null,
      isTarget: (it.title || '').toLowerCase().includes(bn.split(' ')[0].toLowerCase())
    }));
    return { pos: found ? found.rank_absolute : 20, top5 };
  } catch(e) { return { pos: null, top5: [] }; }
}

let _gmbToken = null;

let _gmbTokenExp = 0;

const GMB_ERROS = {
  nao_configurado: 'Falta ligar o acesso ao Google no servidor.',
  nao_conectado: 'Conecte a conta Google que cuida dos perfis dos clientes.',
  reconectar: 'O Google derrubou a conexão. Conecte de novo.',
  unauthorized: 'Só admin conecta o Google.',
};

async function gmbGetToken() {
  if (_gmbToken && _gmbTokenExp > Date.now()) return _gmbToken;
  const d = await _cwFetch('gmb-token', { method: 'POST', body: '{}' });
  _gmbToken = d.access_token;
  _gmbTokenExp = d.expires_at;
  return _gmbToken;
}

const GMB_MOTIVOS = {
  INVALID_TIME_SCHEDULE: 'O Google não aceitou o horário. Confira se um turno não passa por cima do outro no mesmo dia.',
  INVALID_HOURS_VALUE: 'O Google não aceitou um dos horários. Confira as horas de abertura e fechamento.',
  OVERLAPPED_SPECIAL_HOURS: 'Duas datas especiais caem no mesmo horário. Junte ou tire uma delas.',
  STALE_DATA: 'O Google mudou esse dado do perfil há pouco e agora só o dono consegue alterar, direto no painel do Google (business.google.com).',
  INVALID_URL: 'O Google não aceitou o link. Confira se ele abre no navegador.',
  URL_PROVIDER_NOT_ALLOWED: 'O Google não aceita links desse site nesse botão. Use o link do próprio restaurante.',
  ATTRIBUTE_PROVIDER_URL_NOT_ALLOWED: 'O Google não aceita link desse site no cardápio. Use o link do próprio restaurante.',
  ATTRIBUTE_NOT_AVAILABLE: 'O Google não libera esse campo pra categoria deste perfil.',
  INVALID_LOCATION_CATEGORY: 'A categoria do perfil não permite esse tipo de botão.',
  UNVERIFIED_LOCATION: 'O perfil ainda não foi verificado no Google. Depois da verificação os botões ficam liberados.',
  LINK_ALREADY_EXISTS: 'Esse link já está no perfil.',
  ALREADY_EXISTS: 'Isso já está no perfil do Google.',
  TOO_MANY_VALUES: 'O perfil já tem o máximo de botões desse tipo. Tire um antes de pôr outro.',
  SCALABLE_DEEP_LINK_INVALID_MULTIPLICITY: 'Esse site já tem um botão desse tipo no perfil. O Google aceita um link por site em cada tipo.',
  DELETED_LINK: 'Esse botão já saiu do perfil. Feche e abra o cartão Botões do perfil pra ver a lista atual.',
  LINK_DOES_NOT_EXIST: 'Esse botão já saiu do perfil. Feche e abra o cartão Botões do perfil pra ver a lista atual.',
  THROTTLED: 'O Google pediu um tempo antes de mudar este perfil de novo. Tente daqui a alguns minutos.',
};

async function gmbApi(url, opts = {}) {
  // o erro do token (com e.code) sai antes do fetch e passa direto pelo catch
  const r = await fetch(url, { ...opts, headers: { Authorization: 'Bearer ' + await gmbGetToken(), 'Content-Type': 'application/json' } })
    .catch(() => { throw new Error('Sem conexão com o Google. Confira a internet e tente de novo.'); });
  if (r.status === 401) { _gmbToken = null; throw new Error('O acesso ao Google venceu. Tente de novo.'); }
  if (r.status === 429) throw new Error('O Google ainda não liberou a cota da API, ou ela estourou neste minuto. Tente mais tarde.');
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) {
    console.warn('[Google]', r.status, d.error?.message);
    const info = d.error?.details?.find(x => x.reason) || {};
    const msg = r.status >= 500 ? 'O Google está instável agora. Tente de novo daqui a pouco.'
      : info.reason === 'SERVICE_DISABLED' ? `A ${info.metadata?.serviceTitle || info.metadata?.service || 'API'} está desligada no Google Cloud do projeto. Ligue em APIs e serviços e tente de novo.`
      : GMB_MOTIVOS[info.reason] || GMB_MOTIVOS[d.error?.status] || d.error?.details?.find(x => x.errorDetails)?.errorDetails[0]?.message || d.error?.message || `O Google respondeu ${r.status}`;
    throw Object.assign(new Error(msg), { status: r.status, motivo: info.reason });
  }
  return d;
}

const gmbV4 = (loc) => `https://mybusiness.googleapis.com/v4/${loc._account}/${loc.name}`;

const GMB_NUM_METRICAS = ['BUSINESS_IMPRESSIONS_MOBILE_SEARCH','BUSINESS_IMPRESSIONS_DESKTOP_SEARCH',
  'BUSINESS_IMPRESSIONS_MOBILE_MAPS','BUSINESS_IMPRESSIONS_DESKTOP_MAPS','CALL_CLICKS',
  'BUSINESS_DIRECTION_REQUESTS','WEBSITE_CLICKS','MESSAGING_CLICKS','BUSINESS_BOOKINGS','BUSINESS_FOOD_MENU_CLICKS'];

let _gmbNumCache = {};

const gmbGuardado = (k, fn) => _gmbNumCache[k] || (_gmbNumCache[k] = fn().catch(e => { delete _gmbNumCache[k]; throw e; }));

const gmbMaisDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return mtrFmtLocalDate(d); };

const gmbDiaMes = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7);

const gmbErroTexto = e => e?.status === 404
  ? 'O Google não achou este perfil. Se ele saiu da conta conectada, recarregue a página pra atualizar a lista.'
  : String(e?.message || e);

const gmbErroNumeros = (e, loc) => e?.status === 403 && loc?.metadata && !loc.metadata.hasVoiceOfMerchant
  ? 'O Google só mostra os números depois que o perfil é verificado. Verifique em business.google.com.'
  : e?.status === 403 ? 'O Google recusou os números deste perfil. Confira se a Business Profile Performance API está ligada no Google Cloud e se a conta conectada cuida do perfil.'
  : e?.status === 400 ? 'O Google não aceitou este período. Ele guarda os números só dos últimos 18 meses.'
  : gmbErroTexto(e);

const gmbUltimoDia = (dias, ate) => { const piso = gmbMaisDias(ate, -6); return Object.keys(dias).filter(d => d <= ate && d >= piso).sort().pop() || ate; };

function gmbSomar(dias, de, ate) {
  const t = {};
  for (const d in dias) if (d >= de && d <= ate) for (const m in dias[d]) t[m] = (t[m] || 0) + dias[d][m];
  const i = s => t['BUSINESS_IMPRESSIONS_' + s] || 0;
  const viewsSearch = i('MOBILE_SEARCH') + i('DESKTOP_SEARCH'), viewsMaps = i('MOBILE_MAPS') + i('DESKTOP_MAPS');
  return { viewsSearch, viewsMaps, views: viewsSearch + viewsMaps, mobile: i('MOBILE_SEARCH') + i('MOBILE_MAPS'),
    callClicks: t.CALL_CLICKS || 0, directionRequests: t.BUSINESS_DIRECTION_REQUESTS || 0, websiteClicks: t.WEBSITE_CLICKS || 0,
    messages: t.MESSAGING_CLICKS || 0, bookings: t.BUSINESS_BOOKINGS || 0, menuClicks: t.BUSINESS_FOOD_MENU_CLICKS || 0 };
}

const GMB_NUM_KPIS = [['views','Visualizações'],['callClicks','Ligações'],['directionRequests','Pedidos de rota'],['websiteClicks','Cliques no site'],
  ['messages','Mensagens',true],['bookings','Reservas',true],['menuClicks','Cliques no cardápio',true]];

const gmbNumFmt = n => Math.round(n).toLocaleString('pt-BR');

const gmbNumDelta = (a, b) => {
  if (!(b > 0)) return '';
  const p = Math.round((a - b) / b * 100);
  return `<span class="mtr-kpi-delta ${p > 0 ? 'up' : p < 0 ? 'down' : 'neutral'}">${p > 0 ? '+' : ''}${p}%</span>`;
};

function gmbCalcScore(loc, reviews) {
  let score = 0;
  if (loc.title) score += 10;
  if (loc.primaryPhone) score += 10;
  if (loc.websiteUri) score += 10;
  if (loc.regularHours?.periods?.length) score += 15;
  if (loc.profile?.description) score += 15;
  if (loc.storefrontAddress) score += 10;
  if (reviews && reviews.length > 0) {
    const answered = reviews.filter(r => r.reviewReply).length;
    const rate = answered / reviews.length;
    if (rate >= 0.8) score += 20;
    else if (rate >= 0.5) score += 10;
    else score += 0;
  } else {
    score += 10; // neutral
  }
  return Math.min(score, 100);
}

const GMB_MODELOS = {
  boa: '{oi}! Muito obrigado pela avaliação. Que bom que você gostou, te esperamos na próxima.\nEquipe {restaurante}',
  media: '{oi}! Obrigado por avaliar. Queremos que a próxima vez seja nota 5: se puder, conta pra gente o que faltou.\nEquipe {restaurante}',
  ruim: '{oi}. Sentimos muito, não é essa a experiência que queremos entregar. Chama a gente no telefone ou no WhatsApp, queremos entender o que houve e resolver.\nEquipe {restaurante}',
};

function gmbDateOnly(dtLocal) {
  // dtLocal = "2026-04-26T18:30" or "2026-04-26T00:00"
  const [d] = dtLocal.split('T');
  const [year, month, day] = d.split('-').map(Number);
  return { year, month, day };
}

function gmbTimeOnly(dtLocal) {
  const [, t] = dtLocal.split('T');
  const [hours, minutes] = (t||'00:00').split(':').map(Number);
  return { hours, minutes };
}

const gmbApagar = url => gmbApi(url, { method: 'DELETE' }).catch(e => { if (e?.status !== 404) throw e; });

const gmbPlural = (n, um, varios) => `${gmbNumFmt(n)} ${n === 1 ? um : varios}`;

const gmbUrlOk = u => /^https?:\/\//i.test(u || '');

const gmbImgOk = u => /^(https?:\/\/|blob:)/i.test(u || '');

const gmbIso = d => d ? `${d.year}-${String(d.month).padStart(2,'0')}-${String(d.day).padStart(2,'0')}` : '';

const gmbHm = t => `${String((t?.hours || 0) % 24).padStart(2,'0')}:${String(t?.minutes || 0).padStart(2,'0')}`;

const gmbHmObj = s => { const [hours, minutes] = s.split(':').map(Number); return { hours, minutes }; };

const gmbQuando = p => p.createTime ? new Date(p.createTime).toLocaleDateString('pt-BR') : '';

const GMB_POST_TIPO = { STANDARD: 'Novidade', EVENT: 'Evento', OFFER: 'Oferta' };

const GMB_POST_ESTADO = { LIVE: 'No ar', PROCESSING: 'Em análise', REJECTED: 'Recusado pelo Google' };

const gmbDiaHora = d => `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;

const GMB_AGENDADO = { agendado: 'Agendado', publicando: 'Saindo agora', falhou: 'Não saiu' };

const GMB_DIAS = [['MONDAY','Segunda'],['TUESDAY','Terça'],['WEDNESDAY','Quarta'],['THURSDAY','Quinta'],['FRIDAY','Sexta'],['SATURDAY','Sábado'],['SUNDAY','Domingo']];

const gmbFecha = (de, ate) => ({ vira: ate !== '00:00' && ate <= de, hora: ate === '00:00' ? { hours: 24 } : gmbHmObj(ate) });

function gmbHorPeriodos(dias) {
  return dias.flatMap((ts, i) => (ts || []).map(t => {
    const f = gmbFecha(t.de, t.ate);
    return { openDay: GMB_DIAS[i][0], openTime: gmbHmObj(t.de), closeDay: GMB_DIAS[f.vira ? (i + 1) % 7 : i][0], closeTime: f.hora };
  }));
}

function gmbEspPeriodo(x) {
  const dia = gmbDateOnly(x.data);
  if (x.fechado) return { startDate: dia, closed: true };
  const f = gmbFecha(x.de, x.ate);
  return { startDate: dia, openTime: gmbHmObj(x.de), endDate: f.vira ? gmbDateOnly(gmbMaisDias(x.data, 1)) : dia, closeTime: f.hora };
}

const GMB_FOTO_CAT = { FOOD_AND_DRINK: 'Comida e bebida', MENU: 'Cardápio', INTERIOR: 'Ambiente', EXTERIOR: 'Fachada', TEAMS: 'Equipe', AT_WORK: 'No trabalho', COVER: 'Capa', PROFILE: 'Foto do perfil', ADDITIONAL: 'Outras', LOGO: 'Logo', PRODUCT: 'Produto', COMMON_AREA: 'Área comum', ROOMS: 'Quartos' };

const gmbSubirFoto = (file, loc) => pjUploadToStorage(file, 'task_attachments/gmb-' + loc.name.split('/').pop()).catch(e => {
  throw new Error(e?.code === 'storage/unauthorized' ? 'O Firebase recusou a foto. A pasta das fotos do Google precisa ser liberada nas regras do Storage.' : 'A foto não subiu. Confira a internet e tente de novo.');
});

async function gmbFotoPreparar(f, livre) {
  let img;
  try {
    img = await createImageBitmap(f).catch(() => { throw new Error('Essa foto não abriu. Mande em JPG ou PNG.'); });
    if (!livre && Math.min(img.width, img.height) < 250) throw new Error('A foto precisa ter pelo menos 250 pixels de cada lado.');
    let file = f;
    if (!/^image\/(jpeg|png)$/.test(f.type) || f.size > 5 * 1024 * 1024) {
      const k = Math.min(1, 2400 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const blob = q => new Promise(r => cv.toBlob(r, 'image/jpeg', q));
      let b = await blob(0.88);
      if (b && b.size > 5 * 1024 * 1024) b = await blob(0.75);
      if (!b) throw new Error('Essa foto não abriu. Mande em JPG ou PNG.');
      file = new File([b], 'foto.jpg', { type: 'image/jpeg' });
    }
    if (!livre && file.size < 10240) throw new Error('A foto é leve demais pro Google, que pede pelo menos 10 KB. Mande uma com mais qualidade.');
    return file;
  } finally { img?.close?.(); }
}

const gmbPrecoLer = s => { const t = String(s || '').replace(/R\$|\s/g, ''); const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return t && isFinite(n) && n >= 0 ? n : NaN; };

const gmbPrecoGoogle = n => { const c = Math.round(n * 100); return { currencyCode: 'BRL', units: String(Math.floor(c / 100)), nanos: (c % 100) * 1e7 }; };

const gmbPrecoTela = p => p ? (Number(p.units || 0) + (p.nanos || 0) / 1e9).toFixed(2).replace('.', ',') : '';

const gmbRot = () => [{ displayName: '', languageCode: 'pt-BR' }];

function gmbMenuConferir(tk, menus) {
  for (const [mi, m] of menus.entries()) {
    const mn = m.labels?.[0]?.displayName;
    if (!mn) return 'Dê um nome pra cada cardápio, tipo Almoço ou Cardápio da casa.';
    if (!m.sections?.length) return `O cardápio ${mn} está sem seção. Coloque uma seção ou tire o cardápio.`;
    for (const [si, s] of m.sections.entries()) {
      const sn = s.labels?.[0]?.displayName;
      if (!sn) return `Dê um nome pra cada seção do cardápio ${mn}.`;
      if (!s.items?.length) return `A seção ${sn} está sem item. Coloque um item ou tire a seção.`;
      for (const [ii, it] of s.items.entries()) {
        const n = it.labels?.[0]?.displayName;
        if (!n) return `Dê um nome pra cada item da seção ${sn}.`;
        const txt = tk.txt.get(tk.menus[mi].sections[si].items[ii]) ?? '';
        // vazio tira o preço. A referência do Google marca price como obrigatório: se ele recusar, o catch de gmbSalvarCardapio explica
        if (!txt.trim()) { it.attributes = { ...it.attributes }; delete it.attributes.price; continue; }
        const preco = gmbPrecoLer(txt);
        if (isNaN(preco)) return `Confira o preço de ${n}. Use o formato 42,90.`;
        it.attributes = { ...it.attributes, price: gmbPrecoGoogle(preco) };
      }
    }
  }
  return '';
}

const GMB_BOTAO_TIPO = { FOOD_ORDERING: 'Fazer pedido', FOOD_DELIVERY: 'Delivery', FOOD_TAKEOUT: 'Retirada', DINING_RESERVATION: 'Reservar mesa', APPOINTMENT: 'Agendar', ONLINE_APPOINTMENT: 'Agendar online', SHOP_ONLINE: 'Comprar online' };

const CW_API = 'https://api.fogoegestao.com.br/api';

async function _cwToken() {
  const u = firebase.auth?.()?.currentUser;
  if (!u) throw new Error('Você precisa estar logado.');
  return u.getIdToken(false);
}

async function _cwFetch(path, opts = {}) {
  const token = await _cwToken();
  const r = await fetch(`${CW_API}/${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', 'x-firebase-id-token': token, ...(opts.headers || {}) },
  }).catch(() => { throw new Error("Sem conexão com o Google. Confira a internet e tente de novo."); });
  const json = await r.json().catch(() => ({}));
  // code: o Perfil no Google decide o texto pelo motivo (nao_conectado, reconectar)
  if (!r.ok || json.ok === false) throw Object.assign(new Error(json.mensagem || json.error || `Erro ${r.status}`), { code: json.error });
  return json;
}
