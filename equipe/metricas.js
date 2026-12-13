/* Métricas: Instagram, anúncios e Google numa tela só. Refeita em 13/12: cartões e gráficos em degradê, movimento,
   calendário de datas, escolha das métricas que aparecem e filtro por campanha.
   Instagram: funções de metricas_dados.js (copiadas do app de hoje, só leitura na Meta). Anúncios: mtIns (leitura da conta de
   anúncios, com filtro de campanha e número por dia, só GET) e mtrFetchCampaigns/mtrFetchAdAccounts. Google: google.js e
   google_dados.js, sem redeclarar nada. Todo nome novo começa com mt/MT. A Postagens usa mtCliDe e mtUser, e o pessoas.js usa
   mtGuardaToken: os três ficam com o mesmo nome e o mesmo jeito de chamar.
   Nada é lido antes de abrir a tela. Grava só o instantâneo diário de seguidores (ig_follower_history), que o mtrFetchIg já faz,
   igual ao app de hoje. No navegador: as métricas escolhidas (fg_mt_kpis) e a conta de anúncios de cada Instagram (mtrAdDoIg).
   Nenhuma escrita na Meta, nenhuma análise por IA. */

document.head.insertAdjacentHTML('beforeend', `<style id="mt-css">
.mt-topo .mbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-left:auto}
.mt-seg{position:relative;display:flex;background:var(--s2,#e8e8ed);border-radius:999px;padding:3px;isolation:isolate;max-width:100%;overflow-x:auto;scrollbar-width:none}
.mt-seg button{position:relative;z-index:1;height:34px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;gap:6px;font-size:13.5px;font-weight:500;color:var(--g1);white-space:nowrap;transition:color .25s}
.mt-seg button:hover{color:var(--ink)}
.mt-seg button.on{color:#fff;font-weight:600}
.mt-ind{position:absolute;z-index:0;left:0;top:3px;bottom:3px;width:0;opacity:0;border-radius:999px;background:linear-gradient(135deg,#ff8a3d,#f5330b 55%,#d4145a);box-shadow:0 8px 18px -8px rgba(245,51,11,.85);pointer-events:none}
.mt-abas{position:relative}
.mt-abas button{display:inline-flex;align-items:center;gap:7px}
.mt-abas button i{font-size:16px}
.mt-abas button.on{box-shadow:none}
.mt-abas .mt-ind{top:auto;bottom:0;height:3px;border-radius:3px;box-shadow:none}
.mt-c{display:grid;gap:16px;margin-top:18px;min-width:0}
.mt-fil{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mt-fb{height:38px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:600;background:var(--card);border:1px solid var(--lb,#c9c9ce);transition:transform .2s,box-shadow .2s}
.mt-fb:hover{transform:translateY(-1px);box-shadow:0 10px 20px -14px rgba(0,0,0,.5)}
.mt-fb.on{color:#fff;border-color:transparent;background:linear-gradient(135deg,#ff8a3d,#f5330b 55%,#d4145a);box-shadow:0 10px 22px -12px rgba(245,51,11,.9)}
.mt-fc{display:inline-flex;align-items:center;gap:4px;height:32px;padding:0 5px 0 12px;border-radius:999px;background:var(--card);font-size:13px;font-weight:500;max-width:260px}
.mt-fc span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt-fc button{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;color:var(--g1);flex:none}
.mt-fc button:hover{background:var(--s2,#ececf0);color:var(--ink)}
.mtks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.mtk{position:relative;overflow:hidden;background:var(--card);border-radius:20px;padding:16px 18px;display:flex;flex-direction:column;min-width:0;min-height:150px;transition:transform .3s cubic-bezier(.3,.7,.2,1),box-shadow .3s}
.mtk.sp{padding-bottom:0}
.mtk::before{content:"";position:absolute;inset:0 0 auto;height:3px;background:linear-gradient(90deg,var(--c1),var(--c2))}
.mtk:hover{transform:translateY(-3px);box-shadow:0 18px 34px -22px var(--c2)}
.mtk.cl{cursor:pointer}
.mtk.on{box-shadow:0 0 0 2px var(--c2),0 18px 34px -22px var(--c2)}
.mtk-t{display:flex;align-items:center;gap:10px;font-size:13.5px;font-weight:500;color:var(--g1);min-width:0}
.mtk-t>span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt-ic{width:32px;height:32px;border-radius:11px;display:grid;place-items:center;flex:none;color:#fff;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:0 8px 16px -8px var(--c2)}
.mt-ic i{font-size:17px}
.mtk b{display:block;font-size:28px;font-weight:650;letter-spacing:-.025em;line-height:1.15;margin-top:12px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mtk-f{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:7px;min-height:22px}
.mtk-d{display:inline-flex;align-items:center;gap:3px;padding:2px 8px 2px 6px;border-radius:999px;font-size:12.5px;font-weight:700;background:var(--s2,#ececf0);color:var(--g1)}
.mtk-d i{font-size:12px}
.mtk-d.bom{background:rgba(21,128,61,.13);color:var(--ok)}
.mtk-d.ruim{background:rgba(220,38,38,.12);color:var(--ri)}
.mtk-n{font-size:12.5px;color:var(--g2)}
.mtk-vs{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:7px 10px;margin-top:auto;padding:14px 0 4px}
.mtk-vs small{font-size:11.5px;color:var(--g2);line-height:1}
.mtk-vs .mt-hb{height:7px}
.mt-hb.ant>span{background:var(--lb,#c9c9ce)}
.mtk-sp{display:block;width:calc(100% + 36px);height:48px;margin:auto -18px 0;padding-top:8px;box-sizing:content-box}
.mtc{position:relative;background:var(--card);border-radius:22px;padding:20px 22px 16px;min-width:0}
.mtc-h{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap}
.mtc-h h3{font-size:19px;font-weight:600;letter-spacing:-.015em}
.mtc-h>small{margin-left:auto;font-size:13.5px;color:var(--g1)}
.mtc-h a.u{margin-left:auto;font-size:13.5px}
.mt-chips{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto}
.mt-chips button{height:30px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:600;color:var(--g1);background:var(--s2,#ececf0);transition:color .2s,background .2s,box-shadow .2s,transform .2s}
.mt-chips button:hover{color:var(--ink);transform:translateY(-1px)}
.mt-chips button.on{color:#fff;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:0 8px 16px -10px var(--c2)}
.mtg{position:relative;margin-top:14px;touch-action:pan-y}
.mtg svg{display:block;width:100%;height:auto;overflow:visible}
.mtg text{font-size:11.5px;fill:var(--g2);font-variant-numeric:tabular-nums}
.mtg .gl{stroke:var(--ln2,#ededf0)}
.mtg .gd{stroke:var(--g2);stroke-dasharray:3 4;opacity:0;transition:opacity .15s}
.mtg .pt{opacity:0;transition:opacity .15s}
.mtg.vendo .gd,.mtg.vendo .pt{opacity:1}
.mtg .br{transition:opacity .2s,filter .2s}
.mtg.vendo .br:not(.hv){opacity:.45}
.mtg .br.hv,.mtg .br.ul{filter:drop-shadow(0 6px 10px var(--c2))}
.mt-tip{position:absolute;left:0;top:0;z-index:2;pointer-events:none;transform:translate(-50%,calc(-100% - 14px));background:var(--ink);color:var(--inv,#fff);border-radius:12px;padding:7px 11px;font-size:13px;font-weight:700;white-space:nowrap;opacity:0;transition:opacity .15s;box-shadow:0 10px 24px -8px rgba(0,0,0,.35)}
.mt-tip small{display:block;font-size:11.5px;font-weight:500;opacity:.72;margin-top:1px}
.mtg.vendo .mt-tip{opacity:1}
.mt-viva{transform-box:fill-box;transform-origin:center;animation:mtPulsa 2.2s ease-out infinite}
@keyframes mtPulsa{0%{transform:scale(1);opacity:.6}80%,100%{transform:scale(3.4);opacity:0}}
.mt-rev,.mtg .br{transform-box:fill-box}
.mt-sk{height:220px;margin-top:14px;border-radius:16px;background:var(--s1,#f2f2f5);animation:pulsa 1.4s ease-in-out infinite alternate}
.mt-du{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px}
.mt-ro{display:flex;align-items:center;gap:20px 26px;flex-wrap:wrap;margin-top:14px}
.mt-ro svg{width:172px;height:172px;flex:none;overflow:visible}
.mt-ro .fd{fill:none;stroke:var(--s2,#ececf0);stroke-width:18}
.mt-ro .seg{fill:none;stroke-width:18;transform:rotate(-90deg);transform-origin:90px 90px;transition:stroke-width .2s,opacity .25s}
.mt-ro .seg:hover{stroke-width:23}
.mt-ro .seg.fora{stroke:var(--lb,#c9c9ce);opacity:.6}
.mt-ro text.v{font-size:21px;font-weight:700;fill:var(--ink);font-variant-numeric:tabular-nums}
.mt-ro text.s{font-size:11.5px;fill:var(--g2)}
.mt-leg{flex:1;min-width:180px;display:grid;gap:10px}
.mt-leg div{display:grid;grid-template-columns:12px minmax(0,1fr) auto;align-items:center;gap:10px;font-size:13.5px;transition:opacity .25s}
.mt-leg div.fora{opacity:.55}
.mt-leg div.fora i{background:var(--lb,#c9c9ce)}
.mt-leg i{width:12px;height:12px;border-radius:4px;background:linear-gradient(135deg,var(--c1),var(--c2))}
.mt-leg span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt-leg b{font-weight:650;font-variant-numeric:tabular-nums}
.mt-leg small{color:var(--g2);font-weight:500;margin-left:6px}
.mt-hb{height:10px;border-radius:99px;background:var(--s2,#ececf0);overflow:hidden}
.mt-hb>span{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--c1),var(--c2));transform-origin:left center}
.mt-fm{display:grid;gap:16px;margin-top:18px}
.mt-fm>div{display:grid;grid-template-columns:128px minmax(0,1fr) 70px;align-items:center;gap:12px;font-size:14px}
.mt-fm>div>span{display:flex;align-items:center;gap:10px;font-weight:500}
.mt-fm .mt-ic{width:28px;height:28px;border-radius:9px}
.mt-fm .mt-ic i{font-size:15px}
.mt-fm b{text-align:right;font-weight:650;font-variant-numeric:tabular-nums}
.mt-rk{background:var(--card);border-radius:20px;overflow:hidden}
.mt-rr{display:grid;grid-template-columns:28px 44px minmax(0,1.2fr) minmax(0,1fr) minmax(0,.8fr) 18px;gap:16px;align-items:center;padding:14px 20px;border-top:1px solid var(--ln2);color:inherit;text-decoration:none;transition:background .2s}
.mt-rr:first-child{border-top:0}
.mt-rr:hover{background:var(--s1,#f7f7f9)}
.mt-rr:hover .mt-cv{transform:translateX(3px);color:var(--ink)}
.mt-rr>div{min-width:0}
.mt-pos{width:28px;height:28px;border-radius:9px;display:grid;place-items:center;font-size:13px;font-weight:700;color:var(--g1);background:var(--s2,#ececf0)}
.mt-pos.p1,.mt-pos.p2,.mt-pos.p3{color:#fff;background:linear-gradient(135deg,#ff8a3d,#f5330b);box-shadow:0 6px 12px -6px #f5330b}
.mt-rr b{display:block;font-size:15.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt-rr small{display:block;font-size:12.5px;color:var(--g1);margin-top:2px}
.mt-rr .num{display:block;font-size:16px;font-weight:650;font-variant-numeric:tabular-nums;margin-top:1px}
.mt-rr .mt-hb{margin-top:7px;height:7px}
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
.mt-cp b{display:block;font-size:14.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt-cp small{display:flex;align-items:center;gap:5px;font-size:12.5px;color:var(--g1);margin-top:2px}
.mt-cp .num{display:block;font-size:15px;font-weight:650;font-variant-numeric:tabular-nums}
.mt-ck{width:22px;height:22px;border-radius:7px;border:2px solid var(--lb,#c9c9ce);display:grid;place-items:center;color:#fff;transition:background .2s,border-color .2s}
.mt-ck i{font-size:13px}
.on>.mt-ck{border-color:transparent;background:linear-gradient(135deg,#ff8a3d,#f5330b)}
.mt-posts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:14px}
.mt-po{position:relative;display:block;aspect-ratio:4/5;border-radius:18px;overflow:hidden;background:var(--s2,#ececf0);color:#fff;text-decoration:none;transition:transform .35s cubic-bezier(.3,.7,.2,1),box-shadow .35s}
.mt-po:hover{transform:translateY(-4px);box-shadow:0 22px 40px -24px rgba(0,0,0,.7)}
.mt-po img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s cubic-bezier(.3,.7,.2,1)}
.mt-po:hover img{transform:scale(1.07)}
.mt-po::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.18),rgba(0,0,0,0) 30%,rgba(0,0,0,0) 45%,rgba(0,0,0,.8))}
.mt-pl{position:absolute;z-index:1;top:10px;left:10px;display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border-radius:999px;background:rgba(0,0,0,.5);font-size:12px;font-weight:600}
.mt-po-n{position:absolute;z-index:1;top:10px;right:10px;display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border-radius:999px;font-size:12.5px;font-weight:700;background:linear-gradient(135deg,#f58529,#dd2a7b);box-shadow:0 8px 16px -8px #dd2a7b}
.mt-po-i{position:absolute;z-index:1;left:12px;right:12px;bottom:12px}
.mt-po-i b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13.5px;font-weight:600;line-height:1.3}
.mt-po-i small{display:block;font-size:12px;opacity:.8;margin-top:4px}
.mt-veu{position:fixed;inset:0;z-index:80}
.mt-pop{position:fixed;z-index:81;top:120px;right:24px;width:min(380px,calc(100vw - 24px));max-height:calc(100vh - 40px);overflow:auto;background:var(--card);border:1px solid var(--ln);border-radius:22px;box-shadow:0 30px 70px -20px rgba(0,0,0,.35);padding:16px;transform-origin:top right}
.mt-pop.cal{width:min(720px,calc(100vw - 24px))}
.mt-pop.camp{width:min(460px,calc(100vw - 24px))}
.mt-pop.kp{width:min(600px,calc(100vw - 24px))}
.mt-pop.kp .mt-kl{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:8px}
.mt-defs{position:absolute;width:0;height:0;overflow:hidden}
.mtc .gn polyline{stroke:url(#mtn-l);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.mtc .gn .ar{fill:url(#mtn-a);fill-opacity:1}
.mtc .gn circle{fill:#ea580c}
.mtc .gn .gv{fill:#ea580c}
.mt-ph{display:flex;align-items:center;gap:10px;justify-content:space-between;margin-bottom:2px}
.mt-ph b{font-size:16px;font-weight:650}
.mt-ph .u{font-size:13.5px}
.mt-ps{font-size:13px;color:var(--g1);margin-bottom:10px}
.mt-kl,.mt-cl{display:grid;gap:2px}
.mt-kl button,.mt-cl button{display:grid;grid-template-columns:22px 32px minmax(0,1fr) auto;align-items:center;gap:10px;padding:8px;border-radius:12px;text-align:left;font-size:14px;font-weight:500;transition:background .15s}
.mt-kl button:hover,.mt-cl button:hover{background:var(--s1,#f2f2f5)}
.mt-kl .mt-ic,.mt-cl .mt-ic{transition:filter .25s,opacity .25s}
.mt-kl button:not(.on) .mt-ic{filter:grayscale(1);opacity:.4}
.mt-cl b{display:block;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt-cl small{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--g1);margin-top:2px}
.mt-cl .num{font-size:13.5px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--g1)}
.mt-pp{display:flex;align-items:center;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid var(--ln2)}
.mt-pp p{margin-right:auto;font-size:13.5px;color:var(--g1)}
.mt-pp .bt{height:38px;margin:0}
.mt-cal{display:grid;grid-template-columns:150px minmax(0,1fr);gap:16px}
.mt-pre{display:grid;gap:2px;align-content:start;padding-right:12px;border-right:1px solid var(--ln2)}
.mt-pre button{text-align:left;padding:8px 10px;border-radius:10px;font-size:13.5px;font-weight:500;white-space:nowrap;transition:background .15s,color .15s}
.mt-pre button:hover{background:var(--s1,#f2f2f5)}
.mt-pre button.on{color:#fff;background:linear-gradient(135deg,#ff8a3d,#f5330b)}
.mt-ms{display:grid;grid-template-columns:1fr 1fr;gap:22px}
.mt-mh{display:flex;align-items:center;gap:6px;height:32px;margin-bottom:6px}
.mt-mh b{flex:1;text-align:center;font-size:14.5px;font-weight:650}
.mt-mh button,.mt-mh i.vz2{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;flex:none}
.mt-mh button:hover:not(:disabled){background:var(--s1,#f2f2f5)}
.mt-mh button:disabled{opacity:.25;cursor:default}
.mt-mh .so{display:none}
.mt-ds{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));row-gap:3px}
.mt-ds>span{text-align:center;font-size:11.5px;font-weight:600;color:var(--g2);padding:4px 0 6px}
.mt-ds button{position:relative;display:grid;place-items:center;padding:0;height:36px;font-size:13.5px;font-variant-numeric:tabular-nums;border-radius:10px;transition:background .15s,color .15s}
.mt-ds button:hover:not(:disabled):not(.ini):not(.fim){background:var(--s1,#f2f2f5)}
.mt-ds button:disabled{color:var(--g2);opacity:.35;cursor:default}
.mt-ds button.meio{border-radius:0;background:rgba(245,51,11,.18)}
.mt-ds button.ini,.mt-ds button.fim{color:#fff;font-weight:700;background:linear-gradient(135deg,#ff8a3d,#f5330b);box-shadow:0 8px 16px -8px rgba(245,51,11,.9);z-index:1}
.mt-ds button.hoje:not(.ini):not(.fim)::after{content:"";position:absolute;left:50%;bottom:4px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:#f5330b}
@media(max-width:1100px){.mt-rr{grid-template-columns:28px 44px minmax(0,1.2fr) minmax(0,1fr) 18px}.mt-rr .c4{display:none}}
@media(max-width:900px){.mtks{grid-template-columns:repeat(2,minmax(0,1fr))}.mt-du{grid-template-columns:1fr}.mt-posts{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:640px){
.mt-topo .mbar{width:100%}.mt-seg{width:100%}.mt-seg button{flex:1 0 auto;justify-content:center}
.mtks{gap:10px}.mtk{padding:14px 14px;min-height:136px}.mtk-t{align-items:flex-start;gap:8px}.mtk-t>span:last-child{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.25;padding-top:1px}.mt-ic{width:28px;height:28px;border-radius:9px}.mt-ic i{font-size:15px}
.mt-pp p{flex-basis:100%}.mt-pp .bt{flex:1;justify-content:center}.mtk.sp{padding-bottom:0}.mtk b{font-size:22px}.mtk-sp{width:calc(100% + 28px);margin:auto -14px 0}
.mtc{padding:16px 14px 12px}.mt-fm>div{grid-template-columns:104px minmax(0,1fr) 56px}
.mt-rr{grid-template-columns:24px 40px minmax(0,1fr) auto;gap:12px;padding:12px 14px}.mt-rr .mt-cv{display:none}
.mt-cp{grid-template-columns:22px minmax(0,1fr) auto}.mt-cp .mt-ic,.mt-cp .c4{display:none}
.mt-veu{background:rgba(0,0,0,.35)}
.mt-pop,.mt-pop.cal,.mt-pop.camp{left:0!important;right:0;top:auto!important;bottom:0;width:100%;max-height:86vh;border-radius:24px 24px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));transform-origin:bottom center}
.mt-cal{grid-template-columns:1fr}.mt-pre{display:flex;overflow-x:auto;scrollbar-width:none;border:0;padding:0 0 4px;gap:6px}.mt-pre button{background:var(--s2,#ececf0)}
.mt-ms{grid-template-columns:1fr}.mt-pop.kp .mt-kl{grid-template-columns:1fr}.mt-ms>div:first-child{display:none}.mt-mh .so{display:grid}.mt-mh i.vz2{display:none}
}
</style>`);

