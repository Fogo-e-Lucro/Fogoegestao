/* metricas_dados.js: funções do módulo Métricas copiadas sem alteração do F&G atual (index.html, fg-v3.71.50, 79899f4).
   Leituras da Meta saem iguais às do app antigo (só GET, token do localStorage metaAccessToken). Gravam no Firestore só o
   instantâneo diário de seguidores (ig_follower_history). Contém o ID do app do Facebook e o endereço da troca de token,
   copiados por script. Gerado por script, não editar à mão. A tela está em metricas.js. */
const SP_APP_ID     = '1972040954188233';

const SP_OAUTH_EXCHANGE_URL = 'https://fg-oauth.187-53-101-166.nip.io/exchange';

const SP_SCOPES     = 'instagram_basic,instagram_manage_insights,instagram_content_publish,pages_read_engagement,pages_show_list,ads_read,business_management';

function getSpToken() { return localStorage.getItem('metaAccessToken') || getApiKey('meta_token') || ''; }

async function spExchangeForLongLived(shortToken) {
  // Client não faz mais o exchange direto — chama o VPS que guarda o secret.
  const r = await fetch(SP_OAUTH_EXCHANGE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ shortToken }),
  });
  const d = await r.json();
  if (!r.ok || d.error) throw new Error(d.error || 'Falha no exchange');
  return { token: d.token, expiresIn: d.expiresIn || 5184000 };
}

function mtrGetDateRange(days, offset = 0) {
  const until = new Date(); until.setDate(until.getDate() - offset);
  const since = new Date(until); since.setDate(since.getDate() - days);
  return { since: mtrFmtLocalDate(since), until: mtrFmtLocalDate(until) };
}

function mtrPorIg(chave) {
  try { return JSON.parse(localStorage.getItem(chave) || '{}') || {}; } catch (_) { return {}; }
}

function mtrGuardarPorIg(chave, igId, valor) {
  const m = mtrPorIg(chave);
  if (valor) m[igId] = valor; else delete m[igId];
  localStorage.setItem(chave, JSON.stringify(m));
}

function _mtrSplitIgRange(since, until) {
  const MAX = 30 * 24 * 60 * 60 * 1000; // 30 dias em ms
  // Parse LOCAL (sem Z) pra manter consistência com mtrFmtLocalDate:
  // se parsear em UTC e formatar em local, o dia sofre off-by-one em BRT.
  const start = new Date(since + 'T00:00:00').getTime();
  const end   = new Date(until + 'T00:00:00').getTime();
  if (isNaN(start) || isNaN(end) || end < start) return [{ since, until }];
  const chunks = [];
  let s = start;
  while (s <= end) {
    const e = Math.min(s + MAX - 86400000, end); // -1 dia pra não estourar 30 dias inclusivos
    chunks.push({ since: mtrFmtLocalDate(new Date(s)), until: mtrFmtLocalDate(new Date(e)) });
    s = e + 86400000;
  }
  return chunks;
}

async function _mtrSaveFollowerSnapshot(igId, count) {
  if (!igId || !count || count <= 0) return;
  if (typeof firebase === 'undefined' || !firebase.firestore) return;
  const today = mtrFmtLocalDate(new Date()); // YYYY-MM-DD local BRT
  const docId = `${igId}_${today}`;
  try {
    const ref = firebase.firestore().collection('ig_follower_history').doc(docId);
    const snap = await ref.get();
    if (snap.exists) return; // já salvo hoje, não sobrescreve
    await ref.set({
      igId,
      date: today,
      count: parseInt(count, 10),
      savedAt: new Date().toISOString(),
    });
  } catch(e) {
    console.warn('[fg] follower snapshot save failed:', e?.message || e);
  }
}

async function _mtrLoadFollowerHistory(igId, sinceDate, untilDate) {
  if (!igId) return [];
  if (typeof firebase === 'undefined' || !firebase.firestore) return [];
  try {
    const q = await firebase.firestore().collection('ig_follower_history')
      .where('igId', '==', igId)
      .where('date', '>=', sinceDate)
      .where('date', '<=', untilDate)
      .orderBy('date', 'asc')
      .get();
    return q.docs.map(d => d.data());
  } catch(e) {
    console.warn('[fg] follower history load failed:', e?.message || e);
    return [];
  }
}

