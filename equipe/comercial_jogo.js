/* Metas do Comercial: contatos feitos no dia, fechamentos no período e o dia a dia por data.
   Tudo sai do que o Comercial já grava: os contatos do Registrar contato (crm_deal_notes, "canal · resultado") e os leads (crm_deals: etapa, ganho_em e valor da proposta).
   As metas ficam em app_config/comercial (contatosDia e fech {n, de, ate}) e só gravam no Salvar metas. Nada grava ao abrir. Prefixo cj / CJ. */
document.head.insertAdjacentHTML('beforeend', `<style id="cj-css">
.cj{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.cj-c{min-width:0;padding:22px 24px;border-radius:22px;background:var(--cm-deep);color:#fff}
.cj-c+.cj-c{background:var(--card);color:var(--ink);box-shadow:var(--cm-sh)}
.cj-eb{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;font-size:14px;font-weight:600}.cj-eb i{font-size:18px}
.cj-eb time{margin-left:auto;font-weight:500;opacity:.75}
.cj-v{margin-top:16px;font-size:18px;opacity:.95}.cj-v b{margin-right:4px;font-size:clamp(44px,5vw,60px);font-weight:700;letter-spacing:-.035em;line-height:1}
.cj-bar{display:block;height:8px;margin-top:18px;border-radius:999px;background:var(--ln);overflow:hidden}
.cj-bar>i{display:block;width:var(--p);height:100%;border-radius:inherit;background:var(--cm-ac)}
.cj-c:first-child .cj-bar,.cj-hud .cj-bar{background:rgba(255,255,255,.18)}.cj-c:first-child .cj-bar>i,.cj-hud .cj-bar>i{background:#30D158}
.cj-c p{margin-top:12px;font-size:14.5px;line-height:1.45;opacity:.85}
.cj-dias{grid-column:1/-1;min-width:0}
.cj-dh{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 0}.cj-dh h3{font-size:20px;font-weight:600;letter-spacing:-.015em}
.cj-tb{min-width:0;font-variant-numeric:tabular-nums}.cj-tb th+th,.cj-tb .q{width:30%}
.cj-tb b.bateu{color:var(--cm-ac)}.cj-tb .zero{color:var(--g2)}
.cj-dh .slc{height:44px}.cj-tb [data-v]>td:first-child{padding:0}.cj-tb [data-v] button{width:100%;min-height:44px;padding:0 16px;white-space:nowrap}.cj-tb button:focus-visible{outline-offset:-2px}
.cj-tb button>.ph-bold{margin-left:6px;font-size:15px;vertical-align:-2px;color:var(--g1)}.cj-tb b .ph-bold{margin-left:5px;vertical-align:-2px}
.cj-tb tr.ab>td{border-bottom:0}.cj-tb tr.cj-qm,.cj-tb tr.cj-qm:hover{cursor:default;background:none}
.cj-qm td{padding-top:0;white-space:normal}.cj-qm ul{display:grid;margin:0;padding:0;list-style:none}
.cj-qm button{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:2px 12px;align-items:baseline;width:100%;min-height:44px;padding:10px 12px;border-radius:12px;background:var(--bg);font-size:14px;text-align:left}
.cj-qm li+li{margin-top:6px}.cj-qm button:hover{background:var(--s2,#ebebef)}.cj-qm button>*{overflow-wrap:anywhere}.cj-qm time,.cj-qm small{margin:0;font-size:13px;color:var(--g1)}
.cj-tb tfoot td{border-top:1px solid var(--ln);border-bottom:0;font-weight:600}
/* faixa em cima do quadro de leads: as mesmas duas metas, clique abre as Metas */
.cj-hud{display:grid;grid-template-columns:repeat(2,minmax(0,1fr)) auto;align-items:center;gap:12px 32px;width:100%;margin:0 0 16px;padding:14px 22px;border-radius:22px;background:var(--cm-deep);color:#fff;text-align:left}
.cj-hud:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
.cj-hud small{font-size:13px;color:rgba(255,255,255,.72)}.cj-hud b{display:block;font-size:16px}.cj-hud .cj-bar{height:6px;margin-top:7px}
.cj-hud .ir{display:flex;align-items:center;gap:4px;font-size:14px;font-weight:600}
@media (max-width:700px){.cj{gap:12px}.cj-c{grid-column:1/-1;padding:20px}.cj-eb time{flex-basis:100%;margin-left:0}.cj-tb th,.cj-tb td,.cj-tb [data-v] button{padding-left:10px;padding-right:10px}.cj-qm button{grid-template-columns:44px minmax(0,1fr)}.cj-qm small{grid-column:2}
.cj-hud{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 18px;padding:14px 18px}.cj-hud .ir{display:none}}
</style>`);

