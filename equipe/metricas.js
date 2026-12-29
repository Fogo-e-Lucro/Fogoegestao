/* Métricas: Instagram, anúncios e Google numa tela só. Refeita em 13/12 e acertada no mesmo dia depois da primeira amostra
   ("cor demais" e "não só gráfico de batida de coração"): uma cor só pra destacar o dado (o laranja da marca), o resto em grafite
   e cinza; colunas por dia com o período comparado em cinza atrás e a média tracejada, média por dia da semana, funil do alcance
   até o clique ou a conversa, rosca e barras divididas. Calendário de datas, comparação com outro período (anterior, mês passado,
   ano passado ou outras datas), escolha das métricas que aparecem e filtro por campanha.
   Instagram: funções de metricas_dados.js (copiadas do app de hoje, só leitura na Meta). Anúncios: mtIns (leitura da conta de
   anúncios, com filtro de campanha e número por dia, só GET) e mtrFetchCampaigns/mtrFetchAdAccounts. Google: google.js e
   google_dados.js, sem redeclarar nada. Todo nome novo começa com mt/MT. A Postagens usa mtCliDe e mtUser, e o pessoas.js usa
   mtGuardaToken: os três ficam com o mesmo nome e o mesmo jeito de chamar.
   Nada é lido antes de abrir a tela. Grava só o instantâneo diário de seguidores (ig_follower_history), que o mtrFetchIg já faz,
   igual ao app de hoje. No navegador: as métricas escolhidas (fg_mt_kpis), o que vai no PDF (fg_mt_pdf), se as porcentagens estão escondidas (fg_mt_sp, chave em Escolher métricas) e a conta de anúncios de cada Instagram (mtrAdDoIg).
   Nenhuma escrita na Meta, nenhuma análise por IA.
   Atalho de 7, 30 ou 90 dias = os N dias completos antes de hoje, como o "últimos 30 dias" do Gerenciador de Anúncios. */

document.head.insertAdjacentHTML('beforeend', `<style id="mt-css">
:is([data-view="metricas"],[data-view="links"],.mt-papel){--mt-ct:#56565b;--mt-a:#f5330b;--mt-a1:#ff8a3d;--mt-k:#2c2c30;--mt-n:#c9c9cf;--mt-cmp:#e4e4e8;--mt-pl:#fff;--mt-p1:#f5330b;--mt-p2:#2c2c30;--mt-p3:#78787f;--mt-p4:#adadb4;--mt-p5:#d8d8dd}
:root[data-tema="escuro"] :is([data-view="metricas"],[data-view="links"]){--mt-ct:var(--g1);--mt-k:#e4e4e7;--mt-n:#55555c;--mt-cmp:#34343a;--mt-pl:#48484e;--mt-p2:#e4e4e7;--mt-p3:#a1a1a8;--mt-p4:#6e6e76;--mt-p5:#48484e}
.mt-topo .mbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-left:auto}
.mt-seg{position:relative;display:flex;background:var(--s2,#e8e8ed);border-radius:999px;padding:3px;isolation:isolate;max-width:100%;overflow-x:auto;scrollbar-width:none}
.mt-seg button{position:relative;z-index:1;height:34px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;gap:6px;font-size:13.5px;font-weight:500;color:var(--mt-ct);white-space:nowrap;transition:color .25s}
.mt-seg button:hover,.mt-seg button.on{color:var(--ink)}
.mt-seg button.on{font-weight:600}
.mt-ind{position:absolute;z-index:0;left:0;top:3px;bottom:3px;width:0;opacity:0;border-radius:999px;background:var(--mt-pl);box-shadow:0 1px 2px rgba(0,0,0,.1),0 6px 14px -8px rgba(0,0,0,.35);pointer-events:none}
.mt-abas{position:relative}
.mt-abas button{display:inline-flex;align-items:center;gap:7px}
.mt-abas button i{font-size:16px}
.mt-abas button.on{box-shadow:none}
.mt-abas .mt-ind{top:auto;bottom:0;height:2px;border-radius:2px;background:var(--ink);box-shadow:none}
.mt-c{display:grid;gap:16px;margin-top:18px;min-width:0}
.mt-fil{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mt-fb{height:38px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;gap:7px;font-size:14px;font-weight:600;color:var(--ink);background:var(--card);border:1px solid var(--ln);max-width:100%;transition:border-color .2s,transform .2s,box-shadow .2s}
.mt-fb:hover{border-color:var(--lb,#c9c9ce);transform:translateY(-1px);box-shadow:0 10px 20px -16px rgba(0,0,0,.5)}
.mt-fb small{font-size:13.5px;font-weight:500;color:var(--g1)}
.mt-fb>i:last-child{font-size:12px;color:var(--g2)}
.mt-fb.on{color:var(--inv,#fff);background:var(--ink);border-color:var(--ink)}
.mt-fb.on>i:last-child{color:inherit;opacity:.7}
.mt-fc{display:inline-flex;align-items:center;gap:4px;height:32px;padding:0 5px 0 12px;border-radius:999px;background:var(--card);font-size:13px;font-weight:500;max-width:260px}
.mt-fc span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt-fc button{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;color:var(--g1);flex:none}
.mt-fc button:hover{background:var(--s2,#ececf0);color:var(--ink)}
.mtks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.mtk{position:relative;background:var(--card);border-radius:20px;padding:18px;display:flex;flex-direction:column;min-width:0;transition:transform .3s cubic-bezier(.3,.7,.2,1),box-shadow .3s}
.mtk:hover{transform:translateY(-2px);box-shadow:0 16px 32px -24px rgba(0,0,0,.45)}
.mtk.cl{cursor:pointer}
.mtk.on,.mtk.on:hover{box-shadow:0 0 0 2px var(--mt-a),0 16px 32px -26px var(--mt-a)}
.mtk[data-mk]{cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.mtk.mv,.mtk.mv:hover{z-index:9;transform:none;scale:1.04;cursor:grabbing;box-shadow:0 0 0 2px var(--mv,transparent),0 26px 44px -18px rgba(0,0,0,.42);transition:scale .2s,box-shadow .2s}
.mtk.on.mv{--mv:var(--mt-a)}
.mtk-t{display:flex;align-items:center;gap:10px;font-size:13.5px;font-weight:500;color:var(--g1);min-width:0}
.mtk-t>span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt-ic{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;flex:none;color:var(--ink);background:var(--s2,#ededf0);transition:color .25s,background .25s}
.mt-ic i{font-size:17px}
.mtk.on .mt-ic{color:#fff;background:linear-gradient(135deg,var(--mt-a1),var(--mt-a))}
.mtk b{display:block;font-size:30px;font-weight:650;letter-spacing:-.03em;line-height:1.1;margin-top:16px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mtk-f{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap;margin-top:auto;padding-top:10px;min-height:32px}
.mtk-d{display:inline-flex;align-items:center;gap:3px;padding:2px 8px 2px 6px;border-radius:999px;font-size:12.5px;font-weight:700;background:var(--s2,#ececf0);color:var(--mt-ct)}
.mtk-d i{font-size:12px}
.mtk-d.bom{background:rgba(21,128,61,.12);color:var(--ok)}
.mtk-d.ruim{background:rgba(220,38,38,.1);color:var(--ri)}
:root[data-tema="escuro"] :is([data-view="metricas"],[data-view="links"]) .mtk-d.ruim{color:#f87171}
.mtk-n{font-size:12.5px;color:var(--g1);font-variant-numeric:tabular-nums}
.mtc{position:relative;background:var(--card);border-radius:22px;padding:20px 22px 18px;min-width:0}
.mtc-h{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap}
.mtks>h3{grid-column:1/-1;font-size:18px;font-weight:600;letter-spacing:-.015em;margin-bottom:-2px}
.mt-cs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr));gap:26px 0;margin:16px -22px 0;overflow:hidden}
.mt-cs section{min-width:0;padding:0 22px;margin-left:-1px;border-left:1px solid var(--ln)}
.mt-cn{display:flex;align-items:flex-start;gap:10px;min-height:62px;padding-bottom:12px}
.mt-cn div{min-width:0}
.mt-cn b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14.5px;font-weight:600;line-height:1.25;overflow-wrap:anywhere}
.mt-cn small{display:flex;align-items:center;flex-wrap:wrap;gap:2px 5px;font-size:12.5px;color:var(--g1);margin-top:3px}
.mt-cs .mtk{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:3px 10px;padding:10px 0;background:none;border-top:1px solid var(--ln2);border-radius:0}
.mt-cs .mtk:hover{transform:none;box-shadow:none}
.mt-cs .mtk .mt-ic{display:none}
.mt-cs .mtk b{font-size:17px;margin:0;letter-spacing:-.015em}
.mt-cs .mtk-f{display:none;grid-column:1/-1;flex-direction:row-reverse;justify-content:space-between;margin:0;padding:0;min-height:22px}
.mt-cs.vs .mtk-f{display:flex}
.mt-cs .mtk-n{margin-right:auto}
.mtc-h h3{font-size:18px;font-weight:600;letter-spacing:-.015em}
.mtc-h>small{margin-left:auto;font-size:13.5px;color:var(--g1)}
.mtc-h a.u{margin-left:auto;font-size:13.5px}
.mt-chips{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto}
.mt-chips button{height:30px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:600;color:var(--mt-ct);background:var(--s2,#ececf0);transition:color .2s,background .2s,transform .2s}
.mt-chips button:hover{color:var(--ink);transform:translateY(-1px)}
.mt-chips button.on{color:var(--inv,#fff);background:var(--ink)}
.mtg{position:relative;margin-top:12px;touch-action:pan-y}
.mtg svg{display:block;width:100%;height:auto;overflow:visible}
.mtg text{font-size:11.5px;fill:var(--g1);font-variant-numeric:tabular-nums}
.mtg .gl{stroke:var(--ln2,#ededf0)}
.mtg .z{stroke:var(--ln,#e3e3e6)}
.mtg .br{transform-box:fill-box;transition:opacity .2s}
.mtg .cz{fill:var(--mt-cmp)}
.mtg .b1{fill:url(#mtq)}
.mtg .b2{fill:var(--mt-k)}
.mtg .b1.dn{fill:var(--ri)}
.mtg.vendo .b1:not(.hv),.mtg.vendo .b2:not(.hv){fill:var(--mt-n)}
.mtg.vendo .cz:not(.hv){opacity:.55}
.mtg .md line{stroke:var(--ink);stroke-width:1.2;stroke-dasharray:3 4;opacity:.5}
.mtg .md text{fill:var(--ink);font-weight:600;paint-order:stroke;stroke:var(--card);stroke-width:4px;stroke-linejoin:round}
.mt-lg{display:flex;align-items:center;gap:6px 18px;flex-wrap:wrap;margin-top:12px;font-size:12.5px;color:var(--g1)}
.mt-lg span{display:inline-flex;align-items:center;gap:7px}
.mt-lg i{width:10px;height:10px;border-radius:3px;background:var(--c)}
.mt-lg i.cz{box-shadow:inset 0 0 0 1px var(--ln)}
.mt-lg i.ln{width:14px;height:0;border-radius:0;border-top:1.5px dashed var(--ink);opacity:.55;background:none}
.mt-tip{position:absolute;left:0;top:0;z-index:2;pointer-events:none;transform:translate(-50%,calc(-100% - 12px));background:var(--ink);color:var(--inv,#fff);border-radius:12px;padding:8px 12px;font-size:13.5px;font-weight:700;white-space:nowrap;opacity:0;transition:opacity .15s;box-shadow:0 12px 28px -10px rgba(0,0,0,.4)}
.mt-tip small{display:block;font-size:11.5px;font-weight:500;opacity:.7;margin-top:1px}
.mt-tip .c{display:block;margin-top:6px;padding-top:6px;border-top:1px solid color-mix(in srgb,currentColor 22%,transparent);font-size:12px;font-weight:600;opacity:.8}
.mtg.vendo .mt-tip{opacity:1}
.mt-sk{height:220px;margin-top:14px;border-radius:16px;background:var(--s1,#f2f2f5);animation:pulsa 1.4s ease-in-out infinite alternate}
.mt-du{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px}
.mt-du.par{grid-template-columns:repeat(2,minmax(0,1fr))}
.mt-du>[data-an^="ro|"]{align-self:start}
.mt-ro{display:flex;align-items:center;gap:20px 26px;flex-wrap:wrap;margin-top:14px}
.mt-ro svg{width:172px;height:172px;flex:none;overflow:visible}
.mt-ro .fd{fill:none;stroke:var(--s1,#f2f2f5);stroke-width:18}
.mt-ro .seg{fill:none;stroke-width:18;transform:rotate(-90deg);transform-origin:90px 90px;transition:stroke-width .2s,opacity .25s}
.mt-ro .seg:hover{stroke-width:23}
.mt-ro .seg.fora{opacity:.22}
.mt-ro text.v{font-size:21px;font-weight:700;fill:var(--ink);font-variant-numeric:tabular-nums}
.mt-ro text.s{font-size:11.5px;fill:var(--g1)}
.mt-leg{flex:1;min-width:180px;display:grid;gap:10px}
.mt-leg div{display:grid;grid-template-columns:10px minmax(0,1fr) auto;align-items:center;gap:10px;font-size:13.5px;transition:opacity .25s}
.mt-leg div.fora{opacity:.45}
.mt-leg i{width:10px;height:10px;border-radius:3px;background:var(--c)}
.mt-leg span{line-height:1.3;overflow-wrap:anywhere}
.mt-leg b{font-weight:650;font-variant-numeric:tabular-nums}
.mt-leg small{color:var(--g1);font-weight:500;margin-left:6px}
.mt-hb{height:10px;border-radius:99px;background:var(--s1,#f2f2f5);overflow:hidden}
.mt-hb>span{display:block;height:100%;border-radius:inherit;background:var(--mt-n);transform-origin:left center}
.mt-hb.ac>span{background:linear-gradient(90deg,var(--mt-a1),var(--mt-a))}
.mt-fm{display:grid;gap:16px;margin-top:18px}
.mt-fm>div{display:grid;grid-template-columns:170px minmax(0,1fr) 70px;align-items:center;gap:12px;font-size:14px}
.mt-fm>div>span{display:flex;align-items:center;gap:10px;font-weight:500;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mt-fm .mt-ic{width:28px;height:28px;border-radius:9px}
.mt-fm .mt-ic i{font-size:15px}
.mt-fm b{text-align:right;font-weight:650;font-variant-numeric:tabular-nums}
.mt-sem{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;align-items:end;margin-top:18px}
.mt-sem>div{display:flex;flex-direction:column;align-items:center;gap:7px;min-width:0}
.mt-sem small{font-size:12px;font-weight:600;color:var(--g1);font-variant-numeric:tabular-nums;white-space:nowrap}
.mt-sem .br{display:block;width:100%;max-width:46px;border-radius:9px 9px 5px 5px;background:var(--mt-n)}
.mt-sem .top .br{background:linear-gradient(180deg,var(--mt-a1),var(--mt-a))}
.mt-sem .top small,.mt-sem .top span{color:var(--ink)}
.mt-sem span{font-size:12.5px;color:var(--g1)}
.mt-sem .top span{font-weight:600}
.mt-ins{margin-top:14px;padding-top:12px;border-top:1px solid var(--ln2);font-size:14px;color:var(--g1)}
.mt-ins b{color:var(--ink);font-weight:600}
.mt-fun{display:grid;margin-top:16px}
.mt-fe{display:grid;gap:8px}
.mt-fe>div{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.mt-fe span{font-size:14px;color:var(--g1);font-weight:500}
.mt-fe b{font-size:20px;font-weight:650;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.mt-fe .sx{display:block;height:32px;margin:0 auto;border-radius:10px;background:var(--mt-n)}
.mt-fe.me .sx{background:var(--mt-p3)}
.mt-fe.ul .sx{background:linear-gradient(90deg,var(--mt-a1),var(--mt-a))}
.mt-tx{display:flex;align-items:center;justify-content:center;gap:6px;padding:10px 0;font-size:13px;color:var(--g1)}
.mt-tx b{color:var(--ink);font-weight:700}
.mt-tx i{font-size:13px;color:var(--g2)}
.mt-sps{display:grid;gap:28px;margin-top:18px}
.mt-sl{display:flex;justify-content:space-between;align-items:flex-end;gap:12px}
.mt-sl>span{display:grid;gap:2px;font-size:13.5px;color:var(--g1);font-weight:500}
.mt-sl>span:last-child{text-align:right}
.mt-sl b{font-size:22px;font-weight:650;color:var(--ink);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.mt-sb{display:flex;gap:4px;height:14px;margin:10px 0 8px}
.mt-sb>span{display:block;height:100%;border-radius:99px;min-width:4px}
.mt-sb>span:first-child{background:linear-gradient(90deg,var(--mt-a1),var(--mt-a))}
.mt-sb>span:last-child{background:var(--mt-k)}
.mt-sn{display:flex;justify-content:space-between;gap:12px;font-size:12.5px;color:var(--g1);font-variant-numeric:tabular-nums}
.mt-rk{background:var(--card);border-radius:20px;overflow:hidden}
.mt-rr{display:grid;grid-template-columns:28px 44px minmax(0,1.2fr) minmax(0,1fr) minmax(0,.8fr) 18px;gap:16px;align-items:center;padding:14px 20px;border-top:1px solid var(--ln2);color:inherit;text-decoration:none;transition:background .2s}
.mt-rr:first-child{border-top:0}
.mt-rr:hover{background:var(--s1,#f7f7f9)}
.mt-rr:hover .mt-cv{transform:translateX(3px);color:var(--ink)}
.mt-rr>div{min-width:0}
.mt-pos{width:28px;height:28px;border-radius:9px;display:grid;place-items:center;font-size:13px;font-weight:700;color:var(--g1);background:var(--s2,#ececf0)}
.mt-pos.p1{color:#fff;background:var(--mt-a)}
.mt-rr b{display:block;font-size:15.5px;font-weight:600;line-height:1.3;overflow:hidden;text-overflow:ellipsis}
.mt-rr small{display:block;font-size:12.5px;color:var(--g1);margin-top:2px;overflow:hidden;text-overflow:ellipsis}
.mt-rr .num{display:block;font-size:16px;font-weight:650;font-variant-numeric:tabular-nums;margin-top:1px}
.mt-rr .mt-hb{margin-top:7px;height:7px}
.mt-rr .mt-hb>span{background:var(--mt-p4)}
.mt-rr .mt-hb.ac>span{background:linear-gradient(90deg,var(--mt-a1),var(--mt-a))}
.mt-cv{color:var(--g2);transition:transform .2s,color .2s}
.mt-sep{display:flex;align-items:baseline;gap:10px;margin:6px 0 -4px}
.mt-sep b{font-size:17px;font-weight:600}
.mt-sep span{font-size:13.5px;color:var(--g1)}
.mt-cps{display:grid;margin-top:8px}
.mt-cp{display:grid;grid-template-columns:22px 32px minmax(0,1.4fr) minmax(0,.8fr) minmax(0,.9fr);gap:12px;align-items:center;padding:11px 8px;border-top:1px solid var(--ln2);text-align:left;border-radius:12px;transition:background .2s,opacity .25s}
.mt-cp:first-child{border-top:0}
.mt-cp:hover{background:var(--s1,#f7f7f9)}
.mt-cp.fora{opacity:.5}
.mt-cp>span{min-width:0}
.mt-cp b{display:block;font-size:14.5px;font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.mt-cp small{display:flex;align-items:center;gap:5px;font-size:12.5px;color:var(--g1);margin-top:2px}
.mt-cp .num{display:block;font-size:15px;font-weight:650;font-variant-numeric:tabular-nums}
.mt-ck{width:22px;height:22px;border-radius:7px;border:2px solid var(--lb,#c9c9ce);display:grid;place-items:center;color:var(--inv,#fff);transition:background .2s,border-color .2s}
.mt-ck i{font-size:13px}
.on>.mt-ck{border-color:var(--ink);background:var(--ink)}
.mt-posts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:14px}
.mt-po{position:relative;display:block;container-type:inline-size;aspect-ratio:4/5;border-radius:18px;overflow:hidden;background:var(--s2,#ececf0);color:#fff;text-decoration:none;transition:transform .35s cubic-bezier(.3,.7,.2,1),box-shadow .35s}
.mt-po:hover{transform:translateY(-4px);box-shadow:0 22px 40px -24px rgba(0,0,0,.7)}
.mt-po img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s cubic-bezier(.3,.7,.2,1)}
.mt-po:hover img{transform:scale(1.07)}
.mt-po::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.18),rgba(0,0,0,0) 30%,rgba(0,0,0,0) 45%,rgba(0,0,0,.8))}
.mt-pl,.mt-po-n{position:absolute;z-index:1;top:8px;display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border-radius:999px;background:rgba(0,0,0,.55);font-size:11.5px;font-weight:600}
.mt-pl{left:8px}
.mt-po-n{right:8px;font-size:12px;font-weight:700}
@container (max-width:175px){.mt-pl{font-size:0;gap:0}.mt-pl i{font-size:14px}}
.mt-po-i{position:absolute;z-index:1;left:12px;right:12px;bottom:12px}
.mt-po-i b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13.5px;font-weight:600;line-height:1.3}
.mt-po-i small{display:block;font-size:12px;opacity:.8;margin-top:4px}
.mt-veu{position:fixed;inset:0;z-index:80}
.mt-pop{outline:0;position:fixed;z-index:81;top:120px;right:24px;width:min(380px,calc(100vw - 24px));max-height:calc(100vh - 40px);overflow:auto;background:var(--card);border:1px solid var(--ln);border-radius:22px;box-shadow:0 30px 70px -20px rgba(0,0,0,.35);padding:16px;transform-origin:top right}
.mt-pop.cal{width:min(720px,calc(100vw - 24px))}
.mt-pop.camp{width:min(460px,calc(100vw - 24px))}
.mt-pop.cmp{width:min(400px,calc(100vw - 24px))}
.mt-pop.kp{width:min(600px,calc(100vw - 24px))}
.mt-pop.kp .mt-kl{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:8px}
.mt-defs{position:absolute;width:0;height:0;overflow:hidden}
.mtc .gn polyline{stroke:var(--mt-a);stroke-width:2.5}
.mtc .gn .ar{fill:var(--ink);fill-opacity:.04}
.mtc .gn circle,.mtc .gn .gv{fill:var(--mt-a)}
.mt-ph{display:flex;align-items:center;gap:10px;justify-content:space-between;margin-bottom:2px}
.mt-ph b{font-size:16px;font-weight:650}
.mt-ph .u{font-size:13.5px}
.mt-ps{font-size:13px;color:var(--g1);margin-bottom:10px}
.mt-sp{border-bottom:1px solid var(--ln2);margin-bottom:10px}
.mt-kl,.mt-cl,.mt-op{display:grid;gap:2px}
.mt-kl button,.mt-cl button{display:grid;grid-template-columns:22px 32px minmax(0,1fr) auto;align-items:center;gap:10px;padding:8px;border-radius:12px;text-align:left;font-size:14px;font-weight:500;transition:background .15s}
.mt-kl button:hover,.mt-cl button:hover,.mt-op button:hover{background:var(--s1,#f2f2f5)}
.mt-kl h4{grid-column:1/-1;font-size:14px;font-weight:700;padding:14px 8px 4px}.mt-kl h4:first-child{padding-top:2px}.mt-kl h4 small{display:block;font-size:12.5px;font-weight:500;color:var(--g1);margin-top:1px}
.mt-kl .mt-ic{transition:opacity .25s}
.mt-kl button:not(.on) .mt-ic{opacity:.45}
.mt-cl b{display:block;font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.mt-cl small{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--g1);margin-top:2px}
.mt-cl .num{font-size:13.5px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--g1)}
.mt-op button{display:grid;grid-template-columns:20px minmax(0,1fr);align-items:center;gap:3px 12px;padding:10px;border-radius:12px;text-align:left;font-size:14.5px;font-weight:500;transition:background .15s}
.mt-op small{grid-column:2;font-size:12.5px;font-weight:500;color:var(--g1)}
.mt-rd{width:20px;height:20px;border-radius:50%;border:2px solid var(--lb,#c9c9ce);display:grid;place-items:center;transition:border-color .2s}
.mt-rd::after{content:"";width:8px;height:8px;border-radius:50%;background:var(--ink);transform:scale(0);transition:transform .25s cubic-bezier(.34,1.5,.5,1)}
.on>.mt-rd{border-color:var(--ink)}
.on>.mt-rd::after{transform:scale(1)}
.mt-op button.on{font-weight:600}
.mt-cc{margin-top:8px;padding-top:12px;border-top:1px solid var(--ln2)}
@media (min-width:641px){.mt-pop.cmp:has(.mt-cc){width:min(720px,calc(100vw - 24px))}
.mt-cg:has(.mt-cc){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}
.mt-cg .mt-cc{margin:0;padding:0 0 0 18px;border-top:0;border-left:1px solid var(--ln2)}}
.mt-pp{display:flex;align-items:center;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid var(--ln2)}
.mt-pp p{margin-right:auto;font-size:13.5px;color:var(--g1)}
.mt-pp .bt{height:38px;margin:0}
.mt-pop.mt-pop:has(>.mt-pp){padding-bottom:0}
.mt-pop>.mt-pp{position:sticky;bottom:0;z-index:2;background:var(--card);margin:12px -16px 0;padding:12px 16px 16px}
.mt-cal{display:grid;grid-template-columns:150px minmax(0,1fr);gap:16px}
.mt-pre{display:grid;gap:2px;align-content:start;padding-right:12px;border-right:1px solid var(--ln2)}
.mt-pre button{text-align:left;padding:8px 10px;border-radius:10px;font-size:13.5px;font-weight:500;white-space:nowrap;transition:background .15s,color .15s}
.mt-pre button:hover{background:var(--s1,#f2f2f5)}
.mt-pre button.on{color:var(--inv,#fff);background:var(--ink)}
.mt-ms{display:grid;grid-template-columns:1fr 1fr;gap:22px}
.mt-mh{display:flex;align-items:center;gap:6px;height:32px;margin-bottom:6px}
.mt-mh b{flex:1;text-align:center;font-size:14.5px;font-weight:650}
.mt-mh button,.mt-mh i.vz2{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;flex:none}
.mt-mh button:hover:not(:disabled){background:var(--s1,#f2f2f5)}
.mt-mh button:disabled{opacity:.25;cursor:default}
.mt-mh .so{display:none}
.mt-ds{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));row-gap:3px}
.mt-ds>span{text-align:center;font-size:11.5px;font-weight:600;color:var(--g1);padding:4px 0 6px}
.mt-ds button{position:relative;display:grid;place-items:center;padding:0;height:36px;font-size:13.5px;font-variant-numeric:tabular-nums;border-radius:10px;transition:background .15s,color .15s}
.mt-ds button:hover:not(:disabled):not(.ini):not(.fim){background:var(--s1,#f2f2f5)}
.mt-ds button:disabled{color:var(--g2);opacity:.35;cursor:default}
.mt-ds button.meio{border-radius:0;background:var(--s2,#ececf0)}
.mt-ds button.ini,.mt-ds button.fim{color:var(--inv,#fff);font-weight:700;background:var(--ink);z-index:1}
.mt-ds button.hoje:not(.ini):not(.fim)::after{content:"";position:absolute;left:50%;bottom:4px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--mt-a)}
@media(max-width:1100px){.mt-rr{grid-template-columns:28px 44px minmax(0,1.2fr) minmax(0,1fr) 18px}.mt-rr .c4{display:none}}
@media(max-width:900px){.mtks{grid-template-columns:repeat(2,minmax(0,1fr))}.mt-du,.mt-du.par{grid-template-columns:1fr}.mt-posts{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:640px){
.mt-topo .mbar{width:100%}.mt-seg{width:100%}.mt-seg button{flex:1 0 auto;justify-content:center}
.mtks{gap:10px}.mtk{padding:14px}.mtk-t{align-items:flex-start;gap:8px}.mtk-t>span:last-child{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.25;padding-top:1px}.mt-ic{width:28px;height:28px;border-radius:9px}.mt-ic i{font-size:15px}
.mtk b{font-size:23px;margin-top:12px}.mt-pp p{flex-basis:100%}.mt-pp .bt{flex:1;justify-content:center}.mt-pop>.mt-pp{padding-bottom:calc(16px + env(safe-area-inset-bottom))}
.mtc{padding:16px 14px 14px}.mt-cs{margin:12px -14px 0}.mt-cs section{padding:0 14px}.mt-fm>div{grid-template-columns:160px minmax(0,1fr) 52px;font-size:13px}.mt-fb{font-size:13.5px}
.mt-sem{gap:4px}.mt-sem small{font-size:10.5px}.mt-fe b{font-size:18px}
.mt-rr{grid-template-columns:24px 40px minmax(0,1fr) auto;gap:12px;padding:12px 14px}.mt-rr .mt-cv{display:none}
.mt-cp{grid-template-columns:22px minmax(0,1fr) auto}.mt-cp .mt-ic,.mt-cp .c4{display:none}
.mt-veu{background:rgba(0,0,0,.35)}
.mt-pop,.mt-pop.cal,.mt-pop.camp,.mt-pop.cmp,.mt-pop.kp{left:0!important;right:0;top:auto!important;bottom:0;width:100%;max-height:86vh;border-radius:24px 24px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));transform-origin:bottom center}
.mt-cal{grid-template-columns:1fr}.mt-pre{display:flex;overflow-x:auto;scrollbar-width:none;border:0;padding:0 0 4px;gap:6px}.mt-pre button{background:var(--s2,#ececf0)}
.mt-ms{grid-template-columns:1fr}.mt-pop.kp .mt-kl{grid-template-columns:1fr}.mt-ms>div:first-child{display:none}.mt-mh .so{display:grid}.mt-mh i.vz2{display:none}
}
</style>`);

