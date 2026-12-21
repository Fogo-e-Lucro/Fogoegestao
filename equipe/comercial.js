/* Comercial (Fase D, parte 3): o funil de vendas da agência. Só administrador.
   Os leads são os mesmos do painel /admin (tabela crm_deals). A entrada é pelo login do app: o site confere esse login e devolve uma sessão do banco (api/comercial-entrar do site), sem senha a mais.
   Nada grava ao abrir ou atualizar a tela: toda escrita sai de um clique (mover, remarcar, salvar, criar).
   Prefixo cm / CM. A URL e a chave pública do banco ficam só em comercial_cfg.js. */
/* janela do lead (classe cmmod no #gav, peças cmj-): o CSS mora aqui pra janela inteira ficar num arquivo só */
document.head.insertAdjacentHTML('beforeend', `<style id="cmj-css">
.gav.cmmod{top:3vh;bottom:3vh;left:0;right:0;margin:0 auto;width:min(1120px,96vw);border-radius:22px;padding:0;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.28);animation:sobe .22s ease-out}
.gav.cmmod.sai{animation:saiM .2s cubic-bezier(.4,0,1,1) forwards}
.cmj-h{flex:none;padding:18px 28px 0}
.cmj-t{display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:12px 20px;margin-top:4px}
.gav .cmj-t h3{margin:0;font-size:28px}
.cmj-ac{display:flex;flex-wrap:wrap;gap:8px}.cmj-ac .bt{height:42px}
.cmj-etp{display:flex;gap:6px;overflow-x:auto;padding:16px 0;scrollbar-width:none}.cmj-etp::-webkit-scrollbar{display:none}
.cmj-etp button{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--ln);font-size:13.5px;font-weight:600;white-space:nowrap;color:var(--g1);transition:background .15s,color .15s,border-color .15s}
.cmj-etp button:hover{border-color:var(--c);color:var(--ink)}
.cmj-etp .d{width:8px;height:8px;border-radius:50%;background:var(--c);flex:none}
.cmj-etp button.on{background:var(--c);border-color:var(--c);color:#fff}.cmj-etp button.on .d{background:#fff}
.cmj-b{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-template-columns:330px minmax(0,1fr);align-items:start;gap:20px 28px;padding:20px 28px 24px;border-top:1px solid var(--ln2)}
.cmj-res{display:grid;gap:12px;position:sticky;top:0}
.cmj-c{background:var(--bg);border-radius:16px;padding:14px 16px;min-width:0}
.cmj-c>small{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:var(--g1)}.cmj-c>small i{font-size:15px}
.cmj-n{display:block;font-size:17px;font-weight:700;margin-top:6px;line-height:1.3}
.cmj-0,.cmj-p{font-size:14px;color:var(--g1);margin-top:6px;line-height:1.45}.cmj-p{color:var(--ink)}
.cmj-ig{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;margin:10px 6px 0 0;border-radius:999px;border:1px solid var(--ln);background:var(--card);font-size:13.5px;font-weight:600;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmj-ig:hover,.cmj-rq .chip:hover{border-color:var(--ink)}
.cmj-q{display:block;font-size:17px;font-weight:700;margin-top:6px}.cmj-q.ruim{color:var(--ri)}.cmj-q.am{color:var(--am)}
.cmj-rq{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.cmj-rq .chip{height:32px;padding:0 12px;font-size:13px}
.cmj-ls{display:grid;margin-top:4px}
.cmj-ls>*{display:flex;align-items:center;gap:8px;padding:6px 0;font-size:14.5px;font-weight:500;min-width:0;overflow-wrap:anywhere}.cmj-ls i{font-size:17px;color:var(--g1);flex:none}
.cmj-ls a:hover,.cmj-mp:hover{text-decoration:underline}
.cmj-dl{display:grid;grid-template-columns:112px minmax(0,1fr);gap:8px 12px;margin-top:10px;font-size:14px;line-height:1.35}
.cmj-dl dt{color:var(--g1)}.cmj-dl dd{font-weight:600;overflow-wrap:anywhere}.cmj-dl dd small{font-size:12.5px;font-weight:500;color:var(--g1)}
.cmj-mp{display:inline-flex;align-items:center;gap:6px;margin-top:8px;font-size:13.5px;font-weight:600}
.fm.cmj-fm{margin-top:0;gap:12px}
.cmj-sec{border:1px solid var(--ln);border-radius:16px;padding:16px 18px;min-width:0}
.cmj-sec .stl{margin:0 0 14px;font-size:14px;font-weight:700}
.cmj-sec>summary{display:flex;align-items:center;justify-content:space-between;cursor:pointer;list-style:none;font-size:14px;font-weight:700;min-height:24px}
.cmj-sec>summary::-webkit-details-marker{display:none}
.cmj-sec>summary::after{content:"";width:12px;height:12px;background:var(--caret) center/12px no-repeat;transition:transform .2s}
.cmj-sec[open]>summary{margin-bottom:14px}.cmj-sec[open]>summary::after{transform:rotate(180deg)}
.cmj-sec .ckx{height:42px;padding:0 14px;border:1px solid var(--ln);border-radius:12px;cursor:pointer;transition:border-color .15s}
.cmj-sec .ckx:has(input:checked){border-color:var(--ink)}
.cmj-sec textarea[name="ultima_visita_impressao"]{min-height:120px}
.cmj-f{flex:none;display:flex;justify-content:flex-end;gap:8px;padding:14px 28px;border-top:1px solid var(--ln2);background:var(--card)}.cmj-f .bt{height:44px;min-width:130px}.cmj-f .cmj-x{margin-right:auto;min-width:0;color:var(--ri)}
.cmj-dir{display:grid;gap:12px;min-width:0}
.cm-fora{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.fm.cmj-rf{margin-top:0;gap:14px}
.cmj-g{border:0;margin:0;padding:0;min-width:0}.cmj-g legend{padding:0;margin-bottom:8px;font-size:13px;font-weight:600}
.cmj-op{display:flex;flex-wrap:wrap;gap:6px}
.fm .cmj-op label{position:relative;display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 14px;border:1px solid var(--ln);border-radius:999px;background:var(--card);font-size:13.5px;font-weight:600;color:var(--g1);cursor:pointer;white-space:nowrap;transition:background .15s,color .15s,border-color .15s}
.fm .cmj-op label:hover{border-color:var(--ink);color:var(--ink)}
.fm .cmj-op input{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer}
.fm .cmj-op label:has(:checked){background:var(--ink);border-color:var(--ink);color:var(--inv,#fff)}
.fm .cmj-op label:has(:focus-visible){outline:2px solid var(--ink);outline-offset:2px}
.cmj-op .d{width:8px;height:8px;border-radius:50%;background:var(--c);flex:none}
.fm .cmj-op.cor label:has(:checked){background:var(--c);border-color:var(--c);color:#fff}.cmj-op.cor label:has(:checked) .d{background:#fff}
.fm.cmj-rf textarea{min-height:72px}
.cmj-rp{display:flex;align-items:flex-end;flex-wrap:wrap;gap:12px 16px}.fm .cmj-rp label{width:230px}
.cmj-dica{flex:1;min-width:180px;margin:0 0 11px;font-size:13.5px;line-height:1.4;color:var(--g1)}
.cmj-rp .bt{height:42px}
.cmj-hist{margin-top:18px;padding-top:14px;border-top:1px solid var(--ln2)}
.cmj-hist h4{display:flex;align-items:center;gap:6px;margin:0 0 4px;font-size:13px;font-weight:600;color:var(--g1)}.cmj-hist h4 i{font-size:15px}
.cmj-hl{list-style:none;margin:0;padding:0}
.cmj-hl li{display:grid;grid-template-columns:8px minmax(0,1fr) auto;align-items:center;gap:2px 12px;padding:10px 0;border-bottom:1px solid var(--ln2)}.cmj-hl li:last-child{border-bottom:0;padding-bottom:0}
.cmj-hl .d{width:8px;height:8px;border-radius:50%;background:var(--c,var(--g1))}
.cmj-hl b{font-size:14px;font-weight:600}.cmj-hl time{font-size:12.5px;color:var(--g1);white-space:nowrap}
.cmj-hl p{grid-column:2/4;margin:0;font-size:13.5px;line-height:1.45;color:var(--g1);white-space:pre-wrap;overflow-wrap:anywhere}
@media (max-width:760px){.gav.cmmod{top:0;bottom:0;width:100vw;border-radius:0}.cmj-h{padding:max(14px,env(safe-area-inset-top)) 18px 0}.gav .cmj-t h3{font-size:24px}
.cmj-b{grid-template-columns:minmax(0,1fr);padding:16px 18px 20px}.cmj-res{position:static}.cmj-f{padding:12px 18px max(12px,env(safe-area-inset-bottom))}.cmj-f .bt{flex:1;min-width:0}.cmj-f .cmj-x{flex:none;width:44px;padding:0}.cmj-x span{display:none}
.fm .cmj-rp label{width:100%}.cmj-rp .bt{flex:1}
.cmj-dir{display:contents}.cmj-dir>section{order:-1}}
/* quadro: as 5 etapas abertas dividem a largura da tela (Follow-up à vista), coluna da altura da tela, cartão de 2 linhas */
[data-view="comercial"] .kb{gap:12px}
[data-view="comercial"] .kc{flex:1 1 0;min-width:216px;height:calc(100dvh - 140px);min-height:420px}
[data-view="comercial"] .ld{gap:4px;padding:10px 12px}
[data-view="comercial"] .ld .r1 .cmk-ic{flex:none;display:flex;margin:-6px -8px -6px 0}[data-view="comercial"] .ld .r1 .cmk-ic .wa{margin:0}
[data-view="comercial"] .ld .cmk-ig{color:var(--ink)}[data-view="comercial"] .ld .cmk-ig:hover{background:var(--s2,#ebebef)}
/* a data desce pra linha de baixo quando não cabe junto da cidade, pra cidade aparecer inteira; o vermelho do atrasado clareia no escuro */
[data-view="comercial"] .ld .r2{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;min-width:0;font-size:13.5px}
.ld .r2 .cmk-o{flex:1 1 auto;min-width:0;display:flex;gap:6px;color:var(--g1)}
.ld .r2 .cmk-o>*{min-width:0}
:root[data-tema="escuro"] [data-view="comercial"] .qd.ruim{color:#ff6b6b}
.ld .r2 .cmk-o .ell{flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ld .r2 .cmk-o>[aria-hidden]{flex:none}
.cm-fl{order:9;flex:1 0 100%;display:flex;flex-wrap:wrap;align-items:center;gap:8px}.cm-fl:empty{display:none}.cm-fl .slc{max-width:240px}
@media (max-width:760px){[data-view="comercial"] .kc{flex:0 0 86vw;height:calc(100dvh - 120px)}.cm-fl .slc{flex:1 1 140px;max-width:none}}
/* o topo da coluna abre a etapa numa janela grande (cme), com os cartões maiores em grade; a ficha aberta dali ganha o Voltar (cmj-vt) */
[data-view="comercial"] button.kh{width:100%;border-radius:22px 22px 0 0;transition:background .15s}
[data-view="comercial"] button.kh:hover{background:rgba(12,42,28,.05)}
[data-view="comercial"] button.kh:focus-visible{outline:2px solid var(--ink);outline-offset:-2px}
.kh-x{margin-left:auto;flex:none;font-size:18px;color:var(--d-cmtx2,#6B7A72)}button.kh:hover .kh-x{color:var(--ink)}
.gav.cme .cmj-t{padding-bottom:16px}
.cme-g{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));align-content:start;gap:12px;padding:20px 28px 24px;border-top:1px solid var(--ln2);background:var(--bg)}
.cme-g .ld{cursor:pointer;align-content:start;border:1px solid var(--ln);border-radius:14px;padding:14px 16px;gap:6px;box-shadow:none}.cme-g .ld:hover{box-shadow:0 4px 12px rgba(0,0,0,.08)}
.cme-g .r1{align-items:flex-start}.cme-g .r1 b{font-size:16px;line-height:1.3;white-space:normal;overflow-wrap:anywhere}
.cme-g .ld .r1 .cmk-ic{flex:none;display:flex;margin:-6px -8px -6px 0}.cme-g .ld .r1 .cmk-ic .wa{margin:0}.cme-g .ld .cmk-ig{color:var(--ink)}
.cme-g .ld .cmk-del{color:var(--g1)}.cme-g .ld .cmk-del:hover,.cme-g .ld .cmk-del:focus-visible{color:var(--ri);background:color-mix(in srgb,var(--ri) 10%,transparent)}
.cme-g .ld .r2{flex-wrap:wrap;align-items:center;gap:2px 8px;font-size:14px}
:root[data-tema="escuro"] .cme-g .qd.ruim{color:#ff6b6b}
.cme-g>.vz{grid-column:1/-1;text-align:center;color:var(--g1);padding:32px 12px}
.cmj-vt{display:inline-flex;align-items:center;gap:4px;height:32px;padding:0 12px 0 6px;margin-left:-6px;border-radius:999px;font-size:14px;font-weight:600;color:var(--ink)}.cmj-vt:hover{background:var(--bg)}
@media (max-width:760px){.cme-g{padding:16px 18px 20px}}
@media (prefers-reduced-motion:reduce){.gav.cmmod,.gav.cmmod.sai{animation:none}.cmj-etp button,.cmj-sec>summary::after,.fm .cmj-op label,[data-view="comercial"] button.kh{transition:none}}
</style>`);
/* cores iguais às da Tarefas: abertas na ordem do COR_ORD (tarefas.js), ganho e perdido como os grupos fechados */
const CM_ETP = [['novo_lead', 'Novo lead', '#374151', 'user-plus'], ['contato_feito', 'Contato feito', '#2F62EE', 'chat-circle-text'], ['reuniao_marcada', 'Reunião marcada', '#0E7490', 'calendar-check'], ['negociacao', 'Negociação', '#A0660A', 'handshake'], ['follow_up', 'Follow-up', '#C8401F', 'arrows-clockwise'], ['fechado_win', 'Fechado', '#15803d', 'trophy'], ['perdido', 'Perdido', '#C9353A', 'x-circle']];
const CM_ETN = Object.fromEntries(CM_ETP.map(e => [e[0], e[1]])), CM_ETC = Object.fromEntries(CM_ETP.map(e => [e[0], e[2]])), CM_FECH = ['fechado_win', 'perdido'];
const CM_ORIG = [['lead_formulario', 'Formulário do site'], ['indicacao', 'Indicação'], ['abrasel', 'ABRASEL'], ['prospeccao_ativa', 'Prospecção ativa']];
const CM_RESP = [['david', 'David'], ['eduarda', 'Eduarda']];
/* espaços do Comercial, sempre separados (sem "Todos"): quem veio do site, a prospecção ativa e o resto. O último escolhido fica guardado no aparelho. */
const CM_SEGS = [['site', 'Do site'], ['prosp', 'Prospecção ativa'], ['outros', 'Indicação e outros']];
const cmSegSalvo = () => { try { const v = localStorage.getItem('fg_cm_seg'); return CM_SEGS.some(s => s[0] === v) ? v : 'site'; } catch (_) { return 'site'; } };
const cmSegVai = v => { CM.seg = v; try { localStorage.setItem('fg_cm_seg', v); } catch (_) {} };
const CM_GFU = [['atrasado', 'Atrasados'], ['hoje', 'Hoje'], ['amanha', 'Amanhã'], ['semana', 'Próximos 7 dias'], ['depois', 'Mais pra frente'], ['semdata', 'Sem data marcada']];
const CM_TZ = {timeZone: 'America/Sao_Paulo'}, CM_DT = o => new Intl.DateTimeFormat('pt-BR', {...CM_TZ, ...o});
const CM_F = {dm: CM_DT({day: '2-digit', month: '2-digit'}), hm: CM_DT({hour: '2-digit', minute: '2-digit'}), sem: CM_DT({weekday: 'short'}),
  d: CM_DT({day: '2-digit', month: '2-digit', year: 'numeric'}), dh: CM_DT({day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'})};
const CM_R0 = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL', maximumFractionDigits: 0}), CM_R2 = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
/* st: ini (ainda não abriu) | carr | erro | ok. k: o estado que já está pintado. em: o motivo quando o login não tem acesso. g: muda no logout, pra uma carga atrasada não repovoar a tela. */
const CM = {st: 'ini', area: 'leads', leads: [], seg: cmSegSalvo(), met: '', etp: '', q: '', fuf: '', fcid: '', ff: [], cv: 'kanban', fech: false, sb: null, k: '', em: '', pre: null, ab: null, nt: null, ld: false, etj: null, etv: false, g: 0};

/* datas, dinheiro e texto */
const cmD = (f, v) => { const d = new Date(typeof v === 'string' && v.length <= 10 ? v + 'T12:00:00' : v); return v && !isNaN(d) ? CM_F[f].format(d).replace(/[,.]/g, '') : ''; };
const cmDinheiro = c => CM_R0.format((c || 0) / 100);
const cmMoney = c => c == null || c === '' || isNaN(c) ? '' : CM_R2.format(c / 100);
const cmDia0 = (n = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const cmIdade = iso => { const ms = Date.now() - new Date(iso); if (isNaN(ms)) return ''; const m = Math.floor(ms / 6e4), h = Math.floor(m / 60), d = Math.floor(h / 24);
  return m < 2 ? 'agora' : m < 60 ? `há ${m} min` : h < 24 ? `há ${h} h` : d === 1 ? 'ontem' : d < 7 ? `há ${d} dias` : d < 30 ? (d < 14 ? 'há 1 semana' : `há ${Math.floor(d / 7)} semanas`) : d < 60 ? 'há 1 mês' : `há ${Math.floor(d / 30)} meses`; };
const cmHandle = raw => { if (!raw) return ''; const h = String(raw).trim(), m = h.match(/instagram\.com\/([^/?#\s]+)/i); return (m ? m[1] : h).replace(/^@+/, '').replace(/\s+/g, ''); };
const cmIgUrl = raw => { const h = cmHandle(raw); return h ? 'https://instagram.com/' + encodeURIComponent(h) : ''; };
const cmWa = raw => { const d = String(raw || '').replace(/\D+/g, ''); return !d ? '' : d.length <= 11 ? '55' + d : d; };
const cmFaixa = f => { const s = String(f).replace(/R\$\s?/g, '').replace(/^(Entre|De)\s+/i, '').replace(/\s+e\s+/, ' a ').replace(/milhão/g, 'mi').trim().replace(/^(\d+) mil a (\d+) mil$/, '$1 a $2 mil'); return s.charAt(0).toLowerCase() + s.slice(1); };

/* leitura dos campos da ficha, igual ao painel: texto vazio vira null, número inválido vira null */
const cmTxt = v => { const s = String(v ?? '').trim(); return s || null; };
const cmNum = v => { const s = String(v ?? '').trim(); if (!s) return null; const n = Number(s); return isNaN(n) ? null : n; };
const cmInt = v => { const n = cmNum(v); return n == null ? null : Math.round(n); };
const cmCents = v => { const n = cmNum(v); return n == null ? null : Math.round(n * 100); };
const cmLocal = iso => { const d = new Date(iso), p = n => String(n).padStart(2, '0'); return iso && !isNaN(d) ? `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` : ''; };
const cmDeLocal = v => { if (!v) return null; const d = new Date(v); return isNaN(d) ? null : d.toISOString(); };
const cmStr = v => String(v ?? '');
/* tipo do campo: [do banco pro formulário, do formulário pro banco] */
const CM_K = {t: [cmStr, cmTxt], n: [cmStr, cmInt], r: [v => v != null ? String(v / 100) : '', cmCents], d: [v => v ? String(v).slice(0, 10) : '', cmTxt],
  h: [cmLocal, cmDeLocal], s: [cmStr, v => v === '' ? null : v], b: [v => !!v, v => v]};
CM_K.e = CM_K.x = CM_K.t;
const CM_T = {n: 'number', r: 'number', d: 'date', h: 'datetime-local', e: 'email'};
/* ficha: [coluna, rótulo, tipo, atributos, largura toda]. "Anotações" do protótipo é ultima_visita_impressao (no painel do site: "Como foi a última visita"). */
const CM_CAMPOS = [
  ['Anotações', [['ultima_visita_impressao', 'O que foi conversado', 'x', 'placeholder="O que ele disse, o próximo passo, o gancho"', 1]]],
  ['Contato',[['name', 'Restaurante', 't', 'required maxlength="200"', 1], ['socio_nome', 'Pessoa de contato', 't'], ['whatsapp', 'WhatsApp', 't', 'inputmode="tel"'], ['instagram_url', 'Instagram', 't', 'placeholder="@ ou link"', 1], ['email', 'E-mail', 'e'], ['website_url', 'Site', 't']]],
  ['Negociação', [['responsavel', 'Quem cuida', 's'], ['origem', 'Origem', 's'], ['valor_proposta_cents', 'Valor da proposta (R$)', 'r', 'min="0" step="0.01" inputmode="decimal"'], ['probabilidade', 'Chance de fechar (%)', 'n', 'min="0" max="100"'], ['proximo_followup_at', 'Próximo retorno', 'h'], ['previsao_fechamento', 'Previsão de fechamento', 'd'], ['motivo_perda', 'Motivo da perda', 'x', '', 1]]],
  ['Qualificação', [['faturamento', 'Faturamento', 't'], ['unidades_count', 'Unidades', 'n', 'min="0"'], ['trafego_pago', 'Tráfego pago', 't'], ['qualificado', 'Qualificado', 'b'], ['tem_ifood', 'Tem iFood', 'b'], ['tem_delivery_proprio', 'Delivery próprio', 'b'], ['tem_fidelidade', 'Tem fidelidade', 'b'], ['ja_tem_crm', 'Já tem CRM', 'b']]],
  ['Endereço', [['localizacao', 'Localização', 't', '', 1], ['endereco_rua', 'Rua e número', 't', '', 1], ['endereco_bairro', 'Bairro', 't'], ['endereco_cidade', 'Cidade', 't'], ['endereco_uf', 'UF', 't', 'maxlength="2"'], ['endereco_cep', 'CEP', 't', 'inputmode="numeric"']]],
  ['Google', [['gmb_url', 'Link do Google Maps', 't', '', 1], ['gmb_score', 'Nota no Google', 'n', 'min="0"']]],
  ['Visitas', [['ultima_visita_em', 'Última visita', 'd'], ['proxima_visita_em', 'Próxima visita', 'd']]]];
/* seções que já abrem expandidas na janela; as outras ficam fechadas com o título à mostra */
const CM_ABERTAS = ['Anotações', 'Contato', 'Negociação'];
/* coluna da ficha -> tipo do campo: a janela acerta o formulário quando o lead muda sem passar pelo Salvar */
const CM_KC = Object.fromEntries(CM_CAMPOS.flatMap(([, fs]) => fs.map(f => [f[0], f[2]])));
/* registrar contato: cada registro vira uma nota em crm_deal_notes (a mesma das notas do lead no Bússola), "canal · resultado" na 1ª linha e a anotação embaixo.
   Régua do sem resposta: volta em 2, 3, 4 e 7 dias (tentativas nos dias 1, 3, 6, 10 e 17); na 5ª seguida o lead descansa 90 dias em Follow-up. */
const CM_CAN = [['Direct', 'instagram-logo'], ['WhatsApp', 'whatsapp-logo'], ['Ligação', 'phone'], ['Visita', 'storefront'], ['E-mail', 'envelope-simple'], ['Correio', 'paper-plane-tilt']];
const CM_RES = [['Sem resposta', 'novo_lead'], ['Respondeu', 'contato_feito'], ['Marcou reunião', 'reuniao_marcada'], ['Pediu pra falar depois', 'follow_up'], ['Sem interesse', 'perdido']];
const CM_REGUA = [2, 3, 4, 7, 90];

/* regras do funil, as mesmas do painel */
const cmLead = id => CM.leads.find(l => String(l.id) === String(id));
const cmEtapa = l => CM_ETN[l.stage] ? l.stage : 'novo_lead';
const cmAberto = l => !CM_FECH.includes(cmEtapa(l));
const cmQuente = l => l.origem === 'lead_formulario';
const cmSeg = l => l.origem === 'lead_formulario' ? 'site' : l.origem === 'prospeccao_ativa' ? 'prosp' : 'outros';
/* Prospecção ativa: os leads que o David já tinha anotado ficam sempre em cima, mesmo com lead novo criado à mão (pedido dele em 21/12/2026).
   São os que vieram do ClickUp e os que entraram antes das listas importadas, que começaram em 13/12/2026. Dentro de cada grupo fica a ordem do banco (mais novo primeiro). */
const CM_LISTAS = Date.parse('2026-12-13T00:00:00-03:00');
const cmDele = l => cmSeg(l) === 'prosp' && (!!l.clickup_task_id || Date.parse(l.created_at) < CM_LISTAS);
const cmOrdena = () => CM.leads.sort((a, b) => cmDele(b) - cmDele(a));
const cmOrig = k => (CM_ORIG.find(o => o[0] === k) || [])[1] || k || 'Sem origem';
const cmResp = k => (CM_RESP.find(o => o[0] === k) || [])[1] || k || '';
const cmCidade = l => l.endereco_cidade || l.localizacao || '';
const cmParou = l => !cmQuente(l) || l.faturamento ? '' : !l.instagram_url ? 'Parou no Instagram' : !l.whatsapp ? 'Parou no WhatsApp' : 'Parou no faturamento';
const cmRet = l => { if (!cmAberto(l) || !l.proximo_followup_at) return null; const t = new Date(l.proximo_followup_at); if (isNaN(t)) return null;
  return t < cmDia0() ? ['retorno atrasado', 'ruim'] : t < cmDia0(1) ? ['retorno hoje', 'am'] : ['retorno ' + cmD('dm', t), '']; };
const cmAteHoje = l => !!cmRet(l)?.[1];
const cmMesa = l => cmAberto(l) && l.valor_proposta_cents != null;
const cmFechMes = l => { if (cmEtapa(l) !== 'fechado_win') return false; const d = new Date(l.ganho_em || l.updated_at || l.created_at), n = new Date(); return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth(); };
const CM_MP = {novos: l => cmEtapa(l) === 'novo_lead', retornos: cmAteHoje, mesa: cmMesa, fechados: cmFechMes};
const cmGrupo = l => { if (!cmAberto(l)) return ''; if (!l.proximo_followup_at) return cmEtapa(l) === 'follow_up' || cmMesa(l) ? 'semdata' : '';
  const t = new Date(l.proximo_followup_at); return t < cmDia0() ? 'atrasado' : t < cmDia0(1) ? 'hoje' : t < cmDia0(2) ? 'amanha' : t < cmDia0(8) ? 'semana' : 'depois'; };
const cmQuando = (l, g) => { const t = l.proximo_followup_at, hm = cmD('hm', t); return g === 'semdata' ? 'Sem data' : g === 'hoje' || g === 'amanha' ? hm
  : g === 'atrasado' && new Date(t) >= cmDia0(-1) ? 'Ontem, ' + hm : g === 'semana' ? cmD('sem', t) + ', ' + hm : cmD('dm', t) + ', ' + hm; };
/* etapa de fechado ou perdido: os tempos de ganho e perda seguem a etapa */
const cmTempos = (p, ant) => { const agora = new Date().toISOString();
  p.ganho_em = p.stage === 'fechado_win' ? ant?.ganho_em || agora : null; p.perdido_em = p.stage === 'perdido' ? ant?.perdido_em || agora : null; return p; };

/* o que aparece: segmento, depois métrica, etapa (só na lista), busca. Fechados e perdidos ficam de fora, menos se pedidos. */
const cmBase = (seg = CM.seg) => CM.leads.filter(l => cmSeg(l) === seg);
const cmFechOk = l => CM.fech || CM.met === 'fechados' || (CM.cv === 'lista' && CM.etp) || cmAberto(l);
function cmVis(tudo, seg) {
  const q = norm(CM.q.trim());
  return cmBase(seg).filter(l => (!CM.met || CM_MP[CM.met](l)) && (CM.cv !== 'lista' || !CM.etp || cmEtapa(l) === CM.etp)
    && (tudo || cmFechOk(l)) && cmFiltroOk(l)
    && (!q || norm([l.name, cmHandle(l.instagram_url), l.whatsapp, cmCidade(l), l.socio_nome].join(' ')).includes(q)));
}

/* filtros da barra: estado, cidade e os de sim ou não (com WhatsApp, com dono, 2 ou mais casas) */
const CM_FF = [['wa', 'Com WhatsApp', l => !!cmWa(l.whatsapp)], ['dono', 'Com dono', l => !!String(l.socio_nome || '').trim()], ['casas', '2 ou mais casas', l => (Number(l.unidades_count) || 0) >= 2]];
const cmUf = l => String(l.endereco_uf || '').trim().toUpperCase();
const cmFiltroOk = l => (!CM.fuf || cmUf(l) === CM.fuf) && (!CM.fcid || cmCidade(l) === CM.fcid) && CM_FF.every(([k, , f]) => !CM.ff.includes(k) || f(l));
function cmFiltros() {
  const b = cmBase(), conta = f => { const m = new Map(); b.forEach(l => { const k = f(l); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], 'pt-BR')); };
  const ufs = conta(cmUf), cids = conta(l => !CM.fuf || cmUf(l) === CM.fuf ? cmCidade(l) : '');
  const sel = (ch, rot, v, ls) => `<select class="slc" data-ch="${ch}" aria-label="${rot}"><option value="">${rot === 'Estado' ? 'Todos os estados' : 'Todas as cidades'}</option>${ls.map(([k, n]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(k)} (${n})</option>`).join('')}</select>`;
  const algum = CM.fuf || CM.fcid || CM.ff.length;
  return (ufs.length > 1 || CM.fuf ? sel('cmuf', 'Estado', CM.fuf, ufs) : '') + (cids.length > 1 || CM.fcid ? sel('cmcid', 'Cidade', CM.fcid, cids) : '')
    + CM_FF.map(([k, n]) => `<button class="chip${CM.ff.includes(k) ? ' on' : ''}" data-a="cmff" data-v="${k}" aria-pressed="${CM.ff.includes(k)}">${n}</button>`).join('')
    + (algum ? `<button class="chip" data-a="cmlimpa">${ic('x')}Limpar filtros</button>` : '');
}

/* peças da tela */
const cmVazio = (a, b) => `<p class="vz"><b>${a}</b><br>${b}</p>`;
const cmAv = (r, s = 24) => r ? `<span class="pa" style="--pc:${PAL[[...String(r)].reduce((a, c) => a + c.charCodeAt(0), 0) % PAL.length]};--s:${s}px" title="${esc(cmResp(r))}">${esc(cmResp(r).charAt(0).toUpperCase())}</span>` : '';
const cmLinkWa = l => { const w = cmWa(l.whatsapp); return w ? `<a class="wa" data-a="wa" href="https://api.whatsapp.com/send?phone=${w}" target="_blank" rel="noopener" draggable="false" aria-label="Abrir o WhatsApp de ${esc(l.name)}">${ic('whatsapp-logo')}</a>` : ''; };
/* cartão verde de propostas: anéis girando ao fundo (igual ao painel do site) e o anel de quantas já têm retorno marcado */
const cmAneis = `<svg class="aneis" viewBox="0 0 600 600" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(k => `<circle cx="300" cy="300" r="${44 * k}" pathLength="100" stroke-dasharray="93 7" stroke-opacity="${(0.088 + 0.012 * k).toFixed(3)}" transform="rotate(${67 * (k - 1)} 300 300)"/>`).join('')}</svg>`;
const cmAnel = (a, b) => `<div class="ring-c"><svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="38.5" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="7"/><circle cx="42" cy="42" r="38.5" fill="none" stroke="#30D158" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(241.9 * a / b).toFixed(1)} 241.9" transform="rotate(-90 42 42)"/></svg><strong>${a}/${b}</strong><small>com retorno</small></div>`;
const cmProp = l => l.valor_proposta_cents != null ? cmDinheiro(l.valor_proposta_cents) : '<span class="g">sem proposta</span>';

function cmStats() {
  const b = cmBase(), mesa = b.filter(cmMesa), soma = mesa.reduce((s, l) => s + Number(l.valor_proposta_cents), 0), comRet = mesa.filter(l => l.proximo_followup_at).length,
    novos = b.filter(CM_MP.novos), hoje = novos.filter(l => new Date(l.created_at) >= cmDia0()).length,
    ret = b.filter(CM_MP.retornos), atr = ret.filter(l => cmRet(l)[1] === 'ruim').length,
    fech = b.filter(CM_MP.fechados), fv = fech.reduce((s, l) => s + (Number(l.valor_proposta_cents) || 0), 0);
  const k = (m, a, v, sub, tom = '', extra = '', cls = '') => `<button class="kpi${cls}${CM.met === m ? ' on' : ''}" data-a="cmmet" data-v="${m}" aria-pressed="${CM.met === m}">${cls ? cmAneis : ''}<div><span>${a}</span><b>${v}</b><small${tom ? ` class="${tom}"` : ''}>${sub}</small></div>${extra}</button>`;
  return k('mesa', 'Propostas na mesa', cmDinheiro(soma), mesa.length ? `em ${nn(mesa.length, 'lead', 'leads')}` : 'nenhuma proposta aberta', '', mesa.length ? cmAnel(comRet, mesa.length) : '', ' hero')
    + k('novos', 'Novos sem contato', novos.length, hoje ? `${hoje} ${hoje === 1 ? 'chegou' : 'chegaram'} hoje` : 'nenhum chegou hoje', hoje ? 'bom' : '')
    + k('retornos', 'Retornos pra hoje', ret.length, atr ? nn(atr, 'atrasado', 'atrasados') : 'nenhum atrasado', atr ? 'ruim' : '')
    + k('fechados', 'Fechados no mês', fech.length, fv ? `${cmDinheiro(fv)} em contratos` : fech.length ? 'sem valor informado' : 'nenhum ainda');
}
function cmCard(l, jan) {
  const h = cmHandle(l.instagram_url), r = cmRet(l), pd = cmParou(l), cid = cmCidade(l), fx = l.faturamento ? cmFaixa(l.faturamento) : '', id = esc(l.id);
  /* coluna fina: o Instagram vira ícone ao lado do WhatsApp e a 2ª linha fica com a cidade inteira (sem cidade, o @ escrito) */
  const ig = h ? `<a class="wa cmk-ig" data-a="cmlink" href="${esc(cmIgUrl(l.instagram_url))}" target="_blank" rel="noopener" draggable="false" aria-label="Abrir o Instagram @${esc(h)}" title="@${esc(h)}">${ic('instagram-logo')}</a>` : '';
  const lugar = cid ? cid + (cmUf(l) ? '/' + cmUf(l) : '') : '', orig = l.origem && !['prospeccao_ativa', 'lead_formulario'].includes(l.origem) ? cmOrig(l.origem) : '';
  const o = [lugar || (h ? '@' + h : ''), orig].filter(Boolean).map(x => `<span class="ell">${esc(x)}</span>`).join('<span aria-hidden="true">·</span>');
  const l3 = cmQuente(l) ? `<div class="r3"><i class="dot" style="--e:${l.qualificado ? '#15803d' : '#d97706'}"></i>${esc(pd ? 'Site · ' + pd.charAt(0).toLowerCase() + pd.slice(1) : 'Site' + (fx ? ' · ' + fx : ''))}</div>` : '';
  const l4 = l.valor_proposta_cents != null || l.responsavel ? `<div class="r4"><span>${cmProp(l)}</span>${cmAv(l.responsavel)}</div>` : '';
  /* na janela da etapa o cartão ganha a lixeira (o botão por dentro do cartão não abre a ficha: o clique e o Enter param nele) */
  const del = jan ? `<button type="button" class="wa cmk-del" data-a="cmEtExc" data-v="${id}" aria-label="Excluir ${esc(l.name || 'lead')}" title="Excluir">${ic('trash')}</button>` : '';
  return `<div class="ld" ${jan ? '' : 'draggable="true" '}role="button" tabindex="0" data-a="${jan ? 'cmEtLead' : 'cmlead'}" data-v="${id}" data-lead="${id}"><div class="r1"><b>${esc(l.name || 'Sem nome')}</b>${ig || cmWa(l.whatsapp) || del ? `<span class="cmk-ic">${ig}${cmLinkWa(l)}${del}</span>` : ''}</div>
<div class="r2"><span class="cmk-o">${o}</span><span class="qd ${r ? r[1] : ''}">${r ? r[0] : cmIdade(l.created_at)}</span></div>${l3}${l4}</div>`;
}
function cmKanban(vl) {
  const cols = CM_ETP.filter(([k]) => CM.fech || CM.met === 'fechados' || !CM_FECH.includes(k)).map(([k, n, cor, i]) => [k, n, cor, i, vl.filter(l => cmEtapa(l) === k)]).filter(c => !CM.met || c[4].length);
  return `<div class="kbw" data-sc><div class="kb">${cols.map(([k, n, cor, i, ls], x) => { const sm = ls.reduce((s, l) => s + (Number(l.valor_proposta_cents) || 0), 0);
    const cab = `<span class="ki" style="--e:${cor};--k:${x}">${ic(i)}</span><div><b>${n}</b><small>${nn(ls.length, 'lead', 'leads')}${sm ? ' · ' + cmDinheiro(sm) : ''}</small></div>`;
    return `<div class="kc" data-drop="${k}">${ls.length ? `<button type="button" class="kh" data-a="cmEt" data-v="${k}" title="Ver ${n} em tela grande">${cab}<span class="kh-x" aria-hidden="true">${ic('squares-four')}</span></button>` : `<div class="kh">${cab}</div>`}<div class="kl" data-sc>${ls.length ? ls.map(l => cmCard(l)).join('') : '<p class="vz">Nenhum lead aqui</p>'}</div></div>`; }).join('')}</div></div>`;
}
/* janela da etapa: os mesmos leads da coluna (espaço, busca e filtros do quadro) em cartões maiores. top devolve a rolagem na volta da ficha. */
function cmEtJan(k, top = 0) {
  const e = CM_ETP.find(x => x[0] === k); if (!e) return;
  const ls = cmVis().filter(l => cmEtapa(l) === k), sm = ls.reduce((s, l) => s + (Number(l.valor_proposta_cents) || 0), 0);
  CM.etj = {k, top}; CM.etv = false; CM.ab = null;
  abre(`<div class="cmj-h">${gh(ic(e[3]), CM_SEGS.find(x => x[0] === CM.seg)?.[1] || 'Comercial')}
<div class="cmj-t"><div><h3>${e[1]}</h3><p class="meta">${nn(ls.length, 'lead', 'leads')}${sm ? ' · ' + cmDinheiro(sm) : ''}</p></div></div></div>
<div class="cme-g" data-sc>${ls.length ? ls.map(l => cmCard(l, true)).join('') : '<p class="vz">Nenhum lead aqui</p>'}</div>
<div class="cmj-f"><button class="bt sec" data-a="fecha">Fechar</button></div>`, true, 'cmmod cme');
  if (top) { const g = $('.cme-g'); if (g) g.scrollTop = top; }
}
/* depois de salvar ou excluir: se a ficha veio da janela da etapa, volta pra ela na mesma altura; senão fecha */
const cmSai = () => { CM.ab = null; if (CM.etv && CM.etj) cmEtJan(CM.etj.k, CM.etj.top); else fecha(); };
function cmLista(vl) {
  return `<div class="tbw" data-sc><table class="tb"><thead><tr><th>Nome</th><th>Etapa</th><th>Origem</th><th>Cidade</th><th>Quem</th><th class="num">Proposta</th><th>Retorno</th></tr></thead><tbody>${vl.map(l => { const r = cmRet(l), h = cmHandle(l.instagram_url), e = cmEtapa(l);
    return `<tr data-a="cmlead" data-v="${esc(l.id)}" tabindex="0"><td><b>${esc(l.name || 'Sem nome')}</b><small>${h ? '@' + esc(h) : 'sem Instagram'}</small></td><td><span class="spl" style="--c:${CM_ETC[e]}">${CM_ETN[e]}</span></td><td>${esc(cmOrig(l.origem))}</td><td>${esc(cmCidade(l))}</td><td>${cmAv(l.responsavel)}</td><td class="num">${cmProp(l)}</td><td><span class="qd ${r ? r[1] : ''}">${r ? r[0] : cmIdade(l.created_at)}</span></td></tr>`; }).join('')}</tbody></table></div>`;
}
function cmLinhaFu(l, g) {
  const id = esc(l.id), v = l.valor_proposta_cents != null ? cmDinheiro(l.valor_proposta_cents) : '';
  return `<div class="fr"><div class="nm" role="button" tabindex="0" data-a="cmlead" data-v="${id}"><b>${esc(l.name || 'Sem nome')}</b><span>${esc([CM_ETN[cmEtapa(l)], v, cmQuando(l, g), cmResp(l.responsavel)].filter(Boolean).join(' · '))}</span></div>${cmLinkWa(l)}
<select class="slc" data-ch="cmret" data-v="${id}" aria-label="Remarcar o retorno de ${esc(l.name)}">${opts([['', g === 'semdata' ? 'Marcar retorno' : 'Remarcar'], ['1', 'Amanhã'], ['3', 'Em 3 dias'], ['7', 'Em 1 semana']].concat(g === 'semdata' ? [] : [['x', 'Tirar a data']]), '')}</select></div>`;
}
/* devolve [html, texto da contagem] */
function cmFollow(vl) {
  const ab = vl.map(l => [l, cmGrupo(l)]).filter(x => x[1]), n = nn(ab.length, 'lead', 'leads') + ' pra acompanhar';
  if (!ab.length) return [cmVazio('Nenhum retorno marcado', 'Marque a data no campo Próximo retorno, na ficha do lead.'), n];
  return [`<div class="fu">${CM_GFU.map(([g, t]) => { const ls = ab.filter(x => x[1] === g).map(x => x[0]); if (!ls.length) return '';
    ls.sort(g === 'semdata' ? (a, b) => (b.valor_proposta_cents || 0) - (a.valor_proposta_cents || 0) : (a, b) => new Date(a.proximo_followup_at) - new Date(b.proximo_followup_at));
    const sm = ls.reduce((s, l) => s + (Number(l.valor_proposta_cents) || 0), 0);
    return `<div class="fg"><div class="fgh${g === 'atrasado' ? ' ruim' : ''}">${t}<em>${ls.length}</em>${sm ? `<small>${cmDinheiro(sm)} em proposta</small>` : ''}</div>${ls.map(l => cmLinhaFu(l, g)).join('')}</div>`; }).join('')}</div>`, n];
}

/* pinta só o miolo: chips, números e a lista. A barra de busca e os filtros ficam, pra não perder o que se digita. */
function cmPreenche() {
  const c = $('#cm-c'); if (!c) return;
  const tot = cmBase().length, vl = cmVis(), cnt = k => CM.leads.filter(l => cmSeg(l) === k).length;
  $('#cm-sg').innerHTML = `<div class="segs">${CM_SEGS.map(([k, n]) => `<button class="chip${CM.seg === k ? ' on' : ''}" data-a="cmseg" data-v="${k}" aria-pressed="${CM.seg === k}">${n}<span class="q">${cnt(k)}</span></button>`).join('')}</div>
<div class="segc" role="tablist">${[['kanban', 'kanban', 'Kanban'], ['lista', 'list', 'Lista'], ['follow', 'phone', 'Follow-up']].map(([k, i, n]) => `<button class="${CM.cv === k ? 'on' : ''}" role="tab" aria-selected="${CM.cv === k}" data-a="cmcv" data-v="${k}">${ic(i)}${n}</button>`).join('')}</div>`;
  $('#cm-st').innerHTML = cmStats();
  const fl = $('#cm-fl'); if (fl) fl.innerHTML = cmFiltros();
  const tt = $('#cm-tt'); if (tt) tt.innerHTML = {site: 'Leads do <em>site</em>', prosp: 'Prospecção <em>ativa</em>', outros: 'Indicação e <em>outros</em>'}[CM.seg] || 'Comercial';
  let corpo, n = vl.length === tot ? nn(tot, 'lead', 'leads') : `${vl.length} de ${nn(tot, 'lead', 'leads')}`;
  if (!tot) corpo = CM.seg === 'site' ? cmVazio('Nenhum lead do site ainda', 'Quem preencher o formulário do site aparece aqui sozinho.') : cmVazio('Nenhum lead aqui ainda', 'Cadastre o primeiro no botão Novo lead.');
  else if (!vl.length) { /* a busca não achou neste grupo: aponta os outros grupos onde ela acha, com botão pra trocar */
    const fora = CM.q.trim() ? CM_SEGS.filter(([k]) => k !== CM.seg).map(([k, nome]) => [k, nome, cmVis(false, k).length]).filter(x => x[2]) : [];
    corpo = fora.length ? cmVazio('Nada encontrado neste grupo', `A busca achou em outro grupo:<span class="cm-fora">${fora.map(([k, nome, q]) => `<button class="chip" data-a="cmseg" data-v="${k}">Ver em ${nome}<span class="q">${q}</span></button>`).join('')}</span>`)
      : cmVazio('Nada encontrado', CM.fuf || CM.fcid || CM.ff.length ? `Nenhum lead com esses filtros.<span class="cm-fora"><button class="chip" data-a="cmlimpa">${ic('x')}Limpar filtros</button></span>` : 'Ajuste a busca para ver todos.'); }
  else if (CM.cv === 'kanban') corpo = cmKanban(vl);
  else if (CM.cv === 'lista') corpo = cmLista(vl);
  else [corpo, n] = cmFollow(vl);
  c.innerHTML = `<p class="fuh">${CM.ld ? gmCarr : n}</p>${corpo}`;
  cjHudPinta();
}
const cmAtu = () => { if (CM.st !== 'ok') return; if ($('#cm-c')) mantemFoco(sec('comercial'), cmPreenche); else if ($('#cj')) cjPinta(); };

/* esqueleto de cada estado. Só repinta quando o estado muda (CM.k), senão a busca em digitação sumia a cada novidade do app. */
function cmTela() {
  const s = sec('comercial'), parceiros = CM.area === 'parceiros', metas = CM.area === 'metas';
  const acao = parceiros
    ? `<button class="bt pri" data-a="cmparceironovo">${ic('plus')}Novo parceiro</button>`
    : metas ? `<button class="bt pri" data-a="cjMetas">${ic('target')}Mudar metas</button>`
    : `<button class="bt pri" data-a="cmnovo">${ic('plus')}Novo lead</button>`;
  const topo = `<div class="topo"><div><h2 id="cm-tt">${parceiros ? 'Parceiros' : metas ? 'Metas' : 'Comercial'}</h2><p class="lock">${ic('lock-simple')}${parceiros ? 'Acesso da conta principal' : 'Só administradores veem esta aba'}</p></div>${parceiros || CM.st === 'ok' ? acao : ''}</div>`;
  const areas = `<div class="segc cm-areas" role="group" aria-label="Áreas do Comercial">
${[['leads', 'briefcase', 'Leads'], ['metas', 'trophy', 'Metas']].concat(cmParceirosPermitido() ? [['parceiros', 'handshake', 'Parceiros']] : []).map(([area, icon, label]) =>
    `<button class="${CM.area === area ? 'on' : ''}" data-a="cmarea" data-v="${area}" aria-pressed="${CM.area === area}">${ic(icon)}${label}</button>`).join('')}</div>`;
  if (parceiros) {
    s.innerHTML = topo + areas + cmParceirosTela();
    cmParceirosPreenche();
  } else if (CM.st === 'ok' && metas) {
    s.innerHTML = `${topo}${areas}<div class="cj" id="cj"></div>`;
    CJ.animar = true; cjPinta();
  } else if (CM.st === 'ok') {
    s.innerHTML = `${topo}${areas}<div id="cj-hud"></div><div class="vw" id="cm-sg"></div><div class="kpis" id="cm-st"></div>
<div class="tool"><label class="busca">${ic('magnifying-glass')}<input type="search" data-in="cmq" value="${esc(CM.q)}" placeholder="Buscar nome, @ ou cidade" aria-label="Buscar lead"></label>
${CM.cv === 'lista' ? `<select class="slc" id="cm-etp" data-ch="cmetp" aria-label="Etapa"><option value="">Todas as etapas</option>${opts(CM_ETP.map(e => [e[0], e[1]]), CM.etp)}</select>` : ''}
<span class="cm-fl" id="cm-fl"></span><button class="chip${CM.fech ? ' on' : ''}" data-a="cmfech" aria-pressed="${CM.fech}">Fechados e perdidos</button>
<button class="ib" id="cm-rf" data-a="cmatual" aria-label="Atualizar a lista"${CM.ld ? ' disabled' : ''}>${ic('arrows-clockwise')}</button><button class="bt sec" data-a="cmcsv">${ic('export')}Exportar</button></div><div id="cm-c"></div>`;
    cmPreenche();
  } else if (CM.st === 'erro') {
    s.innerHTML = `${topo}${areas}<div class="cmlg"><h3>${CM.em ? 'Sem acesso ao Comercial' : 'O Comercial não respondeu'}</h3><p class="meta">${CM.em || 'O banco do Comercial não abriu agora. Confira a internet e tente de novo.'}</p><button class="bt pri w" data-a="cmtent">Tentar de novo</button></div>`;
  } else s.innerHTML = `${topo}${areas}<p class="vz spn">Carregando.</p>`;
}
R.comercial = () => {
  const podeParceiros = cmParceirosPermitido();
  if (CM.pre || (CM.area === 'parceiros' && !podeParceiros)) CM.area = 'leads';
  if (CM.area !== 'parceiros' && CM.st === 'ini') cmIni();
  if (CM.st === 'ok' && CJ.st === 'ini') cjCarrega();
  const estado = CM.area === 'parceiros' ? 'parceiros' : `${CM.area}:${CM.st}:${podeParceiros}`;
  if (CM.k !== estado) { cmTela(); CM.k = estado; }
  if (CM.area === 'parceiros' && CMP.st === 'ini') cmParceirosCarrega();
  if (CM.pre && CM.st === 'ok') { const p = CM.pre; CM.pre = null; cmNovo(p); }
};

/* banco: o supabase-js só entra na primeira vez que a aba abre */
const cmRes = async q => { try { return await q; } catch (e) { return {error: e}; } };
/* entrada sem senha: o site confere o login do app (só e-mail liberado em COMERCIAL_EMAILS no servidor do site) e devolve um código de uso único do banco do Comercial */
const CM_PONTE = 'https://fogoelucro.com.br/api/comercial-entrar';
async function cmPonte() {
  const sb = CM.sb, u = _auth.currentUser;
  if (!u) throw Object.assign(new Error('sem login'), {st: 401});
  const r = await fetch(CM_PONTE, {method: 'POST', body: await u.getIdToken()});
  if (!r.ok) throw Object.assign(new Error('ponte ' + r.status), {st: r.status});
  const {token_hash} = await r.json();
  const {error} = await sb.auth.verifyOtp({token_hash, type: 'magiclink'});
  if (error) throw error;
}
async function cmIni() {
  const g = CM.g; CM.st = 'carr'; CM.em = '';
  try {
    if (!CM.sb) { const {createClient} = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.105.4/+esm'); const sb = CM.sb = createClient(CM_CFG.url, CM_CFG.anon, {auth: {persistSession: false}}); sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && CM.sb === sb && CM.st === 'ok') { CM.st = 'ini'; pjScheduleRender(); } }); }
    await cmPonte();
    if (g !== CM.g) return;
    await cmCarrega();
  } catch (e) { if (g === CM.g) { CM.st = 'erro'; if (e?.st === 403) CM.em = 'Este login ainda não foi liberado no Comercial. Fale com o David.'; } }
  if (g === CM.g) pjScheduleRender();
}
/* lê todos os leads. Devolve true se deu certo. Na atualização, falhar não derruba a tela, só avisa. */
async function cmCarrega(ref) {
  const g = CM.g, todos = [];
  for (;;) { // o banco entrega no máximo 1.000 por pedido: pede em páginas até vir vazia (o id desempata os criados no mesmo envio)
    const {data, error} = await cmRes(CM.sb.from('crm_deals').select('*').order('created_at', {ascending: false}).order('id').range(todos.length, todos.length + 999));
    if (g !== CM.g) return false;
    if (error) {
      if (!ref || error.code === 'PGRST301' || /jwt/i.test(error.message || '')) CM.st = 'erro';
      else toast('Não deu para atualizar. Tente de novo.', 3500, 'error');
      return false;
    }
    if (!data?.length) break;
    todos.push(...data);
  }
  CM.leads = todos; cmOrdena(); CM.st = 'ok'; return true;
}
/* saiu do app: some com os leads da memória e encerra a sessão do banco que o login do app abriu */
function cmSair() {
  const sb = CM.sb;
  Object.assign(CM, {st: 'ini', area: 'leads', k: '', em: '', sb: null, leads: [], seg: cmSegSalvo(), met: '', etp: '', q: '', fuf: '', fcid: '', ff: [], cv: 'kanban', fech: false, pre: null, nt: null, ld: false, g: CM.g + 1});
  cmParceirosSair(); cjSair();
  sb?.auth.signOut({scope: 'local'}).catch(() => {});
  const s = sec('comercial'); if (s) s.innerHTML = '';
  if (CM.ab) { CM.ab = null; fecha(true); }
}
A.cmtent = () => { CM.st = 'ini'; pjScheduleRender(); };

/* escritas: só por clique. Mover etapa, remarcar, salvar a ficha e criar lead. Toda atualização leva updated_at. */
async function cmMove(id, st) {
  const l = cmLead(id); if (!l || !CM_ETN[st] || cmEtapa(l) === st) return true;
  const ant = {stage: l.stage, ganho_em: l.ganho_em, perdido_em: l.perdido_em, updated_at: l.updated_at}, cja = st === 'fechado_win' ? cjAntes() : null;
  const p = cmTempos({stage: st, updated_at: new Date().toISOString()}, l);
  Object.assign(l, p); cmAtu();
  const {error} = await cmRes(CM.sb.from('crm_deals').update(p).eq('id', l.id));
  if (error) { Object.assign(cmLead(id) || l, ant); cmAtu(); toast('Não deu para mover o lead. Tente de novo.', 3500, 'error'); return false; }
  if (cja && CJ.st === 'ok') cjDepois(cja, l); else toast('Movido para ' + CM_ETN[st] + '.');
  return true;
}
async function cmRemarca(id, op) {
  const l = cmLead(id); if (!l) return;
  let iso = null;
  if (op !== 'x') { const ant = l.proximo_followup_at ? new Date(l.proximo_followup_at) : null, d = cmDia0(Number(op)); if (ant && !isNaN(ant)) d.setHours(ant.getHours(), ant.getMinutes(), 0, 0); else d.setHours(10, 0, 0, 0); iso = d.toISOString(); }
  const ant = {proximo_followup_at: l.proximo_followup_at, updated_at: l.updated_at}, p = {proximo_followup_at: iso, updated_at: new Date().toISOString()};
  Object.assign(l, p); cmAtu();
  const {error} = await cmRes(CM.sb.from('crm_deals').update(p).eq('id', l.id));
  if (error) { Object.assign(cmLead(id) || l, ant); cmAtu(); return toast('Não deu para remarcar. Tente de novo.', 3500, 'error'); }
  toast(iso ? `Retorno marcado para ${cmD('dm', iso)} às ${cmD('hm', iso)}.` : 'Data de retorno tirada.');
}
/* o card some do lugar ao soltar e o dragend pode não vir: adia o movimento pro fim do evento */
const cmSolta = (id, st) => { setTimeout(() => cmMove(id, st), 0); };
CH.cmret = (v, el) => { el.blur(); if (v) cmRemarca(el.dataset.v, v); };
/* etapa e retorno pela janela: mexem na hora (o mover e o remarcar já voltam sozinhos se o banco recusar) e a janela acompanha */
A.cmpasso = async st => { const p = cmMove(CM.ab, st); cmJAtu(); await p; cmJAtu(); };
A.cmjret = async op => { const p = cmRemarca(CM.ab, op); cmJAtu(['proximo_followup_at']); await p; cmJAtu(['proximo_followup_at']); };

/* ficha do lead: o formulário só manda o que mudou */
function cmCampo([c, n, k, x = '', w], l, e) {
  const v = CM_K[k][0](l[c]), cl = w ? ' class="cm-full"' : '';
  if (k === 'b') return `<label class="ckx"><input type="checkbox" name="${c}"${v ? ' checked' : ''}>${n}</label>`;
  if (k === 's') { const L = c === 'origem' ? [['', 'Sem origem']].concat(CM_ORIG) : [['', 'Sem responsável']].concat(CM_RESP);
    return `<label${cl}>${n}<select name="${c}">${opts(L.some(o => o[0] === v) ? L : L.concat([[v, v]]), v)}</select></label>`; }
  if (k === 'x') return `<label class="cm-full"${c === 'motivo_perda' ? ` id="cm-mp"${e === 'perdido' ? '' : ' hidden'}` : ''}>${n}<textarea name="${c}" rows="3"${x ? ' ' + x : ''}>${esc(v)}</textarea></label>`;
  return `<label${cl}>${n}<input name="${c}" type="${CM_T[k] || 'text'}"${k === 'n' ? ' step="any"' : ''} value="${esc(v)}" ${x}></label>`;
}
/* o que o formulário mudou em relação ao lead (serve pro salvar e pro "Fechar sem salvar?") */
const cmDif = (fd, l) => { const p = {};
  CM_CAMPOS.forEach(([, fs]) => fs.forEach(([c, , k]) => { if (k === 'b') { if (fd.has(c) !== !!l[c]) p[c] = fd.has(c); } else { const v = cmStr(fd.get(c)); if (v !== CM_K[k][0](l[c])) p[c] = CM_K[k][1](v); } }));
  return p; };
/* link de fora só com http(s): o que vem do banco nunca vira javascript: */
const cmUrl = u => { const s = String(u || '').trim(); return /^https?:\/\//i.test(s) ? s : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s) ? 'https://' + s : ''; };
const cmLk = (href, html, cls = '') => href ? `<a${cls ? ` class="${cls}"` : ''} data-a="cmlink" href="${esc(href)}" target="_blank" rel="noopener">${html}</a>` : '';
/* janela do lead, peça por peça: etapas, dono, retorno, contato, negócio e onde fica */
const cmJEtp = l => { const e = cmEtapa(l); return CM_ETP.map(([k, n, cor]) => `<button type="button" class="${k === e ? 'on' : ''}" style="--c:${cor}" data-a="cmpasso" data-v="${k}" aria-pressed="${k === e}"><span class="d"></span>${n}</button>`).join(''); };
function cmJDono(l) {
  const s = String(l.socio_nome || '').trim(), hs = [...new Set([...s.matchAll(/@([\w.]+)/g)].map(m => m[1].replace(/\.+$/, '')))];
  const nome = s.replace(/\s*\([^()]*@[^()]*\)/g, '').replace(/@[\w.]+/g, '').replace(/\s+([,.])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  return `<small>${ic('user')}Dono</small>${s ? `<b class="cmj-n">${esc(nome || s)}</b>${hs.map(h => cmLk('https://instagram.com/' + encodeURIComponent(h), `${ic('instagram-logo')}@${esc(h)}`, 'cmj-ig')).join('')}` : '<p class="cmj-0">Ninguém anotado ainda. Preencha em Pessoa de contato.</p>'}`;
}
function cmJRet(l) {
  const t = l.proximo_followup_at ? new Date(l.proximo_followup_at) : null, ok = !!t && !isNaN(t), g = ok ? cmGrupo(l) : '', hm = ok ? cmD('hm', t) : '';
  const tx = !ok ? 'Nenhum retorno marcado' : g === 'atrasado' ? `Atrasado: ${cmD('dm', t)} às ${hm}` : g === 'hoje' ? `Hoje às ${hm}` : g === 'amanha' ? `Amanhã às ${hm}` : `${cmD('sem', t)}, ${cmD('dm', t)} às ${hm}`;
  const bs = [['1', 'Amanhã'], ['3', 'Em 3 dias'], ['7', 'Em 1 semana']].concat(ok ? [['x', 'Tirar a data']] : []);
  return `<small>${ic('calendar-check')}Próximo retorno</small><b class="cmj-q${g === 'atrasado' ? ' ruim' : g === 'hoje' ? ' am' : ''}">${tx}</b><div class="cmj-rq">${bs.map(([v, n]) => `<button type="button" class="chip" data-a="cmjret" data-v="${v}">${n}</button>`).join('')}</div>`;
}
function cmJCont(l) {
  const w = cmWa(l.whatsapp), em = String(l.email || '').trim(), site = cmUrl(l.website_url);
  const ls = [w ? cmLk(`https://api.whatsapp.com/send?phone=${w}`, `${ic('whatsapp-logo')}${esc(l.whatsapp)}`) : '',
    em ? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) ? `<a href="mailto:${esc(em)}">${ic('envelope-simple')}${esc(em)}</a>` : `<span>${ic('envelope-simple')}${esc(em)}</span>`) : '',
    site ? cmLk(site, `${ic('globe')}${esc(site.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''))}`) : ''].filter(Boolean);
  return `<small>${ic('phone')}Contato</small>${ls.length ? `<div class="cmj-ls">${ls.join('')}</div>` : '<p class="cmj-0">Sem contato anotado.</p>'}`;
}
function cmJNeg(l) {
  /* faixa que eu estimei vem como "Estimado: ..." no banco: aparece sem o prefixo, com a marca "estimado" ao lado */
  const fat = String(l.faturamento ?? '').trim(), est = /^estimado:\s*/i.test(fat), fv = est ? fat.replace(/^estimado:\s*/i, '') : fat;
  const tx = v => v == null || v === '' ? '' : esc(String(v));
  const it = [[cmQuente(l) ? 'Faixa informada' : 'Faturamento', fv ? esc(fv.charAt(0).toUpperCase() + fv.slice(1)) + (est ? ' <small>estimado</small>' : '') : ''],
    ['Unidades', tx(l.unidades_count)], ['Nota no Google', tx(l.gmb_score)],
    ['Proposta', l.valor_proposta_cents != null ? tx(cmMoney(l.valor_proposta_cents)) : ''], ['Chance de fechar', l.probabilidade != null ? tx(l.probabilidade + '%') : ''],
    ['Formulário', tx(cmParou(l))], ['Quem cuida', tx(cmResp(l.responsavel))]].filter(([, v]) => v);
  return `<small>${ic('chart-bar')}Negócio</small>${it.length ? `<dl class="cmj-dl">${it.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : '<p class="cmj-0">Nada anotado ainda.</p>'}`;
}
function cmJOnde(l) {
  const lugar = [l.endereco_rua, l.endereco_bairro, l.endereco_cidade, l.endereco_uf].filter(Boolean).join(', ') || l.localizacao || '';
  const mapa = cmUrl(l.gmb_url) || (lugar || l.name ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([l.name, lugar].filter(Boolean).join(' ')) : '');
  return `<small>${ic('map-pin')}Onde fica</small><p class="cmj-p">${esc(lugar || 'Sem endereço anotado')}</p>${cmLk(mapa, `${ic('arrow-square-out')}Abrir no Maps`, 'cmj-mp')}`;
}
/* registrar contato: o que a régua sugere pra cada resultado (etapa, dias até o retorno, nome da data e a explicação) */
const cmNotaRes = b => { const [c, r] = String(b || '').split('\n')[0].split(' · '); return CM_CAN.some(x => x[0] === c) && CM_RES.some(x => x[0] === r) ? r : ''; };
const cmTent = () => { let n = 0; for (const x of CM.nt || []) { const r = cmNotaRes(x.body); if (r === 'Sem resposta') n++; else if (r) break; } return n; };
/* retorno às 14h; sábado e domingo passam pra segunda */
const cmDiaUtil = d => { const t = cmDia0(d), w = t.getDay(); if (!w || w === 6) t.setDate(t.getDate() + (w ? 2 : 1)); t.setHours(14, 0, 0, 0); return t; };
function cmSug(l, r) {
  const e = cmEtapa(l); let s;
  if (r === 'Sem resposta') { const n = cmTent() + 1, fim = n >= CM_REGUA.length, d = CM_REGUA[Math.min(n, CM_REGUA.length) - 1];
    s = {st: fim ? 'follow_up' : e === 'novo_lead' ? 'contato_feito' : e, d, a: `${n}ª tentativa sem resposta.`, b: fim ? 'Volta daqui a 90 dias.' : `Próxima tentativa em ${d} dias.`}; }
  else if (r === 'Respondeu') s = {st: ['novo_lead', 'follow_up', 'perdido'].includes(e) ? 'contato_feito' : e, d: 1, b: 'Retorno amanhã pra seguir a conversa.'};
  else if (r === 'Marcou reunião') s = {st: e === 'negociacao' ? e : 'reuniao_marcada', d: 1, rot: 'Dia da reunião', b: 'Ponha o dia e a hora da reunião.'};
  else if (r === 'Pediu pra falar depois') s = {st: 'follow_up', d: 30, rot: 'Falar de novo em', b: 'Escolha quando falar de novo.'};
  else s = {st: 'perdido', d: 0, b: 'A anotação vira o motivo da perda.'};
  s.dica = [s.a, s.st !== e ? `Vai pra ${CM_ETN[s.st]}.` : '', s.b].filter(Boolean).join(' ');
  return s;
}
const cmJReg = () => `<form class="fm cmj-rf" id="cmj-reg" data-f="cmreg">
<fieldset class="cmj-g"><legend>Por onde</legend><div class="cmj-op">${CM_CAN.map(([c, i], k) => `<label><input type="radio" name="canal" value="${c}"${k ? '' : ' checked'}>${ic(i)}${c}</label>`).join('')}</div></fieldset>
<fieldset class="cmj-g"><legend>O que aconteceu</legend><div class="cmj-op cor">${CM_RES.map(([r, st], k) => `<label style="--c:${CM_ETC[st]}"><input type="radio" name="res" value="${r}" data-ch="cmjres"${k ? '' : ' checked'}><span class="d"></span>${r}</label>`).join('')}</div></fieldset>
<label>Anotação<textarea name="nota" rows="2" placeholder="Opcional. O que ele disse, o gancho, o próximo passo"></textarea></label>
<div class="cmj-rp"><label id="cmj-ql"><span id="cmj-qt">Próximo retorno</span><input type="datetime-local" name="quando"></label><p class="cmj-dica" id="cmj-dica" aria-live="polite"></p><button class="bt pri" type="submit">${ic('check')}Registrar contato</button></div></form>`;
/* histórico da janela. CM.nt: as notas do lead aberto, da mais nova pra mais velha (null enquanto carrega ou se não deu pra ler) */
function cmJHl(erro) {
  const ls = CM.nt, t = `<h4>${ic('clock')}Histórico${ls?.length ? ` (${ls.length})` : ''}</h4>`;
  if (erro || !ls) return t + `<p class="cmj-0">${erro ? 'Não deu para ler o histórico agora.' : 'Carregando o histórico.'}</p>`;
  if (!ls.length) return t + '<p class="cmj-0">Nenhum contato registrado ainda.</p>';
  return t + `<ol class="cmj-hl">${ls.map(x => { const r = cmNotaRes(x.body), [l1, ...rs] = String(x.body).split('\n'), tx = (r ? rs.join('\n') : String(x.body)).trim(), st = r && CM_RES.find(o => o[0] === r)[1];
    return `<li><span class="d"${st ? ` style="--c:${CM_ETC[st]}"` : ''}></span><b>${esc(r ? l1 : 'Anotação')}</b><time datetime="${esc(x.created_at)}">${cmD('dm', x.created_at)} às ${cmD('hm', x.created_at)}</time>${tx ? `<p>${esc(tx)}</p>` : ''}</li>`; }).join('')}</ol>`;
}
async function cmJHist(id) {
  const {data, error} = await cmRes(CM.sb.from('crm_deal_notes').select('id, body, created_at').eq('deal_id', id).order('created_at', {ascending: false}).limit(200));
  if (CM.ab !== id) return;
  CM.nt = error ? null : data || [];
  const h = $('#cmj-hist'); if (h) h.innerHTML = cmJHl(error);
  cmJSug();
}
/* resultado escolhido: data sugerida pela régua (dá pra mudar), nome da data e a explicação do que vai acontecer */
function cmJSug() {
  const f = $('#cmj-reg'), l = cmLead(CM.ab); if (!f || !l) return;
  const s = cmSug(l, f.elements.res.value);
  $('#cmj-ql').hidden = !s.d; $('#cmj-qt').textContent = s.rot || 'Próximo retorno';
  if (s.d) f.elements.quando.value = cmLocal(cmDiaUtil(s.d).toISOString());
  $('#cmj-dica').textContent = s.dica;
}
CH.cmjres = cmJSug;
/* a nota entra primeiro: se ela falhar, o lead fica como estava. Autor = quem está logado; conta sem perfil no Bússola grava sem autor. */
SUB.cmreg = async fd => {
  const l = cmLead(CM.ab), bt = $('#cmj-reg [type="submit"]'); if (!l || !bt || bt.disabled) return;
  const c = fd.get('canal'), r = fd.get('res'), nota = cmTxt(fd.get('nota')), e = cmEtapa(l), s = cmSug(l, r), q = s.d ? cmDeLocal(fd.get('quando')) : null;
  if (s.d && !q) return toast('Escolha a data do próximo retorno.', 3000, 'error');
  const p = cmTempos({stage: s.st, proximo_followup_at: q, updated_at: new Date().toISOString()}, l);
  if (r === 'Sem interesse') p.motivo_perda = nota || l.motivo_perda || 'Sem interesse';
  if (c === 'Visita') p.ultima_visita_em = new Date().toLocaleDateString('en-CA', CM_TZ);
  bt.disabled = true; const cja = cjAntes();
  const n = {deal_id: l.id, body: `${c} · ${r}` + (nota ? '\n' + nota : ''), author_user_id: (await cmRes(CM.sb.auth.getSession())).data?.session?.user?.id || null};
  let {data: nt, error} = await cmRes(CM.sb.from('crm_deal_notes').insert(n).select('id, body, created_at').single());
  if (error?.code === '23503') ({data: nt, error} = await cmRes(CM.sb.from('crm_deal_notes').insert({...n, author_user_id: null}).select('id, body, created_at').single()));
  if (error || !nt) { bt.disabled = false; return toast('Não deu para registrar. Tente de novo.', 3500, 'error'); }
  if (CJ.st === 'ok') CJ.notas.unshift({...nt, deal_id: l.id});
  const {data, error: e2} = await cmRes(CM.sb.from('crm_deals').update(p).eq('id', l.id).select().single());
  bt.disabled = false;
  if (!e2 && data) { CM.leads = CM.leads.map(x => String(x.id) === String(data.id) ? data : x); cmAtu(); }
  if (CM.ab === l.id) {
    if (CM.nt) { CM.nt.unshift(nt); const h = $('#cmj-hist'); if (h) h.innerHTML = cmJHl(); }
    const f = $('#cmj-reg'); if (f) f.elements.nota.value = '';
    cmJAtu(Object.keys(p)); cmJSug();
  }
  if (e2 || !data) return toast('O contato entrou no histórico, mas a etapa e a data não mudaram. Mude pela janela.', 4500, 'error');
  toast('Contato registrado.' + cjDepois(cja) + (s.st !== e ? ` Foi pra ${CM_ETN[s.st]}.` : '') + (q ? ` Retorno ${cmD('dm', q)} às ${cmD('hm', q)}.` : ''));
};
/* depois de mexer no lead pela janela (mover, remarcar, registrar contato): repinta as etapas e o retorno, devolve o foco ao botão
   e acerta no formulário os campos que mudaram (cs), pra o Salvar não desfazer */
function cmJAtu(cs = []) {
  const g = $('#gav'), l = cmLead(CM.ab); if (!l || g.hidden || !g.classList.contains('cmmod')) return;
  const a = document.activeElement, box = a?.closest?.('#cmj-etp, #cmj-ret'), v = box ? a.dataset.v : '';
  $('#cmj-etp').innerHTML = cmJEtp(l); $('#cmj-ret').innerHTML = cmJRet(l);
  const mp = $('#cm-mp'); if (mp) mp.hidden = cmEtapa(l) !== 'perdido';
  /* o setCustomValidity('') faz o Safari reavaliar o campo: data e hora esvaziada por código ficava "inválida" e o Salvar parava calado */
  const f = $('#cm-fm'); if (f) cs.forEach(c => { const i = f.elements[c], k = CM_KC[c]; if (i && k && k !== 'b') { i.value = CM_K[k][0](l[c]); i.setCustomValidity(''); } });
  if (box && v) box.querySelector(`[data-v="${v}"]`)?.focus({preventScroll: true});
}
function cmFicha(l, volta) {
  CM.ab = l.id; CM.nt = null; CM.etv = !!(volta && CM.etj); const e = cmEtapa(l), h = cmHandle(l.instagram_url), w = cmWa(l.whatsapp);
  const acoes = (w ? `<a class="bt tm-wa" data-a="wa" href="https://api.whatsapp.com/send?phone=${w}" target="_blank" rel="noopener">${ic('whatsapp-logo')}WhatsApp</a>` : '')
    + (h ? cmLk(cmIgUrl(l.instagram_url), `${ic('instagram-logo')}Instagram`, 'bt sec') : '');
  const secs = CM_CAMPOS.map(([t, fs]) => { const campos = `<div class="two">${fs.map(f => cmCampo(f, l, e)).join('')}</div>`;
    return CM_ABERTAS.includes(t) ? `<section class="cmj-sec"><div class="stl">${t}</div>${campos}</section>` : `<details class="cmj-sec"><summary>${t}</summary>${campos}</details>`; }).join('');
  const topo = CM.etv ? `<button type="button" class="cmj-vt" data-a="cmEtVolta">${ic('caret-left')}${CM_ETN[CM.etj.k]}</button>` : ic(cmQuente(l) ? 'storefront' : 'briefcase');
  abre(`<div class="cmj-h">${gh(topo, cmOrig(l.origem))}
<div class="cmj-t"><div><h3>${esc(l.name || 'Sem nome')}</h3><p class="meta">${esc([h ? '@' + h : '', cmCidade(l), 'criado ' + cmIdade(l.created_at)].filter(Boolean).join(' · '))}</p></div>${acoes ? `<div class="cmj-ac">${acoes}</div>` : ''}</div>
<div class="cmj-etp" id="cmj-etp" role="group" aria-label="Etapa do lead">${cmJEtp(l)}</div></div>
<div class="cmj-b"><aside class="cmj-res" aria-label="Resumo do lead"><div class="cmj-c">${cmJDono(l)}</div><div class="cmj-c" id="cmj-ret">${cmJRet(l)}</div><div class="cmj-c">${cmJCont(l)}</div><div class="cmj-c">${cmJNeg(l)}</div><div class="cmj-c">${cmJOnde(l)}</div></aside>
<div class="cmj-dir"><section class="cmj-sec" aria-labelledby="cmj-rt"><div class="stl" id="cmj-rt">Registrar contato</div>${cmJReg()}<div class="cmj-hist" id="cmj-hist">${cmJHl()}</div></section>
<form class="fm cmj-fm" id="cm-fm" data-f="cmficha">${secs}</form></div></div>
<div class="cmj-f"><button type="button" class="bt sec cmj-x" data-a="cmExclui" aria-label="Excluir lead">${ic('trash')}<span>Excluir</span></button><button class="bt sec" data-a="fecha">Fechar</button><button class="bt pri" type="submit" form="cm-fm">Salvar</button></div>`, true, 'cmmod');
  $('#gav').sujo = () => { const f = $('#cm-fm'), x = cmLead(CM.ab); return !!(f && x && Object.keys(cmDif(new FormData(f), x)).length) || !!$('#cmj-reg')?.elements.nota.value.trim(); };
  cmJSug(); cmJHist(l.id);
}
SUB.cmficha = async fd => {
  const l = cmLead(CM.ab); if (!l) return;
  if (!String(fd.get('name') || '').trim()) return toast('Dê um nome ao restaurante.', 3000, 'error');
  const p = cmDif(fd, l);
  if (!Object.keys(p).length) { cmSai(); return toast('Nada mudou nesse lead.'); }
  p.updated_at = new Date().toISOString();
  const {data, error} = await cmRes(CM.sb.from('crm_deals').update(p).eq('id', l.id).select().single());
  if (error || !data) return toast('Não deu para salvar. Confira os campos e tente de novo.', 3500, 'error');
  CM.leads = CM.leads.map(x => String(x.id) === String(data.id) ? data : x);
  cmSai(); cmAtu(); toast('Lead salvo.');
};
/* excluir: some do CRM de vez, com o histórico (o banco apaga as anotações junto). O select confere que apagou mesmo:
   sem permissão o banco não dá erro, só não apaga */
async function cmApaga(l) {
  if (!await pjConfirmDanger({title: 'Excluir lead?', message: `${l.name || 'Esse lead'} sai do CRM de vez, junto com o histórico de contatos. Não dá para desfazer.`, cancelLabel: 'Cancelar', confirmLabel: 'Excluir'})) return false;
  const {data, error} = await cmRes(CM.sb.from('crm_deals').delete().eq('id', l.id).select('id'));
  if (error || !data?.length) { toast('Não deu para excluir. Tente de novo.', 3500, 'error'); return false; }
  CM.leads = CM.leads.filter(x => String(x.id) !== String(l.id)); toast('Lead excluído.'); return true;
}
A.cmExclui = async () => { const l = cmLead(CM.ab); if (l && await cmApaga(l)) { cmSai(); cmAtu(); } };
/* lixeira do cartão na janela da etapa: apaga e redesenha a janela na mesma altura */
A.cmEtExc = async id => { const l = cmLead(id); if (!l || !await cmApaga(l)) return; if (CM.etj) cmEtJan(CM.etj.k, $('.cme-g')?.scrollTop || 0); cmAtu(); };
/* lead novo: entra em Novo lead. pre vem do Pré-análise do Google (nome e cidade). */
function cmNovo(pre) {
  pre = pre || {}; CM.ab = null;
  abre(`${gh(ic('briefcase'), 'Comercial')}<h3>Novo lead</h3><p class="meta">Entra em Novo lead. Lead do site chega sozinho.</p>
<form class="fm" data-f="cmnovo"><label>Nome do restaurante<input name="n" required maxlength="200" autocomplete="off" value="${esc(pre.n || '')}"></label>
<div class="two"><label>Instagram<input name="ig" placeholder="@ ou link" autocomplete="off"></label><label>Cidade<input name="cid" value="${esc(pre.cid || 'Fortaleza')}"></label></div>
<div class="two"><label>Origem<select name="o">${opts(CM_ORIG.filter(o => o[0] !== 'lead_formulario'), CM.seg === 'outros' ? 'indicacao' : 'prospeccao_ativa')}</select></label><label>Quem cuida<select name="r">${opts(CM_RESP, 'david')}</select></label></div>
<button class="bt pri w" type="submit">Criar lead</button></form>`);
}
SUB.cmnovo = async fd => {
  const n = String(fd.get('n') || '').trim(); if (!n) return toast('Dê um nome ao restaurante.', 3000, 'error');
  const p = cmTempos({name: n, instagram_url: cmTxt(fd.get('ig')), endereco_cidade: cmTxt(fd.get('cid')), origem: fd.get('o') || null, responsavel: fd.get('r') || null, stage: 'novo_lead',
    qualificado: false, tem_ifood: false, tem_delivery_proprio: false, tem_fidelidade: false, ja_tem_crm: false}, null);
  const {data, error} = await cmRes(CM.sb.from('crm_deals').insert(p).select().single());
  if (error || !data) return toast('Não deu para salvar. Confira os campos e tente de novo.', 3500, 'error');
  CM.leads.unshift(data); cmOrdena(); cmSegVai(cmSeg(data)); Object.assign(CM, {met: '', etp: '', q: '', fuf: '', fcid: '', ff: [], k: ''}); /* filtro ligado esconderia o lead novo (ele nasce sem estado) */
  fecha(); pjScheduleRender(); toast(cmSeg(data) === 'prosp' && CM.leads.some(cmDele) ? 'Lead criado. Ele entra logo depois dos que você já tinha anotado.' : 'Lead criado.', 4000);
};
/* a partir do Pré-análise: abre o Comercial com o lead novo preenchido. Não grava nada. */
function cmLevar(n, cid) { CM.pre = {n, cid}; go('#comercial'); }

/* CSV: mesmas colunas do painel, com a trava contra fórmula de planilha */
const cmCel = v => { const s = v == null ? '' : String(v); return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""') + '"'; };
A.cmcsv = () => {
  const ls = cmVis(true); if (!ls.length) return toast('Não há leads para exportar.', 3000, 'error');
  const linhas = [['Nome', 'Sócio', 'Instagram', 'WhatsApp', 'Email', 'Cidade', 'Origem', 'Responsável', 'Etapa', 'Valor da proposta', 'Probabilidade', 'Previsão de fechamento', 'Próximo follow-up', 'Qualificado', 'Faturamento', 'Criado em']]
    .concat(ls.map(l => { const h = cmHandle(l.instagram_url); return [l.name || '', l.socio_nome || '', h ? '@' + h : '', l.whatsapp || '', l.email || '', cmCidade(l), cmOrig(l.origem), cmResp(l.responsavel), CM_ETN[cmEtapa(l)],
      cmMoney(l.valor_proposta_cents), l.probabilidade != null ? l.probabilidade + '%' : '', cmD('d', l.previsao_fechamento), cmD('dh', l.proximo_followup_at), l.qualificado ? 'Sim' : 'Não', l.faturamento || '', cmD('dh', l.created_at)]; }));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + linhas.map(r => r.map(cmCel).join(',')).join('\r\n')], {type: 'text/csv;charset=utf-8'}));
  a.download = `fogoelucro-comercial-${{site: 'site', prosp: 'prospeccao-ativa', outros: 'indicacao-e-outros'}[CM.seg]}-${new Date().toLocaleDateString('en-CA', CM_TZ)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(nn(ls.length, 'lead exportado', 'leads exportados') + '.');
};

/* cliques e filtros */
A.cmlink = (v, el) => open(el.href, '_blank', 'noopener');
A.cmarea = v => {
  if (CM.area === v || (v === 'parceiros' && !cmParceirosPermitido())) return;
  CM.area = v;
  CM.k = '';
  R.comercial();
  sec('comercial').querySelector('.cm-areas .on')?.focus({preventScroll: true});
};
A.wa = A.cmlink;
A.cmlead = id => { const l = cmLead(id); if (l) cmFicha(l); };
A.cmEt = k => cmEtJan(k);
A.cmEtLead = id => { const l = cmLead(id); if (!l) return; if (CM.etj) CM.etj.top = $('.cme-g')?.scrollTop || 0; cmFicha(l, true); };
A.cmEtVolta = async () => {
  if ($('#gav').sujo?.() && !await pjConfirmDanger({title: 'Voltar sem salvar?', message: 'O que você preencheu aqui vai se perder.', cancelLabel: 'Continuar editando', confirmLabel: 'Voltar sem salvar'})) return;
  if (CM.etj) cmEtJan(CM.etj.k, CM.etj.top);
};
A.cmnovo = () => cmNovo();
A.cmseg = v => { cmSegVai(v); cmAtu(); };
A.cmcv = v => { CM.cv = v; CM.k = ''; pjScheduleRender(); };
A.cmfech = (v, el) => { CM.fech = !CM.fech; el.classList.toggle('on', CM.fech); el.setAttribute('aria-pressed', CM.fech); cmAtu(); };
A.cmmet = v => { CM.met = CM.met === v ? '' : v; if (CM.met) { CM.etp = ''; const s = $('#cm-etp'); if (s) s.value = ''; } cmAtu(); };
A.cmatual = async () => {
  if (CM.ld) return; CM.ld = true; const b = $('#cm-rf'); if (b) b.disabled = true; cmAtu();
  const ok = await cmCarrega(true); CM.ld = false; if (b) b.disabled = false;
  if (CM.st === 'ok') { cmAtu(); if (ok) { toast('Lista atualizada.'); cjCarrega(); } } else pjScheduleRender();
};
CH.cmetp = v => { CM.etp = v; if (v) CM.met = ''; cmAtu(); };
CH.cmuf = v => { CM.fuf = v; CM.fcid = ''; cmAtu(); };
CH.cmcid = v => { CM.fcid = v; cmAtu(); };
A.cmff = v => { CM.ff = CM.ff.includes(v) ? CM.ff.filter(x => x !== v) : [...CM.ff, v]; cmAtu(); };
A.cmlimpa = () => { Object.assign(CM, {fuf: '', fcid: '', ff: []}); cmAtu(); };
IN.cmq = v => { CM.q = v; cmAtu(); };