async function mtrFetchIg(igId, token, since, until) {
  // 'reach' precisa ir como metric_type=total_value pra retornar dados em
  // qualquer período (com period=day, IG só retorna últimos ~30 dias).
  // 'follower_count' fica com period=day mesmo — não tem suporte a total_value
  // e o limite de 30 dias é uma restrição da API que não conseguimos contornar.
  const dayMetrics = 'follower_count';
  const totalMetrics = 'reach,accounts_engaged,total_interactions,profile_views,website_clicks,likes,comments,shares,saves,views,replies,reposts';
  const chunks = _mtrSplitIgRange(since, until);

  const result = {};
  let lastErr = null;
  let anyOk = false;

  // Para cada chunk de até 30 dias, busca em paralelo as duas chamadas.
  // Acumula no result global: 'values' concatenados (period=day), 'total' somado.
  for (const ch of chunks) {
    const url1 = `https://graph.facebook.com/v25.0/${igId}/insights?metric=${dayMetrics}&period=day&since=${ch.since}&until=${ch.until}&access_token=${token}`;
    const url2 = `https://graph.facebook.com/v25.0/${igId}/insights?metric=${totalMetrics}&metric_type=total_value&period=day&since=${ch.since}&until=${ch.until}&access_token=${token}`;
    let d1, d2;
    try {
      const [r1, r2] = await Promise.all([fetch(url1), fetch(url2)]);
      [d1, d2] = await Promise.all([r1.json(), r2.json()]);
    } catch(e) { lastErr = e; continue; }

    if (!d1.error) {
      anyOk = true;
      (d1.data || []).forEach(m => {
        const total = (m.values || []).reduce((s, v) => s + (v.value || 0), 0);
        if (!result[m.name]) result[m.name] = { total: 0, values: [] };
        result[m.name].total += total;
        result[m.name].values = result[m.name].values.concat(m.values || []);
      });
    } else { lastErr = d1.error; }

    if (!d2.error) {
      anyOk = true;
      (d2.data || []).forEach(m => {
        if (!result[m.name]) result[m.name] = { total: 0, values: [] };
        result[m.name].total += (m.total_value?.value ?? 0);
      });
    } else {
      // fallback per-métrica neste chunk
      await Promise.all(totalMetrics.split(',').map(async name => {
        try {
          const r = await fetch(`https://graph.facebook.com/v25.0/${igId}/insights?metric=${name}&metric_type=total_value&period=day&since=${ch.since}&until=${ch.until}&access_token=${token}`);
          const d = await r.json();
          if (!d.error && d.data?.[0]) {
            anyOk = true;
            if (!result[name]) result[name] = { total: 0, values: [] };
            result[name].total += (d.data[0].total_value?.value ?? 0);
          } else if (d.error) { lastErr = d.error; }
        } catch(e){ lastErr = e; }
      }));
    }
  }

  if (!anyOk && lastErr) throw new Error(lastErr.message || String(lastErr));

  // Perfil (followers_count, media_count) — não depende de período
  try {
    const pr = await fetch(`https://graph.facebook.com/v25.0/${igId}?fields=followers_count,media_count&access_token=${token}`);
    const pd = await pr.json();
    if (!pd.error) {
      result.followers_count = { total: pd.followers_count || 0, values: [] };
      result.media_count = { total: pd.media_count || 0, values: [] };
      // 📈 SALVA SNAPSHOT DIÁRIO (não bloqueia o render)
      _mtrSaveFollowerSnapshot(igId, pd.followers_count || 0).catch(()=>{});
    }
  } catch(e){}

  // 📈 Para períodos > 30d, sobrescreve follower_count (ganho) usando
  // histórico próprio do Firestore — contorna o limite de 30d da Meta API.
  try {
    const reqDays = Math.round((new Date(until + 'T00:00:00Z').getTime() - new Date(since + 'T00:00:00Z').getTime()) / 86400000);
    if (reqDays > 30) {
      const hist = await _mtrLoadFollowerHistory(igId, since, until);
      if (hist.length >= 2) {
        const first = hist[0].count;
        const last = hist[hist.length - 1].count;
        const gain = last - first;
        const histDays = Math.round((new Date(hist[hist.length-1].date + 'T00:00:00Z') - new Date(hist[0].date + 'T00:00:00Z')) / 86400000);
        const isPartial = histDays < reqDays - 3; // tolerância de 3 dias
        result.follower_count = {
          total: gain,
          values: hist.map(h => ({ end_time: h.date, value: h.count })),
          source: 'history',
          _histDays: histDays,
          _reqDays: reqDays,
          _partial: isPartial,
        };
      } else {
        // Sem histórico suficiente — marca dado da API (30d) como parcial
        if (!result.follower_count) result.follower_count = { total: 0, values: [] };
        result.follower_count._histDays = 0;
        result.follower_count._reqDays = reqDays;
        result.follower_count._partial = true;
        result.follower_count.source = 'api_partial';
      }
    }
  } catch(e) {
    console.warn('[fg] follower history override failed:', e?.message || e);
  }

  return result;
}