/* st: ini | carr | ok | erro. notas: contatos lidos (do dia 1º de três meses atrás até hoje). cfg: app_config/comercial. mes: '' = o de hoje. ab: datas abertas na lista (abrir uma não fecha a outra, senão a tela pula) */
const CJ = {st: 'ini', notas: [], cfg: {}, mes: '', ab: new Set()};

/* dias como texto AAAA-MM-DD no fuso do Comercial */
const cjDiaF = new Intl.DateTimeFormat('en-CA', CM_TZ), cjDia = v => cjDiaF.format(new Date(v)); // um formatador só: roda por contato, a cada letra na busca
const cjMais = (k, n) => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const cjMesMais = (mes, n) => { const [a, m] = mes.split('-').map(Number); return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7); };
const cjFimMes = mes => cjMais(cjMesMais(mes, 1) + '-01', -1);
const cjFmt = (k, o) => new Intl.DateTimeFormat('pt-BR', {...o, timeZone: 'UTC'}).format(new Date(k + 'T12:00:00Z'));
const cjMeses = () => [0, -1, -2, -3].map(n => cjMesMais(cjDia(new Date()).slice(0, 7), n));

/* o que foi feito em cada dia: {con: restaurante -> último contato do dia, fech: leads fechados}. As notas vêm da mais nova pra mais antiga e o mesmo restaurante conta uma vez por dia */
function cjConta() {
  const dias = {}, D = k => dias[k] ||= {con: new Map(), fech: []}, leads = new Map(CM.leads.map(l => [String(l.id), l]));
  for (const n of CJ.notas) { const l = cmNotaRes(n.body) && leads.get(String(n.deal_id)); if (!l) continue; const m = D(cjDia(n.created_at)).con; if (!m.has(l.id)) m.set(l.id, {l, n}); }
  for (const l of CM.leads) if (cmEtapa(l) === 'fechado_win') D(cjDia(l.ganho_em || l.updated_at || l.created_at)).fech.push(l);
  return dias;
}
const cjReais = ls => ls.reduce((s, l) => s + (Number(l.valor_proposta_cents) || 0), 0);
/* metas: contatos por dia (padrão 20) e fechamentos até uma data. Mês inteiro se repete todo mês; outro período vale só até a data dele */
const cjG = () => Math.max(1, Number(CJ.cfg.contatosDia) || 20);
function cjMeta(hoje) {
  const f = CJ.cfg.fech || {}, mes = hoje.slice(0, 7), doMes = {n: f.n || 0, de: mes + '-01', ate: cjFimMes(mes)};
  return !f.n || (hoje > f.ate && f.de.endsWith('-01') && f.ate === cjFimMes(f.de.slice(0, 7))) ? doMes : f;
}
function cjAgora() {
  const hoje = cjDia(new Date()), dias = cjConta(), m = cjMeta(hoje);
  return {hoje, dias, m, G: cjG(), con: dias[hoje]?.con.size || 0, fech: Object.keys(dias).filter(k => k >= m.de && k <= m.ate).flatMap(k => dias[k].fech)};
}

const cjPct = (a, b) => Math.min(100, a / b * 100).toFixed(1) + '%';
const cjBar = (a, b) => b ? `<span class="cj-bar" style="--p:${cjPct(a, b)}"><i></i></span>` : '';
const cjDe = (a, b) => `<b>${a}</b>${b ? ' de ' + b : ''}`;