/* estado de leitura em MT.d[chave]: undefined = não pediu, null = lendo, false = falhou (erro em d[chave+'E']) */
const MT = {aba: 'ig', per: 30, ini: '', fim: '', cli: '', st: undefined, erro: '', contas: [], d: {}, ger: 0, esc: '', logando: false, aviso: '', sdk: false,
  pop: '', popN: 0, popAd: '', cal: null, pend: [], camps: {}, cpNome: {}, gm: {ads: 'inv', google: 'views'}, kp: null, fk: '', vistos: new Set(), ind: {}};
const MT_ABAS = [['ig', 'Instagram', 'instagram-logo'], ['ads', 'Anúncios', 'megaphone'], ['google', 'Google', 'google-logo']];
/* degradês: [começo, fim]. Cores fortes, como ele pediu (nada de pastel) */
const MT_COR = {fogo: ['#ff8a3d', '#f5330b'], ig: ['#f58529', '#dd2a7b'], rosa: ['#ff5f6d', '#d6246e'], roxo: ['#9b6bff', '#5b21b6'],
  azul: ['#38bdf8', '#2563eb'], verde: ['#34d399', '#059669'], ambar: ['#fbbf24', '#ea580c'], neg: ['#fb7185', '#dc2626']};
/* o que cada aba sabe mostrar: [chave, nome, cor, ícone, aparece de início, 0 = quanto mais melhor / 1 = quanto menos melhor / 2 = neutro] */
const MT_KP = {
  ig: [['seg', 'Seguidores', 'ig', 'users-three', 1, 0], ['gan', 'Seguidores ganhos', 'ig', 'user-plus', 1, 0], ['reach', 'Alcance', 'fogo', 'target', 1, 0],
    ['accounts_engaged', 'Contas engajadas', 'roxo', 'users', 1, 0], ['total_interactions', 'Interações', 'rosa', 'heart', 1, 0], ['views', 'Visualizações', 'azul', 'eye', 1, 0],
    ['profile_views', 'Visitas ao perfil', 'verde', 'user', 1, 0], ['website_clicks', 'Cliques no link', 'ambar', 'link', 1, 0], ['likes', 'Curtidas', 'rosa', 'heart', 0, 0],
    ['comments', 'Comentários', 'azul', 'chat-circle', 0, 0], ['shares', 'Compartilhamentos', 'verde', 'paper-plane-tilt', 0, 0], ['saves', 'Salvamentos', 'ambar', 'bookmark-simple', 0, 0]],
  ads: [['inv', 'Investido', 'fogo', 'megaphone', 1, 2], ['alc', 'Pessoas alcançadas', 'rosa', 'target', 1, 0], ['cli', 'Cliques no link', 'azul', 'link', 1, 0],
    ['cpc', 'Custo por clique', 'azul', 'tag', 1, 1], ['con', 'Conversas no WhatsApp', 'verde', 'whatsapp-logo', 1, 0], ['cpv', 'Custo por conversa', 'verde', 'chat-circle-text', 1, 1],
    ['ctr', 'Taxa de clique', 'roxo', 'chart-bar', 1, 0], ['seg', 'Seguidores pelos anúncios', 'ig', 'user-plus', 1, 0], ['imp', 'Impressões', 'ambar', 'eye', 0, 0],
    ['cpm', 'Custo por mil impressões', 'ambar', 'tag', 0, 1], ['freq', 'Frequência', 'roxo', 'repeat', 0, 2], ['vis', 'Visitas ao perfil', 'ig', 'user', 0, 0]],
  google: [['views', 'Visualizações do perfil', 'azul', 'eye', 1, 0], ['callClicks', 'Ligações', 'verde', 'phone', 1, 0], ['directionRequests', 'Pedidos de rota', 'fogo', 'map-pin', 1, 0],
    ['websiteClicks', 'Cliques no site', 'roxo', 'globe', 1, 0], ['messages', 'Mensagens', 'verde', 'chat-circle', 0, 0], ['bookings', 'Reservas', 'ambar', 'calendar-check', 0, 0],
    ['menuClicks', 'Cliques no cardápio', 'rosa', 'fork-knife', 0, 0]]};
/* o que dá pra ver dia a dia no gráfico grande */
const MT_GR = {ads: [['inv', 'Investido'], ['con', 'Conversas'], ['cli', 'Cliques'], ['alc', 'Alcance'], ['imp', 'Impressões']],
  google: [['views', 'Visualizações'], ['callClicks', 'Ligações'], ['directionRequests', 'Rotas'], ['websiteClicks', 'Site']]};