/* estado de leitura em MT.d[chave]: undefined = não pediu, null = lendo, false = falhou (erro em d[chave+'E']) */
const MT = {aba: 'ig', per: 30, ini: '', fim: '', cli: '', st: undefined, erro: '', contas: [], d: {}, ger: 0, esc: '', logando: false, aviso: '', sdk: false,
  pop: '', popN: 0, popAd: '', cal: null, pend: [], camps: {}, cpNome: {}, gm: {ads: 'inv', google: 'views'}, kp: null, fk: '', vistos: new Set(), ind: {},
  cmp: 'ant', cmpIni: '', cmpP: null, vd: {}};
const MT_ABAS = [['ig', 'Instagram', 'instagram-logo'], ['ads', 'Anúncios', 'megaphone'], ['google', 'Google', 'google-logo']];
/* os três números que o Instagram separa por quem segue e por formato. A chave diz de onde vem: pedido.número.parte (MT_IGQ).
   Nas interações ele não separa o carrossel: vem dentro de POST, junto das fotos */
const mtIgSep = (m, n) => [[`sg.${m}.NON_FOLLOWER`, n + ' de quem não segue', 'globe', 0, 0], [`sg.${m}.FOLLOWER`, n + ' de seguidores', 'users-three', 0, 0],
  ...[['REEL', 'dos Reels', 'film-reel'], ...(m === 'total_interactions' ? [['POST', 'dos posts do feed', 'image']] : [['CAROUSEL_CONTAINER', 'dos carrosséis', 'images'], ['POST', 'dos posts de foto', 'image']]),
    ['STORY', 'dos stories', 'device-mobile'], ['LIVE', 'das lives', 'video-camera'], ['AD', 'dos anúncios', 'megaphone']]
    .map(([f, t, i]) => [`fm.${m}.${f}`, `${n} ${t}`, i, 0, 0])];
/* o que cada aba sabe mostrar: [chave, nome, ícone, aparece de início, 0 = quanto mais melhor / 1 = quanto menos melhor / 2 = neutro,
   grupo que começa nela, recado do grupo] */
const MT_KP = {
  ig: [['seg', 'Seguidores', 'users-three', 1, 0, 'Seguidores'], ['gan', 'Seguidores ganhos', 'user-plus', 1, 0], ['fu.follows_and_unfollows.NON_FOLLOWER', 'Deixaram de seguir', 'sign-out', 0, 1],
    ['saldo', 'Saldo de seguidores', 'arrows-left-right', 0, 0],
    ['reach', 'Alcance', 'target', 1, 0, 'Alcance'], ...mtIgSep('reach', 'Alcance'),
    ['views', 'Visualizações', 'eye', 1, 0, 'Visualizações'], ...mtIgSep('views', 'Visualizações'),
    ['accounts_engaged', 'Contas engajadas', 'users', 1, 0, 'Interações'], ['total_interactions', 'Interações', 'heart', 1, 0], ['txe', 'Taxa de engajamento', 'chart-bar', 0, 0],
    ['likes', 'Curtidas', 'heart', 0, 0], ['comments', 'Comentários', 'chat-circle', 0, 0], ['shares', 'Compartilhamentos', 'paper-plane-tilt', 0, 0],
    ['saves', 'Salvamentos', 'bookmark-simple', 0, 0], ['reposts', 'Republicações', 'repeat', 0, 0], ['replies', 'Respostas nos stories', 'arrow-bend-up-left', 0, 0], ...mtIgSep('total_interactions', 'Interações'),
    ['profile_views', 'Visitas ao perfil', 'user', 1, 0, 'Perfil e cliques'], ['txv', 'Taxa de visita ao perfil', 'chart-bar', 0, 0], ['website_clicks', 'Cliques no link', 'link', 1, 0],
    ['txc', 'Taxa de clique no link', 'chart-bar', 0, 0], ['bt.profile_links_taps', 'Toques nos botões do perfil', 'phone', 0, 0],
    ['pb.media', 'Posts publicados', 'calendar-check', 0, 0, 'Publicações'], ['pb.REELS', 'Reels publicados', 'film-reel', 0, 0], ['tmp', 'Tempo médio assistido nos Reels', 'timer', 0, 0]],
  ads: [['inv', 'Investido', 'megaphone', 1, 2, 'Investimento e alcance'], ['alc', 'Pessoas alcançadas', 'target', 1, 0], ['imp', 'Impressões', 'eye', 0, 0],
    ['cpm', 'Custo por mil impressões', 'tag', 0, 1], ['freq', 'Frequência', 'repeat', 0, 2],
    ['comp', 'Compras', 'shopping-bag', 0, 0, 'Vendas', 'Só contam se o cardápio do cliente avisa a Meta de cada pedido. Em quem já vendeu, compras, valor, retorno e carrinho vêm marcados.'], ['val', 'Valor das compras', 'coins', 0, 0],
    ['roas', 'Retorno (ROAS)', 'trend-up', 0, 0], ['cpa', 'Custo por compra', 'tag', 0, 1], ['tkt', 'Valor médio da compra', 'receipt', 0, 0],
    ['car', 'Adições ao carrinho', 'shopping-cart-simple', 0, 0], ['cpcar', 'Custo por adição ao carrinho', 'tag', 0, 1],
    ['chk', 'Finalizações iniciadas', 'credit-card', 0, 0], ['cpchk', 'Custo por finalização', 'tag', 0, 1], ['vcon', 'Itens vistos no cardápio', 'fork-knife', 0, 0],
    ['con', 'Conversas no WhatsApp', 'whatsapp-logo', 1, 0, 'Conversas, seguidores e cadastros'], ['cpv', 'Custo por conversa', 'chat-circle-text', 1, 1],
    ['seg', 'Seguidores pelos anúncios', 'user-plus', 1, 0], ['cpseg', 'Custo por seguidor', 'tag', 0, 1], ['vis', 'Visitas ao perfil', 'user', 0, 0], ['cpvis', 'Custo por visita ao perfil', 'tag', 0, 1],
    ['cad', 'Cadastros', 'clipboard-text', 0, 0], ['cpcad', 'Custo por cadastro', 'tag', 0, 1],
    ['cli', 'Cliques no link', 'link', 1, 0, 'Cliques e visitas'], ['cpc', 'Custo por clique', 'tag', 1, 1], ['ctr', 'Taxa de clique', 'chart-bar', 1, 0],
    ['pag', 'Visitas na página', 'browser', 0, 0], ['cppag', 'Custo por visita na página', 'tag', 0, 1],
    ['v3', 'Vídeos vistos por 3 segundos', 'video', 0, 0, 'Vídeo e engajamento'], ['v15', 'Vídeos vistos até o fim ou 15 segundos', 'play-circle', 0, 0],
    ['cpv15', 'Custo por vídeo até o fim ou 15 segundos', 'tag', 0, 1], ['eng', 'Engajamentos', 'users', 0, 0], ['cur', 'Curtidas e reações', 'heart', 0, 0],
    ['com', 'Comentários', 'chat-circle', 0, 0], ['env', 'Compartilhamentos', 'paper-plane-tilt', 0, 0], ['sal', 'Salvamentos', 'bookmark-simple', 0, 0]],
  google: [['views', 'Visualizações do perfil', 'eye', 1, 0], ['callClicks', 'Ligações', 'phone', 1, 0], ['directionRequests', 'Pedidos de rota', 'map-pin', 1, 0],
    ['websiteClicks', 'Cliques no site', 'globe', 1, 0], ['messages', 'Mensagens', 'chat-circle', 0, 0], ['bookings', 'Reservas', 'calendar-check', 0, 0],
    ['menuClicks', 'Cliques no cardápio', 'fork-knife', 0, 0]]};
/* o que dá pra ver dia a dia no gráfico grande */
const MT_GR = {ads: [['inv', 'Investido'], ['comp', 'Compras'], ['val', 'Valor das compras'], ['car', 'Adições ao carrinho'], ['con', 'Conversas'], ['cli', 'Cliques'], ['alc', 'Alcance'], ['imp', 'Impressões']],
  google: [['views', 'Visualizações'], ['callClicks', 'Ligações'], ['directionRequests', 'Rotas'], ['websiteClicks', 'Site']]};
const MT_FMT = {Feed: 'image', Carrossel: 'images', Reels: 'film-reel', Story: 'device-mobile'};
/* tipos de ação da Meta, procurados em ordem: vale o primeiro que vier. As duas de conversa contam a mesma conversa (iniciadas e
   contatos); o app antigo somava as duas e o número saía quase em dobro (conferido na Meta de verdade em 13/12: 180 iniciadas, 171 contatos) */
const MT_CONV = ['onsite_conversion.messaging_conversation_started_7d', 'onsite_conversion.total_messaging_connection'];
const MT_SEGUE = ['onsite_conversion.follow', 'follow', 'omni_follow', 'onsite_conversion.flow_complete', 'page_like', 'like'];
/* o resto dos anúncios: a mesma compra vem repetida em vários tipos (omni_purchase, purchase, fb_pixel_purchase), nunca somar.
   Conferido na Meta em 29/12 em 9 contas: o omni_ sempre vem e bate com o Gerenciador */
const MT_ACAO = {comp: ['omni_purchase', 'purchase'], car: ['omni_add_to_cart', 'add_to_cart'], chk: ['omni_initiated_checkout', 'initiate_checkout'], vcon: ['omni_view_content', 'view_content'],
  pag: ['omni_landing_page_view', 'landing_page_view'], cad: ['lead', 'onsite_conversion.lead_grouped'], v3: ['video_view'], eng: ['post_engagement'], cur: ['post_reaction'], com: ['comment'],
  env: ['post'], sal: ['onsite_conversion.post_save'], con: MT_CONV, seg: MT_SEGUE};
const MT_ZA = {inv: 0, alc: 0, imp: 0, cli: 0, vis: 0, val: 0, v15: 0, ...Object.fromEntries(Object.keys(MT_ACAO).map(k => [k, 0]))};
const MT_CMP = [['ant', 'O período anterior'], ['mes', 'O mesmo período do mês passado'], ['ano', 'O mesmo período do ano passado'], ['datas', 'Outras datas'], ['nao', 'Não comparar']];
const MT_WDL = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
const MT_AC = 'linear-gradient(135deg,var(--mt-a1),var(--mt-a))'; // o laranja da marca, nas legendas