async function mtrFetchAdAccounts(token) {
  const r = await fetch(`https://graph.facebook.com/v25.0/me/adaccounts?fields=id,name,account_status,currency&access_token=${token}`);
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  return (d.data || []).filter(a => a.account_status === 1);
}

async function mtrFetchAds(adId, token, since, until) {
  const fields = [
    'spend','impressions','reach','clicks','unique_clicks','ctr','unique_ctr',
    'cpm','cpc','cpp','cost_per_unique_click','frequency',
    'inline_link_clicks','inline_link_click_ctr','outbound_clicks','outbound_clicks_ctr',
    'actions','action_values','cost_per_action_type',
    'purchase_roas','website_purchase_roas',
    'video_p25_watched_actions','video_p50_watched_actions','video_p75_watched_actions',
    'video_p95_watched_actions','video_p100_watched_actions','video_avg_time_watched_actions',
    'instagram_profile_visits'
  ].join(',');
  const timeRange = encodeURIComponent(JSON.stringify({ since, until }));
  const r = await fetch(`https://graph.facebook.com/v25.0/${adId}/insights?fields=${fields}&time_range=${timeRange}&access_token=${token}`);
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  return d.data?.[0] || null;
}

async function mtrFetchCampaignInsights(campaignId, token, since, until) {
  const fields = [
    'spend','impressions','reach','clicks','unique_clicks','ctr','unique_ctr',
    'cpm','cpc','cpp','cost_per_unique_click','frequency',
    'inline_link_clicks','inline_link_click_ctr','outbound_clicks','outbound_clicks_ctr',
    'actions','action_values','cost_per_action_type',
    'purchase_roas','website_purchase_roas',
    'video_p25_watched_actions','video_p50_watched_actions','video_p75_watched_actions',
    'video_p95_watched_actions','video_p100_watched_actions','video_avg_time_watched_actions',
    'instagram_profile_visits'
  ].join(',');
  const timeRange = encodeURIComponent(JSON.stringify({ since, until }));
  const r = await fetch(`https://graph.facebook.com/v25.0/${campaignId}/insights?fields=${fields}&time_range=${timeRange}&access_token=${token}`);
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  return d.data?.[0] || null;
}

async function mtrFetchCampaigns(adId, token, since, until) {
  const timeRange = encodeURIComponent(JSON.stringify({ since, until }));
  const insightFields = [
    'spend','impressions','reach','frequency','clicks','unique_clicks','ctr','unique_ctr',
    'cpm','cpc','cpp','cost_per_unique_click',
    'inline_link_clicks','inline_link_click_ctr','outbound_clicks','outbound_clicks_ctr',
    'actions','action_values','cost_per_action_type','cost_per_unique_action_type',
    'purchase_roas','website_purchase_roas',
    'video_p25_watched_actions','video_p50_watched_actions','video_p75_watched_actions',
    'video_p95_watched_actions','video_p100_watched_actions','video_avg_time_watched_actions',
    'quality_ranking','engagement_rate_ranking','conversion_rate_ranking',
    'instagram_profile_visits',
    'instagram_profile_follow',
    'objective','date_start','date_stop'
  ].join(',');
  const fields = `id,name,status,objective,daily_budget,lifetime_budget,effective_status,insights.time_range(${timeRange}){${insightFields}}`;
  const r = await fetch(`https://graph.facebook.com/v25.0/${adId}/campaigns?fields=${fields}&limit=50&access_token=${token}`);
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  return (d.data || []).map(c => ({
    id: c.id, name: c.name, status: c.status, objective: c.objective,
    daily_budget: c.daily_budget, lifetime_budget: c.lifetime_budget, effective_status: c.effective_status,
    insights: c.insights?.data?.[0] || null
  }));
}