const MT_FMT = {Feed: ['image', 'verde'], Carrossel: ['images', 'azul'], Reels: ['film-reel', 'rosa'], Story: ['device-mobile', 'ambar']};
/* tipos de ação da Meta: os mesmos que o app de hoje soma (conversas) ou procura em ordem (seguidores) */
const MT_CONV = ['onsite_conversion.messaging_conversation_started_7d', 'onsite_conversion.total_messaging_connection'];
const MT_SEGUE = ['onsite_conversion.follow', 'follow', 'omni_follow', 'onsite_conversion.flow_complete', 'page_like', 'like'];
const MT_ZA = {inv: 0, alc: 0, imp: 0, cli: 0, con: 0, seg: 0, vis: 0};
let _mtG = 0; // ids dos degradês de cada desenho

const mtFmt = n => { n = Math.round(n || 0); return Math.abs(n) >= 10000 ? (n / 1000).toLocaleString('pt-BR', {maximumFractionDigits: 1}) + ' mil' : n.toLocaleString('pt-BR'); };
const mtNota = v => Number(v).toFixed(1).replace('.', ',');
const mtBrl = v => v >= 10000 ? 'R$ ' + (v / 1000).toLocaleString('pt-BR', {maximumFractionDigits: 1}) + ' mil' : 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const mtRs = v => 'R$ ' + v.toFixed(2).replace('.', ',');
const mtUser = s => String(s || '').trim().toLowerCase().replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/^@/, '').split(/[/?#\s]/)[0];
const mtOk = x => !!x && typeof x === 'object';
const mtSm = (xs, f) => xs.filter(mtOk).reduce((s, x) => s + (Number(f(x)) || 0), 0);
const mtRz = (n, d) => d > 0 ? n / d : 0;
const mtAv = (e, s) => avC(e.c || {nome: e.nome.replace(/^@/, ''), logoUrl: e.conta?.pic || ''}, s);
const mtDS = iso => cap(WD[(new Date(iso + 'T12:00:00').getDay() + 6) % 7]);
const mtLab = (iso, sem) => sem ? mtDS(iso) : gmbDiaMes(iso);
const mtTl = (iso, g = 1) => g > 1 ? `${g} dias até ${gmbDiaMes(iso)}` : `${mtDS(iso)}, ${gmbDiaMes(iso)}`;
/* unidade na dica do gráfico */
const MT_UN = {con: ['conversa', 'conversas'], cli: ['clique', 'cliques'], alc: ['pessoa', 'pessoas'], imp: ['impressão', 'impressões'], views: ['visualização', 'visualizações'],
  callClicks: ['ligação', 'ligações'], directionRequests: ['pedido de rota', 'pedidos de rota'], websiteClicks: ['clique no site', 'cliques no site']};
const mtComUn = (k, f) => v => f(v) + (MT_UN[k] ? ' ' + MT_UN[k][Math.round(v) === 1 ? 0 : 1] : '');
/* tamanho do desenho em pixels de tela, pra letra do eixo sair no tamanho certo. fr = parte da largura que o cartão ocupa no computador */
const mtTam = (fr = 1) => { const m = innerWidth <= 640, c = Math.min(innerWidth, 1440) - (m ? 32 : 80), w = Math.max(280, Math.round((innerWidth > 900 ? c * fr : c) - (m ? 28 : 44)));
  return [w, Math.round(Math.min(290, Math.max(200, w * .3)))]; };
const mtHoje = () => mtrFmtLocalDate(new Date());
const mtDias = (a, b) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5) + 1;
const mtTokOk = () => { try { const e = +localStorage.getItem('metaTokenExpiry') || 0; return !!getSpToken() && (!e || e > Date.now()); } catch (_) { return false; } };
const mtErro = e => { const m = String(e?.message || e || '');
  return /failed to fetch|networkerror|load failed/i.test(m) ? 'Sem conexão com a Meta. Confira a internet e tente de novo.'
    : /token|session|oauth|expired|permission/i.test(m) ? 'A Meta recusou o acesso: ' + m + ' Se continuar, conecte de novo.' : 'A Meta respondeu: ' + m; };
/* formato de cada número dos anúncios */
const MT_FA = {inv: mtBrl, alc: mtFmt, imp: mtFmt, cli: mtFmt, con: mtFmt, seg: mtFmt, vis: mtFmt, cpc: v => v ? mtRs(v) : '-', cpv: v => v ? mtRs(v) : '-',
  cpm: v => v ? mtRs(v) : '-', ctr: v => mtNota(v) + '%', freq: v => v ? mtNota(v) : '-'};

/* métricas escolhidas, guardadas no aparelho */
function mtKpLe() {
  let s = {}; try { s = JSON.parse(localStorage.getItem('fg_mt_kpis') || '{}') || {}; } catch (_) {}
  return Object.fromEntries(Object.entries(MT_KP).map(([a, l]) => { const v = Array.isArray(s[a]) ? s[a].filter(k => l.some(x => x[0] === k)) : []; return [a, v.length ? v : l.filter(x => x[4]).map(x => x[0])]; }));
}
const mtKpGrava = () => { try { localStorage.setItem('fg_mt_kpis', JSON.stringify(MT.kp)); } catch (_) {} };
MT.kp = mtKpLe();

/* período: atalho de 7, 30 ou 90 dias (igual ao app de hoje) ou as datas do calendário, com o período anterior do mesmo tamanho */
const MT_MES = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
function mtRotD(a, b) {
  const [ya, ma, da] = a.split('-').map(Number), [yb, mb, db] = b.split('-').map(Number), ano = y => y !== new Date().getFullYear() ? ' de ' + y : '';
  if (a === b) return `${da} de ${MT_MES[ma - 1]}${ano(ya)}`;
  if (ya === yb && ma === mb) return `${da} a ${db} de ${MT_MES[mb - 1]}${ano(yb)}`;
  return `${da} de ${MT_MES[ma - 1]}${ya !== yb ? ' de ' + ya : ''} a ${db} de ${MT_MES[mb - 1]}${ano(yb)}`;
}
function mtP() {
  if (MT.ini) { const n = mtDias(MT.ini, MT.fim); return {since: MT.ini, until: MT.fim, n, ant: {since: gmbMaisDias(MT.ini, -n), until: gmbMaisDias(MT.ini, -1)}, k: MT.ini + '~' + MT.fim, rot: mtRotD(MT.ini, MT.fim)}; }
  return {...mtrGetDateRange(MT.per), n: MT.per, ant: mtrGetDateRange(MT.per, MT.per), k: String(MT.per), rot: `últimos ${MT.per} dias`};
}
const mtCmp = () => MT.ini ? `vs. ${mtDias(MT.ini, MT.fim)} dias antes` : MT.per === 7 ? 'vs. semana anterior' : `vs. ${MT.per} dias antes`;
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
  const q = new URLSearchParams({fields: 'spend,impressions,reach,inline_link_clicks,actions' + (dia ? '' : ',instagram_profile_visits'),
    time_range: JSON.stringify({since: r.since, until: r.until}), limit: '500', access_token: getSpToken()});
  if (dia) q.set('time_increment', '1');
  if (ids.length) q.set('filtering', JSON.stringify([{field: 'campaign.id', operator: 'IN', value: ids}]));
  const d = await (await fetch(`https://graph.facebook.com/v25.0/${adId}/insights?${q}`)).json();
  if (d.error) throw new Error(d.error.message);
  return dia ? d.data || [] : d.data?.[0] || {};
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
/* curva suave que não passa do número de verdade (monotone cubic) */
function mtCurva(p) {
  const n = p.length, f = q => q.toFixed(1);
  if (n < 3) return 'M' + p.map(q => f(q[0]) + ',' + f(q[1])).join(' L');
  const dx = [], s = [], m = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; s[i] = (p[i + 1][1] - p[i][1]) / dx[i]; }
  m[0] = s[0]; m[n - 1] = s[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = s[i - 1] * s[i] <= 0 ? 0 : 3 * (dx[i - 1] + dx[i]) / ((2 * dx[i] + dx[i - 1]) / s[i - 1] + (dx[i] + 2 * dx[i - 1]) / s[i]);
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += ` C${f(p[i][0] + h)},${f(p[i][1] + m[i] * h)} ${f(p[i + 1][0] - h)},${f(p[i + 1][1] - m[i + 1] * h)} ${f(p[i + 1][0])},${f(p[i + 1][1])}`; }
  return d;
}
const mtDegrade = (id, c1, c2, o) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${o[0]}" y1="${o[1]}" x2="${o[2]}" y2="${o[3]}"><stop offset="0" stop-color="${c1}"${o[4] ? ` stop-opacity="${o[4]}"` : ''}/><stop offset="1" stop-color="${c2}"${o[5] !== undefined ? ` stop-opacity="${o[5]}"` : ''}/></linearGradient>`;
/* mini gráfico no pé do cartão */
function mtSpark(v, c1, c2, key) {
  const W = 240, H = 48, mx = Math.max(...v), mn = Math.min(...v), y = q => mx === mn ? H / 2 : H - 3 - (q - mn) / (mx - mn) * (H - 8), x = i => i * W / (v.length - 1);
  const d = mtCurva(v.map((q, i) => [x(i), y(q)])), id = 'mts' + (++_mtG);
  return `<svg class="mtk-sp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" data-an="${key}" data-an-t="graf"><defs>${mtDegrade(id + 'a', c2, c2, [0, 0, 0, H, '.32', 0])}${mtDegrade(id + 'l', c1, c2, [0, 0, W, 0])}<clipPath id="${id}c"><rect class="mt-rev" width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${id}c)"><path d="${d} L${W},${H} L0,${H}Z" fill="url(#${id}a)"/><path d="${d}" fill="none" stroke="url(#${id}l)" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/></g></svg>`;
}
/* dados do gráfico pra dica que segue o dedo ou o mouse (mtDica) */
const mtGDados = (W, H, xs, ys, vs, ls) => `data-w="${W}" data-h="${H}" data-xs="${xs.map(x => x.toFixed(1)).join(',')}" data-ys="${ys.map(y => y.toFixed(1)).join(',')}" data-vs="${esc(vs.join('|'))}" data-ls="${esc(ls.join('|'))}"`;
const mtEixoX = (lab, x, n, H, pw) => { const cada = Math.max(1, Math.ceil((n - 1) / Math.max(1, Math.min(8, Math.floor(pw / 72))))); return lab.map((s, i) => (n - 1 - i) % cada ? '' : `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="${n > 1 && i === 0 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle'}">${esc(s)}</text>`).join(''); };
/* linha com área em degradê, número por dia */
function mtArea(v, dias, cor, titulo, fmt, eixo = mtFmt) {
  const lab = dias.map(d => mtLab(d, dias.length <= 7)), [W, H] = mtTam(1), [c1, c2] = MT_COR[cor], L = 58, Rr = 14, T = 18, B = 30, n = v.length, hi = Math.max(1, ...v), st = mtPasso(hi), mx = Math.ceil(hi / st) * st;
  const x = i => n > 1 ? L + i * (W - L - Rr) / (n - 1) : L + (W - L - Rr) / 2, y = q => T + (mx - q) / mx * (H - T - B), tk = [];
  for (let q = 0; q <= mx + 1e-9; q += st) tk.push(q);
  const pts = v.map((q, i) => [x(i), y(q)]), d = mtCurva(pts), id = 'mtg' + (++_mtG), u = pts[n - 1];
  return `<div class="mtg" style="--c1:${c1};--c2:${c2}" ${mtGDados(W, H, pts.map(p => p[0]), pts.map(p => p[1]), v.map(fmt), dias.map(d => mtTl(d)))}><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}"><defs>${mtDegrade(id + 'a', c2, c1, [0, T, 0, H - B, '.34', 0])}${mtDegrade(id + 'l', c1, c2, [L, 0, W - Rr, 0])}<clipPath id="${id}c"><rect class="mt-rev" width="${W}" height="${H}"/></clipPath></defs>${tk.map(q => `<line class="gl" x1="${L}" x2="${W - Rr}" y1="${y(q).toFixed(1)}" y2="${y(q).toFixed(1)}"/><text x="${L - 10}" y="${(y(q) + 4).toFixed(1)}" text-anchor="end">${esc(eixo(q))}</text>`).join('')}<g clip-path="url(#${id}c)"><path d="${d} L${u[0].toFixed(1)},${H - B} L${pts[0][0].toFixed(1)},${H - B}Z" fill="url(#${id}a)"/><path d="${d}" fill="none" stroke="url(#${id}l)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g><circle class="mt-viva" cx="${u[0].toFixed(1)}" cy="${u[1].toFixed(1)}" r="5" fill="${c2}"/><circle cx="${u[0].toFixed(1)}" cy="${u[1].toFixed(1)}" r="5" fill="${c2}" style="stroke:var(--card)" stroke-width="2.5"/>${mtEixoX(lab, x, n, H, W - L - Rr)}<line class="gd" x1="0" x2="0" y1="${T}" y2="${H - B}"/><circle class="pt" r="6" fill="${c2}" style="stroke:var(--card)" stroke-width="3"/></svg><div class="mt-tip"></div></div>`;
}
/* barras em degradê; aceita negativo (vermelho). A última barra brilha */
function mtBarras(v, dias, g, cor, titulo, fmt) {
  const lab = dias.map(d => mtLab(d, dias.length <= 7 && g === 1)), [W, H] = mtTam(.6), [c1, c2] = MT_COR[cor], [n1, n2] = MT_COR.neg, L = 58, Rr = 10, T = 18, B = 30, n = v.length, hi = Math.max(1, ...v), lo = Math.min(0, ...v);
  const st = mtPasso(hi - lo), mx = Math.ceil(hi / st) * st, mn = Math.floor(lo / st) * st, y = q => T + (mx - q) / (mx - mn) * (H - T - B), tk = [];
  for (let q = mn; q <= mx + 1e-9; q += st) tk.push(q);
  const bw = (W - L - Rr) / n, gap = Math.min(bw * .3, 10), id = 'mtg' + (++_mtG), cx = i => L + (i + .5) * bw;
  return `<div class="mtg" style="--c1:${c1};--c2:${c2}" ${mtGDados(W, H, v.map((q, i) => cx(i)), v.map(q => y(Math.max(q, 0))), v.map(fmt), dias.map(d => mtTl(d, g)))}><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}"><defs><linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><linearGradient id="${id}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${n2}"/><stop offset="1" stop-color="${n1}"/></linearGradient></defs>${tk.map(q => `<line class="gl" x1="${L}" x2="${W - Rr}" y1="${y(q).toFixed(1)}" y2="${y(q).toFixed(1)}"/><text x="${L - 10}" y="${(y(q) + 4).toFixed(1)}" text-anchor="end">${mtFmt(q)}</text>`).join('')}${v.map((q, i) => `<rect class="br${q < 0 ? ' neg' : ''}${i === n - 1 ? ' ul' : ''}" data-i="${i}" x="${(L + i * bw + gap / 2).toFixed(1)}" y="${Math.min(y(q), y(0)).toFixed(1)}" width="${(bw - gap).toFixed(1)}" height="${Math.max(1.5, Math.abs(y(0) - y(q))).toFixed(1)}" rx="${Math.min(6, (bw - gap) / 2).toFixed(1)}" fill="url(#${id}${q < 0 ? 'n' : 'p'})"/>`).join('')}${mtEixoX(lab, cx, n, H, W - L - Rr)}</svg><div class="mt-tip"></div></div>`;
}
/* rosca em degradê, com o total no meio e a legenda ao lado. itens: {n, v, cor, t, fora} */
function mtRosca(itens, centro, sub) {
  const xs = itens.filter(x => x.v > 0), tot = xs.reduce((s, x) => s + x.v, 0);
  if (!tot) return '';
  const id = 'mtg' + (++_mtG); let ac = 0;
  const segs = xs.map((x, i) => { const f = x.v / tot * 100, d = Math.max(f - (xs.length > 1 ? 1 : 0), .5), s = `<circle class="seg${x.fora ? ' fora' : ''}" cx="90" cy="90" r="72" pathLength="100" stroke="url(#${id}${i})" stroke-dasharray="${d.toFixed(2)} ${(100 - d).toFixed(2)}" stroke-dashoffset="${(-ac).toFixed(2)}" data-d="${d.toFixed(2)}"><title>${esc(x.n)}: ${Math.round(f)}%</title></circle>`; ac += f; return s; }).join('');
  return `<div class="mt-ro"><svg viewBox="0 0 180 180" role="img" aria-label="${esc(sub)}"><defs>${xs.map((x, i) => `<linearGradient id="${id}${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${MT_COR[x.cor][0]}"/><stop offset="1" stop-color="${MT_COR[x.cor][1]}"/></linearGradient>`).join('')}</defs><circle class="fd" cx="90" cy="90" r="72"/>${segs}<text class="v" x="90" y="94" text-anchor="middle" data-ck="ro|${MT.fk}|${esc(sub)}">${esc(centro)}</text><text class="s" x="90" y="114" text-anchor="middle">${esc(sub)}</text></svg><div class="mt-leg">${xs.map(x => `<div style="--c1:${MT_COR[x.cor][0]};--c2:${MT_COR[x.cor][1]}"${x.fora ? ' class="fora"' : ''}><i></i><span title="${esc(x.n)}">${esc(x.n)}</span><b>${Math.round(x.v / tot * 100)}%${x.t ? `<small>${esc(x.t)}</small>` : ''}</b></div>`).join('')}</div></div>`;
}
const mtHb = (w, key, cls = '') => `<div class="mt-hb${cls}" data-an="${key}" data-an-t="hb"><span style="width:${Math.max(0, Math.min(100, Math.round(w * 100)))}%"></span></div>`;
const mtSk = '<div class="mt-sk" role="img" aria-label="Carregando"></div>';