/* quem foi chamado e quem fechou no dia aberto */
function cjQuem(d) {
  const li = (l, hora, txt) => `<li><button data-a="cmlead" data-v="${esc(l.id)}"><time>${hora}</time><b>${esc(l.name || 'Sem nome')}</b><small>${esc(txt)}</small></button></li>`;
  const ls = [...(d?.fech || []).map(l => li(l, cmD('hm', l.ganho_em || l.updated_at || l.created_at), 'Fechou' + (l.valor_proposta_cents ? ' · ' + cmDinheiro(l.valor_proposta_cents) : ''))),
    ...[...(d?.con.values() || [])].map(({l, n}) => li(l, cmD('hm', n.created_at), String(n.body).split('\n')[0]))];
  return ls.length ? `<ul>${ls.join('')}</ul>` : '<p class="meta">Nenhum contato registrado neste dia.</p>';
}
function cjPinta() {
  const el = $('#cj'); if (!el) return;
  if (CJ.st === 'erro') { el.innerHTML = `<div class="cmlg" style="grid-column:1/-1"><h3>As metas não abriram</h3><p class="meta">Não deu para ler os contatos e as metas agora. Confira a internet e tente de novo.</p><button class="bt pri w" data-a="cjTenta">Tentar de novo</button></div>`; return; }
  if (CJ.st !== 'ok') { el.innerHTML = '<p class="vz spn" style="grid-column:1/-1">Carregando as metas.</p>'; return; }
  const {hoje, dias, m, G, con, fech} = cjAgora(), falta = m.n - fech.length;
  const mes = CJ.mes || hoje.slice(0, 7), ini = mes + '-01', ls = [], um = Object.keys(dias).filter(k => dias[k].con.size).sort()[0] || hoje; // dia zerado só aparece depois do primeiro contato registrado
  for (let k = mes === hoje.slice(0, 7) ? hoje : cjFimMes(mes); k >= ini; k = cjMais(k, -1)) if (k === hoje || dias[k] || k > um && !/^(sáb|dom)/.test(cjFmt(k, {weekday: 'short'}))) ls.push(k);
  const doMes = ls.flatMap(k => dias[k]?.fech || []), conMes = ls.reduce((s, k) => s + (dias[k]?.con.size || 0), 0);
  el.innerHTML = `<section class="cj-c"><div class="cj-eb">${ic('phone')}Contatos feitos hoje<time datetime="${hoje}">${cjFmt(hoje, {weekday: 'long', day: 'numeric', month: 'long'})}</time></div>
<div class="cj-v">${cjDe(con, G)}</div>${cjBar(con, G)}<p>${!con ? 'Conta sozinho quando você usa Registrar contato no lead.' : con < G ? `Falta${G - con > 1 ? 'm' : ''} ${G - con} para a meta do dia.` : 'Meta do dia batida.'}</p></section>
<section class="cj-c"><div class="cj-eb">${ic('handshake')}Fechamentos<time datetime="${m.ate}">${cmD('dm', m.de)} a ${cmD(m.ate.slice(0, 4) === hoje.slice(0, 4) ? 'dm' : 'd', m.ate)}</time></div>
<div class="cj-v">${cjDe(fech.length, m.n)}</div>${cjBar(fech.length, m.n)}<p>${!m.n ? 'Sem meta ainda. Coloque em Mudar metas.' : falta <= 0 ? 'Meta batida.' : hoje > m.ate ? `O prazo acabou e falt${falta > 1 ? 'aram' : 'ou'} ${falta}. Coloque a próxima em Mudar metas.` : `Falta${falta > 1 ? 'm' : ''} ${falta} até ${cmD('dm', m.ate)}.`}${fech.length ? ` ${cmDinheiro(cjReais(fech))} fechados.` : ''}</p></section>
<section class="cj-dias"><div class="cj-dh"><h3>Dia a dia</h3><select class="slc" data-ch="cjmes" aria-label="Mês">${opts(cjMeses().map(x => [x, cjFmt(x + '-15', {month: 'long', year: 'numeric'})]), mes)}</select></div>
<div class="tbw"><table class="tb cj-tb"><thead><tr><th>Data</th><th>Contatos</th><th>Fechamentos</th></tr></thead><tbody>${ls.map(k => { const d = dias[k], c = d?.con.size || 0, f = d?.fech || [], on = CJ.ab.has(k);
    return `<tr${on ? ' class="ab"' : ''} data-a="cjdia" data-v="${k}"><td><button type="button" id="cj-${k}" aria-expanded="${on}"><b>${cmD('dm', k)}</b> <span class="g">${k === hoje ? 'hoje' : cjFmt(k, {weekday: 'short'}).replace('.', '')}</span>${ic(on ? 'caret-down' : 'caret-right')}</button></td><td>${c >= G ? `<b class="bateu">${c}${ic('check-circle')}</b>` : c ? `<b>${c}</b>` : '<span class="zero">0</span>'}</td><td>${f.length ? `<b>${f.length}</b><small>${cmDinheiro(cjReais(f))}</small>` : '<span class="zero">0</span>'}</td></tr>${on ? `<tr class="cj-qm"><td colspan="3">${cjQuem(d)}</td></tr>` : ''}`; }).join('') || '<tr class="cj-qm"><td colspan="3" class="g" style="padding-top:16px">Nada registrado neste mês.</td></tr>'}</tbody>
<tfoot><tr><td>Total do mês</td><td>${conMes}</td><td>${doMes.length}${doMes.length ? `<small>${cmDinheiro(cjReais(doMes))}</small>` : ''}</td></tr></tfoot></table></div></section>`;
}
A.cjdia = k => { if (!CJ.ab.delete(k)) CJ.ab.add(k); cjAtu(); };
CH.cjmes = v => { CJ.mes = v; cjAtu(); };