async function mtrFetchPostsAndStories(igId, token, since, until) {
  // Os 50 posts mais recentes do período, com folga de fuso dos dois lados (o filtro certo é o de baixo).
  // Sem as datas, período antigo vinha vazio.
  const fields = 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count';
  const r = await fetch(`https://graph.facebook.com/v25.0/${igId}/media?fields=${fields}&limit=50&since=${gmbMaisDias(since, -1)}&until=${gmbMaisDias(until, 2)}&access_token=${token}`);
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  const all = d.data || [];
  // Filtra por período
  const sinceTs = new Date(since+'T00:00:00').getTime();
  const untilTs = new Date(until+'T23:59:59').getTime();
  const inRange = all.filter(p => {
    const t = new Date(p.timestamp).getTime();
    return t >= sinceTs && t <= untilTs;
  });
  // Separa stories (deprecated mas mantém) de feed/reels
  const posts = inRange.filter(p => p.media_product_type !== 'STORY');
  const stories = inRange.filter(p => p.media_product_type === 'STORY');
  // Contagem total (não-sliced) e flag de confiabilidade pra comparação de "Total de Posts"
  const postsCountInPeriod = posts.length;
  // Se bateu no limite de 50 e o mais antigo do batch ainda é >= since, pode ter mais posts antigos não buscados
  const oldestTs = all.length ? new Date(all[all.length - 1].timestamp).getTime() : Infinity;
  const postsCountReliable = !(all.length >= 50 && oldestTs >= sinceTs);

  // Busca insights de cada post do período (no máximo os 50 da busca acima)
  await Promise.all(posts.map(async p => {
    // Diferentes tipos de mídia têm métricas diferentes
    const mt = p.media_product_type;
    let metrics = 'reach,saved,shares,total_interactions';
    if (mt === 'REELS') metrics = 'reach,saved,shares,total_interactions,views,ig_reels_avg_watch_time'; // 'plays' saiu da Meta e derrubava o pedido inteiro: Reels ficavam sem número
    try {
      const ir = await fetch(`https://graph.facebook.com/v25.0/${p.id}/insights?metric=${metrics}&access_token=${token}`);
      const id_ = await ir.json();
      if (!id_.error) {
        const out = {};
        (id_.data || []).forEach(m => { out[m.name] = m.values?.[0]?.value ?? 0; });
        p.insights = out;
      }
    } catch(e){}
  }));
  // Insights de stories (alcance/cliques)
  const storiesToFetch = stories.slice(0, 12);
  await Promise.all(storiesToFetch.map(async s => {
    try {
      const ir = await fetch(`https://graph.facebook.com/v25.0/${s.id}/insights?metric=reach,views,replies&access_token=${token}`);
      const id_ = await ir.json();
      if (!id_.error) {
        const out = {};
        (id_.data || []).forEach(m => { out[m.name] = m.values?.[0]?.value ?? 0; });
        s.insights = out;
      }
    } catch(e){}
  }));
  return { posts, stories: storiesToFetch, postsCountInPeriod, postsCountReliable };
}

async function mtrFetchAdsDaily(adId, token, since, until) {
  const fields = 'spend,impressions,reach,clicks,ctr,cpm,cpc,actions,action_values';
  const timeRange = encodeURIComponent(JSON.stringify({ since, until }));
  const r = await fetch(`https://graph.facebook.com/v25.0/${adId}/insights?fields=${fields}&time_range=${timeRange}&time_increment=1&access_token=${token}`);
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  return d.data || [];
}

/* carregador do SDK do Facebook (FB.init roda em fbAsyncInit) */
window.fbAsyncInit = function() {
    if (!window.FB) return;
    FB.init({ appId: '1972040954188233', cookie: true, xfbml: false, version: 'v25.0' });
    if (location.protocol !== 'https:') {
      const origError = console.error.bind(console);
      console.error = (...args) => {
        const s = args.join(' ');
        if (s.includes('FB.getLoginStatus') || s.includes('cross-site') || s.includes('blocked a frame') || s.includes('SecurityError')) return;
        origError(...args);
      };
    }
  };
  const _fgLoadCache = new Map();
  function fgLoadScript(src) {
    if (_fgLoadCache.has(src)) return _fgLoadCache.get(src);
    const p = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = () => resolve();
      // sai do cache pra próxima chamada tentar de novo
      s.onerror = () => { _fgLoadCache.delete(src); s.remove(); reject(new Error('Falha ao carregar ' + src)); };
      document.head.appendChild(s);
    });
    _fgLoadCache.set(src, p);
    return p;
  }
window.ensureFbSdk = () => window.FB
    ? Promise.resolve()
    : fgLoadScript('https://connect.facebook.net/pt_BR/sdk.js').then(() => new Promise(r => {
        // FB.init roda via window.fbAsyncInit — espera até estar pronto
        const t0 = Date.now();
        const chk = () => {
          if (window.FB) return r();
          if (Date.now() - t0 > 5000) return r(); // timeout suave
          setTimeout(chk, 50);
        };
        chk();
      }));