/* cartão de número: ícone em degradê, número contando, comparação e o mini gráfico no pé */
function mtKpi(aba, k, val, o = {}) {
  const [, rot, cor, ico, , md] = MT_KP[aba].find(x => x[0] === k), [c1, c2] = MT_COR[cor], a = o.a, b = o.b, fk = MT.fk;
  const p = b > 0 && !(md === 1 && !a) ? Math.round((a - b) / b * 100) : null, cl = c => !c || md === 2 ? '' : (md === 1 ? c < 0 : c > 0) ? 'bom' : 'ruim';
  const pl = (n, c, t) => `<span class="mtk-d${c ? ' ' + c : ''}">${n ? ic(n > 0 ? 'arrow-up' : 'arrow-down') : ''}${t}</span>`;
  const rod = o.nota ? `<small class="mtk-n">${esc(o.nota)}</small>`
    : o.pill ? pl(o.pill[0], o.pill[1], mtNota(Math.abs(o.pill[0])) + '%') + `<small class="mtk-n">no período</small>`
    : b === undefined ? '' : p === null ? (a || b ? `<small class="mtk-n">antes: ${(o.fb || mtFmt)(b)}</small>` : '')
    : pl(p, cl(p), p ? Math.abs(p).toLocaleString('pt-BR') + '%' : 'igual') + `<small class="mtk-n">${mtCmp()}</small>`;
  const sp = o.serie && o.serie.length > 1 ? mtSpark(o.serie, c1, c2, `sp|${aba}|${k}|${fk}`) : '', fb = o.fb || mtFmt, mx = Math.max(a || 0, b || 0);
  const vs = !sp && b !== undefined && mx > 0 ? `<div class="mtk-vs" title="Período: ${esc(fb(a))}. Anterior: ${esc(fb(b))}."><small>período</small>${mtHb(a / mx, `va|${aba}|${k}|${fk}`)}<small>anterior</small>${mtHb(b / mx, `vb|${aba}|${k}|${fk}`, ' ant')}</div>` : '';
  return `<div class="mtk${sp ? ' sp' : ''}${o.gm ? ' cl' : ''}${o.on ? ' on' : ''}" style="--c1:${c1};--c2:${c2}" data-an="k|${aba}|${k}|${fk}"${o.gm ? ` data-a="mtgm" data-v="${k}" role="button" tabindex="0" aria-pressed="${!!o.on}" title="Ver no gráfico, dia a dia"` : ''}><div class="mtk-t"><span class="mt-ic">${ic(ico)}</span><span>${rot}</span></div><b data-ck="mt|${aba}|${k}|${fk}">${val}</b><div class="mtk-f">${rod}</div>${sp || vs}</div>`;
}
const mtKpis = (aba, card) => `<div class="mtks">${MT_KP[aba].filter(x => MT.kp[aba].includes(x[0])).map(x => card(x[0])).join('')}</div>`;
/* lista "por cliente": posição, número com barra em degradê e o segundo número */
function mtRank(ls, cor) {
  const [c1, c2] = MT_COR[cor];
  return `<div class="mt-rk" style="--c1:${c1};--c2:${c2}">${ls.map((l, i) => `<a class="mt-rr" href="${l.href}"${l.v ? ` data-a="mcli" data-v="${esc(l.v)}"` : ''} data-an="rr|${MT.fk}|${esc(l.id)}"><span class="mt-pos${i < 3 && l.ok ? ' p' + (i + 1) : ''}">${i + 1}</span>${l.av}<div><b>${esc(l.nome)}</b><small>${l.sub}</small></div><div><small>${l.k1}</small><span class="num">${l.n1}</span>${mtHb(l.w, `hb|${MT.fk}|${l.id}|${l.ok}`)}</div><div class="c4"><small>${l.k2}</small><span class="num">${l.n2}</span></div><span class="mt-cv">${ic('caret-right')}</span></a>`).join('')}</div>`;
}
const mtCard = (cor, ico, t, p, bt) => `<div class="card gcx"><span class="ajc" style="--c:${cor}">${ic(ico)}</span><div><h3>${t}</h3><p>${esc(p)}</p></div>${bt}</div>`;
/* aviso do que ainda está chegando e do que falhou, com "Tentar de novo" */
function mtPend(ks, onde) {
  const xs = ks.map(k => MT.d[k]), pend = xs.filter(x => x === null || x === undefined).length, fal = ks.find(k => MT.d[k] === false);
  return (pend ? `<p class="fnota spn">Buscando os números ${onde} (${ks.length - pend} de ${ks.length}).</p>` : '')
    + (fal ? `<p class="fnota">${esc(MT.d[fal + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>` : '');
}

/* ---------- Instagram ---------- */
/* ganho de seguidores por dia: [[dia, ganho]]. Com histórico próprio (períodos longos) os pontos são a contagem do dia, então o ganho é a diferença */
function mtSerie(fc) {
  const vs = fc?.values || [], dia = x => String(x.end_time).slice(0, 10);
  return fc?.source === 'history' ? vs.slice(1).map((x, i) => [dia(x), x.value - vs[i].value]) : vs.map(x => [dia(x), x.value || 0]);
}
const mtJunta = ls => { const m = {}; ls.forEach(s => s.forEach(([d, v]) => { m[d] = (m[d] || 0) + v; })); return Object.entries(m).sort((a, b) => a[0] < b[0] ? -1 : 1); };
const mtAgrupa = (s, g = Math.ceil(s.length / 14)) => s.length <= 31 ? [s, 1] : [Array.from({length: Math.ceil(s.length / g)}, (_, i) => { const c = s.slice(i * g, i * g + g); return [c[c.length - 1][0], c.reduce((t, x) => t + x[1], 0)]; }), g];
const mtForma = p => p.media_product_type === 'REELS' ? 'Reels' : p.media_product_type === 'STORY' ? 'Story' : p.media_type === 'CAROUSEL_ALBUM' ? 'Carrossel' : 'Feed';