const mtMil = n => Math.abs(n) >= 999950 ? (n / 1e6).toLocaleString('pt-BR', {maximumFractionDigits: 2}) + ' mi' : (n / 1000).toLocaleString('pt-BR', {maximumFractionDigits: 1}) + ' mil';
const mtFmt = n => { n = Math.round(n || 0); return Math.abs(n) >= 10000 ? mtMil(n) : n.toLocaleString('pt-BR'); };
const mtNota = v => Number(v).toFixed(1).replace('.', ',');
const mtBrl = v => 'R$ ' + (v >= 10000 ? mtMil(v) : Math.round(v).toLocaleString('pt-BR'));
const mtRs = v => 'R$ ' + v.toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
/* média: com uma casa quando o número é pequeno (3,4 conversas por dia) */
const mtMed = v => Math.abs(v) < 10 && Math.round(v) !== v ? v.toLocaleString('pt-BR', {maximumFractionDigits: 1}) : mtFmt(v);
const mtPct = v => v.toLocaleString('pt-BR', {maximumFractionDigits: v < 1 ? 2 : v < 10 ? 1 : 0}) + '%';
const mtUser = s => String(s || '').trim().toLowerCase().replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/^@/, '').split(/[/?#\s]/)[0];
const mtOk = x => !!x && typeof x === 'object';
const mtFeito = x => x !== null && x !== undefined;
const mtSm = (xs, f) => xs.filter(mtOk).reduce((s, x) => s + (Number(f(x)) || 0), 0);
const mtRz = (n, d) => d > 0 ? n / d : 0;
const mtAv = (e, s) => avC(e.c || {nome: e.nome.replace(/^@/, ''), logoUrl: e.conta?.pic || ''}, s);
const mtDS = iso => cap(WD[(new Date(iso + 'T12:00:00').getDay() + 6) % 7]);
const mtLab = (iso, sem) => sem ? mtDS(iso) : gmbDiaMes(iso);
const mtTl = (iso, g = 1) => g > 1 ? `${g} dias até ${gmbDiaMes(iso)}` : `${mtDS(iso)}, ${gmbDiaMes(iso)}`;
/* unidade na dica do gráfico */
const MT_UN = {con: ['conversa', 'conversas'], cli: ['clique', 'cliques'], alc: ['pessoa', 'pessoas'], imp: ['impressão', 'impressões'], views: ['visualização', 'visualizações'],
  callClicks: ['ligação', 'ligações'], comp: ['compra', 'compras'], car: ['adição', 'adições'], directionRequests: ['pedido de rota', 'pedidos de rota'], websiteClicks: ['clique no site', 'cliques no site']};
const mtComUn = (k, f) => v => f(v) + (MT_UN[k] ? ' ' + MT_UN[k][Math.round(v) === 1 ? 0 : 1] : '');
/* tamanho do desenho em pixels de tela, pra letra do eixo sair no tamanho certo. fr = parte da largura que o cartão ocupa no computador */
const mtTam = (fr = 1) => { if (MT.pdf) return [667, MT.pdf]; // folha A4: o gráfico ocupa a largura toda, igual no computador e no celular
  const m = innerWidth <= 640, c = Math.min(innerWidth, 1440) - (m ? 32 : 80), w = Math.max(280, Math.round((innerWidth > 900 ? c * fr : c) - (m ? 28 : 44)));
  return [w, Math.round(Math.min(290, Math.max(200, w * .3)))]; };
const mtHoje = () => mtrFmtLocalDate(new Date());
const mtDias = (a, b) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5) + 1;
const mtTokOk = () => { try { const e = +localStorage.getItem('metaTokenExpiry') || 0; return !!getSpToken() && (!e || e > Date.now()); } catch (_) { return false; } };
const mtErro = e => { const m = String(e?.message || e || '');
  return /failed to fetch|networkerror|load failed/i.test(m) ? 'Sem conexão com a Meta. Confira a internet e tente de novo.'
    : /available for the last 2 years/i.test(m) ? 'O Instagram só guarda os números dos últimos 2 anos. Escolha datas mais novas pra comparar.'
    : /limit reached|too many calls|rate limit/i.test(m) ? 'A Meta pediu uma pausa nas consultas. Espere alguns minutos e tente de novo.'
    : /unknown error|unexpected error|temporarily|json/i.test(m) ? 'A Meta está instável agora. Tente de novo daqui a pouco.'
    : /token|session|oauth|expired|permission/i.test(m) ? 'A Meta recusou o acesso: ' + m + ' Se continuar, conecte de novo.' : 'A Meta respondeu: ' + m; };
/* formato de cada número dos anúncios */
const MT_FA = {...Object.fromEntries(Object.keys(MT_ZA).map(k => [k, mtFmt])), inv: mtBrl, val: mtBrl, ctr: v => mtNota(v) + '%', freq: v => v ? mtNota(v) : '-', roas: v => v ? v.toFixed(2).replace('.', ',') + 'x' : '-',
  ...Object.fromEntries(['cpc', 'cpv', 'cpm', 'cpa', 'tkt', 'cpcar', 'cpchk', 'cpcad', 'cppag', 'cpv15', 'cpseg', 'cpvis'].map(k => [k, v => v ? mtRs(v) : '-']))};

/* métricas escolhidas, guardadas no aparelho. As de venda (MT_VENDA) aparecem sozinhas no cliente que teve compra pelo anúncio (MT.vd);
   quem desmarca uma delas guarda '-car', e a escolha não vira cartão zerado nos clientes que não vendem. mtKpOn é a única regra:
   cartões, janelinha e contagem saem dela */
const MT_VENDA = ['comp', 'val', 'roas', 'car'];
const mtKpAuto = (aba, k) => aba === 'ads' && !!MT.vd[MT.cli] && MT_VENDA.includes(k);
/* a ordem que a pessoa arrastou, uma por aba. Métrica que ainda não está na lista guardada vai pro fim */
const mtKpOrd = aba => { const o = MT.ord[aba] || [], p = k => o.indexOf(k) + 1 || 999; return MT_KP[aba].map(x => x[0]).sort((a, b) => p(a) - p(b)); };
const mtKpOn = aba => mtKpOrd(aba).filter(k => MT.kp[aba].includes(k) || (mtKpAuto(aba, k) && !MT.kp[aba].includes('-' + k)));
function mtKpLe() {
  let s = {}; try { s = JSON.parse(localStorage.getItem('fg_mt_kpis') || '{}') || {}; } catch (_) {}
  return Object.fromEntries(Object.entries(MT_KP).map(([a, l]) => { const v = Array.isArray(s[a]) ? s[a].filter(k => l.some(x => k === x[0] || k === '-' + x[0])) : []; return [a, v.some(k => k[0] !== '-') ? v : l.filter(x => x[3]).map(x => x[0])]; }));
}
const mtKpGrava = () => { try { localStorage.setItem('fg_mt_kpis', JSON.stringify(MT.kp)); localStorage.setItem('fg_mt_ord', JSON.stringify(MT.ord)); } catch (_) {} };
MT.kp = mtKpLe();
try { MT.ord = JSON.parse(localStorage.getItem('fg_mt_ord')) || {}; } catch (_) { MT.ord = {}; }
/* põe o cartão k logo depois do cartão ant (sem ant, ele vira o primeiro). Só ele muda: os que não estão na tela guardam a vez deles */
function mtKpPoe(k, ant) { const l = mtKpOrd(MT.aba).filter(x => x !== k); l.splice(l.indexOf(ant) + 1, 0, k); MT.ord[MT.aba] = l; mtKpGrava(); }
try { MT.pf = JSON.parse(localStorage.getItem('fg_mt_pdf')) || {}; } catch (_) { MT.pf = {}; }
try { MT.sp = localStorage.getItem('fg_mt_sp') === '1'; } catch (_) {}

/* período: atalho de 7, 30 ou 90 dias ou as datas do calendário, e o período comparado, sempre com o mesmo tanto de dias */
const MT_MES = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
function mtRotD(a, b) {
  const [ya, ma, da] = a.split('-').map(Number), [yb, mb, db] = b.split('-').map(Number), ano = y => y !== new Date().getFullYear() ? ' de ' + y : '';
  if (a === b) return `${da} de ${MT_MES[ma - 1]}${ano(ya)}`;
  if (ya === yb && ma === mb) return `${da} a ${db} de ${MT_MES[mb - 1]}${ano(yb)}`;
  return `${da} de ${MT_MES[ma - 1]}${ya !== yb ? ' de ' + ya : ''} a ${db} de ${MT_MES[mb - 1]}${ano(yb)}`;
}
/* ant = os dias logo antes; mes e ano = o mesmo dia de começo um mês ou um ano antes; datas = o dia que a pessoa escolheu; nao = sem comparação */
function mtCmpDe(a, b, m, ini) {
  const n = mtDias(a, b);
  if (m === 'nao') return null;
  if (m === 'datas' && ini) return {since: ini, until: gmbMaisDias(ini, n - 1)};
  if (m === 'mes' || m === 'ano') {
    const d = new Date(a + 'T12:00:00'), dia = d.getDate(); d.setDate(1);
    if (m === 'mes') d.setMonth(d.getMonth() - 1); else d.setFullYear(d.getFullYear() - 1);
    d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    const s = mtrFmtLocalDate(d); return {since: s, until: gmbMaisDias(s, n - 1)};
  }
  return {since: gmbMaisDias(a, -n), until: gmbMaisDias(a, -1)};
}
function mtP() {
  const h = mtHoje(), [since, until] = MT.ini ? [MT.ini, MT.fim] : [gmbMaisDias(h, -MT.per), gmbMaisDias(h, -1)], n = mtDias(since, until);
  /* outras datas que passariam de ontem com o período novo: volta pro período anterior */
  const cm = MT.cmp === 'datas' && !(MT.cmpIni && gmbMaisDias(MT.cmpIni, n - 1) < h) ? 'ant' : MT.cmp;
  return {since, until, n, cm, ant: mtCmpDe(since, until, cm, MT.cmpIni), k: MT.ini ? since + '~' + until : String(MT.per), rot: MT.ini ? mtRotD(since, until) : `últimos ${MT.per} dias`};
}
/* nome curto do período comparado: vai no botão, no cartão e na legenda */
const mtCmpTxt = P => P.cm === 'mes' ? 'mês passado' : P.cm === 'ano' ? 'ano passado' : P.cm === 'datas' ? mtRotD(P.ant.since, P.ant.until)
  : P.n === 1 ? 'dia anterior' : P.n === 7 ? 'semana anterior' : `${P.n} dias antes`;
function mtDiasDe(a, b) { const out = []; for (let d = a; d <= b && out.length < 400; d = gmbMaisDias(d, 1)) out.push(d); return out; }

/* leitura única por chave, no máximo 3 ao mesmo tempo (o Todos pede uma conta por vez pra não estourar o limite da Meta) */
let _mtAtivas = 0; const _mtFila = [];
function mtLe(k, fn, meta = true) {
  const d = MT.d; if (d[k] !== undefined) return d[k];
  d[k] = null;
  const fim = () => { _mtAtivas--; _mtFila.shift()?.(); pjScheduleRender(); };
  const roda = () => { _mtAtivas++; fn().then(v => { d[k] = v; }, e => { d[k] = false; d[k + 'E'] = meta ? mtErro(e) : String(e?.message || e); }).then(fim); };
  _mtAtivas < 3 ? roda() : _mtFila.push(roda);
  return d[k];
}
function mtZera() { MT.ger++; MT.st = undefined; MT.erro = ''; MT.contas = []; MT.d = {}; MT.esc = ''; _mtFila.length = 0; }

/* conta de anúncios: total do período ou número por dia (time_increment), com ou sem filtro de campanha. Só GET */
async function mtIns(adId, r, ids, dia) {
  const le = async p => {
    const q = new URLSearchParams({...p, time_range: JSON.stringify({since: r.since, until: r.until}), limit: '500', access_token: getSpToken()});
    if (ids.length) q.set('filtering', JSON.stringify([{field: 'campaign.id', operator: 'IN', value: ids}]));
    const d = await (await fetch(`https://graph.facebook.com/v25.0/${adId}/insights?${q}`)).json();
    if (d.error) throw new Error(d.error.message);
    return d.data || [];
  }, fields = 'spend,impressions,reach,inline_link_clicks,actions,action_values,instagram_profile_follow', tudo = fields + ',video_thruplay_watched_actions';
  if (dia) return le({fields, time_increment: '1'});
  // visita ao perfil a Meta só entrega campanha por campanha; na conta inteira o campo vem vazio (conferido em 29/12).
  // Com mais de uma campanha marcada, esse mesmo pedido traz os números de cada uma (cs), pra mostrar separado
  const [t, cs] = await Promise.all([le({fields: tudo}), le({fields: (ids.length > 1 ? tudo + ',campaign_id,' : '') + 'instagram_profile_visits', level: 'campaign'})]);
  return {...t[0], instagram_profile_visits: cs.reduce((s, c) => s + (+c.instagram_profile_visits || 0), 0), cs};
}

/* conectar a Meta: o mesmo caminho do app de hoje (SDK do Facebook, troca pelo token longo, token no navegador) */
async function mtGuardaToken(curto) {
  MT.aviso = '';
  try {
    const {token, expiresIn} = await spExchangeForLongLived(curto);
    localStorage.setItem('metaAccessToken', token);
    localStorage.setItem('metaTokenExpiry', String(Date.now() + expiresIn * 1000));
  } catch (e) { // igual ao app de hoje: se a troca falhar, guarda o token curto mesmo assim
    localStorage.setItem('metaAccessToken', curto);
    localStorage.removeItem('metaTokenExpiry');
    MT.aviso = 'Conectou, mas a troca pelo acesso de longa duração falhou. Esse acesso vale por poucas horas.';
  }
  mtZera();
}
async function mtLogin() {
  MT.logando = true; pjScheduleRender();
  try {
    await ensureFbSdk();
    if (!window.FB) throw new Error('O Facebook não carregou. Confira a internet e tente de novo.');
    FB.login(async r => {
      if (r.authResponse) { try { await mtGuardaToken(r.authResponse.accessToken); } catch (e) { showToast('error', e.message); } }
      else toast('Login cancelado ou negado.', 3500, 'warn');
      MT.logando = false; pjScheduleRender();
    }, {scope: SP_SCOPES, return_scopes: true, auth_type: 'rerequest'}); // rerequest reabre a escolha de páginas
  } catch (e) { MT.logando = false; showToast('error', e.message); pjScheduleRender(); }
}

/* páginas com Instagram profissional da conta conectada: a mesma chamada do app de hoje, sem o token das páginas (a tela não usa) */
async function mtCarregaContas() {
  const ger = MT.ger; MT.st = null; MT.erro = '';
  try {
    const r = await fetch(`https://graph.facebook.com/v25.0/me/accounts?fields=id,name,instagram_business_account{id,name,username,profile_picture_url}&limit=50&access_token=${getSpToken()}`);
    const d = await r.json();
    if (d.error) throw new Error(d.error.message);
    if (ger !== MT.ger) return;
    MT.contas = (d.data || []).filter(p => p.instagram_business_account).map(p => { const ig = p.instagram_business_account; return {pageName: p.name, igId: ig.id, igUsername: ig.username || ig.name || p.name, pic: ig.profile_picture_url || ''}; });
    MT.st = true;
  } catch (e) { if (ger !== MT.ger) return; MT.st = false; MT.erro = mtErro(e); }
  pjScheduleRender();
}

/* cliente do app que combina com a conta: @ do cadastro (campo ig) ou o mesmo nome */
const mtCliDe = a => { const u = mtUser(a.igUsername); return (u && _bdClientes.find(c => mtUser(c.ig) === u)) || cliPorNome(a.pageName) || cliPorNome(a.igUsername) || null; };

/* uma linha por cliente (ou por conta/perfil sem cliente): é o que o seletor mostra */
function mtEnts() {
  const g = MT.aba === 'google', usado = new Set(), out = [];
  const nova = (c, ig, o) => { const id = c && !usado.has(c.id) ? c.id : ig; if (c) usado.add(c.id); out.push({id, c, ...o, nome: c ? nomeCli(c) : o.nome}); };
  if (g) GM.perfis.forEach(l => nova(cliPorNome(l.title), 'g:' + gmId(l), {nome: l.title || 'Perfil', loc: l}));
  else MT.contas.forEach(a => nova(mtCliDe(a), 'ig:' + a.igId, {nome: '@' + a.igUsername, conta: a}));
  const c = MT.cli && !out.some(e => e.id === MT.cli) ? cliPorId(MT.cli) : null; // cliente escolhido que não tem conta nesta aba
  if (c) out.push({id: c.id, nome: nomeCli(c), c});
  return out.sort((a, b) => a.nome.localeCompare(b.nome));
}

/* ---------- desenhos ---------- */
const mtPasso = h => { const p = 10 ** Math.floor(Math.log10(Math.max(h, 1) / 3)); return Math.max(1, [1, 2, 5, 10].map(k => k * p).find(s => h / s <= 4)); };
/* dados do gráfico pra dica que segue o dedo ou o mouse (mtDica) */
const mtGDados = (W, H, xs, ys, vs, ls, cs) => `data-w="${W}" data-h="${H}" data-xs="${xs.map(x => x.toFixed(1)).join(',')}" data-ys="${ys.map(y => y.toFixed(1)).join(',')}" data-vs="${esc(vs.join('|'))}" data-ls="${esc(ls.join('|'))}"${cs ? ` data-cs="${esc(cs.join('|'))}"` : ''}`;
const mtEixoX = (lab, x, n, H, pw) => { const cada = Math.max(1, Math.ceil((n - 1) / Math.max(1, Math.min(8, Math.floor(pw / 72))))); return lab.map((s, i) => (n - 1 - i) % cada ? '' : `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="${n > 1 && i === 0 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle'}">${esc(s)}</text>`).join(''); };
/* mais de 31 dias: soma de 7 em 7, contando do último dia pra trás (o primeiro grupo pode ter menos dias) */
const mtGrupos = n => { if (n <= 31) return null; const g = []; for (let f = n; f > 0; f -= 7) g.unshift([Math.max(0, f - 7), f]); return g; };
const mtJ = (v, gs) => gs ? gs.map(([a, b]) => { const xs = v.slice(a, b).filter(x => x != null); return xs.length ? xs.reduce((s, x) => s + x, 0) : null; }) : v;
const mtPor = n => n > 31 ? 'por semana' : 'por dia';
/* colunas por dia (ou por semana): o período no laranja da marca, o período comparado em cinza atrás de cada coluna e a média tracejada.
   o: {cv: números da comparação, cd: dias da comparação, v2: segunda parte empilhada, fmt, eixo, fmed, fr, titulo, rot, crot, leg} */
function mtCols(v0, dias0, o = {}) {
  const gs = mtGrupos(v0.length), v = mtJ(v0, gs).map(x => x || 0), v2 = o.v2 && mtJ(o.v2, gs).map(x => x || 0), cv = o.cv && mtJ(o.cv, gs);
  const dias = gs ? gs.map(([, b]) => dias0[b - 1]) : dias0, nd = gs ? gs.map(([a, b]) => b - a) : dias0.map(() => 1), cd = o.cd && (gs ? gs.map(([, b]) => o.cd[b - 1]) : o.cd);
  const n = v.length, tot = v.map((q, i) => q + (v2 ? v2[i] : 0)), [W, H] = mtTam(o.fr || 1), fmt = o.fmt || mtFmt, cvs = (cv || []).filter(x => x != null);
  const L = 54, Rr = 12, T = 20, B = 30, hi = Math.max(1, ...tot, ...cvs), lo = Math.min(0, ...tot, ...cvs);
  const st = mtPasso(hi - lo), mx = Math.ceil(hi / st) * st, mn = Math.floor(lo / st) * st, y = q => T + (mx - q) / (mx - mn) * (H - T - B), tk = [];
  for (let q = mn; q <= mx + 1e-9; q += st) tk.push(q);
  const bw = (W - L - Rr) / n, cx = i => L + (i + .5) * bw, gw = Math.min(bw * .8, 58), mw = cvs.length ? Math.min(gw * .6, 34) : Math.min(bw * .62, 40);
  const col = (x, q0, q1, w, cls, i) => { const ya = y(Math.max(q0, q1)), h = Math.max(1.5, y(Math.min(q0, q1)) - ya);
    return `<rect class="br ${cls}" data-i="${i}" x="${(x - w / 2).toFixed(1)}" y="${ya.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(5, w / 2).toFixed(1)}"/>`; };
  let cols = '';
  for (let i = 0; i < n; i++) {
    if (cv && cv[i]) cols += col(cx(i), 0, cv[i], gw, 'cz' + (cv[i] < 0 ? ' dn' : ''), i);
    cols += col(cx(i), 0, v[i], mw, 'b1' + (v[i] < 0 ? ' dn' : ''), i);
    if (v2 && v2[i]) cols += col(cx(i), v[i], v[i] + v2[i], mw, 'b2', i);
  }
  const med = tot.reduce((s, q) => s + q, 0) / n, ym = y(med);
  const md = n > 1 && med > 0 ? `<g class="md"><line x1="${L}" x2="${W - Rr}" y1="${ym.toFixed(1)}" y2="${ym.toFixed(1)}"/><text x="${W - Rr}" y="${(ym - 7).toFixed(1)}" text-anchor="end">média ${esc((o.fmed || mtMed)(med))}</text></g>` : '';
  const ys = tot.map((q, i) => Math.min(y(Math.max(q, 0)), cv && cv[i] != null ? y(Math.max(cv[i], 0)) : 1e9));
  const cs = cv && cvs.length ? cv.map((q, i) => q == null ? '' : `vs. ${fmt(q)} ${o.tl ? `(${o.crot})` : 'em ' + mtTl(cd[i], nd[i]).replace(/^./, x => x.toLowerCase())}`) : null;
  const leg = (o.leg || [[cap(o.rot || 'período'), MT_AC]]).map(([t, c]) => `<span><i style="--c:${c}"></i>${esc(t)}</span>`).join('')
    + (cs ? `<span><i class="cz" style="--c:var(--mt-cmp)"></i>${esc(cap(o.crot || 'antes'))}</span>` : '') + (md ? '<span><i class="ln"></i>Média</span>' : '');
  return `<div class="mtg" ${mtGDados(W, H, v.map((q, i) => cx(i)), ys, tot.map(fmt), dias.map((d, i) => (o.tl || mtTl)(d, nd[i])), cs)}><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.titulo || '')}">${tk.map(q => `<line class="${q ? 'gl' : 'z'}" x1="${L}" x2="${W - Rr}" y1="${y(q).toFixed(1)}" y2="${y(q).toFixed(1)}"/><text x="${L - 10}" y="${(y(q) + 4).toFixed(1)}" text-anchor="end">${esc((o.eixo || mtFmt)(q))}</text>`).join('')}${cols}${md}${mtEixoX(dias.map(d => (o.lab || mtLab)(d, n <= 7 && !gs)), cx, n, H, W - L - Rr)}</svg><div class="mt-tip"></div></div><div class="mt-lg">${leg}</div>`;
}
/* média por dia da semana, de segunda a domingo; o dia de maior média no laranja e uma frase com ele */
function mtSemana(v, dias, fmt, un) {
  if (dias.length < 7) return '<p class="vz">Precisa de 7 dias com número pra mostrar o melhor dia da semana.</p>'; // nos 7 dias do Instagram, ontem pode não ter fechado
  const s = Array(7).fill(0), c = Array(7).fill(0);
  dias.forEach((d, i) => { const w = (new Date(d + 'T12:00:00').getDay() + 6) % 7; s[w] += v[i] || 0; c[w]++; });
  const m = s.map((x, i) => c[i] ? x / c[i] : 0), mx = Math.max(...m), top = m.indexOf(mx);
  if (!(mx > 0)) return '<p class="vz">Nada desse número nos dias escolhidos.</p>';
  return `<div class="mt-sem">${m.map((x, i) => `<div${i === top ? ' class="top"' : ''} title="${cap(MT_WDL[i])}: ${esc(fmt(x))} por dia, em média"><small>${esc(fmt(x))}</small><i class="br" data-i="${i}" style="height:${Math.max(4, Math.round(Math.max(0, x) / mx * 120))}px"></i><span>${WD[i]}</span></div>`).join('')}</div><p class="mt-ins"><b>${cap(MT_WDL[top])}</b> tem a maior média: ${esc(fmt(mx))}${un ? ' ' + un : ''} por dia.</p>`;
}
/* funil: cada etapa numa barra centrada que afina (raiz quadrada, pra etapa pequena não sumir) e a taxa de uma etapa pra outra.
   et: [[nome, número, o que a taxa diz]]. Etapa zerada sai, menos a primeira */
function mtFunil(et, key) {
  const xs = et.filter((x, i) => !i || x[1] > 0);
  if (!(xs[0][1] > 0) || xs.length < 2) return '<p class="vz">Sem números suficientes nesse período pra montar o caminho.</p>';
  return `<div class="mt-fun">${xs.map(([n, v, diz], i) => { const tx = i ? v / xs[i - 1][1] * 100 : 0;
    return (i ? `<div class="mt-tx">${ic('arrow-down')}${tx <= 100 ? `<b>${mtPct(tx)}</b> ${diz}` : ''}</div>` : '')
      + `<div class="mt-fe${i === xs.length - 1 ? ' ul' : i ? ' me' : ''}"><div><span>${n}</span><b data-ck="fu|${key}|${MT.fk}|${i}">${mtFmt(v)}</b></div><i class="sx" style="width:${Math.min(100, Math.max(6, Math.sqrt(v / xs[0][1]) * 100)).toFixed(1)}%"></i></div>`; }).join('')}</div>`;
}
/* barra dividida em duas partes (Busca e Maps, celular e computador) */
function mtDivide(t1, a, t2, b, un, key) {
  const s = a + b; if (!(s > 0)) return '';
  const p = Math.round(a / s * 100);
  return `<div><div class="mt-sl"><span>${t1}<b>${p}%</b></span><span>${t2}<b>${100 - p}%</b></span></div><div class="mt-sb" data-an="${key}" data-an-t="sp"><span style="flex:${a}"></span><span style="flex:${b}"></span></div><div class="mt-sn"><span>${mtFmt(a)} ${un}</span><span>${mtFmt(b)} ${un}</span></div></div>`;
}
/* rosca: o maior pedaço no laranja e o resto em grafite e cinza. itens: {n, v, t, fora}, do maior pro menor, no máximo 5 */
function mtRosca(itens, centro, sub) {
  const xs = itens.filter(x => x.v > 0), tot = xs.reduce((s, x) => s + x.v, 0), cor = i => `var(--mt-p${Math.min(i, 4) + 1})`;
  if (!tot) return '';
  let ac = 0;
  const segs = xs.map((x, i) => { const f = x.v / tot * 100, d = Math.max(f - (xs.length > 1 ? 1 : 0), .5), s = `<circle class="seg${x.fora ? ' fora' : ''}" cx="90" cy="90" r="72" pathLength="100" style="stroke:${cor(i)}" stroke-dasharray="${d.toFixed(2)} ${(100 - d).toFixed(2)}" stroke-dashoffset="${(-ac).toFixed(2)}" data-d="${d.toFixed(2)}"><title>${esc(x.n)}: ${Math.round(f)}%</title></circle>`; ac += f; return s; }).join('');
  return `<div class="mt-ro"><svg viewBox="0 0 180 180" role="img" aria-label="${esc(sub)}"><circle class="fd" cx="90" cy="90" r="72"/>${segs}<text class="v" x="90" y="94" text-anchor="middle" data-ck="ro|${MT.fk}|${esc(sub)}">${esc(centro)}</text><text class="s" x="90" y="114" text-anchor="middle">${esc(sub)}</text></svg><div class="mt-leg">${xs.map((x, i) => `<div${x.fora ? ' class="fora"' : ''}><i style="--c:${cor(i)}"></i><span title="${esc(x.n)}">${esc(x.n)}</span><b>${Math.round(x.v / tot * 100)}%${x.t ? `<small>${esc(x.t)}</small>` : ''}</b></div>`).join('')}</div></div>`;
}
const mtHb = (w, key, cls = '') => `<div class="mt-hb${cls}" data-an="${key}" data-an-t="hb"><span style="width:${Math.max(0, Math.min(100, Math.round(w * 100)))}%"></span></div>`;
/* lista com barra: a primeira (a maior) no laranja. itens: {n, ico, v, t} já em ordem */
const mtLista = (itens, key) => { const mx = Math.max(1, ...itens.map(x => x.v)); return `<div class="mt-fm">${itens.map((x, i) => `<div><span><span class="mt-ic">${ic(x.ico)}</span>${esc(x.n)}</span>${mtHb(x.v / mx, `hb|${key}|${MT.fk}|${i}`, i ? '' : ' ac')}<b>${x.t}</b></div>`).join('')}</div>`; };
const mtSk = '<div class="mt-sk" role="img" aria-label="Carregando"></div>';

/* cartão de número: ícone, número contando e a comparação com o outro período. MT.sp (chave em Escolher métricas) esconde a
   porcentagem aqui, então vale nas três abas, em Links e no PDF. Quem só tem Links não alcança a chave, então vê sempre */
function mtKpi(aba, k, val, o = {}) {
  const [, rot, ico, , md] = MT_KP[aba].find(x => x[0] === k), a = o.a, b = o.b, fb = o.fb || mtFmt;
  const p = b > 0 && !(md === 1 && !a) ? Math.round((a - b) / b * 100) : null, cl = c => !c || md === 2 ? '' : (md === 1 ? c < 0 : c > 0) ? 'bom' : 'ruim';
  const sp = MT.sp && pode('metricas'), pl = (n, c, t) => sp ? '' : `<span class="mtk-d${c ? ' ' + c : ''}">${n ? ic(n > 0 ? 'arrow-up' : 'arrow-down') : ''}${t}</span>`;
  const rod = o.nota ? `<small class="mtk-n">${esc(o.nota)}</small>`
    : o.pill ? sp ? '' : pl(o.pill[0], o.pill[1], mtNota(Math.abs(o.pill[0])) + '%') + '<small class="mtk-n">no período</small>'
    : b === undefined || (!a && !b) ? '' : (p === null ? '' : pl(p, cl(p), p ? Math.abs(p).toLocaleString('pt-BR') + '%' : 'igual')) + `<small class="mtk-n">vs. ${esc(fb(b))}</small>`;
  const ch = `${aba}|${k}|${MT.fk}${o.id ? '|' + o.id : ''}`, mk = !o.id && aba !== 'links'; // mk: cartão que dá pra arrastar
  return `<div class="mtk${o.gm ? ' cl' : ''}${o.on ? ' on' : ''}"${o.id ? '' : ` data-an="k|${ch}"`}${mk ? ` data-mk="${k}" aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight"` : ''}${mk || o.gm ? ` tabindex="0" title="${!mk ? 'Ver no gráfico' : o.gm ? 'Clique pra ver no gráfico, arraste pra mudar de lugar' : 'Arraste pra mudar de lugar'}"` : ''}${o.gm ? ` data-a="mtgm" data-v="${k}" role="button" aria-pressed="${!!o.on}"` : mk ? ` role="group" aria-label="${rot}"` : ''}><div class="mtk-t"><span class="mt-ic">${ic(ico)}</span><span>${rot}</span></div><b data-ck="mt|${ch}">${val}</b><div class="mtk-f">${rod}</div></div>`;
}
const mtKpis = (aba, card, tit = '') => `<div class="mtks">${tit && `<h3>${tit}</h3>`}${mtKpOn(aba).map(k => card(k)).join('')}</div>`;
const mtChips = (aba, gk) => `<div class="mt-chips" role="group" aria-label="O que o gráfico mostra">${MT_GR[aba].map(([k, n]) => `<button class="${k === gk ? 'on' : ''}" data-a="mtgm" data-v="${k}" aria-pressed="${k === gk}">${n}</button>`).join('')}</div>`;
/* lista "por cliente": posição, número com barra (o primeiro no laranja) e o segundo número */
const mtRank = ls => `<div class="mt-rk">${ls.map((l, i) => `<a class="mt-rr" href="${l.href}"${l.v ? ` data-a="mcli" data-v="${esc(l.v)}"` : ''} data-an="rr|${MT.fk}|${esc(l.id)}"><span class="mt-pos${!i && l.ok ? ' p1' : ''}">${i + 1}</span>${l.av}<div><b>${esc(l.nome)}</b><small>${l.sub}</small></div><div><small>${l.k1}</small><span class="num">${l.n1}</span>${mtHb(l.w, `hb|${MT.fk}|${l.id}|${l.ok}`, !i && l.ok ? ' ac' : '')}</div><div class="c4"><small>${l.k2}</small><span class="num">${l.n2}</span></div>${l.k3 ? `<div class="c4"><small>${l.k3}</small><span class="num">${l.n3}</span></div>` : ''}<span class="mt-cv">${ic('caret-right')}</span></a>`).join('')}</div>`;
const mtCard = (ico, t, p, bt) => `<div class="card gcx"><span class="ajc" style="--c:#f5330b">${ic(ico)}</span><div><h3>${t}</h3><p>${esc(p)}</p></div>${bt}</div>`;
/* aviso do que ainda está chegando e do que falhou, com "Tentar de novo" */
function mtPend(ks, onde) {
  const xs = ks.map(k => MT.d[k]), pend = xs.filter(x => !mtFeito(x)).length, fal = ks.find(k => MT.d[k] === false);
  return (pend ? `<p class="fnota spn">Buscando os números ${onde} (${ks.length - pend} de ${ks.length}).</p>` : '')
    + (fal ? `<p class="fnota">${esc(MT.d[fal + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>` : '');
}
/* fila de filtros embaixo das abas: com o que comparar e (nos anúncios de um cliente) as campanhas */
const mtFiltros = (P, mais = '') => `<div class="mt-fil"><button class="mt-fb" data-a="mtpop" data-v="cmp" data-pop="cmp" aria-haspopup="dialog" aria-expanded="${MT.pop === 'cmp'}">${ic('arrows-left-right')}${P.ant ? `<small>Comparar com</small> ${esc(mtCmpTxt(P))}` : 'Sem comparação'}${ic('caret-down')}</button>${mais}</div>`;

/* ---------- Instagram ---------- */
/* ganho de seguidores por dia: [[dia, ganho]]. Com histórico próprio (períodos longos) os pontos são a contagem do dia, então o ganho é a diferença */
function mtSerie(fc) {
  const vs = fc?.values || [], dia = x => String(x.end_time).slice(0, 10);
  return fc?.source === 'history' ? vs.slice(1).map((x, i) => [dia(x), x.value - vs[i].value]) : vs.map(x => [dia(x), x.value || 0]);
}
const mtForma = p => p.media_product_type === 'REELS' ? 'Reels' : p.media_product_type === 'STORY' ? 'Story' : p.media_type === 'CAROUSEL_ALBUM' ? 'Carrossel' : 'Feed';
/* o Instagram deixa o until de fora: pede até o dia seguinte. Quando o período acaba hoje, pede até amanhã (o Instagram aceita e
   devolve o parcial de hoje; conferido na Meta de verdade em 13/12) */
const mtAte = r => gmbMaisDias(r.until, 1);
/* o Instagram aceita até 30 dias por pedido. A divisão em pedaços que veio do app antigo (metricas_dados.js, gerado por script)
   tratava o until como incluído e pulava um dia em cada pedaço: nos 30 dias sumia o de ontem. Aqui os pedaços emendam e são
   contados do fim pro começo, pra os últimos 30 dias caírem num pedaço só (o ganho de seguidores só vem nos últimos 30 dias) */
_mtrSplitIgRange = (since, until) => { const out = []; for (let u = until; u > since; u = out[0].since) out.unshift({since: [gmbMaisDias(u, -30), since].sort().pop(), until: u}); return out.length ? out : [{since, until}]; };
function mtIgK(e, r) {
  const ate = mtAte(r), k = `ig|${e.conta.igId}|${r.since}|${ate}`;
  mtLe(k, () => mtrFetchIg(e.conta.igId, getSpToken(), r.since, ate));
  return k;
}
/* o que o Instagram só entrega separado, um pedido por jeito de separar: [números, separados por quê]. fu = quem entrou e quem saiu
   (vale em qualquer período; o follower_count só vem nos últimos 30 dias), sg = segue ou não, fm = formato, bt = botões do perfil.
   pb conta os posts no ar pela data. Devolve no jeito do mtrFetchIg: {'reach.REEL': {total}}, e a soma em {reach: {total}} */
const MT_IGQ = {fu: ['follows_and_unfollows', 'follow_type'], sg: ['reach,views,total_interactions', 'follow_type'], fm: ['reach,views,total_interactions', 'media_product_type'], bt: ['profile_links_taps', 'contact_button_type']};
async function mtIgQ(igId, q, since, ate) {
  const out = {}, soma = (k, v) => { (out[k] ||= {total: 0}).total += v || 0; };
  const le = async u => { const d = await (await fetch(u)).json(); if (d.error) throw new Error(d.error.message); return d; }, url = (c, p) => `https://graph.facebook.com/v25.0/${igId}/${c}?${new URLSearchParams({...p, access_token: getSpToken()})}`;
  if (q === 'pb') { // pede um dia a mais de cada lado e conta pelo dia daqui
    soma('media', 0);
    let u = url('media', {fields: 'timestamp,media_product_type', limit: '100', since: gmbMaisDias(since, -1), until: gmbMaisDias(ate, 1)});
    for (let i = 0; u && i < 10; i++) { const d = await le(u); u = d.paging?.next;
      for (const p of d.data || []) { const dia = mtrFmtLocalDate(new Date(p.timestamp)); if (dia >= since && dia < ate) { soma('media', 1); soma(p.media_product_type, 1); } } }
    return out;
  }
  const [metric, breakdown] = MT_IGQ[q];
  await Promise.all(_mtrSplitIgRange(since, ate).map(async c => { for (const m of (await le(url('insights', {metric, breakdown, metric_type: 'total_value', period: 'day', ...c}))).data || [])
    for (const x of m.total_value?.breakdowns?.[0]?.results || []) { soma(m.name, x.value); soma(m.name + '.' + x.dimension_values[0], x.value); } }));
  return out;
}
function mtIgQK(e, q, r, menos = 0) {
  const ate = gmbMaisDias(mtAte(r), -menos), k = `iq|${q}|${e.conta.igId}|${r.since}|${ate}`;
  mtLe(k, () => mtIgQ(e.conta.igId, q, r.since, ate));
  return k;
}
function mtVIg(ents, sel, P) {
  if (sel && !sel.conta) return `<p class="vz">${esc(sel.nome)} não tem Instagram ligado à conta da Meta conectada.</p>`;
  const L = sel ? [sel] : ents.filter(e => e.conta);
  if (!L.length) return '<p class="vz">A conta da Meta conectada não tem nenhum Instagram profissional ligado a uma página.</p>';
  const C = P.ant, kp = L.map(e => mtIgK(e, P)), ka = C ? L.map(e => mtIgK(e, C)) : [], X = kp.map(k => MT.d[k]), Y = ka.map(k => MT.d[k]);
  const tot = (xs, k) => mtSm(xs, x => x[k]?.total), cmp = !!C && X.every(mtOk) && Y.every(mtOk), algum = X.some(mtOk), pronto = X.every(mtFeito), prontoC = pronto && Y.every(mtFeito);
  const vi = (f, xs = X) => xs.some(mtOk) ? f() : xs.includes(false) ? '-' : gmCarr;
  /* pedidos separados: quem entrou e saiu vai sempre, o resto só quando uma opção dele está marcada. O Instagram nunca manda os
     seguidores de hoje: se o período acaba hoje, o comparado também perde o último dia */
  const Q = {}, kq = [], hj = +(P.until >= mtHoje() && P.n > 1);
  for (const q of ['fu', 'sg', 'fm', 'bt', 'pb']) if (q === 'fu' || mtKpOn('ig').some(k => k.startsWith(q + '.')))
    Q[q] = [P, C].map((r, i) => { const ks = r ? L.map(e => mtIgQK(e, q, r, i && q === 'fu' ? hj : 0)) : []; kq.push(...ks); return ks.map(k => MT.d[k]); });
  const ENT = 'follows_and_unfollows.FOLLOWER', SAI = 'follows_and_unfollows.NON_FOLLOWER', [F, FC] = Q.fu, cmpF = !!C && [...F, ...FC].every(mtOk) && FC.some(x => x[ENT]);
  const seg = tot(X, 'followers_count'), gan = tot(F, ENT), saldo = gan - tot(F, SAI), temGan = F.some(x => x?.[ENT] || x?.[SAI]), pg = seg - saldo > 0 ? saldo / (seg - saldo) * 100 : null;
  /* ganho por dia na grade de dias; a comparação pega o dia na mesma posição do outro período */
  const soma = xs => { const m = {}; xs.filter(mtOk).forEach(x => mtSerie(x.follower_count).forEach(([d, q]) => { m[d] = (m[d] || 0) + q; })); return m; };
  const mp = soma(X), mc = soma(Y), dk = Object.keys(mp).sort(), dias = dk.length ? mtDiasDe(dk[0], dk[dk.length - 1]) : [], ganhos = dias.map(d => mp[d] || 0);
  /* o Instagram leva horas pra fechar o ganho do dia e manda hoje e ontem zerados enquanto isso (conferido na Meta de verdade em 13/12):
     no fim do período, numa conta que ganha seguidor todo dia, eles saem do gráfico e da comparação */
  let k = 0; const ont = gmbMaisDias(mtHoje(), -1);
  if (!X.some(x => x?.follower_count?.source === 'history')) while (dias.length - k > 2 && dias[dias.length - 1 - k] >= ont && !ganhos[ganhos.length - 1 - k]) k++;
  const fica = ganhos.length - k, aberto = k && ganhos.slice(0, fica).reduce((s, q) => s + q, 0) / fica >= 2 ? dias.splice(fica) : [];
  ganhos.length = dias.length;
  const bGan = cmpF ? tot(FC, ENT) - aberto.reduce((s, d) => s + (d < mtHoje() && mc[gmbMaisDias(C.since, mtDias(P.since, d) - 1)] || 0), 0) : undefined; // ontem ainda aberto sai dos dois lados
  const cd = C ? dias.map(d => gmbMaisDias(C.since, mtDias(P.since, d) - 1)) : null, cv = C && Object.keys(mc).length ? cd.map(d => d in mc ? mc[d] : null) : null;
  const mais = v => (v > 0 ? '+' : '') + mtFmt(v), TX = {txe: ['accounts_engaged', 'reach'], txv: ['profile_views', 'reach'], txc: ['website_clicks', 'profile_views']};
  const card = k => {
    const [q, ...r] = k.split('.'), semF = F.every(mtFeito) && F.some(mtOk) && !temGan ? 'sem número no Instagram' : '';
    if (k === 'seg') return mtKpi('ig', k, vi(() => mtFmt(seg)), {pill: temGan && pg !== null && saldo ? [pg, saldo > 0 ? 'bom' : 'ruim'] : null});
    if (k === 'gan') return mtKpi('ig', k, semF ? '-' : vi(() => mais(gan), F), {a: gan, b: bGan, nota: semF});
    if (k === 'saldo') return mtKpi('ig', k, semF ? '-' : vi(() => mais(saldo), F), {a: saldo, b: cmpF ? tot(FC, ENT) - tot(FC, SAI) : undefined, nota: semF});
    if (k === 'tmp') return mtTmp();
    if (TX[k]) { const [a, b] = [X, Y].map(xs => mtRz(tot(xs, TX[k][0]), tot(xs, TX[k][1])) * 100); return mtKpi('ig', k, vi(() => mtPct(a)), {a, b: cmp ? b : undefined, fb: mtPct}); }
    if (!r.length) return mtKpi('ig', k, vi(() => mtFmt(tot(X, k))), {a: tot(X, k), b: cmp ? tot(Y, k) : undefined});
    const [x, y] = Q[q], m = r.join('.');
    return mtKpi('ig', k, q === 'fu' && semF ? '-' : vi(() => mtFmt(tot(x, m)), x), {a: tot(x, m), b: C && [...x, ...y].every(mtOk) ? tot(y, m) : undefined, nota: q === 'fu' ? semF : ''});
  };
  /* posts com número: só com um cliente aberto. O tempo médio dos Reels pesa cada um pelas visualizações dele */
  const kpo = sel && `po|${sel.conta.igId}|${P.since}|${P.until}`, po = sel && mtLe(kpo, () => mtrFetchPostsAndStories(sel.conta.igId, getSpToken(), P.since, P.until));
  const mtTmp = () => { const rs = mtOk(po) ? po.posts.filter(p => p.insights?.ig_reels_avg_watch_time > 0) : [], v = mtRz(mtSm(rs, p => p.insights.ig_reels_avg_watch_time * p.insights.views), mtSm(rs, p => p.insights.views)) / 1000;
    return mtKpi('ig', 'tmp', !sel || po === false ? '-' : !mtOk(po) ? gmCarr : v ? mtNota(v) + ' s' : '-', {nota: !sel ? 'escolha um cliente pra ver' : !mtOk(po) ? '' : rs.length ? `em ${rs.length} ${rs.length > 1 ? 'Reels' : 'Reel'} do período` : 'nenhum Reel no período'}); };
  const tg = `Ganho de seguidores ${mtPor(dias.length)}`, fs = v => (v > 0 ? '+' : '') + mtMed(v), semGan = `<p class="vz">${P.since < gmbMaisDias(mtHoje(), -30) ? 'O Instagram só entrega o ganho por dia dos últimos 30 dias, e o app não tem a contagem guardada dessas datas.' : 'O Instagram não devolveu o ganho por dia. Contas com menos de 100 seguidores não têm esse número.'}</p>`;
  const graf = !prontoC ? mtSk : dias.length > 1 ? mtCols(ganhos, dias, {cv, cd, fr: .6, titulo: tg, rot: P.rot, crot: mtCmpTxt(P), fmed: fs, fmt: v => (v > 0 ? '+' : '') + mtFmt(v) + (Math.abs(Math.round(v)) === 1 ? ' seguidor' : ' seguidores')})
      + (aberto.length ? `<p class="fnota">O Instagram ainda não fechou o ganho de seguidores de ${aberto.length > 1 ? 'ontem e de hoje. Eles entram aqui quando chegarem' : (aberto[0] === mtHoje() ? 'hoje' : 'ontem') + '. Ele entra aqui quando chegar'}.</p>` : '') + (X.some(x => x?.follower_count?.source) ? '<p class="fnota">O Instagram só entrega o ganho por dia dos últimos 30 dias. Antes disso, o gráfico usa a contagem que o app guarda todo dia, já sem quem deixou de seguir.</p>' : '')
    : P.n < 2 && algum ? '<p class="vz">Escolha 2 dias ou mais pra ver o ganho dia a dia.</p>' : algum ? semGan : '<p class="vz">Os números não vieram.</p>';
  const inter = [['likes', 'Curtidas'], ['comments', 'Comentários'], ['shares', 'Compartilhamentos'], ['saves', 'Salvamentos']].map(([k, n]) => ({n, v: tot(X, k), t: mtFmt(tot(X, k))})).sort((a, b) => b.v - a.v);
  const fun = mtFunil([['Alcance', tot(X, 'reach')], ['Visitas ao perfil', tot(X, 'profile_views'), 'foram ao perfil'], ['Cliques no link', tot(X, 'website_clicks'), 'clicaram no link']], 'ig');
  let corpo = mtFiltros(P) + mtKpis('ig', card) + `<div class="mt-du"><div class="mtc" data-an="gig|${MT.fk}|${prontoC}" data-an-t="graf"><div class="mtc-h"><h3>${tg}</h3></div>${graf}</div>
<div class="mtc" data-an="rig|${MT.fk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>Como o público interagiu</h3><small>${esc(P.rot)}</small></div>${!pronto ? mtSk : mtRosca(inter, mtFmt(inter.reduce((s, x) => s + x.v, 0)), 'interações') || '<p class="vz">Nenhuma curtida, comentário, compartilhamento ou salvamento nesse período.</p>'}</div></div>
<div class="mt-du par"><div class="mtc" data-an="fig|${MT.fk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>Do alcance ao clique</h3><small>${esc(P.rot)}</small></div>${!pronto ? mtSk : algum ? fun : '<p class="vz">Os números não vieram.</p>'}</div>
<div class="mtc" data-an="sig|${MT.fk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>Seguidores ganhos por dia da semana</h3></div>${!pronto ? mtSk : dias.length ? mtSemana(ganhos, dias, fs, 'seguidores') : semGan}</div></div>`;
  if (sel) {
    const itens = mtOk(po) ? [...po.posts, ...po.stories].filter(p => p.insights?.reach != null) : [];
    const med = Object.keys(MT_FMT).map(f => { const l = itens.filter(p => mtForma(p) === f); return {n: f, ico: MT_FMT[f], v: l.length ? l.reduce((s, p) => s + p.insights.reach, 0) / l.length : -1}; })
      .filter(x => x.v >= 0).sort((a, b) => b.v - a.v).map(x => ({...x, t: mtFmt(x.v)}));
    const fm = !mtFeito(po) ? mtSk : po === false ? `<p class="vz">${esc(MT.d[kpo + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>`
      : med.length ? `<p class="sb">Quanto cada post alcança, em média</p>${mtLista(med, 'fm')}` : '<p class="vz">Nenhum post com número nesse período.</p>';
    const top = mtOk(po) ? po.posts.filter(p => p.insights?.reach != null && (p.thumbnail_url || p.media_url)).sort((a, b) => b.insights.reach - a.insights.reach).slice(0, 4) : [];
    corpo += `<div class="mt-du"><div class="mtc" data-an="pst|${MT.fk}|${mtOk(po)}"><div class="mtc-h"><h3>Posts que mais alcançaram</h3><small>${esc(P.rot)}</small></div>${top.length ? `<div class="mt-posts">${top.map(p => `<a class="mt-po" href="${esc(p.permalink)}" target="_blank" rel="noopener" data-an="po|${MT.fk}|${esc(p.id)}"><img src="${esc(p.thumbnail_url || p.media_url)}" alt="" referrerpolicy="no-referrer" loading="lazy"><span class="mt-pl">${ic(MT_FMT[mtForma(p)])}${mtForma(p)}</span><span class="mt-po-n">${ic('eye')}${mtFmt(p.insights.reach)}</span><span class="mt-po-i"><b>${esc((p.caption || '').split('\n')[0].slice(0, 90) || 'Sem legenda')}</b><small>${gmbDiaMes(String(p.timestamp).slice(0, 10))}</small></span></a>`).join('')}</div>` : !mtFeito(po) ? mtSk : '<p class="vz">Nenhum post no ar nesse período.</p>'}</div>
<div class="mtc" data-an="fm|${MT.fk}|${mtOk(po)}" data-an-t="graf"><div class="mtc-h"><h3>Alcance médio por formato</h3></div>${fm}</div></div>`;
  } else {
    const al = i => mtOk(X[i]) ? X[i].reach?.total || 0 : -1, ord = L.map((e, i) => i).sort((a, b) => al(b) - al(a) || L[a].nome.localeCompare(L[b].nome)), mx = Math.max(1, ...L.map((e, i) => al(i)));
    corpo += `<div class="mt-sep"><b>Por cliente</b><span>${esc(P.rot)}</span></div>` + mtRank(ord.map(i => { const e = L[i], x = X[i], ok = mtOk(x), gn = F[i]?.[ENT]?.total;
      return {id: e.id, v: e.id, href: '#metricas', av: mtAv(e, 44), nome: e.nome, ok, sub: ok ? mtFmt(x.followers_count?.total) + ' seguidores' : x === false ? 'Não veio' : 'Buscando',
        k1: 'Alcance', n1: ok ? mtFmt(al(i)) : '-', w: ok ? al(i) / mx : 0, k2: 'Seguidores ganhos', n2: gn === undefined ? '-' : mais(gn)}; }));
  }
  return corpo + mtPend([...kp, ...ka, ...kq], 'na Meta');
}

/* ---------- Anúncios ---------- */
const mtAc = (l, ts) => ts.map(t => parseFloat((l || []).find(a => a.action_type === t)?.value) || 0).find(v => v) || 0;
const mtAdN = r => ({inv: +r.spend || 0, alc: +r.reach || 0, imp: +r.impressions || 0, cli: +r.inline_link_clicks || 0, vis: +r.instagram_profile_visits || 0, val: mtAc(r.action_values, MT_ACAO.comp),
  v15: mtAc(r.video_thruplay_watched_actions, MT_ACAO.v3), ...Object.fromEntries(Object.entries(MT_ACAO).map(([k, ts]) => [k, mtAc(r.actions, ts)])), ...(+r.instagram_profile_follow ? {seg: +r.instagram_profile_follow} : {})});
const mtDer = o => ({...o, cpc: mtRz(o.inv, o.cli), cpv: mtRz(o.inv, o.con), ctr: mtRz(o.cli, o.imp) * 100, cpm: mtRz(o.inv, o.imp) * 1000, freq: mtRz(o.imp, o.alc), roas: mtRz(o.val, o.inv), cpa: mtRz(o.inv, o.comp),
  tkt: mtRz(o.val, o.comp), cpcar: mtRz(o.inv, o.car), cpchk: mtRz(o.inv, o.chk), cpcad: mtRz(o.inv, o.cad), cppag: mtRz(o.inv, o.pag), cpv15: mtRz(o.inv, o.v15), cpseg: mtRz(o.inv, o.seg), cpvis: mtRz(o.inv, o.vis)});
/* o resultado principal da campanha: só vale o que passa de 5% dos cliques (campanha de iFood com 1.572 cliques e 7 conversas é de clique) */
const mtRes = n => [['Compras', n.comp], ['Conversas', n.con], ['Seguidores', n.seg]].filter(x => x[1] > n.cli * .05).sort((a, b) => b[1] - a[1])[0] || ['Cliques no link', n.cli];
const mtSoma = xs => { const o = {...MT_ZA}; xs.filter(mtOk).forEach(r => { const n = mtAdN(r); for (const k in o) o[k] += n[k]; }); return mtDer(o); };
function mtPorDia(D, dias) {
  const m = {};
  D.filter(Array.isArray).forEach(rs => rs.forEach(r => { const n = mtAdN(r), o = m[r.date_start] || (m[r.date_start] = {...MT_ZA}); for (const k in o) o[k] += n[k]; }));
  return dias.map(d => mtDer(m[d] || MT_ZA));
}
const mtObj = o => /MESSAGE|ENGAGEMENT/.test(o) ? 'chat-circle-text' : /TRAFFIC|SALES|CONVERSION|LINK/.test(o) ? 'storefront' : /AWARENESS|REACH|VIDEO|FOLLOW|PROFILE/.test(o) ? 'instagram-logo' : 'megaphone';
const mtCampLista = cp => Array.isArray(cp) ? cp.filter(c => c.insights || c.effective_status === 'ACTIVE').sort((a, b) => (+b.insights?.spend || 0) - (+a.insights?.spend || 0)) : [];
const mtCampSel = adId => MT.camps[adId] || [];
/* conta de anúncios do cliente escolhido (pra os botões do filtro) */
const mtAdDoSel = () => { const e = MT.aba === 'ads' && mtEnts().find(x => x.id === MT.cli); return e?.conta ? mtrPorIg('mtrAdDoIg')[e.conta.igId] || '' : ''; };
/* total ou por dia de um período (o escolhido ou o comparado) */
function mtAdK(adId, r, ids, dia) {
  const k = `ai|${adId}|${r.since}|${r.until}|${ids.join(',')}|${dia ? 'd' : 't'}`;
  mtLe(k, () => mtIns(adId, r, ids, dia));
  return k;
}
/* escolher a conta de anúncios de um Instagram: guarda no navegador, igual ao app de hoje (mtrAdDoIg) */
function mtEscolhe(e) {
  const k = 'adc', cs = mtLe(k, () => mtrFetchAdAccounts(getSpToken()));
  if (!mtFeito(cs)) return '<p class="vz spn">Buscando as contas de anúncios.</p>';
  if (cs === false) return `<p class="vz">${esc(MT.d[k + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>`;
  return cs.length ? `<select class="slc" data-ch="mtad" data-ig="${esc(e.conta.igId)}" aria-label="Conta de anúncios"><option value="">Escolher a conta de anúncios</option>${opts(cs.map(a => [a.id, a.name]), mtrPorIg('mtrAdDoIg')[e.conta.igId])}</select>`
    : '<p class="vz">A conta da Meta conectada não tem conta de anúncios ativa.</p>';
}
function mtFiltro(cp, ids) {
  if (Array.isArray(cp)) cp.forEach(c => { MT.cpNome[c.id] = c.name; });
  const nome = id => MT.cpNome[id] || 'Campanha';
  return `<button class="mt-fb${ids.length ? ' on' : ''}" data-a="mtpop" data-v="camp" data-pop="camp" aria-haspopup="dialog" aria-expanded="${MT.pop === 'camp'}">${ic('megaphone')}${ids.length ? (ids.length === 1 ? 'Filtrando 1 campanha' : `Filtrando ${ids.length} campanhas`) : 'Todas as campanhas'}${ic('caret-down')}</button>${ids.map(id => `<span class="mt-fc"><span>${esc(nome(id))}</span><button data-a="mtcx" data-v="${esc(id)}" aria-label="Tirar ${esc(nome(id))} do filtro">${ic('x')}</button></span>`).join('')}${ids.length > 1 ? '<button class="u" data-a="mtcx" data-v="">Limpar</button>' : ''}`;
}
/* mais de uma campanha marcada: em cima fica o total e aqui cada uma com os números dela, uma coluna por campanha, da que mais gastou pra que menos gastou */
function mtCada(ids, x, y, cp, P) {
  const n = r => mtDer(mtAdN(r || {})), acha = (r, id) => r.cs.find(c => c.campaign_id === id), ks = mtKpOn('ads'), ls = mtOk(x) ? ids.map(id => [id, acha(x, id)]).sort((a, b) => (+b[1]?.spend || 0) - (+a[1]?.spend || 0)) : [];
  return `<div class="mtc" data-an="cs|${MT.fk}|${mtOk(x)}"><div class="mtc-h"><h3>Cada campanha separada</h3><small>${esc(P.rot)}</small></div>${!mtFeito(x) ? mtSk : !mtOk(x) ? '<p class="vz">Os números não vieram.</p>' : `<div class="mt-cs${y && ids.some(id => acha(y, id)) ? ' vs' : ''}">${ls.map(([id, r]) => {
    const c = Array.isArray(cp) && cp.find(c => c.id === id), at = c && c.effective_status === 'ACTIVE', a = n(r), v = y && acha(y, id), b = v && n(v);
    return `<section><div class="mt-cn"><span class="mt-ic">${ic(mtObj(c?.objective || ''))}</span><div><b>${esc(MT.cpNome[id] || 'Campanha')}</b><small>${c ? `<i class="dot" style="--e:${at ? '#15803d' : '#86868b'}"></i>${at ? 'Ativa' : 'Pausada'}` : ''}${y && !v ? `<span>${c ? '· ' : ''}sem gasto no período comparado</span>` : ''}</small></div></div>${ks.map(k => mtKpi('ads', k, MT_FA[k](a[k]), {a: a[k], b: b ? b[k] : undefined, fb: MT_FA[k], id})).join('')}</section>`; }).join('')}</div>${ks.includes('alc') ? '<p class="fnota">A mesma pessoa pode ver mais de uma campanha, por isso o alcance do total é menor que a soma.</p>' : ''}`}</div>`;
}
function mtVAds(ents, sel, P) {
  if (sel && !sel.conta) return `<p class="vz">${esc(sel.nome)} não tem Instagram ligado à conta da Meta conectada.</p>`;
  const mapa = mtrPorIg('mtrAdDoIg'), L = sel ? [sel] : ents.filter(e => e.conta), com = L.filter(e => mapa[e.conta.igId]), sem = L.filter(e => !mapa[e.conta.igId]);
  if (sel && !com.length) return `<div class="card gcx"><span class="ajc" style="--c:#f5330b">${ic('megaphone')}</span><div><h3>Sem conta de anúncios</h3><p>${esc(sel.nome)} ainda não tem conta de anúncios ligada.</p></div>${MT.esc === sel.conta.igId ? mtEscolhe(sel) : `<button class="bt pri" data-a="mads" data-v="${esc(sel.conta.igId)}">${ic('plug')}Conectar conta</button>`}</div>`;
  if (!com.length) return '<p class="vz">Nenhum cliente tem conta de anúncios ligada ainda. Escolha um cliente pra ligar a conta dele.</p>';
  let ids = [], cp, kc;
  if (sel) { const adId = mapa[sel.conta.igId]; kc = `cp|${adId}|${P.k}`; cp = mtLe(kc, () => mtrFetchCampaigns(adId, getSpToken(), P.since, P.until)); ids = mtCampSel(adId); MT.fk += '|' + ids.join(','); }
  const C = P.ant, ks = (r, dia) => r ? com.map(e => mtAdK(mapa[e.conta.igId], r, ids, dia)) : [], kt = ks(P, 0), kd = ks(P, 1), ka = ks(C, 0), kad = ks(C, 1);
  const [X, D, Y, DC] = [kt, kd, ka, kad].map(l => l.map(k => MT.d[k]));
  com.forEach((e, i) => { if ([X[i], Y[i]].some(r => mtOk(r) && mtAdN(r).comp)) MT.vd[e.id] = 1; });
  const algum = X.some(mtOk), cmp = !!C && X.every(mtOk) && Y.every(mtOk), prontoT = X.every(mtFeito), pronto = D.every(mtFeito) && DC.every(mtFeito), T = mtSoma(X), A0 = mtSoma(Y);
  const dias = mtDiasDe(P.since, P.until), pd = mtPorDia(D, dias), cd = C ? mtDiasDe(C.since, C.until) : null, pc = C && DC.every(Array.isArray) ? mtPorDia(DC, cd) : null;
  const gk = MT.gm.ads, din = gk === 'inv' || gk === 'val', gn = MT_GR.ads.find(x => x[0] === gk), tg = `${gn[1]} ${mtPor(dias.length)}`;
  const card = k => mtKpi('ads', k, algum ? MT_FA[k](T[k]) : X.includes(false) ? '-' : gmCarr, {a: T[k], b: cmp ? A0[k] : undefined, fb: MT_FA[k], gm: MT_GR.ads.some(x => x[0] === k), on: gk === k});
  const graf = !pronto ? mtSk : pd.some(o => o[gk]) ? mtCols(pd.map(o => o[gk]), dias, {cv: pc && pc.map(o => o[gk]), cd, fmt: mtComUn(gk, MT_FA[gk]), eixo: din ? v => 'R$ ' + mtFmt(v) : mtFmt,
    fmed: din ? mtBrl : mtMed, titulo: tg, rot: P.rot, crot: mtCmpTxt(P)}) : '<p class="vz">Nada desse número nos dias escolhidos.</p>';
  const vende = T.comp > T.con, ult = vende ? ['Compras', T.comp, 'compraram', 'Do anúncio à compra'] : T.con > 0 ? ['Conversas no WhatsApp', T.con, 'chamaram no WhatsApp', 'Do anúncio à conversa'] : T.seg > 0 ? ['Seguidores', T.seg, 'começaram a seguir', 'Do anúncio ao seguidor'] : ['', 0, '', 'Do anúncio ao clique'];
  const fun = mtFunil([['Pessoas alcançadas', T.alc], ['Cliques no link', T.cli, 'clicaram no link'], ['Adições ao carrinho', vende ? T.car : 0, 'colocaram no carrinho'], ult.slice(0, 3)], 'ads');
  const varias = ids.length > 1;
  let corpo = mtFiltros(P, sel ? mtFiltro(cp, ids) : '') + mtKpis('ads', card, varias ? `Total das ${ids.length} campanhas` : '') + (varias ? mtCada(ids, X[0], cmp && Y[0], cp, P) : '') + `<div class="mtc" data-an="gad|${MT.fk}|${gk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>${tg}</h3>${mtChips('ads', gk)}</div>${graf}</div>
<div class="mt-du par"><div class="mtc" data-an="fad|${MT.fk}|${prontoT}" data-an-t="graf"><div class="mtc-h"><h3>${ult[3]}</h3><small>${esc(P.rot)}</small></div>${!prontoT ? mtSk : algum ? fun : '<p class="vz">Os números não vieram.</p>'}</div>
<div class="mtc" data-an="sad|${MT.fk}|${gk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>${gn[1]} por dia da semana</h3></div>${!pronto ? mtSk : mtSemana(pd.map(o => o[gk]), dias, din ? mtBrl : mtMed, din ? '' : MT_UN[gk][1])}</div></div>`;
  if (sel) {
    const ls = mtCampLista(cp), sp = c => +c.insights?.spend || 0, gasto = ls.filter(c => sp(c) > 0), resto = gasto.slice(4).reduce((s, c) => s + sp(c), 0);
    const itens = [...gasto.slice(0, 4).map(c => ({n: c.name, v: sp(c), t: mtBrl(sp(c)), fora: ids.length && !ids.includes(c.id)})), ...(resto ? [{n: 'Outras campanhas', v: resto, t: mtBrl(resto), fora: ids.length && gasto.slice(4).every(c => !ids.includes(c.id))}] : [])];
    const lista = !mtFeito(cp) ? mtSk : cp === false ? `<p class="vz">${esc(MT.d[kc + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>`
      : ls.length ? `<div class="mt-cps">${ls.map(c => { const n = c.insights ? mtAdN(c.insights) : {...MT_ZA}, at = c.effective_status === 'ACTIVE', q = mtRes(n), on = ids.includes(c.id);
        return `<button class="mt-cp${on ? ' on' : ''}${ids.length && !on ? ' fora' : ''}" data-a="mtc1" data-v="${esc(c.id)}" aria-pressed="${on}" title="${on ? 'Tirar do filtro' : 'Ver só os números desta campanha'}" data-an="cp|${P.k}|${MT.cli}|${esc(c.id)}"><span class="mt-ck">${on ? ic('check') : ''}</span><span class="mt-ic">${ic(mtObj(c.objective || ''))}</span><span><b>${esc(c.name)}</b><small><i class="dot" style="--e:${at ? '#15803d' : '#86868b'}"></i>${at ? 'Ativa' : 'Pausada'}</small></span><span><small>Investido</small><span class="num">${mtBrl(n.inv)}</span></span><span class="c4"><small>${q[0]}</small><span class="num">${mtFmt(q[1])}</span>${q[1] ? `<small>${mtRs(n.inv / q[1])} cada</small>` : ''}</span></button>`; }).join('')}</div>` : '<p class="vz">Nenhuma campanha com gasto nesse período.</p>';
    corpo += `<div class="mt-du"><div class="mtc" data-an="cps|${P.k}|${MT.cli}|${mtOk(cp)}"><div class="mtc-h"><h3>Campanhas</h3><small>toque pra filtrar</small></div>${MT.esc === sel.conta.igId ? `<div class="card gcx"><div><h3>Conta de anúncios</h3><p>Escolha qual conta de anúncios é de ${esc(sel.nome)}.</p></div>${mtEscolhe(sel)}</div>` : ''}${lista}<p class="fnota"><button class="u" data-a="mads" data-v="${esc(sel.conta.igId)}">Trocar a conta de anúncios</button></p></div>
<div class="mtc" data-an="ro|${P.k}|${MT.cli}|${mtOk(cp)}|${ids.join(',')}" data-an-t="graf"><div class="mtc-h"><h3>Onde foi o investimento</h3></div>${!mtFeito(cp) ? mtSk : mtRosca(itens, mtBrl(gasto.reduce((s, c) => s + sp(c), 0)), 'investidos') || '<p class="vz">Nenhuma campanha com gasto nesse período.</p>'}</div></div>`;
  } else {
    const inv = i => mtOk(X[i]) ? mtAdN(X[i]).inv : -1, ord = com.map((e, i) => i).sort((a, b) => inv(b) - inv(a) || com[a].nome.localeCompare(com[b].nome)), mx = Math.max(1, ...com.map((e, i) => inv(i)));
    corpo += `<div class="mt-sep"><b>Por cliente</b><span>${esc(P.rot)}</span></div>` + mtRank(ord.map(i => { const e = com[i], x = X[i], n = mtOk(x) ? mtDer(mtAdN(x)) : null, vd = n && n.comp > n.con;
      return {id: e.id, v: e.id, href: '#metricas', av: mtAv(e, 44), nome: e.nome, ok: !!n, sub: n ? mtFmt(n.alc) + ' pessoas alcançadas' : x === false ? 'Não veio' : 'Buscando',
        k1: 'Investido', n1: n ? mtBrl(n.inv) : '-', w: n ? n.inv / mx : 0, k2: vd ? 'Custo por compra' : 'Custo por conversa', n2: vd ? mtRs(n.cpa) : n && n.con ? mtRs(n.cpv) : '-'}; }))
      + (sem.length ? `<p class="vz">Sem conta de anúncios ligada: ${esc(sem.map(e => e.nome).join(', '))}. Escolha o cliente pra ligar a conta.</p>` : '');
  }
  return corpo + mtPend([...kt, ...kd, ...ka, ...kad], 'na Meta');
}

/* ---------- Google ---------- */
/* os números vêm de gmNumDados; nos atalhos de 7, 30 e 90 dias é o mesmo pedido da tela do Google (dividem a leitura guardada) */
function mtGk(loc, de, ate) { const k = `gn|${gmId(loc)}|${de}|${ate}`; mtLe(k, () => gmNumDados(loc, de, ate).catch(er => { throw new Error(gmbErroNumeros(er, loc)); }), false); return k; }
function mtVGoogle(ents, sel, P) {
  if (sel && !sel.loc) return `<p class="vz">${esc(sel.nome)} não tem perfil no Google ligado.</p>`;
  const L = sel ? [sel] : ents.filter(e => e.loc), ontem = gmbMaisDias(mtHoje(), -1);
  /* uma leitura cobre o período e o anterior; outra comparação (mês ou ano passado, outras datas) faz uma leitura à parte */
  const ate = MT.ini ? (P.until < ontem ? P.until : ontem) : ontem, desde = MT.ini ? gmbMaisDias(P.since, -P.n) : gmbMaisDias(ontem, -(2 * P.n + 5)), ks = L.map(e => mtGk(e.loc, desde, ate)), kc = [];
  /* nos atalhos a janela termina no último dia com número (o Google fecha cada dia com uns 3 dias de atraso); no calendário, as datas escolhidas */
  const V = ks.map((k, i) => { const x = MT.d[k]; if (!mtOk(x)) return null;
    const fim = MT.ini ? P.until : gmbUltimoDia(x, ontem), ini = MT.ini ? P.since : gmbMaisDias(fim, 1 - P.n), c = mtCmpDe(ini, fim, P.cm, MT.cmpIni);
    let xc = x; if (c && (c.since < desde || c.until > ate)) { const q = mtGk(L[i].loc, c.since, c.until); kc.push(q); xc = MT.d[q]; }
    return {x, ini, fim, c, xc: mtOk(xc) ? xc : null, a: gmbSomar(x, ini, fim), b: c && mtOk(xc) ? gmbSomar(xc, c.since, c.until) : null}; });
  const tem = V.filter(Boolean), cmp = tem.length === L.length && tem.every(y => y.b), pronto = [...ks, ...kc].every(k => mtFeito(MT.d[k])), t = (k, w) => tem.reduce((s, y) => s + (y[w] ? y[w][k] : 0), 0);
  const j0 = tem[0], dias = j0 ? mtDiasDe(j0.ini, j0.fim) : [], cd = j0?.c ? mtDiasDe(j0.c.since, j0.c.until) : null;
  if (MT.pdf && j0) Object.assign(P, {rot: mtRotD(j0.ini, j0.fim), since: j0.ini, until: j0.fim, ant: j0.c}); // no papel, as datas de verdade
  const doDia = (w, d) => { const o = {}; tem.forEach(y => { const x = w ? y.xc : y.x; if (!x) return; const s = gmbSomar(x, d, d); for (const k in s) o[k] = (o[k] || 0) + s[k]; }); return o; };
  const pd = dias.map(d => doDia(0, d)), pc = cd && cmp ? cd.map(d => doDia(1, d)) : null;
  const gk = MT.gm.google, gn = MT_GR.google.find(x => x[0] === gk), tg = `${gn[1]} ${mtPor(dias.length)}`, vw = gk === 'views';
  const card = k => mtKpi('google', k, tem.length ? mtFmt(t(k, 'a')) : ks.some(q => MT.d[q] === false) ? '-' : gmCarr, {a: t(k, 'a'), b: cmp ? t(k, 'b') : undefined, gm: MT_GR.google.some(x => x[0] === k), on: gk === k});
  const graf = !pronto ? mtSk : pd.some(o => o[gk]) ? mtCols(pd.map(o => (vw ? o.viewsSearch : o[gk]) || 0), dias, {v2: vw ? pd.map(o => o.viewsMaps || 0) : null, cv: pc && pc.map(o => o[gk] ?? null), cd,
    fmt: mtComUn(gk, mtFmt), titulo: tg, rot: P.rot, crot: mtCmpTxt(P), leg: vw ? [['Busca do Google', MT_AC], ['Google Maps', 'var(--mt-k)']] : null}) : '<p class="vz">Sem esse número nos dias escolhidos.</p>';
  const acoes = [['callClicks', 'Ligações', 'phone'], ['directionRequests', 'Pedidos de rota', 'map-pin'], ['websiteClicks', 'Cliques no site', 'globe'], ['messages', 'Mensagens', 'chat-circle'], ['bookings', 'Reservas', 'calendar-check'], ['menuClicks', 'Cliques no cardápio', 'fork-knife']]
    .map(([k, n, ico]) => ({n, ico, v: t(k, 'a'), t: mtFmt(t(k, 'a'))})).filter(x => x.v > 0).sort((a, b) => b.v - a.v), ta = acoes.reduce((s, x) => s + x.v, 0);
  const divs = mtDivide('Busca do Google', t('viewsSearch', 'a'), 'Google Maps', t('viewsMaps', 'a'), 'visualizações', `sp1|${MT.fk}`) + mtDivide('Celular', t('mobile', 'a'), 'Computador', t('views', 'a') - t('mobile', 'a'), 'visualizações', `sp2|${MT.fk}`);
  let corpo = mtFiltros(P) + mtKpis('google', card) + `<div class="mtc" data-an="ggo|${MT.fk}|${gk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>${tg}</h3>${mtChips('google', gk)}</div>${graf}</div>
<div class="mt-du par"><div class="mtc" data-an="acg|${MT.fk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>O que fizeram no perfil</h3><small>${ta ? mtFmt(ta) + (ta === 1 ? ' ação' : ' ações') : esc(P.rot)}</small></div>${!pronto ? mtSk : acoes.length ? mtLista(acoes, 'acg') : '<p class="vz">Nenhuma ligação, rota ou clique nesse período.</p>'}</div>
<div class="mtc" data-an="ond|${MT.fk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>Como chegaram ao perfil</h3><small>${esc(P.rot)}</small></div>${!pronto ? mtSk : divs ? `<div class="mt-sps">${divs}</div>` : '<p class="vz">Sem visualizações nesse período.</p>'}</div></div>`;
  if (sel) corpo += `<div class="mt-du par"><div class="mtc" data-an="nota|${MT.fk}"><div class="mtc-h"><h3>Evolução da nota</h3><a class="u" href="#google-${esc(gmId(sel.loc))}">Abrir o perfil no Google</a></div>${gmGrafNota(sel.loc)}</div>
<div class="mtc" data-an="sgo|${MT.fk}|${gk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>${gn[1]} por dia da semana</h3></div>${!pronto ? mtSk : mtSemana(pd.map(o => o[gk] || 0), dias, mtMed, MT_UN[gk][1])}</div></div>`;
  else { const vw2 = i => V[i] ? V[i].a.views : -1, ord = L.map((e, i) => i).sort((a, b) => vw2(b) - vw2(a) || L[a].nome.localeCompare(L[b].nome)), mx = Math.max(1, ...L.map((e, i) => vw2(i)));
    corpo += `<div class="mt-sep"><b>Por perfil</b><span>${esc(P.rot)}</span></div>` + mtRank(ord.map(i => { const e = L[i], r = gmRes(e.loc), y = V[i];
      return {id: e.id, href: `#google-${esc(gmId(e.loc))}`, av: mtAv(e, 44), nome: e.nome, ok: !!y, sub: r.media ? mtNota(r.media) + ' ' + gmEst(r.media) : 'Sem nota',
        k1: 'Visualizações', n1: y ? mtFmt(y.a.views) : '-', w: y ? y.a.views / mx : 0, k2: 'Ligações', n2: y ? mtFmt(y.a.callClicks) : '-'}; })); }
  return corpo + mtPend([...ks, ...kc], 'no Google') + '<p class="fnota">O Google fecha cada dia com uns 3 dias de atraso.</p>';
}

/* ---------- janelinhas: calendário, comparação, métricas e campanhas ---------- */
/* um mês do calendário. cls(dia) = ini, fim, meio ou nada; fora(dia) = não dá pra tocar */
function mtMes(iso, cls, fora, acao, navE, navD) {
  const [yy, mm] = iso.split('-').map(Number), pad = (new Date(yy, mm - 1, 1).getDay() + 6) % 7, n = new Date(yy, mm, 0).getDate(), hoje = mtHoje(), out = [];
  for (let i = 0; i < pad; i++) out.push('<i></i>');
  for (let d = 1; d <= n; d++) {
    const v = `${iso}-${String(d).padStart(2, '0')}`, cl = [cls(v), v === hoje && 'hoje'].filter(Boolean).join(' ');
    out.push(`<button${cl ? ` class="${cl}"` : ''} data-a="${acao}" data-v="${v}"${fora(v) ? ' disabled' : ''} aria-pressed="${/ini|fim|meio/.test(cl)}" aria-label="${d} de ${MES[mm - 1]}">${d}</button>`);
  }
  return `<div><div class="mt-mh">${navE}<b>${cap(new Date(yy, mm - 1, 1).toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'}))}</b>${navD}</div><div class="mt-ds">${WD.map(w => `<span>${w}</span>`).join('')}${out.join('')}</div></div>`;
}
const mtNav = (acao, v, dis, cls = '') => `<button class="${cls}" data-a="${acao}" data-v="${v}" aria-label="${v < 0 ? 'Mês anterior' : 'Próximo mês'}"${dis ? ' disabled' : ''}>${ic(v < 0 ? 'caret-left' : 'caret-right')}</button>`;
const mtMaisMes = (m, n) => { const [y, mm] = m.split('-').map(Number); return mtrFmtLocalDate(new Date(y, mm - 1 + n, 1)).slice(0, 7); };
function mtCal() {
  const c = MT.cal, hoje = mtHoje(), lim = gmbMaisDias(hoje, -540), seg = mtMaisMes(c.m, 1), fim = c.b || c.a, vz = '<i class="vz2"></i>';
  const pre = [['hoje', 'Hoje'], ['ontem', 'Ontem'], ['7', 'Últimos 7 dias'], ['14', 'Últimos 14 dias'], ['30', 'Últimos 30 dias'], ['mes', 'Este mês'], ['mesp', 'Mês passado'], ['90', 'Últimos 90 dias']];
  const ante = c.m <= lim.slice(0, 7), prox = seg >= hoje.slice(0, 7);
  const cls = v => [v === c.a && 'ini', fim && v === fim && 'fim', c.a && c.b && v > c.a && v < c.b && 'meio'].filter(Boolean).join(' ');
  const fora = v => v > hoje || v < lim || (c.a && !c.b && mtDias(...[c.a, v].sort()) > 90);
  const txt = c.a && c.b ? `${mtRotD(c.a, c.b)} · ${mtDias(c.a, c.b)} dia${c.a === c.b ? '' : 's'}` : c.a ? `${mtRotD(c.a, c.a)} · toque no último dia ou aplique só este` : 'Toque no primeiro dia. Até 90 dias.';
  return `<div class="mt-cal"><div class="mt-pre">${pre.map(([k, n]) => `<button data-a="mtpre" data-v="${k}"${String(MT.per) === k && !MT.ini && !c.a ? ' class="on"' : ''}>${n}</button>`).join('')}</div><div><div class="mt-ms" data-an="cal|${MT.popN}|${c.m}" data-an-t="dias">${mtMes(c.m, cls, fora, 'mtdia', mtNav('mtmes', -1, ante), vz)}${mtMes(seg, cls, fora, 'mtdia', mtNav('mtmes', -1, ante, 'so') + vz, mtNav('mtmes', 1, prox))}</div><i hidden data-an="rg|${MT.popN}|${c.a}|${c.b}" data-an-t="faixa"></i><div class="mt-pp"><p>${esc(txt)}</p><button class="bt sec" data-a="mtfecha">Cancelar</button><button class="bt pri" data-a="mtcalok"${c.a ? '' : ' disabled'}>Aplicar</button></div></div></div>`;
}
/* comparar com: as opções mostram as datas que entram; em "Outras datas" a pessoa toca o primeiro dia e o fim sai do tamanho do período */
function mtCmpPop(P) {
  const c = MT.cmpP, hoje = mtHoje(), lim = gmbMaisDias(hoje, -540), n = P.n, fim = c.ini ? gmbMaisDias(c.ini, n - 1) : '';
  const op = MT_CMP.map(([m, nome]) => { const r = m === 'nao' || (m === 'datas' && !c.ini) ? null : mtCmpDe(P.since, P.until, m, c.ini);
    return `<button class="${c.m === m ? 'on' : ''}" data-a="mtcmp" data-v="${m}" role="radio" aria-checked="${c.m === m}"><span class="mt-rd"></span><span>${nome}</span>${r ? `<small>${esc(mtRotD(r.since, r.until))}</small>` : m === 'datas' ? '<small>Você escolhe o primeiro dia</small>' : ''}</button>`; }).join('');
  let cal = '';
  if (c.m === 'datas') {
    const cls = v => !c.ini ? '' : v === c.ini && v === fim ? 'ini fim' : v === c.ini ? 'ini' : v === fim ? 'fim' : v > c.ini && v < fim ? 'meio' : '';
    const fora = v => v < lim || gmbMaisDias(v, n - 1) >= hoje;
    cal = `<div class="mt-cc" data-an="cc|${MT.popN}|${c.mes}" data-an-t="dias">${mtMes(c.mes, cls, fora, 'mtcdia', mtNav('mtcmes', -1, c.mes <= lim.slice(0, 7)), mtNav('mtcmes', 1, c.mes >= hoje.slice(0, 7)))}</div><i hidden data-an="cf|${MT.popN}|${c.ini}" data-an-t="faixa"></i>`;
  }
  const txt = c.m === 'datas' && !c.ini ? 'Toque no primeiro dia.' : '', nd = `${n} ${n === 1 ? 'dia' : 'dias'}`;
  return `<div class="mt-ph"><b>Comparar com</b></div><p class="mt-ps">Os cartões e os gráficos mostram a diferença pro período escolhido aqui, sempre com ${nd}.</p><div class="mt-cg"><div class="mt-op" role="radiogroup" aria-label="Comparar com">${op}</div>${cal}</div><div class="mt-pp"><p>${esc(txt)}</p><button class="bt sec" data-a="mtfecha">Cancelar</button><button class="bt pri" data-a="mtcmpok"${c.m !== 'datas' || c.ini ? '' : ' disabled'}>Aplicar</button></div>`;
}
function mtKpPop() {
  const l = MT_KP[MT.aba], on = mtKpOn(MT.aba), nome = MT_ABAS.find(x => x[0] === MT.aba)[1];
  return `<div class="mt-ph"><b>Métricas de ${nome}</b><button class="u" data-a="mtkpd">Voltar ao padrão</button></div><p class="mt-ps">Marque o que aparece nos cartões. Pra mudar a ordem, ${matchMedia('(pointer:coarse)').matches ? 'segure um cartão na tela e arraste' : 'arraste os cartões na tela'}. Fica guardado neste aparelho.</p><div class="ajl mt-sp"><div><b>Esconder porcentagens</b><small>Tira as porcentagens dos cartões de Métricas, de Links e do PDF.</small></div><input type="checkbox" class="sw" data-ch="mtsp" aria-label="Esconder porcentagens"${MT.sp ? ' checked' : ''}></div><div class="mt-kl">${l.map(([k, rot, ico, , , gr, rec]) => { const o = on.includes(k);
    return `${gr ? `<h4>${gr}${rec ? `<small>${rec}</small>` : ''}</h4>` : ''}<button class="${o ? 'on' : ''}" data-a="mtkp" data-v="${k}" aria-pressed="${o}"><span class="mt-ck">${o ? ic('check') : ''}</span><span class="mt-ic">${ic(ico)}</span><span>${rot}</span></button>`; }).join('')}</div><div class="mt-pp"><p>${on.length} de ${l.length} métricas</p><button class="bt pri" data-a="mtfecha">Pronto</button></div>`;
}
function mtCampPop(P) {
  const cp = MT.d[`cp|${MT.popAd}|${P.k}`], ls = mtCampLista(cp), pend = MT.pend;
  if (!mtOk(cp)) return '<p class="vz spn">Buscando as campanhas.</p>';
  if (!ls.length) return '<p class="vz">Nenhuma campanha com gasto nesse período.</p>';
  return `<div class="mt-ph"><b>Filtrar por campanha</b><span><button class="u" data-a="mtcpt" data-v="">Todas</button> · <button class="u" data-a="mtcpt" data-v="at">Só ativas</button></span></div><p class="mt-ps">Os números, o gráfico e a comparação passam a contar só as campanhas marcadas.</p><div class="mt-cl">${ls.map(c => { const o = pend.includes(c.id), at = c.effective_status === 'ACTIVE';
    return `<button class="${o ? 'on' : ''}" data-a="mtcp" data-v="${esc(c.id)}" aria-pressed="${o}"><span class="mt-ck">${o ? ic('check') : ''}</span><span class="mt-ic">${ic(mtObj(c.objective || ''))}</span><span><b>${esc(c.name)}</b><small><i class="dot" style="--e:${at ? '#15803d' : '#86868b'}"></i>${at ? 'Ativa' : 'Pausada'}</small></span><span class="num">${mtBrl(+c.insights?.spend || 0)}</span></button>`; }).join('')}</div><div class="mt-pp"><p>${pend.length ? `${pend.length} de ${ls.length} marcadas` : 'Nenhuma marcada: conta todas'}</p><button class="bt sec" data-a="mtfecha">Cancelar</button><button class="bt pri" data-a="mtcpok">Aplicar</button></div>`;
}
/* o que a aba tem pra pôr na folha: os cartões, cada quadro pelo título dele e a lista por cliente. Sai da própria tela, então quadro
   novo entra aqui sozinho. MT.pf guarda só o que a pessoa mudou: sem escolha vai tudo, menos a lista */
const MT_PI = {num: 'squares-four', gig: 'chart-bar', gad: 'chart-bar', ggo: 'chart-bar', rig: 'heart', fig: 'target', fad: 'target', sig: 'calendar-blank', sad: 'calendar-blank', sgo: 'calendar-blank',
  pst: 'image', fm: 'film-reel', cps: 'megaphone', cs: 'megaphone', ro: 'coins', acg: 'phone', ond: 'magnifying-glass', nota: 'star', rk: 'users-three'};
function mtPartes(raiz) {
  if (!raiz.querySelector('.gn')) raiz.querySelector('[data-an^="nota|"]')?.remove(); // nota sem gráfico ainda: o recado é só pra tela
  return [...raiz.querySelectorAll('.mtks,.mtc[data-an],.mt-sep')].map(e => { const k = e.matches('.mtks') ? 'num' : e.matches('.mt-sep') ? 'rk' : e.dataset.an.split('|')[0], id = MT.aba + '.' + k;
    return {e, k, id, n: k === 'num' ? e.querySelector('h3')?.textContent || 'Cartões com os números' : e.querySelector(k === 'rk' ? 'b' : 'h3').textContent, vai: MT.pf[id] ?? k !== 'rk'}; });
}
const mtLeHtml = h => new DOMParser().parseFromString(h, 'text/html');
function mtPdfPop(corpo) {
  const ps = mtPartes(mtLeHtml(corpo)), n = ps.filter(p => p.vai).length;
  return `<div class="mt-ph"><b>O que vai no PDF</b></div>` + (ps.length ? `<p class="mt-ps">Marque o que entra na folha. Os cartões saem com as métricas marcadas em <button class="u" data-a="mtpop" data-v="kp">Escolher métricas</button></p><div class="mt-kl">${ps.map(p =>
    `<button class="${p.vai ? 'on' : ''}" data-a="mtpf" data-v="${p.id}" aria-pressed="${p.vai}"><span class="mt-ck">${p.vai ? ic('check') : ''}</span><span class="mt-ic">${ic(MT_PI[p.k] || 'chart-bar')}</span><span>${esc(p.n)}</span></button>`).join('')}</div><div class="mt-pp"><p>${n} de ${ps.length} partes</p><button class="bt sec" data-a="mtfecha">Fechar</button><button class="bt pri" data-a="mtpdf"${n ? '' : ' disabled'}>${ic('file-pdf')}Gerar PDF</button></div>`
    : '<p class="vz">Ainda não tem número pra exportar aqui.</p>');
}
function mtPop(P, corpo) {
  const t = MT.pop, html = t === 'cal' && MT.cal ? mtCal() : t === 'kp' ? mtKpPop() : t === 'pdf' ? mtPdfPop(corpo) : t === 'camp' && MT.popAd ? mtCampPop(P) : t === 'cmp' && MT.cmpP ? mtCmpPop(P) : '';
  return html ? `<div class="mt-veu" data-a="mtfecha"></div><div class="mt-pop ${t}" id="mt-pop" tabindex="-1" role="dialog" aria-modal="true" aria-label="${{cal: 'Escolher datas', kp: 'Escolher métricas', camp: 'Filtrar por campanha', cmp: 'Comparar com', pdf: 'O que vai no PDF'}[t]}" data-an="pop|${t}|${MT.popN}" data-an-t="pop">${html}</div>` : '';
}
/* abriu, o foco entra na janelinha; fechou, volta pro botão que a abriu. Espera o mantemFoco, que ainda vai devolver o foco pro botão */
let _popN = 0, _popK = '';
function mtFoco(s, p) {
  if (p ? MT.popN === _popN : !_popK) return;
  const k = _popK; _popN = MT.popN; _popK = p ? MT.pop : '';
  queueMicrotask(() => (p || document.activeElement === document.body && s.querySelector(`[data-pop="${k}"]`) || null)?.focus({preventScroll: true}));
}
/* a janelinha abre embaixo do botão que a chamou, alinhada pela esquerda quando cabe (no celular, sobe de baixo) */
function mtPos(s) {
  const p = s?.querySelector('.mt-pop'), b = p && s.querySelector(`[data-pop="${MT.pop}"]`);
  mtFoco(s, p);
  if (!p || !b || innerWidth <= 640) return;
  const r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight, x = r.left + w <= innerWidth - 12 ? r.left : r.right - w;
  p.style.top = Math.max(12, Math.min(r.bottom + 10, innerHeight - h - 12)) + 'px';
  p.style.left = Math.max(12, Math.min(x, innerWidth - w - 12)) + 'px'; p.style.right = 'auto';
}

/* ---------- movimento ---------- */
/* cada peça com data-an entra uma vez por chave (a chave muda com período, comparação, cliente, campanha e métrica), então o
   redesenho que chega com cada número novo não repete a animação. O que está abaixo da tela espera aparecer na rolagem.
   Web Animations, igual ao vemTela do app. */
const MT_EZ = 'cubic-bezier(.3,.7,.2,1)';
let _mtIO = null;
function mtEntra(el, dl) {
  MT.vistos.add(el.dataset.an);
  const t = el.dataset.anT || 'sobe', op = (d, x = {}) => ({duration: 520, delay: d, easing: MT_EZ, fill: 'backwards', ...x});
  if (t === 'hb') return el.firstElementChild?.animate([{transform: 'scaleX(0)'}, {transform: 'scaleX(1)'}], op(dl + 120, {duration: 900}));
  if (t === 'sp') return [...el.children].forEach((c, j) => { const o = j ? 'right' : 'left'; c.animate([{transform: 'scaleX(0)', transformOrigin: o}, {transform: 'scaleX(1)', transformOrigin: o}], op(dl + 150, {duration: 900})); });
  if (t === 'pop') return el.animate(innerWidth <= 640 ? [{transform: 'translateY(100%)'}, {transform: 'none'}] : [{opacity: 0, transform: 'translateY(-8px) scale(.96)'}, {opacity: 1, transform: 'none'}], {duration: 280, easing: MT_EZ});
  if (t === 'dias') return el.querySelectorAll('.mt-ds button').forEach((b, j) => b.animate([{opacity: 0, transform: 'scale(.7)'}, {opacity: 1, transform: 'none'}], op(j * 6, {duration: 260})));
  if (t === 'faixa') return el.closest('.mt-pop')?.querySelectorAll('.mt-ds .ini,.mt-ds .meio,.mt-ds .fim').forEach((b, j) => b.animate([{transform: 'scale(.6)', opacity: .3}, {transform: 'none', opacity: 1}], op(j * 12, {duration: 320})));
  el.animate([{opacity: 0, transform: 'translateY(16px) scale(.98)'}, {opacity: 1, transform: 'none'}], op(dl));
  if (t !== 'graf') return;
  /* colunas sobem uma depois da outra (a cinza da comparação um pouco antes), o funil abre do meio, a rosca gira e o resto aparece no fim */
  const bs = [...el.querySelectorAll('.br')], nb = Math.max(1, ...bs.map(b => +b.dataset.i + 1 || 1)), pb = Math.min(28, 700 / nb);
  bs.forEach(b => { const o = b.classList.contains('dn') ? 'top' : 'bottom';
    b.animate([{transform: 'scaleY(0)', transformOrigin: o}, {transform: 'scaleY(1)', transformOrigin: o}], op(dl + 120 + (+b.dataset.i || 0) * pb + (b.classList.contains('cz') ? 0 : 90), {duration: 620, easing: 'cubic-bezier(.34,1.3,.5,1)'})); });
  el.querySelectorAll('.sx').forEach((b, j) => b.animate([{transform: 'scaleX(0)'}, {transform: 'scaleX(1)'}], op(dl + 150 + j * 160, {duration: 800})));
  el.querySelectorAll('.seg').forEach((g, j) => { const d = +g.dataset.d; g.animate([{strokeDasharray: '0 100'}, {strokeDasharray: `${d} ${100 - d}`}], op(dl + 200 + j * 140, {duration: 800})); });
  el.querySelectorAll('.md,.mt-lg>span,.mt-leg>div,.mt-tx,.mt-ins').forEach((g, j) => g.animate([{opacity: 0}, {opacity: 1}], op(dl + 650 + j * 60, {duration: 400})));
}
function mtAnima(s) {
  s.querySelectorAll('[data-ind]').forEach(w => {
    const on = w.querySelector('.on'), ind = w.querySelector('.mt-ind'), k = w.dataset.ind;
    if (!ind) return; if (!on) { ind.style.opacity = 0; return; }
    const x = on.offsetLeft, wd = on.offsetWidth, ant = MT.ind[k];
    Object.assign(ind.style, {transform: `translateX(${x}px)`, width: wd + 'px', opacity: 1});
    if (ant && (ant[0] !== x || ant[1] !== wd) && !calmo()) ind.animate([{transform: `translateX(${ant[0]}px)`, width: ant[1] + 'px'}, {transform: `translateX(${x}px)`, width: wd + 'px'}], {duration: 420, easing: MT_EZ});
    MT.ind[k] = [x, wd];
  });
  _mtIO?.disconnect(); _mtIO = null;
  const novos = [...s.querySelectorAll('[data-an]')].filter(el => !MT.vistos.has(el.dataset.an));
  if (calmo()) return novos.forEach(el => MT.vistos.add(el.dataset.an));
  if (window.IntersectionObserver) _mtIO = new IntersectionObserver((es, o) => es.filter(e => e.isIntersecting).forEach((e, j) => { o.unobserve(e.target); mtEntra(e.target, Math.min(j, 8) * 45); }), {rootMargin: '0px 0px 60px 0px'});
  let i = 0;
  for (const el of novos) {
    const t = el.dataset.anT || 'sobe';
    if (_mtIO && !el.closest('.mt-pop') && el.getBoundingClientRect().top > innerHeight) _mtIO.observe(el);
    else mtEntra(el, /^(pop|dias|faixa)$/.test(t) ? 0 : Math.min(i++, 10) * 45);
  }
}
const mtTela = () => /^(metricas|links)$/.test(document.body.dataset.v);
/* dica do gráfico: segue o mouse ou o dedo, mostra o número do dia mais perto e o do período comparado */
function mtDica(e) {
  if (!mtTela()) return;
  const g = e.target.closest?.('.mtg[data-xs]');
  document.querySelectorAll('.mtg.vendo').forEach(x => { if (x !== g) { x.classList.remove('vendo'); x.querySelectorAll('.br.hv').forEach(b => b.classList.remove('hv')); } });
  if (!g) return;
  const sv = g.querySelector('svg'), r = sv.getBoundingClientRect(), W = +g.dataset.w, H = +g.dataset.h, xs = g.dataset.xs.split(',').map(Number), ys = g.dataset.ys.split(',').map(Number), vx = (e.clientX - r.left) / r.width * W;
  let i = 0; xs.forEach((x, j) => { if (Math.abs(x - vx) < Math.abs(xs[i] - vx)) i = j; });
  g.querySelectorAll('.br.hv').forEach(b => b.classList.remove('hv')); g.querySelectorAll(`.br[data-i="${i}"]`).forEach(b => b.classList.add('hv'));
  const tip = g.querySelector('.mt-tip'), cs = g.dataset.cs ? g.dataset.cs.split('|')[i] : '';
  tip.innerHTML = `${esc(g.dataset.vs.split('|')[i])}<small>${esc(g.dataset.ls.split('|')[i])}</small>${cs ? `<span class="c">${esc(cs)}</span>` : ''}`;
  const tw = tip.offsetWidth, px = xs[i] / W * r.width;
  tip.style.left = Math.max(tw / 2, Math.min(r.width - tw / 2, px)) + 'px'; tip.style.top = ys[i] / H * r.height + 'px';
  g.classList.add('vendo');
}
addEventListener('pointermove', mtDica, {passive: true});
addEventListener('pointerdown', mtDica, {passive: true});
addEventListener('keydown', e => {
  if (!mtTela()) return;
  if (e.key === 'Escape' && _mv?.on) return mtSolta();
  if (e.shiftKey && /^Arrow(Left|Right)$/.test(e.key) && e.target.matches?.(MT_MK)) {
    const k = e.target.dataset.mk, l = mtKpOn(MT.aba), i = l.indexOf(k), j = i + (e.key === 'ArrowRight' ? 1 : -1);
    e.preventDefault(); if (l[j]) { l.splice(i, 1); mtKpPoe(k, l[j - 1]); pjScheduleRender(); }
  } else if (e.key === 'Escape' && MT.pop) { MT.pop = ''; pjScheduleRender(); }
  else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.mtk.cl')) { e.preventDefault(); e.target.click(); }
});
['scroll', 'resize'].forEach(t => addEventListener(t, () => { if (MT.pop && mtTela()) mtPos(sec(document.body.dataset.v)); }, {passive: true}));
/* arrastar um cartão muda ele de lugar. Com o mouse é clicar e puxar; com o dedo, segurar um instante e puxar, e encostar e rolar continua
   rolando a tela. O cartão já troca de lugar enquanto anda e os outros deslizam; a ordem só é guardada quando solta, e o Esc desiste.
   _arrastando segura o redesenho: número que chega no meio não troca o cartão que está na mão */
const MT_MK = '.mt-c .mtk[data-mk]', mtMks = () => [...sec('metricas').querySelectorAll(MT_MK)];
let _mv = null;
function mtPega() {
  const m = _mv; clearTimeout(m.t);
  if (!m.el.isConnected) { _mv = null; return; } // a tela foi redesenhada antes de o cartão levantar
  m.on = _arrastando = true; m.ox = m.el.offsetLeft; m.oy = m.el.offsetTop; m.yi = m.y; m.i = mtMks().indexOf(m.el);
  m.el.classList.add('mv'); mtQuadro();
}
function mtAnda() {
  const m = _mv, el = m.el, g = el.parentNode, cs = mtMks(), dx = m.x + scrollX - m.x0, dy = m.y + scrollY - m.y0;
  const x = Math.min(m.ox + dx + el.offsetWidth / 2, g.offsetLeft + g.offsetWidth - 1), y = m.oy + dy + el.offsetHeight / 2;
  const alvo = cs.find(c => y < c.offsetTop + c.offsetHeight + 7 && x < c.offsetLeft + c.offsetWidth + 7) || cs.at(-1); // a vaga onde está o meio do cartão; no vazio do fim, a última
  if (alvo !== el) {
    const de = cs.map(c => c.getBoundingClientRect());
    alvo[cs.indexOf(alvo) > cs.indexOf(el) ? 'after' : 'before'](el);
    if (!calmo()) cs.forEach((c, i) => { if (c === el) return;
      c.getAnimations().forEach(a => { if (a.id === 'mv') a.cancel(); });
      const r = c.getBoundingClientRect(), a = de[i].left - r.left, b = de[i].top - r.top;
      if (a || b) c.animate([{translate: `${a}px ${b}px`}, {translate: '0 0'}], {id: 'mv', duration: 260, easing: MT_EZ}); });
  }
  el.style.translate = `${dx + m.ox - el.offsetLeft}px ${dy + m.oy - el.offsetTop}px`;
}
function mtQuadro() { // a cada quadro: perto do topo ou do pé da janela a página rola sozinha, até onde tem cartão, e o cartão acompanha
  const m = _mv; if (!m?.on) return;
  const g = m.el.parentNode.getBoundingClientRect(), pe = innerHeight - 120, v = m.y < 120 && m.y < m.yi - 8 && g.top < 120 ? m.y - 120 : m.y > pe && m.y > m.yi + 8 && g.bottom > pe ? m.y - pe : 0;
  if (v) scrollBy({top: v / 9, behavior: 'instant'});
  mtAnda(); requestAnimationFrame(mtQuadro);
}
function mtSolta(vale) {
  const m = _mv; if (!m || m.solto) return;
  clearTimeout(m.t); if (!m.on) { _mv = null; return; }
  if (vale) mtAnda();
  const el = m.el, cs = mtMks(), i = cs.indexOf(el), t = el.style.translate, fim = () => { _mv = null; _arrastando = false; pjScheduleRender(); };
  m.on = false; m.solto = true; el.style.translate = ''; el.classList.remove('mv');
  const nada = e => { e.stopPropagation(); e.preventDefault(); }; // o clique que vem junto com o soltar não troca o gráfico
  addEventListener('click', nada, {capture: true, once: true}); setTimeout(() => removeEventListener('click', nada, true), 300);
  if (vale && i !== m.i) mtKpPoe(el.dataset.mk, cs[i - 1]?.dataset.mk);
  vale && !calmo() ? el.animate([{translate: t, scale: 1.04, zIndex: 9}, {translate: '0 0', scale: 1, zIndex: 9}], {duration: 220, easing: MT_EZ}).finished.then(fim, fim) : fim();
}
if (sec('metricas')) {
  const s = sec('metricas');
  s.addEventListener('pointerdown', e => {
    const el = !_mv && !e.button && e.target.closest(MT_MK), dedo = e.pointerType !== 'mouse'; if (!el) return;
    _mv = {el, dedo, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX + scrollX, y0: e.clientY + scrollY, t: dedo ? setTimeout(mtPega, 350) : 0};
  });
  s.addEventListener('touchmove', e => { if (_mv?.on) e.preventDefault(); }, {passive: false}); // com o cartão na mão, a página não rola junto com o dedo
  s.addEventListener('contextmenu', e => { if (_mv?.dedo) e.preventDefault(); });
}
addEventListener('pointermove', e => {
  const m = _mv; if (!m || m.solto || e.pointerId !== m.id) return;
  if (!m.dedo && !e.buttons) return mtSolta(true); // o botão do mouse foi solto fora da janela
  m.x = e.clientX; m.y = e.clientY;
  if (!m.on) {
    if (Math.hypot(m.x + scrollX - m.x0, m.y + scrollY - m.y0) < (m.dedo ? 10 : 6)) return;
    if (m.dedo) return mtSolta(); // o dedo andou antes de o cartão levantar: está rolando a tela
    mtPega();
  }
});
addEventListener('pointerup', e => { if (e.pointerId === _mv?.id) mtSolta(true); });
addEventListener('pointercancel', e => { if (e.pointerId === _mv?.id) mtSolta(); });
/* a Links (links.js) usa estas mesmas peças: ao entrar em uma das duas, ou sair, tudo entra de novo com movimento e sem janelinha aberta */
function mtEntrou(v) { if (MT.tela === v) return; MT.tela = v; MT.vistos.clear(); MT.ind = {}; MT.pop = ''; }
for (const v of ['metricas', 'links']) if (sec(v)) new MutationObserver(() => { if (!mtTela()) { mtEntrou(''); _mtIO?.disconnect(); } }).observe(sec(v), {attributes: true, attributeFilter: ['hidden']});

/* ---------- a tela ---------- */
function mtConexao(g, tok) {
  if (g) return GM.st !== false ? '<p class="vz spn">Buscando os perfis da conta Google.</p>'
    : mtCard('google-logo', 'Conta Google', GM.erro || 'Conecte a conta Google que administra os perfis.', `<button class="bt sec" data-a="mtatu">${ic('arrows-clockwise')}Tentar de novo</button><button class="bt pri" data-a="gconectar">${ic('plug')}Conectar conta Google</button>`);
  const bt = `<button class="bt pri" data-a="mtlogin"${MT.logando ? ' disabled' : ''}>${ic('plug')}${MT.logando ? 'Conectando' : tok ? 'Conectar de novo' : 'Conectar com a Meta'}</button>`;
  if (!tok) return mtCard('instagram-logo', 'Conta da Meta', MT.aviso || 'Conecte a conta da Meta que administra as páginas e os anúncios dos clientes. Cada pessoa conecta uma vez em cada navegador.', bt);
  return MT.st !== false ? '<p class="vz spn">Buscando as contas do Instagram.</p>'
    : mtCard('instagram-logo', 'Conta da Meta', MT.erro, `<button class="bt sec" data-a="mttent">${ic('arrows-clockwise')}Tentar de novo</button>${bt}`);
}

document.body.insertAdjacentHTML('beforeend', '<svg class="mt-defs" aria-hidden="true" focusable="false"><defs><linearGradient id="mtq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a3d"/><stop offset="1" stop-color="#f5330b"/></linearGradient></defs></svg>');
R.metricas = () => {
  mtEntrou('metricas');
  const g = MT.aba === 'google', tok = mtTokOk();
  if (g) { if (GM.st === undefined) gmCarregaPerfis(); }
  else if (tok && MT.st === undefined) mtCarregaContas();
  if (!g && !tok && !MT.sdk) { MT.sdk = true; ensureFbSdk().catch(() => {}); } // o popup do Facebook abre mais rápido com o SDK já carregado
  const pronto = g ? GM.st === true : tok && MT.st === true, ents = pronto ? mtEnts() : [], sel = ents.find(e => e.id === MT.cli) || null, P = mtP();
  MT.fk = `${MT.aba}|${P.k}|${MT.cli}|${MT.ger}|${P.ant ? P.ant.since : '-'}`;
  const corpo = !pronto ? mtConexao(g, tok) : g ? mtVGoogle(ents, sel, P) : MT.aba === 'ig' ? mtVIg(ents, sel, P) : mtVAds(ents, sel, P);
  const per = [7, 30, 90].map(d => { const on = !MT.ini && MT.per === d; return `<button class="${on ? 'on' : ''}" role="tab" aria-selected="${on}" data-a="mp" data-v="${d}">${d} dias</button>`; }).join('')
    + `<button class="${MT.ini ? 'on' : ''}" data-a="mtpop" data-v="cal" data-pop="cal" aria-haspopup="dialog" aria-expanded="${MT.pop === 'cal'}">${ic('calendar-blank')}${MT.ini ? esc(P.rot) : 'Escolher datas'}</button>`;
  const s = sec('metricas');
  s.innerHTML = `<div class="topo mt-topo"><div><h2>Métricas</h2><p>${esc(sel ? sel.nome : 'Todos os clientes')} · ${esc(P.rot)}</p></div>${pronto ? `<div class="mbar"><select class="slc" data-ch="mc" aria-label="Cliente"><option value="">Todos os clientes</option>${opts(ents.map(e => [e.id, e.nome]), sel?.id)}</select><div class="mt-seg" data-ind="per" role="tablist" aria-label="Período">${per}<i class="mt-ind" aria-hidden="true"></i></div><button class="bt sec" data-a="mtpop" data-v="kp" data-pop="kp" aria-haspopup="dialog" aria-expanded="${MT.pop === 'kp'}">${ic('sliders-horizontal')}Escolher métricas</button><button class="bt sec" data-a="mtatu">${ic('arrows-clockwise')}Atualizar</button><button class="bt sec" data-a="mtpop" data-v="pdf" data-pop="pdf" aria-haspopup="dialog" aria-expanded="${MT.pop === 'pdf'}">${ic('file-pdf')}Exportar PDF</button></div>` : ''}</div>
<div class="abas-w"><div class="abas mt-abas" data-ind="aba" role="tablist">${MT_ABAS.map(([k, n, i]) => `<button class="${MT.aba === k ? 'on' : ''}" role="tab" aria-selected="${MT.aba === k}" data-a="mab" data-v="${k}">${ic(i)}${n}</button>`).join('')}<i class="mt-ind" aria-hidden="true"></i></div></div>
<div class="mt-c">${corpo}</div>${pronto ? mtPop(P, corpo) : ''}`;
  mtPos(s); mtAnima(s); mtHist();
};
/* seta de voltar fecha a janelinha, como fecha a janela do app: aberta ganha um passo no histórico e, fechada por botão, o passo sai */
let _mtVolta = false;
function mtHist() { try { if (MT.pop && !history.state?.mtp) history.pushState({mtp: 1}, ''); else if (!MT.pop && history.state?.mtp) { _mtVolta = true; history.back(); } } catch (_) {} }
addEventListener('popstate', e => { if (_mtVolta) { _mtVolta = false; return; } if (MT.pop && !e.state?.mtp) { MT.pop = ''; pjScheduleRender(); } });

A.mp = v => { MT.per = +v; MT.ini = MT.fim = ''; MT.pop = ''; pjScheduleRender(); };
A.mab = v => { MT.aba = v; MT.pop = ''; pjScheduleRender(); };
CH.mc = v => { MT.cli = v; MT.pop = ''; pjScheduleRender(); };
A.mcli = v => { MT.cli = v; pjScheduleRender(); scrollTo(0, 0); };
A.mads = v => { MT.esc = v; pjScheduleRender(); };
CH.mtad = (v, el) => { if (v) mtrGuardarPorIg('mtrAdDoIg', el.dataset.ig, v); MT.esc = ''; pjScheduleRender(); };
A.mtlogin = () => { if (!MT.logando) mtLogin(); };
A.mttent = () => { for (const k of Object.keys(MT.d)) if (MT.d[k] === false) { delete MT.d[k]; delete MT.d[k + 'E']; } if (MT.st === false) MT.st = undefined; pjScheduleRender(); };
A.mtatu = () => { if (MT.aba === 'google') { for (const k of Object.keys(MT.d)) if (k.startsWith('gn|')) delete MT.d[k]; A.gatu(); } else { mtZera(); pjScheduleRender(); } };
A.mtgm = v => { MT.gm[MT.tela === 'links' ? 'links' : MT.aba] = v; pjScheduleRender(); };
/* janelinhas */
A.mtpop = v => {
  if (MT.pop === v) { MT.pop = ''; return pjScheduleRender(); }
  if (v === 'camp' && !(MT.popAd = mtAdDoSel())) return;
  MT.pop = v; MT.popN++;
  if (v === 'cal') { const d = new Date((MT.fim || mtHoje()) + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() - 1); MT.cal = {m: mtrFmtLocalDate(d).slice(0, 7), a: MT.ini, b: MT.fim}; }
  if (v === 'camp') MT.pend = [...mtCampSel(MT.popAd)];
  if (v === 'cmp') { const P = mtP(); MT.cmpP = {m: P.cm, ini: P.cm === 'datas' ? MT.cmpIni : '', mes: (P.cm === 'datas' ? MT.cmpIni : gmbMaisDias(P.since, -P.n)).slice(0, 7)}; }
  pjScheduleRender();
};
A.mtfecha = () => { MT.pop = ''; pjScheduleRender(); };
/* calendário */
A.mtmes = v => { MT.cal.m = mtMaisMes(MT.cal.m, +v); pjScheduleRender(); };
A.mtdia = v => { const c = MT.cal; if (!c.a || c.b) { c.a = v; c.b = ''; } else if (v < c.a) { c.b = c.a; c.a = v; } else if (v > c.a) c.b = v; pjScheduleRender(); };
A.mtcalok = () => { const c = MT.cal; if (!c?.a) return; MT.ini = c.a; MT.fim = c.b || c.a; MT.pop = ''; pjScheduleRender(); };
A.mtpre = v => {
  if (['7', '30', '90'].includes(v)) return A.mp(v);
  const h = mtHoje(), d = new Date(h + 'T12:00:00');
  let a = h, b = h;
  if (v === 'ontem') a = b = gmbMaisDias(h, -1);
  else if (v === '14') { a = gmbMaisDias(h, -14); b = gmbMaisDias(h, -1); }
  else if (v === 'mes') a = h.slice(0, 8) + '01';
  else if (v === 'mesp') { b = mtrFmtLocalDate(new Date(d.getFullYear(), d.getMonth(), 0)); a = b.slice(0, 8) + '01'; }
  MT.ini = a; MT.fim = b; MT.pop = ''; pjScheduleRender();
};
/* comparar com */
A.mtcmp = v => { const c = MT.cmpP; c.m = v; if (v === 'datas' && c.ini) c.mes = c.ini.slice(0, 7); pjScheduleRender(); };
A.mtcdia = v => { MT.cmpP.ini = v; pjScheduleRender(); };
A.mtcmes = v => { MT.cmpP.mes = mtMaisMes(MT.cmpP.mes, +v); pjScheduleRender(); };
A.mtcmpok = () => { const c = MT.cmpP; if (!c || (c.m === 'datas' && !c.ini)) return; MT.cmp = c.m; if (c.m === 'datas') MT.cmpIni = c.ini; MT.pop = ''; pjScheduleRender(); };
/* métricas escolhidas */
A.mtkp = v => {
  const a = MT.aba, on = mtKpOn(a), fica = on.filter(k => k !== v), quer = !on.includes(v);
  if (!fica.length) return toast('Deixe pelo menos uma métrica marcada.', 2600, 'warn');
  let l = MT.kp[a].filter(k => k !== v && k !== '-' + v);
  if (quer !== mtKpAuto(a, v)) l.push(quer ? v : '-' + v); // só guarda o que é diferente do que já viria sozinho
  if (!l.some(k => k[0] !== '-')) l = [...fica, ...l]; // sobraram só as que vieram sozinhas: viram escolha, a lista guardada nunca fica vazia
  MT.kp[a] = l; mtKpGrava(); pjScheduleRender();
};
CH.mtsp = (_, el) => { MT.sp = el.checked; try { localStorage.setItem('fg_mt_sp', MT.sp ? '1' : ''); } catch (_) {} pjScheduleRender(); };
A.mtpf = k => { MT.pf[k] = !(MT.pf[k] ?? !k.endsWith('.rk')); try { localStorage.setItem('fg_mt_pdf', JSON.stringify(MT.pf)); } catch (_) {} pjScheduleRender(); };
A.mtkpd = () => { delete MT.ord[MT.aba]; MT.kp[MT.aba] = MT_KP[MT.aba].filter(x => x[3]).map(x => x[0]); mtKpGrava(); pjScheduleRender(); };
/* filtro de campanha: na janelinha marca e aplica; na lista, cada toque já aplica */
A.mtcp = v => { const i = MT.pend.indexOf(v); if (i < 0) MT.pend.push(v); else MT.pend.splice(i, 1); pjScheduleRender(); };
A.mtcpt = v => { MT.pend = v ? mtCampLista(MT.d[`cp|${MT.popAd}|${mtP().k}`]).filter(c => c.effective_status === 'ACTIVE').map(c => c.id) : []; pjScheduleRender(); };
A.mtcpok = () => { MT.camps[MT.popAd] = [...MT.pend]; MT.pop = ''; pjScheduleRender(); };
A.mtcx = v => { const ad = mtAdDoSel(); if (!ad) return; MT.camps[ad] = v ? mtCampSel(ad).filter(x => x !== v) : []; pjScheduleRender(); };
A.mtc1 = v => { const ad = mtAdDoSel(); if (!ad) return; const l = mtCampSel(ad); MT.camps[ad] = l.includes(v) ? l.filter(x => x !== v) : [...l, v]; pjScheduleRender(); };

/* ---------- exportar em PDF ---------- */
/* quem faz o PDF é a impressão do navegador ("Salvar como PDF"). As mesmas visões da tela entram numa folha à parte (.mt-papel), que só
   existe no papel: sai o que está na tela (cliente, aba, datas, métricas marcadas, gráfico e campanhas escolhidas), sem nenhum pedido novo
   à Meta ou ao Google. O estilo mora dentro da folha, então a regra da página não mexe na impressão do resto do app */
const MT_PCSS = `@media screen{.mt-papel{display:none}}
@page{size:A4;margin:12mm 0 14mm;@top-left{content:""}@bottom-left{content:"Fogo & Lucro";font:500 9px 'Instrument Sans',sans-serif;color:#6e6e73;padding-left:12mm}@bottom-right{content:"Página " counter(page) " de " counter(pages);font:500 9px 'Instrument Sans',sans-serif;color:#6e6e73;padding-right:12mm}}
@page :first{margin-top:0}
@media print{
html,body{display:block!important;height:auto!important;min-height:0!important;margin:0!important;padding:0!important;overflow:visible!important;background:#fff!important;color-scheme:light!important}
body>:not(.mt-papel):not(.mt-defs){display:none!important}
.mt-papel{--ink:#1d1d1f;--g1:#6e6e73;--g2:#86868b;--ln:#e3e3e6;--ln2:#ededf0;--card:#fff;--text2:#6e6e73;--ok:#15803d;--ri:#dc2626;--s1:initial;--s2:initial;--inv:initial;--lb:initial;color:var(--ink);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.mt-papel :is(.mt-fil,.mt-chips,.mt-tip,.mt-cv,.mt-ck,.u,.gcx,.mt-cp.fora,.mt-rk~.vz,.mtc-h:has(~.mt-cps) small){display:none!important}
.mt-pt{padding:10mm 12mm 7mm;color:#fff;background:linear-gradient(165deg,#ff4a1c,#f5330b 40%,#c92505)}
.mt-p1{display:flex;align-items:center;gap:14px}
.mt-p1 :is(.av,.pa){flex:none;box-shadow:0 0 0 2px #fff}
.mt-p1 h1{font-size:26px;font-weight:700;letter-spacing:-.025em;line-height:1.12;margin:0}
.mt-p1 p{font-size:14.5px;font-weight:500;margin:3px 0 0}
.mt-p1>img:last-child{height:54px;width:auto;margin-left:auto;flex:none}
.mt-p2{display:flex;flex-wrap:wrap;gap:8px 34px;margin-top:18px;padding-top:12px;border-top:1px solid rgba(255,255,255,.4)}
.mt-p2 small{display:block;font-size:11.5px;font-weight:500}
.mt-p2 b{display:block;font-size:13.5px;font-weight:650;margin-top:1px}
.mt-papel .mt-c{display:block;margin:0;padding:4px 12mm 0}
.mt-papel :is(.mt-c,.mt-du)>*{break-inside:avoid}
.mt-papel :is(.mt-c,.mt-du)>*+*{margin-top:12px}
.mt-papel .mt-c>:is(.mt-du:not(.par),.mt-du:has(.gn),.mt-rk){break-inside:auto}
.mt-papel :is(.mtk,.mtc,.mt-rk){border:1px solid var(--ln);border-radius:14px;box-shadow:none}
.mt-papel .mtks{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.mt-papel .mtk{padding:12px}
.mt-papel .mtk-t{align-items:center;gap:8px;font-size:12px;line-height:1.2;min-height:29px}
.mt-papel .mtk-t>span:last-child{white-space:normal;padding:0}
.mt-papel .mt-ic{width:26px;height:26px;border-radius:8px;color:#fff;background:var(--mt-a)}
.mt-papel .mtk .mt-ic{background:var(--mt-a)}
.mt-papel .mt-ic i{font-size:14px}
.mt-papel .mtk b{font-size:21px;margin-top:9px}
.mt-papel .mtk-f{padding-top:6px;min-height:0;gap:4px 6px}
.mt-papel .mtk-d{font-size:11px;padding:1px 7px 1px 5px}
.mt-papel .mtk-n{font-size:11px}
.mt-papel .mtks>h3{font-size:15px;margin:0}
.mt-papel .mtc{padding:15px 17px 14px}
.mt-papel .mt-cs{grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:18px 0;margin:12px -17px 0}
.mt-papel .mt-cs section{padding:0 17px}
.mt-papel .mt-cn{gap:8px;min-height:56px;padding-bottom:8px}
.mt-papel .mt-cn b{font-size:12px}
.mt-papel .mt-cn small{font-size:11px}
.mt-papel .mt-cs .mtk{padding:4px 0;border-width:1px 0 0;border-radius:0;break-inside:avoid}
.mt-papel .mt-cs .mtk-t{min-height:0}
.mt-papel .mt-cs .mtk b{font-size:13.5px;margin:0}
.mt-papel .mt-cs .mtk-f{padding:0;min-height:18px}
.mt-papel .mtc-h h3{font-size:15px}
.mt-papel .mtc-h>small{font-size:12px}
.mt-papel .mt-du{display:block}
.mt-papel .mt-du.par:not(:has(.gn)){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.mt-papel .mt-du.par:not(:has(.gn))>*{margin:0}
.mt-papel .mt-du.par>:only-child{grid-column:1/-1}
.mt-papel .mt-fun{margin-top:8px}
.mt-papel .mt-fe{gap:5px}
.mt-papel .mt-fe span{font-size:12.5px}
.mt-papel .mt-fe b{font-size:15px}
.mt-papel .mt-fe .sx{height:20px;border-radius:7px}
.mt-papel .mt-tx{padding:4px 0;font-size:12px}
.mt-papel .mt-sem{gap:8px;margin-top:14px}
.mt-papel .mt-sem :is(small,span){font-size:11px}
.mt-papel .mt-ins{font-size:12.5px;margin-top:12px;padding-top:10px}
.mt-papel .mt-ro{flex-wrap:nowrap;gap:28px}
.mt-papel .mt-ro svg{width:140px;height:140px}
.mt-papel .mt-leg div{font-size:12.5px}
.mt-papel .mt-leg span{white-space:normal}
.mt-papel .mt-fm{gap:12px;margin-top:14px}
.mt-papel .mt-fm>div{grid-template-columns:158px minmax(0,1fr) 42px;font-size:12.5px}
.mt-papel .mtc p.sb{font-size:12px}
.mt-papel .mt-sps{gap:20px;margin-top:14px}
.mt-papel .mt-sl b{font-size:18px}
.mt-papel .mt-rr{grid-template-columns:26px 40px minmax(0,1.3fr) minmax(0,1fr) minmax(0,.8fr);gap:14px;padding:9px 16px;break-inside:avoid}
.mt-papel :is(.mt-rr,.mt-cp) .c4{display:block}
.mt-papel .mt-rr b{font-size:14px}
.mt-papel .mt-rr .num{font-size:14.5px}
.mt-papel .mt-sep{break-after:avoid;margin:18px 0 0}
.mt-papel .mt-cp{width:100%;grid-template-columns:26px minmax(0,1.9fr) minmax(0,.6fr) minmax(0,.9fr);padding:9px 0;border-radius:0;break-inside:avoid;opacity:1}
.mt-papel .mt-cp .mt-ic{display:grid}
.mt-papel .mt-cp b{font-size:12.5px;white-space:normal}
.mt-papel .mt-cp .num{font-size:13.5px}
.mt-papel .mt-posts{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.mt-papel .mt-po{border-radius:12px}
.mt-papel .mt-pl,.mt-papel .mt-po-n{top:7px;height:20px;padding:0 7px;gap:3px;font-size:10px}
.mt-papel .mt-pl{left:7px}
.mt-papel .mt-po-n{right:7px}
.mt-papel .fnota{font-size:11.5px}
}`;
const MT_REL = {ig: 'Relatório do Instagram', ads: 'Relatório de anúncios', google: 'Relatório do Google'};
const mtDExt = (a, b) => new Intl.DateTimeFormat('pt-BR', {day: 'numeric', month: 'long', year: 'numeric'}).formatRange(new Date(a + 'T12:00:00'), new Date(b + 'T12:00:00')).replace(/\s*[-\u2013]\s*/, ' a ');
let _mtTit = '';
const mtPapelSai = () => { document.querySelector('.mt-papel')?.remove(); if (_mtTit) { document.title = _mtTit; _mtTit = ''; } };
A.mtpdf = async () => {
  mtPapelSai(); MT.pop = ''; pjScheduleRender();
  const ents = mtEnts(), sel = ents.find(e => e.id === MT.cli) || null, P = mtP(), fk = MT.fk, h = mtHoje(), ids = MT.aba === 'ads' ? mtCampSel(mtAdDoSel()) : [];
  P.rot = mtRotD(P.since, P.until);
  const monta = alt => { MT.pdf = alt; try { return (MT.aba === 'google' ? mtVGoogle : MT.aba === 'ig' ? mtVIg : mtVAds)(ents, sel, P); } finally { MT.pdf = 0; MT.fk = fk; } };
  let corpo = monta(200);
  const fil = Math.ceil((corpo.split('mtk-t').length - 1) / 4), inteira = mtPartes(mtLeHtml(corpo)).every(p => p.vai || p.k === 'rk');
  if (inteira && ((MT.aba === 'ads' && fil === 3 && ids.length < 2) || (MT.aba === 'google' && fil === 1))) corpo = monta(300); // nesses dois casos sobra espaço na 1ª página: o gráfico cresce e ela fica cheia
  const nome = sel ? sel.nome : 'Todos os clientes', per = mtDExt(P.since, P.until), el = document.createElement('div');
  const faixa = [['Período', per], P.ant && ['Comparado com', mtDExt(P.ant.since, P.ant.until)], ['Feito em', mtDExt(h, h)], ids.length && [ids.length > 1 ? 'Só estas campanhas' : 'Só esta campanha', ids.map(i => MT.cpNome[i] || 'Campanha').join(', ')]];
  el.className = 'mt-papel';
  el.innerHTML = `<style>${MT_PCSS}</style><div class="mt-pt"><div class="mt-p1">${sel ? mtAv(sel, 54) : ''}<div><h1>${esc(nome)}</h1><p>${MT_REL[MT.aba]}</p></div><img src="logo-fogo-lucro.webp" alt="Fogo &amp; Lucro"></div><div class="mt-p2">${faixa.filter(Boolean).map(([a, b]) => `<div><small>${a}</small><b>${esc(b)}</b></div>`).join('')}</div></div><div class="mt-c">${corpo.replace(/ El(es entram|e entra) aqui quando chegar(em)?\./, '')}</div>`;
  const ps = mtPartes(el);
  if (!ps.length) return toast('Ainda não tem número pra exportar aqui.', 2600, 'warn');
  /* sai o que não foi marcado; a lista leva junto o recado dela, e a fila de quadros que ficou vazia também sai */
  ps.filter(p => !p.vai).forEach(p => (p.k === 'rk' ? el.querySelectorAll('.mt-sep,.mt-rk,.mt-rk~.vz') : [p.e]).forEach(x => x.remove()));
  const cs = el.querySelector('[data-an^="cs|"]'), gd = el.querySelector('[data-an^="gad|"]');
  if (cs && gd) cs.before(gd); // na folha o gráfico vem antes: cabe na 1ª página com o total, e as campanhas separadas ficam inteiras na 2ª
  el.querySelectorAll('.mt-du').forEach(x => x.children.length || x.remove());
  if (el.querySelector('.mt-sk,.carr,.spn')) return toast('Os números ainda estão chegando. Espere um instante e exporte de novo.', 3200, 'warn');
  el.querySelectorAll('a.mt-rr').forEach(a => a.removeAttribute('href'));
  document.body.append(el);
  const im = [...el.querySelectorAll('img')]; im.forEach(i => { i.loading = 'eager'; });
  await Promise.race([Promise.all(im.map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 2500))]);
  if (!el.isConnected) return; // tocou de novo enquanto as fotos chegavam: vale a última folha
  _mtTit = document.title; document.title = `${MT_REL[MT.aba]}, ${nome}, ${per}`; // vira o nome do arquivo
  toast(/iP(hone|ad)/.test(navigator.userAgent) ? 'Toque em compartilhar pra salvar o PDF.' : 'No destino da impressão, escolha Salvar como PDF.', 5000);
  await new Promise(r => setTimeout(r, 300)); // o aviso aparece antes de a janela da impressão cobrir a tela
  print();
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, mtPapelSai, {capture: true, once: true}); // não no afterprint: no iPhone o print() volta na hora
};