/* faixa em cima do quadro de leads */
function cjHudPinta() {
  const el = $('#cj-hud'); if (!el) return;
  if (CJ.st !== 'ok') { el.innerHTML = CJ.st === 'erro' ? '' : `<div class="cj-hud" aria-hidden="true">${['Contatos feitos hoje', 'Fechamentos'].map(t => `<span><small>${t}</small><b>&nbsp;</b><span class="cj-bar"></span></span>`).join('')}</div>`; return; }
  const {m, G, con, fech} = cjAgora();
  el.innerHTML = `<button type="button" class="cj-hud" data-a="cmarea" data-v="metas"><span><small>Contatos feitos hoje</small><b>${con} de ${G}</b>${cjBar(con, G)}</span>
<span><small>Fechamentos até ${cmD('dm', m.ate)}</small><b>${fech.length}${m.n ? ' de ' + m.n : ''}</b>${cjBar(fech.length, m.n)}</span><span class="ir">Ver metas${ic('caret-right')}</span></button>`;
}
const cjAtu = () => { const el = $('#cj'); if (el) mantemFoco(el, cjPinta); cjHudPinta(); };

/* lê os contatos dos últimos meses e as metas salvas. Uma leitura por entrada no Comercial (e no Atualizar) */
async function cjCarrega() {
  const g = CM.g; if (CJ.st !== 'ok') { CJ.st = 'carr'; cjAtu(); }
  const desde = new Date(cjMeses()[3] + '-01T00:00:00-03:00').toISOString(), todas = [];
  const cfg = pjC('app_config').doc('comercial').get().then(s => s.data() || {}, () => null);
  for (;;) {
    const {data, error} = await cmRes(CM.sb.from('crm_deal_notes').select('id, deal_id, body, created_at').gte('created_at', desde).order('created_at', {ascending: false}).order('id').range(todas.length, todas.length + 999));
    if (g !== CM.g) return;
    if (error) { if (CJ.st !== 'ok') { CJ.st = 'erro'; cjAtu(); } return; }
    if (!data?.length) break;
    todas.push(...data);
    if (data.length < 1000) break;
  }
  const cf = await cfg; if (g !== CM.g) return;
  if (!cf && CJ.st !== 'ok') { CJ.st = 'erro'; return cjAtu(); } // sem as metas salvas não mostra o padrão no lugar delas
  CJ.notas = todas; if (cf) CJ.cfg = cf; CJ.st = 'ok'; cjAtu();
}
A.cjTenta = () => { cjCarrega(); $('.cm-areas .on')?.focus(); };
// tela aberta de um dia pro outro: quando o dia vira, conta o dia de agora
let cjHoje = cjDia(new Date());
const cjVira = () => { const d = cjDia(new Date()); if (d !== cjHoje) { cjHoje = d; cmAtu(); } };
setInterval(cjVira, 60000); document.addEventListener('visibilitychange', cjVira);
function cjSair() { Object.assign(CJ, {st: 'ini', notas: [], cfg: {}, mes: '', ab: new Set()}); }

A.cjMetas = () => {
  if (CJ.st !== 'ok') return toast('As metas ainda não abriram. Tente de novo.', 3500, 'error');
  const hoje = cjDia(new Date()), mes = hoje.slice(0, 7), ano = +hoje.slice(0, 4), lim = `min="${ano - 5}-01-01" max="${ano + 5}-12-31"`, m = cjMeta(hoje), p = hoje > m.ate ? {de: mes + '-01', ate: cjFimMes(mes)} : m;
  abre(`${gh(ic('target'), 'Comercial')}<h3>Metas</h3><form class="fm" data-f="cjmetas">
<label>Contatos por dia<input name="c" type="number" min="1" max="999" inputmode="numeric" required value="${cjG()}"></label>
<label>Fechamentos<input name="n" type="number" min="0" max="999" inputmode="numeric" required value="${m.n}"></label>
<div class="two"><label>De<input name="de" type="date" required ${lim} value="${p.de}"></label><label>Até<input name="ate" type="date" required ${lim} value="${p.ate}"></label></div>
<p class="meta">A data vale para os fechamentos. Se for um mês inteiro, a meta se repete todo mês.</p>
<button class="bt pri w" type="submit">Salvar metas</button></form>`);
};
SUB.cjmetas = async fd => {
  const bt = $('#gav [data-f="cjmetas"] [type="submit"]'); if (!bt || bt.disabled) return;
  const p = {contatosDia: +fd.get('c'), fech: {n: +fd.get('n'), de: fd.get('de'), ate: fd.get('ate')}};
  if (p.fech.de > p.fech.ate) return toast('A data final precisa vir depois da inicial.', 3500, 'error');
  bt.disabled = true;
  try { await pjC('app_config').doc('comercial').set({...p, atualizadoEm: firebase.firestore.FieldValue.serverTimestamp(), atualizadoPor: pjGetFirstName()}, {merge: true}); } catch (_) { bt.disabled = false; return toast('Não deu para salvar. Tente de novo.', 3500, 'error'); }
  Object.assign(CJ.cfg, p); if (bt.isConnected) fecha(); cjAtu(); toast('Metas salvas.');
};