function mtIgK(e, P, ant) {
  const r = ant ? P.ant : P, ate = MT.ini ? [gmbMaisDias(r.until, 1), mtHoje()].sort()[0] : r.until, k = `ig|${e.conta.igId}|${r.since}|${ate}`;
  mtLe(k, () => mtrFetchIg(e.conta.igId, getSpToken(), r.since, ate));
  return k;
}
function mtVIg(ents, sel, P) {
  if (sel && !sel.conta) return `<p class="vz">${esc(sel.nome)} não tem Instagram ligado à conta da Meta conectada.</p>`;
  const L = sel ? [sel] : ents.filter(e => e.conta);
  if (!L.length) return '<p class="vz">A conta da Meta conectada não tem nenhum Instagram profissional ligado a uma página.</p>';
  const kp = L.map(e => mtIgK(e, P, false)), ka = L.map(e => mtIgK(e, P, true)), X = kp.map(k => MT.d[k]), Y = ka.map(k => MT.d[k]);
  const tot = (xs, k) => mtSm(xs, x => x[k]?.total), todos = X.every(mtOk) && Y.every(mtOk), algum = X.some(mtOk), pronto = X.every(x => x !== null && x !== undefined);
  const vi = k => algum ? mtFmt(tot(X, k)) : X.includes(false) ? '-' : gmCarr;
  const seg = tot(X, 'followers_count'), gan = tot(X, 'follower_count'), temGan = X.some(x => x?.follower_count?.values?.length);
  const parcial = X.some(x => x?.follower_count?._partial || x?.follower_count?.source === 'api_partial'), pg = seg - gan > 0 ? gan / (seg - gan) * 100 : null;
  const [serie, g] = mtAgrupa(mtJunta(X.filter(mtOk).map(x => mtSerie(x.follower_count)))), ganhos = serie.map(s => s[1]);
  let ac = seg - gan; const acum = ganhos.map(v => (ac += v));
  const card = k => k === 'seg' ? mtKpi('ig', k, vi('followers_count'), {pill: temGan && pg !== null && gan ? [pg, gan > 0 ? 'bom' : 'ruim'] : null, serie: pronto && temGan && acum.length > 1 ? acum : null})
    : k === 'gan' ? mtKpi('ig', k, algum ? (gan > 0 ? '+' : '') + mtFmt(gan) : vi('x'), {a: gan, b: todos && !parcial && Y.some(y => y.follower_count?.values?.length) ? tot(Y, 'follower_count') : undefined,
      nota: algum && !temGan ? 'sem número no Instagram' : parcial ? 'só parte do período' : '', serie: pronto && ganhos.length > 1 ? ganhos : null})
    : mtKpi('ig', k, vi(k), {a: tot(X, k), b: todos ? tot(Y, k) : undefined});
  const tg = g > 1 ? `Ganho de seguidores a cada ${g} dias` : 'Ganho de seguidores por dia';
  const graf = !pronto ? mtSk : serie.length > 1 ? mtBarras(ganhos, serie.map(s => s[0]), g, 'ig', tg, v => (v > 0 ? '+' : '') + mtFmt(v) + (Math.abs(v) === 1 ? ' seguidor' : ' seguidores'))
    : `<p class="vz">${algum ? 'O Instagram não devolveu o ganho por dia. Contas com menos de 100 seguidores não têm esse número.' : 'Os números não vieram.'}</p>`;
  const inter = [['likes', 'Curtidas', 'rosa'], ['comments', 'Comentários', 'azul'], ['shares', 'Compartilhamentos', 'verde'], ['saves', 'Salvamentos', 'ambar']].map(([k, n, cor]) => ({n, cor, v: tot(X, k), t: mtFmt(tot(X, k))}));
  const ti = inter.reduce((s, x) => s + x.v, 0);
  let corpo = mtKpis('ig', card) + `<div class="mt-du"><div class="mtc" data-an="gig|${MT.fk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>${tg}</h3><small>${esc(P.rot)}</small></div>${graf}</div>
<div class="mtc" data-an="rig|${MT.fk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>Como o público interagiu</h3></div>${!pronto ? mtSk : mtRosca(inter, mtFmt(ti), 'interações') || '<p class="vz">Nenhuma curtida, comentário, compartilhamento ou salvamento nesse período.</p>'}</div></div>`;
  if (sel) {
    const kpo = `po|${sel.conta.igId}|${P.since}|${P.until}`, po = mtLe(kpo, () => mtrFetchPostsAndStories(sel.conta.igId, getSpToken(), P.since, P.until));
    const itens = mtOk(po) ? [...po.posts, ...po.stories].filter(p => p.insights?.reach != null) : [];
    const med = Object.keys(MT_FMT).map(f => { const l = itens.filter(p => mtForma(p) === f); return [f, l.length ? l.reduce((s, p) => s + p.insights.reach, 0) / l.length : null]; }).filter(x => x[1] !== null), mx = Math.max(1, ...med.map(x => x[1]));
    const fm = po === undefined || po === null ? mtSk : po === false ? `<p class="vz">${esc(MT.d[kpo + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>`
      : med.length ? `<p class="sb">Quanto cada post alcança, em média</p><div class="mt-fm">${med.map(([f, v]) => { const [i, c] = MT_FMT[f], [c1, c2] = MT_COR[c];
        return `<div style="--c1:${c1};--c2:${c2}"><span><span class="mt-ic">${ic(i)}</span>${f}</span>${mtHb(v / mx, `hb|fm|${MT.fk}|${f}`)}<b>${mtFmt(v)}</b></div>`; }).join('')}</div>` : '<p class="vz">Nenhum post com número nesse período.</p>';
    const top = mtOk(po) ? po.posts.filter(p => p.insights?.reach != null && (p.thumbnail_url || p.media_url)).sort((a, b) => b.insights.reach - a.insights.reach).slice(0, 4) : [];
    corpo += `<div class="mt-du"><div class="mtc" data-an="pst|${MT.fk}|${mtOk(po)}"><div class="mtc-h"><h3>Posts que mais alcançaram</h3><small>${esc(P.rot)}</small></div>${top.length ? `<div class="mt-posts">${top.map(p => `<a class="mt-po" href="${esc(p.permalink)}" target="_blank" rel="noopener" data-an="po|${MT.fk}|${esc(p.id)}"><img src="${esc(p.thumbnail_url || p.media_url)}" alt="" referrerpolicy="no-referrer" loading="lazy"><span class="mt-pl">${ic(MT_FMT[mtForma(p)][0])}${mtForma(p)}</span><span class="mt-po-n">${ic('eye')}${mtFmt(p.insights.reach)}</span><span class="mt-po-i"><b>${esc((p.caption || '').split('\n')[0].slice(0, 90) || 'Sem legenda')}</b><small>${gmbDiaMes(String(p.timestamp).slice(0, 10))}</small></span></a>`).join('')}</div>` : po === null || po === undefined ? mtSk : `<p class="vz">Nenhum post no ar nesse período.</p>`}</div>
<div class="mtc" data-an="fm|${MT.fk}|${mtOk(po)}" data-an-t="graf"><div class="mtc-h"><h3>Alcance médio por formato</h3></div>${fm}</div></div>`;
  } else {
    const al = i => mtOk(X[i]) ? X[i].reach?.total || 0 : -1, ord = L.map((e, i) => i).sort((a, b) => al(b) - al(a) || L[a].nome.localeCompare(L[b].nome)), mx = Math.max(1, ...L.map((e, i) => al(i)));
    corpo += `<div class="mt-sep"><b>Por cliente</b><span>${esc(P.rot)}</span></div>` + mtRank(ord.map(i => { const e = L[i], x = X[i], ok = mtOk(x), gn = x?.follower_count;
      return {id: e.id, v: e.id, href: '#metricas', av: mtAv(e, 44), nome: e.nome, ok, sub: ok ? mtFmt(x.followers_count?.total) + ' seguidores' : x === false ? 'Não veio' : 'Buscando',
        k1: 'Alcance', n1: ok ? mtFmt(al(i)) : '-', w: ok ? al(i) / mx : 0, k2: 'Seguidores ganhos', n2: ok && gn?.values?.length ? (gn.total > 0 ? '+' : '') + mtFmt(gn.total) : '-'}; }), 'fogo');
  }
  return corpo + mtPend([...kp, ...ka], 'na Meta') + (parcial ? '<p class="fnota">O Instagram só entrega o ganho de seguidores dos últimos 30 dias. Nos períodos maiores, o número vem do histórico que o app guarda a cada dia e fica completo com o uso.</p>' : '');
}

/* ---------- Anúncios ---------- */
const mtAc = (r, ts) => ts.reduce((s, t) => s + (parseFloat((r.actions || []).find(a => a.action_type === t)?.value) || 0), 0);
const mtAdN = r => ({inv: +r.spend || 0, alc: +r.reach || 0, imp: +r.impressions || 0, cli: +r.inline_link_clicks || 0, con: mtAc(r, MT_CONV), seg: MT_SEGUE.map(t => mtAc(r, [t])).find(v => v) || 0, vis: +r.instagram_profile_visits || 0});
const mtDer = o => ({...o, cpc: mtRz(o.inv, o.cli), cpv: mtRz(o.inv, o.con), ctr: mtRz(o.cli, o.imp) * 100, cpm: mtRz(o.inv, o.imp) * 1000, freq: mtRz(o.imp, o.alc)});
const mtSoma = xs => { const o = {...MT_ZA}; xs.filter(mtOk).forEach(r => { const n = mtAdN(r); for (const k in o) o[k] += n[k]; }); return mtDer(o); };
function mtPorDia(D, dias) {
  const m = {};
  D.filter(Array.isArray).forEach(rs => rs.forEach(r => { const n = mtAdN(r), o = m[r.date_start] || (m[r.date_start] = {...MT_ZA}); for (const k in o) o[k] += n[k]; }));
  return dias.map(d => mtDer(m[d] || MT_ZA));
}
const mtObj = o => /MESSAGE|ENGAGEMENT/.test(o) ? ['chat-circle-text', '#059669'] : /TRAFFIC|SALES|CONVERSION|LINK/.test(o) ? ['storefront', '#2563eb'] : /AWARENESS|REACH|VIDEO|FOLLOW|PROFILE/.test(o) ? ['instagram-logo', '#dd2a7b'] : ['megaphone', '#52525b'];
const mtCampLista = cp => Array.isArray(cp) ? cp.filter(c => c.insights || c.effective_status === 'ACTIVE').sort((a, b) => (+b.insights?.spend || 0) - (+a.insights?.spend || 0)) : [];
const mtCampSel = adId => MT.camps[adId] || [];
/* conta de anúncios do cliente escolhido (pra os botões do filtro) */
const mtAdDoSel = () => { const e = MT.aba === 'ads' && mtEnts().find(x => x.id === MT.cli); return e?.conta ? mtrPorIg('mtrAdDoIg')[e.conta.igId] || '' : ''; };
/* modo 0 = total do período, 1 = total do período anterior, 2 = por dia */
function mtAdK(adId, P, modo, ids) {
  const r = modo === 1 ? P.ant : P, k = `ai|${adId}|${r.since}|${r.until}|${ids.join(',')}|${modo === 2 ? 'd' : 't'}`;
  mtLe(k, () => mtIns(adId, r, ids, modo === 2));
  return k;
}
/* escolher a conta de anúncios de um Instagram: guarda no navegador, igual ao app de hoje (mtrAdDoIg) */
function mtEscolhe(e) {
  const k = 'adc', cs = mtLe(k, () => mtrFetchAdAccounts(getSpToken()));
  if (cs === null || cs === undefined) return '<p class="vz spn">Buscando as contas de anúncios.</p>';
  if (cs === false) return `<p class="vz">${esc(MT.d[k + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>`;
  return cs.length ? `<select class="slc" data-ch="mtad" data-ig="${esc(e.conta.igId)}" aria-label="Conta de anúncios"><option value="">Escolher a conta de anúncios</option>${opts(cs.map(a => [a.id, a.name]), mtrPorIg('mtrAdDoIg')[e.conta.igId])}</select>`
    : '<p class="vz">A conta da Meta conectada não tem conta de anúncios ativa.</p>';
}
function mtFiltro(cp, ids) {
  if (Array.isArray(cp)) cp.forEach(c => { MT.cpNome[c.id] = c.name; });
  const nome = id => MT.cpNome[id] || 'Campanha';
  return `<div class="mt-fil"><button class="mt-fb${ids.length ? ' on' : ''}" data-a="mtpop" data-v="camp" data-pop="camp" aria-haspopup="dialog" aria-expanded="${MT.pop === 'camp'}">${ic('megaphone')}${ids.length ? (ids.length === 1 ? 'Filtrando 1 campanha' : `Filtrando ${ids.length} campanhas`) : 'Todas as campanhas'}${ic('caret-down')}</button>${ids.map(id => `<span class="mt-fc"><span>${esc(nome(id))}</span><button data-a="mtcx" data-v="${esc(id)}" aria-label="Tirar ${esc(nome(id))} do filtro">${ic('x')}</button></span>`).join('')}${ids.length > 1 ? '<button class="u" data-a="mtcx" data-v="">Limpar</button>' : ''}</div>`;
}
function mtVAds(ents, sel, P) {
  if (sel && !sel.conta) return `<p class="vz">${esc(sel.nome)} não tem Instagram ligado à conta da Meta conectada.</p>`;
  const mapa = mtrPorIg('mtrAdDoIg'), L = sel ? [sel] : ents.filter(e => e.conta), com = L.filter(e => mapa[e.conta.igId]), sem = L.filter(e => !mapa[e.conta.igId]);
  if (sel && !com.length) return `<div class="card gcx"><span class="ajc" style="--c:#2563eb">${ic('megaphone')}</span><div><h3>Sem conta de anúncios</h3><p>${esc(sel.nome)} ainda não tem conta de anúncios ligada.</p></div>${MT.esc === sel.conta.igId ? mtEscolhe(sel) : `<button class="bt pri" data-a="mads" data-v="${esc(sel.conta.igId)}">${ic('plug')}Conectar conta</button>`}</div>`;
  if (!com.length) return '<p class="vz">Nenhum cliente tem conta de anúncios ligada ainda. Escolha um cliente pra ligar a conta dele.</p>';
  let ids = [], cp, kc;
  if (sel) { const adId = mapa[sel.conta.igId]; kc = `cp|${adId}|${P.k}`; cp = mtLe(kc, () => mtrFetchCampaigns(adId, getSpToken(), P.since, P.until)); ids = mtCampSel(adId); MT.fk += '|' + ids.join(','); }
  const ad = e => mapa[e.conta.igId], kt = com.map(e => mtAdK(ad(e), P, 0, ids)), ka = com.map(e => mtAdK(ad(e), P, 1, ids)), kd = com.map(e => mtAdK(ad(e), P, 2, ids));
  const X = kt.map(k => MT.d[k]), Y = ka.map(k => MT.d[k]), D = kd.map(k => MT.d[k]);
  const algum = X.some(mtOk), todos = X.every(mtOk) && Y.every(mtOk), pronto = D.every(x => x !== null && x !== undefined), T = mtSoma(X), A0 = mtSoma(Y);
  const dias = mtDiasDe(P.since, P.until), pd = mtPorDia(D, dias), gk = MT.gm.ads, gn = MT_GR.ads.find(x => x[0] === gk), cor = MT_KP.ads.find(x => x[0] === gk)[2];
  const card = k => mtKpi('ads', k, algum ? MT_FA[k](T[k]) : X.includes(false) ? '-' : gmCarr, {a: T[k], b: todos ? A0[k] : undefined, fb: MT_FA[k],
    serie: pronto && dias.length > 1 && pd.some(o => o[k]) ? pd.map(o => o[k]) : null, gm: MT_GR.ads.some(x => x[0] === k), on: gk === k});
  const chips = `<div class="mt-chips" role="group" aria-label="O que o gráfico mostra">${MT_GR.ads.map(([k, n]) => { const [c1, c2] = MT_COR[MT_KP.ads.find(x => x[0] === k)[2]]; return `<button class="${k === gk ? 'on' : ''}" style="--c1:${c1};--c2:${c2}" data-a="mtgm" data-v="${k}" aria-pressed="${k === gk}">${n}</button>`; }).join('')}</div>`;
  const graf = !pronto ? mtSk : pd.some(o => o[gk]) ? mtArea(pd.map(o => o[gk]), dias, cor, `${gn[1]} por dia`, mtComUn(gk, MT_FA[gk]), gk === 'inv' ? v => 'R$ ' + mtFmt(v) : mtFmt)
    : '<p class="vz">Nada desse número nos dias escolhidos.</p>';
  let corpo = (sel ? mtFiltro(cp, ids) : '') + mtKpis('ads', card) + `<div class="mtc" data-an="gad|${MT.fk}|${gk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>${gn[1]} por dia</h3>${chips}</div>${graf}</div>`;
  if (sel) {
    const ls = mtCampLista(cp), sp = c => +c.insights?.spend || 0, gasto = ls.filter(c => sp(c) > 0), cores = ['fogo', 'azul', 'verde', 'rosa', 'ambar'], resto = gasto.slice(5).reduce((s, c) => s + sp(c), 0);
    const itens = [...gasto.slice(0, 5).map((c, i) => ({n: c.name, v: sp(c), cor: cores[i], t: mtBrl(sp(c)), fora: ids.length && !ids.includes(c.id)})), ...(resto ? [{n: 'Outras campanhas', v: resto, cor: 'roxo', t: mtBrl(resto), fora: ids.length && gasto.slice(5).every(c => !ids.includes(c.id))}] : [])];
    const lista = cp === undefined || cp === null ? mtSk : cp === false ? `<p class="vz">${esc(MT.d[kc + 'E'])} <button class="u" data-a="mttent">Tentar de novo</button></p>`
      : ls.length ? `<div class="mt-cps">${ls.slice(0, 10).map(c => { const n = c.insights ? mtAdN(c.insights) : {...MT_ZA}, [i, oc] = mtObj(c.objective || ''), at = c.effective_status === 'ACTIVE', q = n.con ? ['Conversas', n.con] : n.seg ? ['Seguidores', n.seg] : ['Cliques no link', n.cli], on = ids.includes(c.id);
        return `<button class="mt-cp${on ? ' on' : ''}${ids.length && !on ? ' fora' : ''}" data-a="mtc1" data-v="${esc(c.id)}" aria-pressed="${on}" title="${on ? 'Tirar do filtro' : 'Ver só os números desta campanha'}" data-an="cp|${P.k}|${MT.cli}|${esc(c.id)}"><span class="mt-ck">${on ? ic('check') : ''}</span><span class="mt-ic" style="--c1:${oc};--c2:${oc}">${ic(i)}</span><span><b>${esc(c.name)}</b><small><i class="dot" style="--e:${at ? '#15803d' : '#86868b'}"></i>${at ? 'Ativa' : 'Pausada'}</small></span><span><small>Investido</small><span class="num">${mtBrl(n.inv)}</span></span><span class="c4"><small>${q[0]}</small><span class="num">${mtFmt(q[1])}</span>${q[1] ? `<small>${mtRs(n.inv / q[1])} cada</small>` : ''}</span></button>`; }).join('')}</div>` : '<p class="vz">Nenhuma campanha com gasto nesse período.</p>';
    corpo += `<div class="mt-du"><div class="mtc" data-an="cps|${P.k}|${MT.cli}|${mtOk(cp)}"><div class="mtc-h"><h3>Campanhas</h3><small>toque pra filtrar</small></div>${MT.esc === sel.conta.igId ? `<div class="card gcx"><div><h3>Conta de anúncios</h3><p>Escolha qual conta de anúncios é de ${esc(sel.nome)}.</p></div>${mtEscolhe(sel)}</div>` : ''}${lista}<p class="fnota"><button class="u" data-a="mads" data-v="${esc(sel.conta.igId)}">Trocar a conta de anúncios</button></p></div>
<div class="mtc" data-an="ro|${P.k}|${MT.cli}|${mtOk(cp)}" data-an-t="graf"><div class="mtc-h"><h3>Onde foi o investimento</h3></div>${cp === undefined || cp === null ? mtSk : mtRosca(itens, mtBrl(gasto.reduce((s, c) => s + sp(c), 0)), 'investidos') || '<p class="vz">Nenhuma campanha com gasto nesse período.</p>'}</div></div>`;
  } else {
    const inv = i => mtOk(X[i]) ? mtAdN(X[i]).inv : -1, ord = com.map((e, i) => i).sort((a, b) => inv(b) - inv(a) || com[a].nome.localeCompare(com[b].nome)), mx = Math.max(1, ...com.map((e, i) => inv(i)));
    corpo += `<div class="mt-sep"><b>Por cliente</b><span>${esc(P.rot)}</span></div>` + mtRank(ord.map(i => { const e = com[i], x = X[i], n = mtOk(x) ? mtDer(mtAdN(x)) : null;
      return {id: e.id, v: e.id, href: '#metricas', av: mtAv(e, 44), nome: e.nome, ok: !!n, sub: n ? mtFmt(n.alc) + ' pessoas alcançadas' : x === false ? 'Não veio' : 'Buscando',
        k1: 'Investido', n1: n ? mtBrl(n.inv) : '-', w: n ? n.inv / mx : 0, k2: 'Custo por conversa', n2: n && n.con ? mtRs(n.cpv) : '-'}; }), 'fogo')
      + (sem.length ? `<p class="vz">Sem conta de anúncios ligada: ${esc(sem.map(e => e.nome).join(', '))}. Escolha o cliente pra ligar a conta.</p>` : '');
  }
  return corpo + mtPend([...kt, ...ka, ...kd], 'na Meta');
}

/* ---------- Google ---------- */
/* os números vêm de gmNumDados; nos atalhos de 7, 30 e 90 dias é o mesmo pedido da tela do Google (dividem a leitura guardada) */
function mtVGoogle(ents, sel, P) {
  if (sel && !sel.loc) return `<p class="vz">${esc(sel.nome)} não tem perfil no Google ligado.</p>`;
  const L = sel ? [sel] : ents.filter(e => e.loc), ontem = gmbMaisDias(mtHoje(), -1);
  const ate = MT.ini ? (P.until < ontem ? P.until : ontem) : ontem, desde = MT.ini ? P.ant.since : gmbMaisDias(ontem, -(2 * P.n + 5));
  const ks = L.map(e => { const k = `gn|${gmId(e.loc)}|${desde}|${ate}`; mtLe(k, () => gmNumDados(e.loc, desde, ate).catch(er => { throw new Error(gmbErroNumeros(er, e.loc)); }), false); return k; });
  /* nos atalhos a janela termina no último dia com número (o Google fecha cada dia com uns 3 dias de atraso); no calendário, as datas escolhidas */
  const jan = x => { if (MT.ini) return {ini: P.since, fim: P.until, aIni: P.ant.since, aFim: P.ant.until}; const fim = gmbUltimoDia(x, ontem), ini = gmbMaisDias(fim, 1 - P.n); return {ini, fim, aIni: gmbMaisDias(ini, -P.n), aFim: gmbMaisDias(ini, -1)}; };
  const V = ks.map(k => { const x = MT.d[k]; if (!mtOk(x)) return null; const j = jan(x); return {x, j, a: gmbSomar(x, j.ini, j.fim), b: gmbSomar(x, j.aIni, j.aFim)}; });
  const tem = V.filter(Boolean), todos = tem.length === L.length, pronto = ks.every(k => MT.d[k] !== null && MT.d[k] !== undefined), t = (k, w) => tem.reduce((s, y) => s + y[w][k], 0);
  const j0 = tem[0]?.j, dias = j0 ? mtDiasDe(j0.ini, j0.fim) : [], pd = dias.map(d => { const o = {}; tem.forEach(y => { const s = gmbSomar(y.x, d, d); for (const k in s) o[k] = (o[k] || 0) + s[k]; }); return o; });
  const gk = MT.gm.google, gn = MT_GR.google.find(x => x[0] === gk), cor = MT_KP.google.find(x => x[0] === gk)[2];
  const card = k => mtKpi('google', k, tem.length ? mtFmt(t(k, 'a')) : ks.some(q => MT.d[q] === false) ? '-' : gmCarr, {a: t(k, 'a'), b: todos ? t(k, 'b') : undefined,
    serie: pronto && pd.length > 1 && pd.some(o => o[k]) ? pd.map(o => o[k] || 0) : null, gm: MT_GR.google.some(x => x[0] === k), on: gk === k});
  const chips = `<div class="mt-chips" role="group" aria-label="O que o gráfico mostra">${MT_GR.google.map(([k, n]) => { const [c1, c2] = MT_COR[MT_KP.google.find(x => x[0] === k)[2]]; return `<button class="${k === gk ? 'on' : ''}" style="--c1:${c1};--c2:${c2}" data-a="mtgm" data-v="${k}" aria-pressed="${k === gk}">${n}</button>`; }).join('')}</div>`;
  const graf = !pronto ? mtSk : pd.some(o => o[gk]) ? mtArea(pd.map(o => o[gk] || 0), dias, cor, `${gn[1]} por dia`, mtComUn(gk, mtFmt)) : '<p class="vz">Sem esse número nos dias escolhidos.</p>';
  let corpo = mtKpis('google', card) + `<div class="mtc" data-an="ggo|${MT.fk}|${gk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>${gn[1]} por dia</h3>${chips}</div>${graf}</div>`;
  if (sel) corpo += `<div class="mt-du"><div class="mtc" data-an="nota|${MT.fk}"><div class="mtc-h"><h3>Evolução da nota</h3><a class="u" href="#google-${esc(gmId(sel.loc))}">Abrir o perfil no Google</a></div>${gmGrafNota(sel.loc)}</div>
<div class="mtc" data-an="ond|${MT.fk}|${pronto}" data-an-t="graf"><div class="mtc-h"><h3>Onde acharam o perfil</h3></div>${!pronto ? mtSk : mtRosca([{n: 'Busca do Google', v: t('viewsSearch', 'a'), cor: 'azul', t: mtFmt(t('viewsSearch', 'a'))}, {n: 'Google Maps', v: t('viewsMaps', 'a'), cor: 'verde', t: mtFmt(t('viewsMaps', 'a'))}], mtFmt(t('views', 'a')), 'visualizações') || '<p class="vz">Sem visualizações nesse período.</p>'}</div></div>`;
  else { const vw = i => V[i] ? V[i].a.views : -1, ord = L.map((e, i) => i).sort((a, b) => vw(b) - vw(a) || L[a].nome.localeCompare(L[b].nome)), mx = Math.max(1, ...L.map((e, i) => vw(i)));
    corpo += `<div class="mt-sep"><b>Por perfil</b><span>${esc(P.rot)}</span></div>` + mtRank(ord.map(i => { const e = L[i], r = gmRes(e.loc), y = V[i];
      return {id: e.id, href: `#google-${esc(gmId(e.loc))}`, av: mtAv(e, 44), nome: e.nome, ok: !!y, sub: r.media ? mtNota(r.media) + ' ' + gmEst(r.media) : 'Sem nota',
        k1: 'Visualizações', n1: y ? mtFmt(y.a.views) : '-', w: y ? y.a.views / mx : 0, k2: 'Ligações', n2: y ? mtFmt(y.a.callClicks) : '-'}; }), 'azul'); }
  return corpo + mtPend(ks, 'no Google') + '<p class="fnota">O Google fecha cada dia com uns 3 dias de atraso.</p>';
}

/* ---------- janelinhas: calendário, métricas e campanhas ---------- */
function mtCal() {
  const c = MT.cal, hoje = mtHoje(), lim = gmbMaisDias(hoje, -540), [y, m] = c.m.split('-').map(Number), m2 = new Date(y, m, 1);
  const mesIso = (yy, mm) => `${yy}-${String(mm).padStart(2, '0')}`, seg = mesIso(m2.getFullYear(), m2.getMonth() + 1);
  const pre = [['hoje', 'Hoje'], ['ontem', 'Ontem'], ['7', 'Últimos 7 dias'], ['14', 'Últimos 14 dias'], ['30', 'Últimos 30 dias'], ['mes', 'Este mês'], ['mesp', 'Mês passado'], ['90', 'Últimos 90 dias']];
  const ante = c.m <= lim.slice(0, 7), prox = seg >= hoje.slice(0, 7), nav = (v, i, dis, cls = '') => `<button class="${cls}" data-a="mtmes" data-v="${v}" aria-label="${v < 0 ? 'Mês anterior' : 'Próximo mês'}"${dis ? ' disabled' : ''}>${ic(i)}</button>`;
  const mes = (iso, esq) => {
    const [yy, mm] = iso.split('-').map(Number), pad = (new Date(yy, mm - 1, 1).getDay() + 6) % 7, n = new Date(yy, mm, 0).getDate(), out = [];
    for (let i = 0; i < pad; i++) out.push('<i></i>');
    for (let d = 1; d <= n; d++) {
      const v = `${iso}-${String(d).padStart(2, '0')}`, fora = v > hoje || v < lim || (c.a && !c.b && Math.abs(mtDias(c.a, v)) > 90), fim = c.b || c.a;
      const cl = [v === c.a && 'ini', fim && v === fim && 'fim', c.a && c.b && v > c.a && v < c.b && 'meio', v === hoje && 'hoje'].filter(Boolean).join(' ');
      out.push(`<button${cl ? ` class="${cl}"` : ''} data-a="mtdia" data-v="${v}"${fora ? ' disabled' : ''} aria-pressed="${/ini|fim|meio/.test(cl)}" aria-label="${d} de ${MES[mm - 1]}">${d}</button>`);
    }
    return `<div><div class="mt-mh">${esq ? nav(-1, 'caret-left', ante) : nav(-1, 'caret-left', ante, 'so') + '<i class="vz2"></i>'}<b>${cap(new Date(yy, mm - 1, 1).toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'}))}</b>${esq ? '<i class="vz2"></i>' : nav(1, 'caret-right', prox)}</div><div class="mt-ds">${WD.map(w => `<span>${w}</span>`).join('')}${out.join('')}</div></div>`;
  };
  const txt = c.a && c.b ? `${mtRotD(c.a, c.b)} · ${mtDias(c.a, c.b)} dias` : c.a ? `${mtRotD(c.a, c.a)}. Toque no último dia ou aplique só este.` : 'Toque no primeiro dia. Até 90 dias.';
  return `<div class="mt-cal"><div class="mt-pre">${pre.map(([k, n]) => `<button data-a="mtpre" data-v="${k}"${String(MT.per) === k && !MT.ini && !c.a ? ' class="on"' : ''}>${n}</button>`).join('')}</div><div><div class="mt-ms" data-an="cal|${MT.popN}|${c.m}" data-an-t="dias">${mes(c.m, true)}${mes(seg, false)}</div><i hidden data-an="rg|${MT.popN}|${c.a}|${c.b}" data-an-t="faixa"></i><div class="mt-pp"><p>${esc(txt)}</p><button class="bt sec" data-a="mtfecha">Cancelar</button><button class="bt pri" data-a="mtcalok"${c.a ? '' : ' disabled'}>Aplicar</button></div></div></div>`;
}
function mtKpPop() {
  const l = MT_KP[MT.aba], on = MT.kp[MT.aba], nome = MT_ABAS.find(x => x[0] === MT.aba)[1];
  return `<div class="mt-ph"><b>Métricas de ${nome}</b><button class="u" data-a="mtkpd">Voltar ao padrão</button></div><p class="mt-ps">Marque o que aparece nos cartões. Fica guardado neste aparelho.</p><div class="mt-kl">${l.map(([k, rot, cor, ico]) => { const o = on.includes(k), [c1, c2] = MT_COR[cor];
    return `<button class="${o ? 'on' : ''}" data-a="mtkp" data-v="${k}" aria-pressed="${o}" style="--c1:${c1};--c2:${c2}"><span class="mt-ck">${o ? ic('check') : ''}</span><span class="mt-ic">${ic(ico)}</span><span>${rot}</span></button>`; }).join('')}</div><div class="mt-pp"><p>${on.length} de ${l.length} métricas</p><button class="bt pri" data-a="mtfecha">Pronto</button></div>`;
}
function mtCampPop(P) {
  const cp = MT.d[`cp|${MT.popAd}|${P.k}`], ls = mtCampLista(cp), pend = MT.pend;
  if (!mtOk(cp)) return '<p class="vz spn">Buscando as campanhas.</p>';
  if (!ls.length) return '<p class="vz">Nenhuma campanha com gasto nesse período.</p>';
  return `<div class="mt-ph"><b>Filtrar por campanha</b><span><button class="u" data-a="mtcpt" data-v="">Todas</button> · <button class="u" data-a="mtcpt" data-v="at">Só ativas</button></span></div><p class="mt-ps">Os números, o gráfico e a comparação passam a contar só as campanhas marcadas.</p><div class="mt-cl">${ls.map(c => { const o = pend.includes(c.id), [i, oc] = mtObj(c.objective || ''), at = c.effective_status === 'ACTIVE';
    return `<button class="${o ? 'on' : ''}" data-a="mtcp" data-v="${esc(c.id)}" aria-pressed="${o}"><span class="mt-ck">${o ? ic('check') : ''}</span><span class="mt-ic" style="--c1:${oc};--c2:${oc}">${ic(i)}</span><span><b>${esc(c.name)}</b><small><i class="dot" style="--e:${at ? '#15803d' : '#86868b'}"></i>${at ? 'Ativa' : 'Pausada'}</small></span><span class="num">${mtBrl(+c.insights?.spend || 0)}</span></button>`; }).join('')}</div><div class="mt-pp"><p>${pend.length ? `${pend.length} de ${ls.length} marcadas` : 'Nenhuma marcada: conta todas'}</p><button class="bt sec" data-a="mtfecha">Cancelar</button><button class="bt pri" data-a="mtcpok">Aplicar</button></div>`;
}
function mtPop(P) {
  const html = MT.pop === 'cal' && MT.cal ? mtCal() : MT.pop === 'kp' ? mtKpPop() : MT.pop === 'camp' && MT.popAd ? mtCampPop(P) : '';
  return html ? `<div class="mt-veu" data-a="mtfecha"></div><div class="mt-pop ${MT.pop}" role="dialog" aria-modal="true" aria-label="${MT.pop === 'cal' ? 'Escolher datas' : MT.pop === 'kp' ? 'Escolher métricas' : 'Filtrar por campanha'}" data-an="pop|${MT.pop}|${MT.popN}" data-an-t="pop">${html}</div>` : '';
}
/* a janelinha abre embaixo do botão que a chamou (no celular, sobe de baixo) */
function mtPos(s) {
  const p = s?.querySelector('.mt-pop'), b = p && s.querySelector(`[data-pop="${MT.pop}"]`);
  if (!p || !b || innerWidth <= 640) return;
  const r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  p.style.top = Math.max(12, Math.min(r.bottom + 10, innerHeight - h - 12)) + 'px';
  p.style.left = Math.max(12, Math.min(r.right - w, innerWidth - w - 12)) + 'px'; p.style.right = 'auto';
}

/* ---------- movimento ---------- */
/* cada peça com data-an entra uma vez por chave (a chave muda com período, cliente, campanha e métrica), então o redesenho
   que chega com cada número novo não repete a animação. Web Animations, igual ao vemTela do app. */
const MT_EZ = 'cubic-bezier(.3,.7,.2,1)';
function mtAnima(s) {
  s.querySelectorAll('[data-ind]').forEach(w => {
    const on = w.querySelector('.on'), ind = w.querySelector('.mt-ind'), k = w.dataset.ind;
    if (!ind) return; if (!on) { ind.style.opacity = 0; return; }
    const x = on.offsetLeft, wd = on.offsetWidth, ant = MT.ind[k];
    Object.assign(ind.style, {transform: `translateX(${x}px)`, width: wd + 'px', opacity: 1});
    if (ant && (ant[0] !== x || ant[1] !== wd) && !calmo()) ind.animate([{transform: `translateX(${ant[0]}px)`, width: ant[1] + 'px'}, {transform: `translateX(${x}px)`, width: wd + 'px'}], {duration: 420, easing: MT_EZ});
    MT.ind[k] = [x, wd];
  });
  const novos = [...s.querySelectorAll('[data-an]')].filter(el => !MT.vistos.has(el.dataset.an));
  novos.forEach(el => MT.vistos.add(el.dataset.an));
  if (calmo()) return;
  let i = 0;
  for (const el of novos) {
    const t = el.dataset.anT || 'sobe', dl = Math.min(i++, 10) * 45, op = (d, x = {}) => ({duration: 520, delay: d, easing: MT_EZ, fill: 'backwards', ...x});
    if (t === 'hb') { el.firstElementChild?.animate([{transform: 'scaleX(0)'}, {transform: 'scaleX(1)'}], op(dl + 120, {duration: 900})); continue; }
    if (t === 'pop') { el.animate(innerWidth <= 640 ? [{transform: 'translateY(100%)'}, {transform: 'none'}] : [{opacity: 0, transform: 'translateY(-8px) scale(.96)'}, {opacity: 1, transform: 'none'}], {duration: 280, easing: MT_EZ}); i--; continue; }
    if (t === 'dias') { el.querySelectorAll('.mt-ds button').forEach((b, j) => b.animate([{opacity: 0, transform: 'scale(.7)'}, {opacity: 1, transform: 'none'}], op(j * 6, {duration: 260}))); i--; continue; }
    if (t === 'faixa') { el.closest('.mt-pop')?.querySelectorAll('.mt-ds .ini,.mt-ds .meio,.mt-ds .fim').forEach((b, j) => b.animate([{transform: 'scale(.6)', opacity: .3}, {transform: 'none', opacity: 1}], op(j * 12, {duration: 320}))); i--; continue; }
    if (t !== 'graf' || !el.closest('.mtk')) el.animate([{opacity: 0, transform: 'translateY(16px) scale(.98)'}, {opacity: 1, transform: 'none'}], op(dl));
    if (t !== 'graf') continue;
    el.querySelectorAll('.mt-rev').forEach(r => r.animate([{transform: 'scaleX(0)'}, {transform: 'scaleX(1)'}], op(dl + 150, {duration: 1100})));
    const bs = el.querySelectorAll('.br'), pb = Math.min(28, 700 / (bs.length || 1));
    bs.forEach((b, j) => b.animate([{transform: 'scaleY(0)', transformOrigin: b.classList.contains('neg') ? 'top' : 'bottom'}, {transform: 'scaleY(1)', transformOrigin: b.classList.contains('neg') ? 'top' : 'bottom'}], op(dl + 120 + j * pb, {duration: 620, easing: 'cubic-bezier(.34,1.4,.5,1)'})));
    el.querySelectorAll('.seg').forEach((g, j) => { const d = +g.dataset.d; g.animate([{strokeDasharray: `0 100`}, {strokeDasharray: `${d} ${100 - d}`}], op(dl + 200 + j * 140, {duration: 800})); });
    el.querySelectorAll('.mt-viva,.mt-leg>div').forEach((g, j) => g.animate([{opacity: 0}, {opacity: 1}], op(dl + 700 + j * 80, {duration: 400})));
  }
}
/* dica do gráfico: segue o mouse ou o dedo, mostra o número do dia mais perto */
function mtDica(e) {
  if (document.body.dataset.v !== 'metricas') return;
  const g = e.target.closest?.('.mtg[data-xs]');
  document.querySelectorAll('.mtg.vendo').forEach(x => { if (x !== g) { x.classList.remove('vendo'); x.querySelector('.br.hv')?.classList.remove('hv'); } });
  if (!g) return;
  const sv = g.querySelector('svg'), r = sv.getBoundingClientRect(), W = +g.dataset.w, H = +g.dataset.h, xs = g.dataset.xs.split(',').map(Number), ys = g.dataset.ys.split(',').map(Number), vx = (e.clientX - r.left) / r.width * W;
  let i = 0; xs.forEach((x, j) => { if (Math.abs(x - vx) < Math.abs(xs[i] - vx)) i = j; });
  const gd = g.querySelector('.gd'), pt = g.querySelector('.pt'), tip = g.querySelector('.mt-tip');
  if (gd) { gd.setAttribute('x1', xs[i]); gd.setAttribute('x2', xs[i]); }
  if (pt) { pt.setAttribute('cx', xs[i]); pt.setAttribute('cy', ys[i]); }
  g.querySelector('.br.hv')?.classList.remove('hv'); g.querySelector(`.br[data-i="${i}"]`)?.classList.add('hv');
  tip.innerHTML = `${esc(g.dataset.vs.split('|')[i])}<small>${esc(g.dataset.ls.split('|')[i])}</small>`;
  const tw = tip.offsetWidth, px = xs[i] / W * r.width;
  tip.style.left = Math.max(tw / 2, Math.min(r.width - tw / 2, px)) + 'px'; tip.style.top = ys[i] / H * r.height + 'px';
  g.classList.add('vendo');
}
addEventListener('pointermove', mtDica, {passive: true});
addEventListener('pointerdown', mtDica, {passive: true});
addEventListener('keydown', e => {
  if (document.body.dataset.v !== 'metricas') return;
  if (e.key === 'Escape' && MT.pop) { MT.pop = ''; pjScheduleRender(); }
  else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.mtk.cl')) { e.preventDefault(); e.target.click(); }
});
['scroll', 'resize'].forEach(t => addEventListener(t, () => { if (MT.pop && document.body.dataset.v === 'metricas') mtPos(sec('metricas')); }, {passive: true}));
/* saiu da tela: na volta tudo entra de novo com movimento */
if (sec('metricas')) new MutationObserver(() => { if (sec('metricas').hidden) { MT.vistos.clear(); MT.ind = {}; MT.pop = ''; } }).observe(sec('metricas'), {attributes: true, attributeFilter: ['hidden']});

/* ---------- a tela ---------- */
function mtConexao(g, tok) {
  if (g) return GM.st !== false ? '<p class="vz spn">Buscando os perfis da conta Google.</p>'
    : mtCard('#2563eb', 'google-logo', 'Conta Google', GM.erro || 'Conecte a conta Google que administra os perfis.', `<button class="bt sec" data-a="mtatu">${ic('arrows-clockwise')}Tentar de novo</button><button class="bt pri" data-a="gconectar">${ic('plug')}Conectar conta Google</button>`);
  const bt = `<button class="bt pri" data-a="mtlogin"${MT.logando ? ' disabled' : ''}>${ic('plug')}${MT.logando ? 'Conectando' : tok ? 'Conectar de novo' : 'Conectar com a Meta'}</button>`;
  if (!tok) return mtCard('#2563eb', 'instagram-logo', 'Conta da Meta', MT.aviso || 'Conecte a conta da Meta que administra as páginas e os anúncios dos clientes. Cada pessoa conecta uma vez em cada navegador.', bt);
  return MT.st !== false ? '<p class="vz spn">Buscando as contas do Instagram.</p>'
    : mtCard('#2563eb', 'instagram-logo', 'Conta da Meta', MT.erro, `<button class="bt sec" data-a="mttent">${ic('arrows-clockwise')}Tentar de novo</button>${bt}`);
}

R.metricas = () => {
  const g = MT.aba === 'google', tok = mtTokOk();
  if (g) { if (GM.st === undefined) gmCarregaPerfis(); }
  else if (tok && MT.st === undefined) mtCarregaContas();
  if (!g && !tok && !MT.sdk) { MT.sdk = true; ensureFbSdk().catch(() => {}); } // o popup do Facebook abre mais rápido com o SDK já carregado
  const pronto = g ? GM.st === true : tok && MT.st === true, ents = pronto ? mtEnts() : [], sel = ents.find(e => e.id === MT.cli) || null, P = mtP();
  _mtG = 0; MT.fk = `${MT.aba}|${P.k}|${MT.cli}|${MT.ger}`;
  const corpo = !pronto ? mtConexao(g, tok) : g ? mtVGoogle(ents, sel, P) : MT.aba === 'ig' ? mtVIg(ents, sel, P) : mtVAds(ents, sel, P);
  const per = [7, 30, 90].map(d => { const on = !MT.ini && MT.per === d; return `<button class="${on ? 'on' : ''}" role="tab" aria-selected="${on}" data-a="mp" data-v="${d}">${d} dias</button>`; }).join('')
    + `<button class="${MT.ini ? 'on' : ''}" data-a="mtpop" data-v="cal" data-pop="cal" aria-haspopup="dialog" aria-expanded="${MT.pop === 'cal'}">${ic('calendar-blank')}${MT.ini ? esc(P.rot) : 'Escolher datas'}</button>`;
  const s = sec('metricas');
  s.innerHTML = `<div class="topo mt-topo"><div><h2>Métricas</h2><p>${esc(sel ? sel.nome : 'Todos os clientes')} · ${esc(P.rot)}</p></div>${pronto ? `<div class="mbar"><select class="slc" data-ch="mc" aria-label="Cliente"><option value="">Todos os clientes</option>${opts(ents.map(e => [e.id, e.nome]), sel?.id)}</select><div class="mt-seg" data-ind="per" role="tablist" aria-label="Período">${per}<i class="mt-ind" aria-hidden="true"></i></div><button class="bt sec" data-a="mtpop" data-v="kp" data-pop="kp" aria-haspopup="dialog" aria-expanded="${MT.pop === 'kp'}">${ic('sliders-horizontal')}Escolher métricas</button><button class="bt sec" data-a="mtatu">${ic('arrows-clockwise')}Atualizar</button></div>` : ''}</div>
<div class="abas-w"><div class="abas mt-abas" data-ind="aba" role="tablist">${MT_ABAS.map(([k, n, i]) => `<button class="${MT.aba === k ? 'on' : ''}" role="tab" aria-selected="${MT.aba === k}" data-a="mab" data-v="${k}">${ic(i)}${n}</button>`).join('')}<i class="mt-ind" aria-hidden="true"></i></div></div>
<div class="mt-c">${corpo}</div>${pronto ? mtPop(P) : ''}<svg class="mt-defs" aria-hidden="true" focusable="false"><defs><linearGradient id="mtn-l" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="584" y2="0"><stop offset="0" stop-color="#fbbf24"/><stop offset="1" stop-color="#ea580c"/></linearGradient><linearGradient id="mtn-a" gradientUnits="userSpaceOnUse" x1="0" y1="24" x2="0" y2="170"><stop offset="0" stop-color="#f59e0b" stop-opacity=".32"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></linearGradient></defs></svg>`;
  mtPos(s); mtAnima(s);
};

A.mp = v => { MT.per = +v; MT.ini = MT.fim = ''; MT.pop = ''; pjScheduleRender(); };
A.mab = v => { MT.aba = v; MT.pop = ''; pjScheduleRender(); };
CH.mc = v => { MT.cli = v; MT.pop = ''; pjScheduleRender(); };
A.mcli = v => { MT.cli = v; pjScheduleRender(); scrollTo(0, 0); };
A.mads = v => { MT.esc = v; pjScheduleRender(); };
CH.mtad = (v, el) => { if (v) mtrGuardarPorIg('mtrAdDoIg', el.dataset.ig, v); MT.esc = ''; pjScheduleRender(); };
A.mtlogin = () => { if (!MT.logando) mtLogin(); };
A.mttent = () => { for (const k of Object.keys(MT.d)) if (MT.d[k] === false) { delete MT.d[k]; delete MT.d[k + 'E']; } if (MT.st === false) MT.st = undefined; pjScheduleRender(); };
A.mtatu = () => { if (MT.aba === 'google') A.gatu(); else { mtZera(); pjScheduleRender(); } };
A.mtgm = v => { MT.gm[MT.aba] = v; pjScheduleRender(); };
/* janelinhas */
A.mtpop = v => {
  if (MT.pop === v) { MT.pop = ''; return pjScheduleRender(); }
  if (v === 'camp' && !(MT.popAd = mtAdDoSel())) return;
  MT.pop = v; MT.popN++;
  if (v === 'cal') { const d = new Date((MT.fim || mtHoje()) + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() - 1); MT.cal = {m: mtrFmtLocalDate(d).slice(0, 7), a: MT.ini, b: MT.fim}; }
  if (v === 'camp') MT.pend = [...mtCampSel(MT.popAd)];
  pjScheduleRender();
};
A.mtfecha = () => { MT.pop = ''; pjScheduleRender(); };
/* calendário */
A.mtmes = v => { const [y, m] = MT.cal.m.split('-').map(Number); MT.cal.m = mtrFmtLocalDate(new Date(y, m - 1 + (+v), 1)).slice(0, 7); pjScheduleRender(); };
A.mtdia = v => { const c = MT.cal; if (!c.a || c.b) { c.a = v; c.b = ''; } else if (v < c.a) { c.b = c.a; c.a = v; } else if (v > c.a) c.b = v; pjScheduleRender(); };
A.mtcalok = () => { const c = MT.cal; if (!c?.a) return; MT.ini = c.a; MT.fim = c.b || c.a; MT.pop = ''; pjScheduleRender(); };
A.mtpre = v => {
  if (['7', '30', '90'].includes(v)) return A.mp(v);
  const h = mtHoje(), d = new Date(h + 'T12:00:00');
  let a = h, b = h;
  if (v === 'ontem') a = b = gmbMaisDias(h, -1);
  else if (v === '14') ({since: a, until: b} = mtrGetDateRange(14));
  else if (v === 'mes') a = h.slice(0, 8) + '01';
  else if (v === 'mesp') { b = mtrFmtLocalDate(new Date(d.getFullYear(), d.getMonth(), 0)); a = b.slice(0, 8) + '01'; }
  MT.ini = a; MT.fim = b; MT.pop = ''; pjScheduleRender();
};
/* métricas escolhidas */
A.mtkp = v => { const l = MT.kp[MT.aba], i = l.indexOf(v); if (i < 0) l.push(v); else if (l.length > 1) l.splice(i, 1); else return toast('Deixe pelo menos uma métrica marcada.', 2600, 'warn'); mtKpGrava(); pjScheduleRender(); };
A.mtkpd = () => { MT.kp[MT.aba] = MT_KP[MT.aba].filter(x => x[4]).map(x => x[0]); mtKpGrava(); pjScheduleRender(); };
/* filtro de campanha: na janelinha marca e aplica; na lista, cada toque já aplica */
A.mtcp = v => { const i = MT.pend.indexOf(v); if (i < 0) MT.pend.push(v); else MT.pend.splice(i, 1); pjScheduleRender(); };
A.mtcpt = v => { MT.pend = v ? mtCampLista(MT.d[`cp|${MT.popAd}|${mtP().k}`]).filter(c => c.effective_status === 'ACTIVE').map(c => c.id) : []; pjScheduleRender(); };
A.mtcpok = () => { MT.camps[MT.popAd] = [...MT.pend]; MT.pop = ''; pjScheduleRender(); };
A.mtcx = v => { const ad = mtAdDoSel(); if (!ad) return; MT.camps[ad] = v ? mtCampSel(ad).filter(x => x !== v) : []; pjScheduleRender(); };
A.mtc1 = v => { const ad = mtAdDoSel(); if (!ad) return; const l = mtCampSel(ad); MT.camps[ad] = l.includes(v) ? l.filter(x => x !== v) : [...l, v]; pjScheduleRender(); };
