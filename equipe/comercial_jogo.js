/* Metas do Comercial, com cara de jogo: meta do mês em reais, missão do dia, sequência, nível, conquistas, recordes e festa no fechamento.
   Tudo sai do que o Comercial já grava: os contatos do Registrar contato (crm_deal_notes, "canal · resultado") e os leads (crm_deals: etapa, ganho_em e valor da proposta).
   As metas (valor do mês e contatos por dia) ficam em app_config/comercial e só gravam no Salvar metas. Nada grava ao abrir. Prefixo cj / CJ. */
document.head.insertAdjacentHTML('beforeend', `<style id="cj-css">
:root{--cj-deep:#0C2A1C;--cj-noite:#08170F;--cj-vivo:#30D158;--cj-ouro:#E3B341;--cj-mio:#0B4A35}
.cj{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:16px;align-items:start}
.cj-c{position:relative;min-width:0;overflow:hidden;background:var(--card);border:1px solid var(--ln);border-radius:22px;padding:20px 22px}
.cj-eb{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:var(--g1)}.cj-eb i{font-size:16px}
.cj-sub{margin:10px 0 0;font-size:13.5px;line-height:1.45;color:var(--g1)}
.cj-n{font-variant-numeric:tabular-nums}
.cj-bar{position:relative;display:block;height:8px;border-radius:999px;background:var(--ln);overflow:hidden}
.cj-bar>i{position:absolute;inset:0 auto 0 0;width:var(--p);border-radius:inherit;background:var(--cm-ac,#0F7A3E)}
/* meta do mês: o cartão verde de sempre do Comercial, com os anéis girando ao fundo */
.cj-meta{grid-column:span 8;background:var(--cj-deep);border-color:var(--cj-deep);color:#fff;padding:26px 28px 24px}
.cj-meta .cj-eb{color:rgba(255,255,255,.66)}
.cj-meta>:not(.aneis){position:relative}
.cj-mv{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 12px;margin-top:10px}
.cj-mv b{font-size:clamp(40px,4.6vw,60px);font-weight:700;letter-spacing:-.035em;line-height:1}
.cj-mv span{font-size:16px;color:rgba(255,255,255,.72)}
.cj-tri{position:relative;height:16px;margin:30px 0 8px;border-radius:999px;background:rgba(255,255,255,.14)}
.cj-tri-f{position:absolute;inset:0 auto 0 0;width:var(--p);border-radius:inherit;background:var(--cj-vivo)}
.cj-tri.batida .cj-tri-f{background:var(--cj-ouro)}
.cj-tri-r{position:absolute;left:var(--p);top:-7px;bottom:-7px;width:3px;margin-left:-1.5px;border-radius:2px;background:#fff}
.cj-tri-r small{position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%);font-size:11.5px;font-weight:600;white-space:nowrap;color:rgba(255,255,255,.8)}
.cj-tri-l{display:flex;justify-content:space-between;font-size:12px;color:rgba(255,255,255,.55)}
.cj-rit{margin:16px 0 0;font-size:15px;font-weight:600;line-height:1.4}.cj-rit em{font-style:normal;color:var(--cj-vivo)}.cj-rit em.atras{color:#FFB020}
.cj-fun{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:20px 0 0;padding:16px 0 0;border-top:1px solid rgba(255,255,255,.14);list-style:none}
.cj-fun>.tt{width:100%;font-size:13px;font-weight:600;color:rgba(255,255,255,.66)}
.cj-fun li{display:flex;align-items:baseline;gap:6px;padding:9px 14px;border-radius:14px;background:rgba(255,255,255,.08);font-size:13.5px;color:rgba(255,255,255,.8)}
.cj-fun li b{font-size:20px;color:#fff}
.cj-fun li.dia{background:#fff;color:var(--cj-deep)}.cj-fun li.dia b{color:var(--cj-deep)}
.cj-fun>i{font-size:15px;color:rgba(255,255,255,.5)}.cj-fun>.ig{font-size:20px;font-weight:600;color:rgba(255,255,255,.6);padding:0 2px}
.cj-fun+p{margin:10px 0 0;font-size:12.5px;line-height:1.45;color:rgba(255,255,255,.6)}
/* missão do dia */
.cj-mis{grid-column:span 4}
.cj-mr{display:flex;align-items:center;gap:18px;margin-top:14px}
.cj-ac{position:relative;flex:none;width:116px;height:116px}
.cj-ac strong{position:absolute;inset:0;display:grid;place-content:center;text-align:center;font-size:28px;font-weight:700;letter-spacing:-.02em;line-height:1}
.cj-ac strong small{display:block;margin-top:4px;font-size:12px;font-weight:600;color:var(--g1);letter-spacing:0}
.cj-anel{display:block;width:100%;height:100%}.cj-anel circle{fill:none;stroke-width:9;stroke-linecap:round}.cj-anel .t{stroke:var(--ln)}.cj-anel .f{stroke:var(--cm-ac,#0F7A3E)}
.cj-mis.ok .cj-anel .f{stroke:var(--cj-ouro)}
.cj-mr b{display:block;font-size:18px;line-height:1.25;text-wrap:balance}
.cj-mr p{margin:6px 0 0;font-size:13.5px;line-height:1.45;color:var(--g1)}
.cj-dica{display:flex;align-items:flex-start;gap:8px;margin:14px 0 0;padding:10px 12px;border-radius:12px;background:var(--bg);font-size:13.5px;line-height:1.4}.cj-dica i{flex:none;margin-top:1px;font-size:16px;color:var(--cm-ac,#0F7A3E)}
.cj-pra{display:grid;gap:8px;margin:18px 0 0;padding:16px 0 0;border-top:1px solid var(--ln2);list-style:none}
.cj-pra button{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:0 12px;border-radius:12px;background:var(--bg);font-size:14px;font-weight:500;text-align:left}
.cj-pra button:hover{background:var(--s2,#ebebef)}.cj-pra button>span{flex:1}.cj-pra button b{font-weight:700}
.cj-pra .ok{color:var(--ok)}.cj-pra .ruim{color:var(--ri)}
/* nível, sequência e os últimos dias */
.cj-niv,.cj-seq,.cj-dias{grid-column:span 4;min-height:100%}
.cj-nt{display:flex;align-items:center;gap:16px;margin-top:14px}
.cj-nt b{display:block;font-size:28px;font-weight:700;letter-spacing:-.025em;line-height:1.05}
.cj-nt small{display:block;margin-top:4px;font-size:13.5px;color:var(--g1)}
.cj-niv .cj-bar{margin-top:18px;height:10px}
.cj-esc{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin:16px 0 0;padding:0;list-style:none}
.cj-esc li{display:grid;justify-items:center;gap:5px;padding:7px 0 6px;border-radius:12px;font-size:11px;font-weight:600;color:var(--g2);text-align:center}
.cj-esc .cj-hex{width:28px}.cj-esc .cj-hex::before{inset:2.5px}.cj-esc .cj-hex>i.nv{font-size:12.5px}
.cj-esc li:not(.ja):not(.aqui) .cj-hex{background:var(--ln)!important}.cj-esc li:not(.ja):not(.aqui) .cj-hex::before{background:var(--bg)}.cj-esc li:not(.ja):not(.aqui) .cj-hex>i.nv{color:var(--g2)}
.cj-esc li.ja{color:var(--g1)}
.cj-esc li.aqui{background:var(--cj-deep);color:#fff}
.cj-sn{display:flex;align-items:center;gap:12px;margin-top:12px}
.cj-sn b{font-size:52px;font-weight:700;letter-spacing:-.04em;line-height:1}
.cj-sn small{font-size:14px;line-height:1.3;color:var(--g1);max-width:150px}
.cj-fogo{display:inline-block;font-size:44px;line-height:1;transform-origin:50% 85%}
.cj-seq.apagada .cj-fogo{filter:grayscale(1);opacity:.4}
.cj-sem{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin:18px 0 0;padding:0;list-style:none}
.cj-sem li{display:grid;justify-items:center;gap:5px;font-size:11.5px;font-weight:600;color:var(--g1)}
.cj-sem li span{display:grid;place-items:center;width:100%;max-width:40px;aspect-ratio:1;border-radius:50%;background:var(--bg);font-size:16px;color:var(--g2)}
.cj-sem li.ok span{background:var(--cj-deep)}
.cj-sem li.folga span{background:none;border:1.5px dashed var(--ln)}
.cj-sem li.hoje span{background:none;border:2px solid var(--cm-ac,#0F7A3E);color:var(--cm-ac,#0F7A3E)}
.cj-sem li.nao span{color:var(--ri)}
.cj-cols{position:relative;display:flex;align-items:flex-end;gap:6px;height:150px;margin-top:30px}
.cj-col{position:relative;flex:1;min-width:0;height:var(--h);min-height:3px;border-radius:7px 7px 3px 3px;background:var(--ln)}
.cj-col.ok{background:var(--cm-ac,#0F7A3E)}.cj-col.hoje{outline:2px solid var(--cm-ac,#0F7A3E);outline-offset:2px}
.cj-col b{position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%);font-size:12px;font-weight:700}
.cj-lm{position:absolute;left:-4px;right:-4px;bottom:var(--h);border-top:2px dashed var(--g2);pointer-events:none}
.cj-dh{display:flex;align-items:center;justify-content:space-between;gap:10px}
.cj-lk{flex:none;padding:6px 0;border:0;background:none;font:inherit;font-size:13px;font-weight:600;color:var(--ink);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.cj-fmp .two label{align-content:end}.cj-fmp legend{font-size:15px;font-weight:700;margin-bottom:10px}.cj-fmp .pg-fs+.pg-fs{padding-top:16px;border-top:1px solid var(--ln)}
.cj-lg{display:inline-flex;align-items:center;gap:6px;flex:none;font-size:12px;font-weight:600;color:var(--g1)}.cj-lg::before{content:"";width:16px;border-top:2px dashed var(--g2)}
.cj-cd{display:flex;gap:6px;margin-top:8px}.cj-cd span{flex:1;min-width:0;text-align:center;font-size:11px;line-height:1.25;color:var(--g1)}
/* conquistas: vitrine escura com medalhas sextavadas; travada fica grafite com cadeado e o quanto falta */
.cj-con{grid-column:1/-1;background:var(--cj-noite);border-color:var(--cj-noite);color:#fff;padding:24px 26px}
.cj-con .cj-eb{color:rgba(255,255,255,.66)}
.cj-ch{display:flex;align-items:center;justify-content:space-between;gap:12px}.cj-ch>b{font-size:15px;font-weight:700}
.cj-meds{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:18px 0 0;padding:0;list-style:none}
.cj-med{display:grid;grid-template-columns:72px minmax(0,1fr);align-items:center;gap:4px 14px;padding:14px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.06)}
.cj-med.on{background:rgba(255,255,255,.08);border-color:rgba(227,179,65,.6)}
.cj-med>div{min-width:0}.cj-med b{display:block;font-size:15px;line-height:1.25}
.cj-med small{display:block;margin-top:3px;font-size:12.5px;line-height:1.4;color:rgba(255,255,255,.62)}
.cj-med .cj-bar{margin-top:8px;height:5px;background:rgba(255,255,255,.12)}.cj-med .cj-bar>i{background:rgba(255,255,255,.7)}
.cj-med em{display:block;margin-top:4px;font-size:11.5px;font-style:normal;font-weight:600;color:rgba(255,255,255,.75)}
.cj-med.on em{color:var(--cj-ouro)}
.cj-hex{position:relative;flex:none;display:grid;place-items:center;width:72px;aspect-ratio:1/1.06;clip-path:polygon(50% 0,93.3% 25%,93.3% 75%,50% 100%,6.7% 75%,6.7% 25%);background:var(--hc,var(--cj-ouro))}
.cj-hex::before{content:"";position:absolute;inset:6px;clip-path:inherit;background:var(--cj-mio)}
.cj-hex>i{position:relative;font-style:normal;font-size:30px;line-height:1}
.cj-hex>i.nv{font-size:32px;font-weight:700;color:#fff;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.cj-med.off .cj-hex{background:#3A433E}.cj-med.off .cj-hex::before{background:#1D2622}.cj-med.off .cj-hex>i{filter:grayscale(1);opacity:.3}
.cj-cad{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#56605B;color:#fff;font-size:13px}
.cj-nt .cj-hex{width:84px}.cj-nt .cj-hex::before{inset:7px}.cj-nt .cj-hex>i.nv{font-size:36px}
/* regras dos pontos e recordes */
.cj-reg{grid-column:span 7}.cj-rec{grid-column:span 5}
.cj-pts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 24px;margin:12px 0 0;padding:0;list-style:none}
.cj-pts li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--ln2);font-size:14px}
.cj-pts li b{flex:none;font-size:14px;font-weight:700;color:var(--cm-ac,#0F7A3E);white-space:nowrap}
.cj-rec dl{display:grid;margin:8px 0 0}
.cj-rec dl>div{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--ln2)}.cj-rec dl>div:last-child{border-bottom:0}
.cj-rec dt{font-size:14px;color:var(--g1)}.cj-rec dd{font-size:20px;font-weight:700;letter-spacing:-.02em;text-align:right}.cj-rec dd small{display:block;font-size:12px;font-weight:500;color:var(--g1);letter-spacing:0}
/* faixa do jogo em cima do quadro de leads: abre as Metas */
.cj-hud{position:relative;overflow:hidden;display:grid;grid-template-columns:auto auto auto minmax(0,1fr) auto;align-items:center;gap:10px 28px;width:100%;margin:0 0 16px;padding:14px 22px;border-radius:22px;background:#0C2A1C;color:#fff;text-align:left;transition:box-shadow .15s}
.cj-hud:hover{box-shadow:0 6px 18px rgba(12,42,28,.25)}.cj-hud:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
.cj-hud>span{position:relative;display:flex;align-items:center;gap:10px;min-width:0}.cj-hud>span>span{min-width:0}
.cj-hud small{display:block;font-size:11.5px;font-weight:600;color:rgba(255,255,255,.62);white-space:nowrap}
.cj-hud b{display:block;font-size:15.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cj-hud b em{font-style:normal;font-weight:500;color:rgba(255,255,255,.62)}
.cj-hud .cj-hex{width:40px}.cj-hud .cj-hex::before{inset:3.5px}.cj-hud .cj-hex>i.nv{font-size:17px}
.cj-hud .cj-fogo{font-size:28px}
.cj-hud .cj-ah{flex:none;width:40px;height:40px}.cj-hud .cj-anel circle{stroke-width:6}.cj-hud .cj-anel .t{stroke:rgba(255,255,255,.16)}.cj-hud .cj-anel .f{stroke:var(--cj-vivo)}
.cj-hud .hm{display:grid;flex:1;gap:7px}.cj-hud .hm .cj-bar{height:7px;background:rgba(255,255,255,.16)}.cj-hud .hm .cj-bar>i{background:var(--cj-vivo)}
.cj-hud .ir{gap:4px;font-size:14px;font-weight:600;color:rgba(255,255,255,.85)}
.cj-hud.carr{min-height:68px}
/* festa: fechou contrato, missão batida, nível novo ou conquista nova */
.cj-festa{position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:20px;background:rgba(5,15,10,.74)}
.cj-festa[hidden]{display:none}
.cj-fc{position:relative;overflow:hidden;width:min(440px,100%);padding:34px 28px 26px;border-radius:28px;background:#0C2A1C;color:#fff;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.45)}
.cj-fc>:not(.aneis){position:relative}
.cj-fc .aneis{position:absolute;left:50%;top:-150px;width:560px;height:560px;margin:0 0 0 -280px;fill:none;stroke:#fff;stroke-width:1.5;stroke-linecap:round;pointer-events:none}
.cj-fe{display:inline-grid;place-items:center;font-size:76px;line-height:1}
.cj-fe .cj-hex{width:104px}.cj-fe .cj-hex::before{inset:8px}.cj-fe .cj-hex>i{font-size:46px}.cj-fe .cj-hex>i.nv{font-size:44px}
.cj-fc h3{margin:14px 0 0;font-size:30px;font-weight:700;letter-spacing:-.025em;line-height:1.15;text-wrap:balance}
.cj-fc>p{margin:8px 0 0;font-size:15.5px;line-height:1.45;color:rgba(255,255,255,.78)}
.cj-fp{display:inline-block;margin-top:16px;padding:7px 16px;border-radius:999px;background:var(--cj-ouro,#E3B341);color:#1d1d1f;font-size:16px;font-weight:700}
.cj-fl{display:grid;gap:6px;margin:16px 0 0;padding:0;list-style:none;font-size:14.5px;font-weight:600}
.cj-fm{margin-top:20px;text-align:left}.cj-fm small{display:flex;justify-content:space-between;font-size:12.5px;color:rgba(255,255,255,.7)}
.cj-fm .cj-bar{margin-top:7px;height:12px;background:rgba(255,255,255,.14)}.cj-fm .cj-bar>i{background:#30D158;transition:width 1.2s cubic-bezier(.2,.8,.2,1) .35s}
.cj-fc .bt.cj-fb{position:relative;overflow:hidden;width:100%;height:50px;margin-top:24px;border-radius:999px;background:#fff;color:var(--cj-deep);font-size:15.5px;font-weight:700;box-shadow:none;text-shadow:none}
.cj-fc .bt.cj-fb:hover{background:#eef3f0;filter:none}.cj-fb:focus-visible{outline:2px solid #fff;outline-offset:3px}
.cj-fb::before{content:"";position:absolute;inset:0 auto 0 0;width:100%;background:rgba(12,42,28,.1);animation:cj-enche 7s linear forwards}
.cj-fb span{position:relative}
.cj-conf{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.cj-conf span{position:absolute;top:-60px;left:var(--x);font-size:var(--s);animation:cj-cai var(--d) cubic-bezier(.3,.2,.6,1) var(--w) forwards}
@keyframes cj-cai{to{transform:translateY(calc(100vh + 120px)) rotate(var(--r))}}
@keyframes cj-enche{from{width:0}}
@keyframes cj-anel{from{stroke-dasharray:0 999}}
@keyframes cj-carimbo{0%{transform:scale(1.7);opacity:0}60%{transform:scale(.92);opacity:1}100%{transform:scale(1)}}
@keyframes cj-sobe{from{transform:translateY(14px);opacity:0}}
@keyframes cj-chama{to{transform:scale(1.08) rotate(-4deg)}}
@keyframes cj-pula{0%{transform:scale(.3);opacity:0}70%{transform:scale(1.12)}100%{transform:scale(1)}}
.cj.anim .cj-tri-f,.cj.anim .cj-bar>i,.cj-hud.anim .cj-bar>i{animation:cj-enche 1.1s cubic-bezier(.2,.8,.2,1) both}
.cj.anim .cj-anel .f,.cj-hud.anim .cj-anel .f{animation:cj-anel 1.2s cubic-bezier(.2,.8,.2,1) both}
.cj.anim .cj-col{animation:cj-sobe .5s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--k) * 45ms)}
.cj.anim .cj-med.on .cj-hex{animation:cj-carimbo .55s cubic-bezier(.2,1.3,.4,1) both;animation-delay:calc(var(--k) * 110ms + .2s)}
.cj.anim .cj-c:not(.vista) *{animation-play-state:paused}
.cj-fogo{animation:cj-chama 1.4s ease-in-out infinite alternate}.cj-seq.apagada .cj-fogo{animation:none}
.cj-festa .cj-fe{animation:cj-pula .6s cubic-bezier(.2,1.3,.4,1) both}.cj-festa .cj-fc{animation:sobe .28s cubic-bezier(.2,.8,.2,1)}
@media (max-width:1100px){.cj-meta{grid-column:1/-1}.cj-mis,.cj-niv,.cj-seq,.cj-dias,.cj-reg,.cj-rec{grid-column:span 6}.cj-meds{grid-template-columns:repeat(2,minmax(0,1fr))}
.cj-hud{grid-template-columns:repeat(2,minmax(0,1fr))}.cj-hud .ir{display:none}}
@media (max-width:700px){.cj{grid-template-columns:minmax(0,1fr);gap:12px}.cj>*{grid-column:1/-1!important}.cj-c{padding:18px}.cj-meta{padding:22px 20px}
.cj-pts{grid-template-columns:minmax(0,1fr)}.cj-con{padding:20px 16px}
.cj-meds{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.cj-med{grid-template-columns:minmax(0,1fr);justify-items:center;align-content:start;gap:8px;padding:16px 10px 14px;text-align:center}.cj-med>div{width:100%}.cj-med .cj-hex{width:64px}
.cj-hud{gap:12px 16px;padding:14px 16px}.cj-hud .hm,.cj-hud .mi{grid-column:1/-1}.cj-ac{width:100px;height:100px}}
@media (prefers-reduced-motion:reduce){.cj *,.cj-hud *,.cj-festa *{animation:none!important;transition:none!important}.cj-conf{display:none}}
</style>`);

/* regras: pontos por resultado (o melhor do dia de cada restaurante), a missão, o lead do site respondido rápido e o fechamento */
const CJ_RES = [['Marcou reunião', 25], ['Respondeu', 7], ['Pediu pra falar depois', 4], ['Sem interesse', 2], ['Sem resposta', 2]];
const CJ_RI = Object.fromEntries(CJ_RES.map((r, i) => [r[0], i]));
const CJ_MISSAO = 20, CJ_RAPIDO = 15, CJ_FECHA = 100;
/* níveis do mês: os pontos de cada degrau crescem junto com a missão (a tabela vale pra 20 contatos por dia) */
/* cor do degrau: pedra, bronze, prata, ouro, esmeralda e rubi */
const CJ_NIV = [['Faísca', '#8A9690', 0], ['Brasa', '#C27A45', 200], ['Chama', '#C9D1D6', 600], ['Labareda', '#E3B341', 1200], ['Fogueira', '#2FD07A', 2000], ['Vulcão', '#FF5B5B', 3000]];
/* conquistas do mês: [chave, emoji, nome, como ganha, (contas) => [feito, alvo]] */
const CJ_MED = [
  ['primeiro', '🤝', 'Primeiro sim', 'Feche o primeiro contrato do mês', c => [c.fech.length, 1]],
  ['relampago', '⚡', 'Relâmpago', 'Responda um lead do site em até 5 minutos', c => [c.rel5, 1]],
  ['maratona', '📞', 'Maratona', 'Fale com 40 restaurantes num dia', c => [c.melhorDiaMes, 40]],
  ['agenda', '📅', 'Agenda cheia', 'Marque 5 reuniões na mesma semana', c => [c.melhorSemReu, 5]],
  ['semana', '🔥', 'Semana de fogo', 'Bata a missão 5 dias úteis seguidos', c => [c.melhorSeqMes, 5]],
  ['ticket', '💰', 'Ticket alto', 'Feche um contrato de R$ 3.000 ou mais', c => [c.fech.some(l => Number(l.valor_proposta_cents) >= 300000) ? 1 : 0, 1]],
  ['virada', '🔄', 'Virada', 'Feche um lead que já tinha dito não', c => [c.viradas, 1]],
  ['meta', '🏆', 'Meta batida', 'Chegue na meta do mês', c => c.meta ? [c.fechCents, c.meta] : [0, 1]]];
const CJ_JANELA = 100; // dias de contatos lidos: sequência, recordes e a média que monta o "pra chegar lá"
/* st: ini | carr | ok | erro. notas: contatos da janela. cfg: app_config/comercial. ft: relógio da festa */
const CJ = {st: 'ini', notas: [], cfg: {}, ft: null, animar: false};

/* dias como texto AAAA-MM-DD no fuso do Comercial */
const cjDia = v => new Date(v).toLocaleDateString('en-CA', CM_TZ);
const cjMais = (k, n) => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const cjSem = k => new Date(k + 'T12:00:00Z').getUTCDay();
const cjFds = k => { const w = cjSem(k); return !w || w === 6; };
const cjSeg = k => cjMais(k, -((cjSem(k) + 6) % 7));
const cjFimMes = mes => { const [a, m] = mes.split('-').map(Number); return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10); };
const cjMesNome = mes => new Intl.DateTimeFormat('pt-BR', {month: 'long', timeZone: 'UTC'}).format(new Date(mes + '-15T12:00:00Z'));
const cjDiaSem = k => new Intl.DateTimeFormat('pt-BR', {weekday: 'short', timeZone: 'UTC'}).format(new Date(k + 'T12:00:00Z')).replace('.', '');
const cjN = n => Math.round(n).toLocaleString('pt-BR');
const cjPts = n => cjN(n) + (Math.round(n) === 1 ? ' ponto' : ' pontos');
/* metas: contatos por dia (padrão 20) e o valor do mês; mês sem meta herda a do mês anterior que tiver */
const cjG = () => Math.max(1, Number(CJ.cfg.contatosDia) || 20);
const cjMeta = mes => { const m = CJ.cfg.metas || {}, k = Object.keys(m).filter(x => x <= mes && Number(m[x]) > 0).sort().pop(); return k ? Number(m[k]) : 0; };
/* pontos e níveis: o David muda em Mudar metas e pontos; sem nada salvo vale o padrão de cima, com os níveis crescendo junto com a missão */
const cjNum = (v, d, min = 0) => { const n = Number(v); return v != null && v !== '' && Number.isFinite(n) && n >= min ? Math.round(n) : d; };
const cjP = () => { const p = CJ.cfg.pontos || {}; return {res: CJ_RES.map(([, d], i) => cjNum(p.res?.[i], d)), missao: cjNum(p.missao, CJ_MISSAO), rapido: cjNum(p.rapido, CJ_RAPIDO), fecha: cjNum(p.fecha, CJ_FECHA), reais: cjNum(p.reais, 10, 1)}; };
const cjNivel = p => { const nv = Array.isArray(CJ.cfg.niveis) && CJ.cfg.niveis.length === CJ_NIV.length - 1 ? CJ.cfg.niveis : null, f = cjG() / 20;
  const ls = CJ_NIV.map(([n, cor, b], i) => ({i, n, cor, min: !i ? 0 : nv ? cjNum(nv[i - 1], b, 1) : Math.round(b * f / 10) * 10})); let a = ls[0]; ls.forEach(x => { if (p >= x.min) a = x; }); return {...a, prox: ls[a.i + 1] || null, ls}; };

/* tudo o que a tela mostra, contado na hora a partir dos contatos e dos leads */
function cjConta() {
  const agora = new Date(), hoje = cjDia(agora), mes = hoje.slice(0, 7), ini = mes + '-01', fim = cjFimMes(mes), G = cjG(), meta = cjMeta(mes), P = cjP();
  const janela = cjMais(hoje, -CJ_JANELA), ids = new Set(CM.leads.map(l => String(l.id)));
  /* dia -> restaurante -> melhor resultado do dia (o mesmo restaurante conta uma vez por dia) */
  const dias = new Map(), prim = new Map(), nao = new Map();
  for (const n of CJ.notas) {
    const r = cmNotaRes(n.body), id = String(n.deal_id), ms = +new Date(n.created_at); if (!r || !ids.has(id) || isNaN(ms)) continue;
    const d = cjDia(ms), k = CJ_RI[r]; let m = dias.get(d); if (!m) dias.set(d, m = new Map());
    if (!m.has(id) || k < m.get(id)) m.set(id, k);
    if (!prim.has(id) || ms < prim.get(id)) prim.set(id, ms);
    if (r === 'Sem interesse' || r === 'Pediu pra falar depois') nao.set(id, Math.max(nao.get(id) || 0, ms));
  }
  const cont = d => dias.get(d)?.size || 0, bateu = d => cont(d) >= G;
  const reun = d => { let n = 0; dias.get(d)?.forEach(k => { if (!k) n++; }); return n; };
  const ptsDia = d => { let p = 0; dias.get(d)?.forEach(k => { p += P.res[k]; }); return p + (bateu(d) ? P.missao : 0); };
  /* fechados: data do ganho; valor = valor da proposta */
  const ganho = l => cjDia(l.ganho_em || l.updated_at || l.created_at);
  const ganhos = CM.leads.filter(l => cmEtapa(l) === 'fechado_win'), fech = ganhos.filter(l => ganho(l).slice(0, 7) === mes);
  const ptsFech = l => P.fecha + Math.floor((Number(l.valor_proposta_cents) || 0) / (P.reais * 100));
  const fechCents = fech.reduce((s, l) => s + (Number(l.valor_proposta_cents) || 0), 0);
  /* lead do site: tempo até o primeiro contato registrado */
  const site = CM.leads.filter(l => l.origem === 'lead_formulario' && prim.has(String(l.id))).map(l => { const t = prim.get(String(l.id)); return {l, min: (t - new Date(l.created_at)) / 6e4, dia: cjDia(t)}; }).filter(x => x.min >= 0);
  const rap = site.filter(x => x.min <= 15);
  const mesDias = []; for (let d = ini; d <= hoje; d = cjMais(d, 1)) mesDias.push(d);
  const ptsMes = mesDias.reduce((s, d) => s + ptsDia(d), 0) + fech.reduce((s, l) => s + ptsFech(l), 0) + rap.filter(x => x.dia.slice(0, 7) === mes).length * P.rapido;
  const ptsHoje = ptsDia(hoje) + fech.filter(l => ganho(l) === hoje).reduce((s, l) => s + ptsFech(l), 0) + rap.filter(x => x.dia === hoje).length * P.rapido;
  /* sequência: dias seguidos batendo a missão. Sábado e domingo não quebram, e 1 dia útil por semana fica de folga (feriado, doença).
     Hoje ainda não batido não conta nem quebra. */
  let seq = 0; const folga = new Map();
  for (let d = bateu(hoje) ? hoje : cjMais(hoje, -1); d >= janela; d = cjMais(d, -1)) {
    if (bateu(d)) seq++; else if (cjFds(d)) continue; else if (!folga.has(cjSeg(d))) folga.set(cjSeg(d), d); else break;
  }
  const deFolga = new Set(seq ? folga.values() : []);
  const corrida = de => { let run = 0, best = 0, wk = new Map(); for (let d = de; d <= hoje; d = cjMais(d, 1)) {
    if (bateu(d)) best = Math.max(best, ++run); else if (d === hoje || cjFds(d)) continue; else if (!wk.get(cjSeg(d))) wk.set(cjSeg(d), 1); else run = 0; } return best; };
  /* semana desenhada: os 7 dias até hoje */
  const sete = Array.from({length: 7}, (_, i) => cjMais(hoje, i - 6)).map(d => ({d, est: bateu(d) ? 'ok' : d === hoje ? 'hoje' : cjFds(d) || deFolga.has(d) ? 'folga' : 'nao'}));
  /* os últimos 10 dias úteis */
  const uteis = []; for (let d = hoje; uteis.length < 10 && d >= janela; d = cjMais(d, -1)) if (!cjFds(d)) uteis.unshift(d);
  /* reuniões por semana no mês (a melhor) */
  const semReu = new Map(); mesDias.forEach(d => semReu.set(cjSeg(d), (semReu.get(cjSeg(d)) || 0) + reun(d)));
  /* recordes da janela e o melhor mês de todos os fechados */
  let melhorDia = {n: 0, d: ''}; dias.forEach((m, d) => { if (m.size > melhorDia.n) melhorDia = {n: m.size, d}; });
  const porMes = new Map(); ganhos.forEach(l => { const k = ganho(l).slice(0, 7); porMes.set(k, (porMes.get(k) || 0) + (Number(l.valor_proposta_cents) || 0)); });
  let melhorMes = {v: 0, m: ''}; porMes.forEach((v, m) => { if (v > melhorMes.v) melhorMes = {v, m}; });
  /* dias úteis do mês e o ritmo: onde a meta devia estar no fim de hoje */
  let uTot = 0, uAte = 0, uResta = 0; for (let d = ini; d <= fim; d = cjMais(d, 1)) if (!cjFds(d)) { uTot++; if (d <= hoje) uAte++; if (d >= hoje) uResta++; }
  /* pra chegar lá: da falta em reais até contatos por dia, com a média dos últimos 90 dias (sem histórico, 1 reunião a cada 20 contatos e 1 contrato a cada 3 reuniões) */
  const d90 = cjMais(hoje, -90); let c90 = 0, r90 = 0; dias.forEach((m, d) => { if (d >= d90) { c90 += m.size; m.forEach(k => { if (!k) r90++; }); } });
  const f90 = ganhos.filter(l => ganho(l) >= d90).length, comValor = ganhos.filter(l => Number(l.valor_proposta_cents) > 0 && ganho(l) >= cjMais(hoje, -180));
  const props = CM.leads.filter(l => cmAberto(l) && Number(l.valor_proposta_cents) > 0);
  const ticket = comValor.length ? comValor.reduce((s, l) => s + Number(l.valor_proposta_cents), 0) / comValor.length : props.length ? props.reduce((s, l) => s + Number(l.valor_proposta_cents), 0) / props.length : 150000;
  const media = r90 >= 3 && f90 >= 2, cpr = r90 >= 3 ? c90 / r90 : 20, rpc = f90 >= 2 && r90 >= f90 ? r90 / f90 : 3;
  const falta = Math.max(0, meta - fechCents), contratos = Math.ceil(falta / ticket), reunioes = Math.ceil(contratos * rpc), contatos = Math.ceil(reunioes * cpr);
  const c = {hoje, mes, G, meta, P, fech, fechCents, ptsMes, ptsHoje, contHoje: cont(hoje), seq, seqRec: corrida(janela), melhorSeqMes: corrida(ini), sete, cont, uteis,
    melhorDia, melhorMes, melhorDiaMes: Math.max(0, ...mesDias.map(cont)), melhorSemReu: Math.max(0, ...semReu.values()), rel5: site.filter(x => x.min <= 5 && x.dia.slice(0, 7) === mes).length,
    viradas: fech.filter(l => nao.has(String(l.id)) && nao.get(String(l.id)) < +new Date(l.ganho_em || l.updated_at || 0)).length,
    uTot, uAte, uResta, falta, contratos, reunioes, contatos, porDia: uResta ? Math.ceil(contatos / uResta) : contatos, media, cpr, rpc, ticket,
    retornos: CM.leads.filter(cmAteHoje).length, siteEsp: CM.leads.filter(l => l.origem === 'lead_formulario' && cmEtapa(l) === 'novo_lead' && new Date(l.created_at) >= cmDia0(-6)).length};
  c.niv = cjNivel(ptsMes);
  c.meds = CJ_MED.map(([k, e, n, como, f], i) => { const [a, b] = f(c); return {k, e, n, como, a, b, ok: a >= b, i}; });
  return c;
}

/* peças */
const cjAnel = (a, b, cls = 'cj-ac') => { const r = 50, cc = 2 * Math.PI * 45, p = Math.max(0, Math.min(1, b ? a / b : 0));
  return `<svg class="cj-anel" viewBox="0 0 ${r * 2} ${r * 2}" aria-hidden="true"><circle cx="50" cy="50" r="45" class="t"/><circle cx="50" cy="50" r="45" class="f" stroke-dasharray="${(cc * p).toFixed(1)} ${cc.toFixed(1)}" transform="rotate(-90 50 50)"${p ? '' : ' stroke-opacity="0"'}/></svg>`; };
const cjHex = (e, trava) => `<span class="cj-hex"><i>${e}</i>${trava ? `<span class="cj-cad">${ic('lock-simple')}</span>` : ''}</span>`;
/* selo do nível: sextavado na cor do degrau com o número */
const cjSelo = v => `<span class="cj-hex" style="--hc:${v.cor}"><i class="nv">${v.i + 1}</i></span>`;
const cjPct = (a, b) => Math.max(0, Math.min(100, b ? a / b * 100 : 0)).toFixed(1) + '%';

function cjMetaHtml(c) {
  const nm = cjMesNome(c.mes);
  if (!c.meta) return `<section class="cj-c cj-meta">${cmAneis}<span class="cj-eb">${ic('target')}Meta de ${nm}</span><div class="cj-mv"><b>${cmDinheiro(c.fechCents)}</b><span>fechados em ${nm}</span></div>
<p class="cj-rit">Sem meta pra ${nm} ainda. Ponha o valor em contratos novos que quer fechar no mês, em Mudar metas.</p></section>`;
  const p = c.fechCents / c.meta, rit = c.meta * c.uAte / c.uTot, dif = c.fechCents - rit, batida = p >= 1;
  const msg = batida ? `<em>Meta batida.</em> ${cmDinheiro(c.fechCents - c.meta)} acima, com ${nn(c.uResta, 'dia útil', 'dias úteis')} pela frente.`
    : `${Math.abs(dif) < c.meta / 100 ? '<em>No ritmo certinho.</em>' : dif > 0 ? `<em>${cmDinheiro(dif)} à frente</em> do ritmo.` : `<em class="atras">${cmDinheiro(-dif)} atrás</em> do ritmo.`} Faltam ${cmDinheiro(c.falta)} em ${nn(c.uResta, 'dia útil', 'dias úteis')}.`;
  const fun = batida || !c.falta ? '' : `<ol class="cj-fun"><span class="tt">Pra chegar lá</span><li><b class="cj-n">${cjN(c.contatos)}</b>contatos</li>${ic('caret-right')}<li><b class="cj-n">${cjN(c.reunioes)}</b>${c.reunioes === 1 ? 'reunião' : 'reuniões'}</li>${ic('caret-right')}<li><b class="cj-n">${cjN(c.contratos)}</b>${c.contratos === 1 ? 'contrato' : 'contratos'}</li><span class="ig" aria-hidden="true">=</span><li class="dia"><b class="cj-n">${cjN(c.porDia)}</b>contatos por dia útil</li></ol>
<p>${c.media ? `Pela média dos últimos 3 meses: 1 reunião a cada ${cjN(c.cpr)} contatos, 1 contrato a cada ${String(Math.round(c.rpc * 10) / 10).replace('.', ',')} reuniões` : 'Conta feita com 1 reunião a cada 20 contatos e 1 contrato a cada 3 reuniões, até ter histórico'} e contrato médio de ${cmDinheiro(c.ticket)}.</p>`;
  return `<section class="cj-c cj-meta" aria-labelledby="cj-mt">${cmAneis}<span class="cj-eb" id="cj-mt">${ic('target')}Meta de ${nm}</span>
<div class="cj-mv"><b class="cj-n">${cmDinheiro(c.fechCents)}</b><span>de ${cmDinheiro(c.meta)} em contratos novos</span></div>
<div class="cj-tri${batida ? ' batida' : ''}" role="img" aria-label="${Math.round(p * 100)}% da meta"><div class="cj-tri-f" style="--p:${cjPct(c.fechCents, c.meta)}"></div>${batida ? '' : `<span class="cj-tri-r" style="--p:${cjPct(rit, c.meta)}"><small>ritmo de hoje</small></span>`}</div>
<div class="cj-tri-l"><span>R$ 0</span><span>${cmDinheiro(c.meta / 2)}</span><span>${cmDinheiro(c.meta)}</span></div>
<p class="cj-rit">${msg}</p>${fun}</section>`;
}
function cjMisHtml(c) {
  const ok = c.contHoje >= c.G, falta = c.G - c.contHoje, fds = cjFds(c.hoje);
  const pra = [[c.retornos, 'retornos', ic('phone'), c.retornos ? `<b>${c.retornos}</b> ${c.retornos === 1 ? 'retorno pra hoje ou atrasado' : 'retornos pra hoje ou atrasados'}` : 'Nenhum retorno pendente'],
    [c.siteEsp, 'site', ic('storefront'), c.siteEsp ? `<b>${c.siteEsp}</b> ${c.siteEsp === 1 ? 'lead do site esperando contato' : 'leads do site esperando contato'}` : 'Nenhum lead do site esperando']];
  return `<section class="cj-c cj-mis${ok ? ' ok' : ''}" aria-labelledby="cj-mi"><span class="cj-eb" id="cj-mi">${ic('target')}Missão de hoje</span>
<div class="cj-mr"><div class="cj-ac">${cjAnel(c.contHoje, c.G)}<strong class="cj-n">${c.contHoje}<small>de ${c.G}</small></strong></div>
<div><b>${ok ? 'Missão batida!' : `Fale com ${c.G} restaurantes`}</b><p>${ok ? `Os ${c.P.missao} pontos já entraram e a sequência segue.` : fds ? `Fim de semana: não quebra a sequência, mas se bater, conta.` : `${falta === 1 ? 'Falta 1' : `Faltam ${falta}`}. Bateu, ganha ${c.P.missao} pontos e a sequência segue.`}</p></div></div>
${c.meta && c.falta ? `<p class="cj-dica">${ic('target')}<span>${c.porDia > c.G ? `Pela meta de ${cjMesNome(c.mes)}, o ritmo pede <b>${cjN(c.porDia)} por dia</b>, ${c.porDia - c.G} a mais que a missão.` : `A missão de ${c.G} por dia já dá conta da meta de ${cjMesNome(c.mes)}.`}</span></p>` : ''}
<ul class="cj-pra">${pra.map(([n, v, i, t]) => `<li><button type="button" data-a="cjIr" data-v="${v}">${i}<span>${t}</span>${n ? ic('caret-right') : `<i class="ph-bold ph-check-circle ok"></i>`}</button></li>`).join('')}</ul></section>`;
}
function cjNivHtml(c) {
  const v = c.niv, falta = v.prox ? v.prox.min - c.ptsMes : 0;
  return `<section class="cj-c cj-niv" aria-labelledby="cj-ni"><span class="cj-eb" id="cj-ni">${ic('star')}Nível de ${cjMesNome(c.mes)}</span>
<div class="cj-nt">${cjSelo(v)}<div><b>${v.n}</b><small>nível ${v.i + 1} de ${CJ_NIV.length} · <span class="cj-n">${cjPts(c.ptsMes)}</span></small></div></div>
<span class="cj-bar"><i style="--p:${v.prox ? cjPct(c.ptsMes - v.min, v.prox.min - v.min) : '100%'}"></i></span>
<p class="cj-sub">${v.prox ? `Faltam ${cjPts(falta)} pra ${v.prox.n}.` : 'Nível máximo do mês.'}${c.ptsHoje ? ` Hoje: +${cjN(c.ptsHoje)}.` : ''}</p>
<ol class="cj-esc">${v.ls.map(x => `<li class="${x.i === v.i ? 'aqui' : x.i < v.i ? 'ja' : ''}" title="${x.n}: a partir de ${cjPts(x.min)}">${cjSelo(x)}${x.n}</li>`).join('')}</ol></section>`;
}
function cjSeqHtml(c) {
  const hojeOk = c.contHoje >= c.G;
  return `<section class="cj-c cj-seq${c.seq ? '' : ' apagada'}" aria-labelledby="cj-sq"><span class="cj-eb" id="cj-sq">${ic('fire')}Sequência</span>
<div class="cj-sn"><span class="cj-fogo" aria-hidden="true">🔥</span><b class="cj-n">${c.seq}</b><small>${c.seq === 1 ? 'dia batendo a missão' : 'dias seguidos batendo a missão'}</small></div>
<ol class="cj-sem">${c.sete.map(x => `<li class="${x.est}"><span>${x.est === 'ok' ? '🔥' : x.est === 'nao' ? ic('x') : x.est === 'hoje' ? c.contHoje : ''}</span>${x.d === c.hoje ? 'hoje' : cjDiaSem(x.d)}</li>`).join('')}</ol>
<p class="cj-sub">${hojeOk ? 'Hoje já contou.' : c.seq ? `Bata a missão hoje e vai pra ${c.seq + 1}.` : 'Bata a missão hoje pra acender.'} Recorde: ${nn(c.seqRec, 'dia', 'dias')}. Sábado, domingo e 1 dia útil por semana não quebram.</p></section>`;
}
function cjDiasHtml(c) {
  const mx = Math.max(c.G * 1.25, ...c.uteis.map(c.cont)), h = v => (v / mx * 100).toFixed(1) + '%';
  return `<section class="cj-c cj-dias" aria-labelledby="cj-di"><div class="cj-dh"><span class="cj-eb" id="cj-di">${ic('chart-bar')}Últimos 10 dias úteis</span><span class="cj-lg">missão ${c.G}</span></div>
<div class="cj-cols" role="img" aria-label="Contatos por dia: ${c.uteis.map(d => `${cjDiaSem(d)} ${cmD('dm', d)}, ${c.cont(d)}`).join('; ')}"><span class="cj-lm" style="--h:${h(c.G)}"></span>
${c.uteis.map((d, k) => `<span class="cj-col${c.cont(d) >= c.G ? ' ok' : ''}${d === c.hoje ? ' hoje' : ''}" style="--h:${h(c.cont(d))};--k:${k}"><b class="cj-n">${c.cont(d) || ''}</b></span>`).join('')}</div>
<div class="cj-cd" aria-hidden="true">${c.uteis.map(d => `<span>${d === c.hoje ? 'hoje' : cjDiaSem(d)}<br>${cmD('dm', d).slice(0, 2)}</span>`).join('')}</div></section>`;
}
function cjConHtml(c) {
  const fmt = m => m.k === 'meta' ? (m.b > 1 ? `${Math.floor(Math.min(1, m.a / m.b) * 100)}% da meta` : 'Ponha a meta do mês') : m.b > 1 ? `${Math.min(m.a, m.b)} de ${m.b}` : '';
  return `<section class="cj-c cj-con" aria-labelledby="cj-co"><div class="cj-ch"><span class="cj-eb" id="cj-co">${ic('medal')}Conquistas de ${cjMesNome(c.mes)}</span><b>${c.meds.filter(m => m.ok).length} de ${c.meds.length}</b></div>
<ul class="cj-meds">${c.meds.map((m, k) => `<li class="cj-med ${m.ok ? 'on' : 'off'}" style="--k:${k}">${cjHex(m.e, !m.ok)}<div><b>${m.n}</b><small>${m.como}</small>${m.ok ? '<em>Conquistada</em>' : fmt(m) ? `<span class="cj-bar"><i style="--p:${cjPct(m.a, m.b)}"></i></span><em>${fmt(m)}</em>` : ''}</div></li>`).join('')}</ul></section>`;
}
function cjRegHtml(c) {
  const P = c.P, ls = [...CJ_RES.map(([r], i) => [r === 'Sem resposta' ? 'Contato sem resposta' : r, '+' + P.res[i]]).reverse(), ['Lead do site respondido em até 15 min', '+' + P.rapido], ['Missão do dia batida', '+' + P.missao], ['Contrato fechado', `+${P.fecha} e +1 a cada ${cmDinheiro(P.reais * 100)}`]];
  return `<section class="cj-c cj-reg" aria-labelledby="cj-rg"><div class="cj-dh"><span class="cj-eb" id="cj-rg">${ic('list-checks')}Como ganhar pontos</span><button type="button" class="cj-lk" data-a="cjMetas">Mudar pontos</button></div>
<ul class="cj-pts">${ls.map(([t, p]) => `<li><span>${t}</span><b>${p}</b></li>`).join('')}</ul>
<p class="cj-sub">Conta o que entra pelo Registrar contato, na ficha do lead. O mesmo restaurante conta uma vez por dia, com o melhor resultado.${P.res[3] > 0 ? ' Um "sem interesse" também vale ponto: lead resolvido limpa o funil.' : ''} Pontos, nível e conquistas recomeçam no dia 1º; sequência e recordes continuam.</p></section>`;
}
function cjRecHtml(c) {
  const ls = [['Melhor mês em contratos', c.melhorMes.v ? `${cmDinheiro(c.melhorMes.v)}<small>${cjMesNome(c.melhorMes.m)} de ${c.melhorMes.m.slice(0, 4)}</small>` : '<small>nenhum contrato ainda</small>'],
    ['Mais contatos num dia', c.melhorDia.n ? `${c.melhorDia.n}<small>${cjDiaSem(c.melhorDia.d)}, ${cmD('dm', c.melhorDia.d)}</small>` : '<small>nenhum contato ainda</small>'],
    ['Maior sequência', c.seqRec ? nn(c.seqRec, 'dia', 'dias') : '<small>ainda não acendeu</small>']];
  return `<section class="cj-c cj-rec" aria-labelledby="cj-rc"><span class="cj-eb" id="cj-rc">${ic('trophy')}Recordes</span><dl>${ls.map(([t, v]) => `<div><dt>${t}</dt><dd class="cj-n">${v}</dd></div>`).join('')}</dl>
<p class="cj-sub">Contatos e sequência contam os últimos ${CJ_JANELA} dias.</p></section>`;
}
/* tela das Metas. O movimento só sai na primeira pintura com dados depois de abrir (CJ.animar); repintar por um dado novo não refaz */
function cjPinta() {
  const el = $('#cj'); if (!el) return;
  if (CJ.st === 'erro') { el.innerHTML = `<div class="cmlg" style="grid-column:1/-1"><h3>As metas não abriram</h3><p class="meta">Não deu para ler os contatos registrados agora. Confira a internet e tente de novo.</p><button class="bt pri w" data-a="cjTenta">Tentar de novo</button></div>`; return; }
  if (CJ.st !== 'ok') { el.innerHTML = '<p class="vz spn" style="grid-column:1/-1">Carregando as metas.</p>'; return; }
  const c = cjConta(), anim = CJ.animar; CJ.animar = false;
  el.classList.toggle('anim', anim);
  el.innerHTML = cjMetaHtml(c) + cjMisHtml(c) + cjNivHtml(c) + cjSeqHtml(c) + cjDiasHtml(c) + cjConHtml(c) + cjRegHtml(c) + cjRecHtml(c);
  /* cada cartão só se mexe quando aparece na tela (no celular, as medalhas carimbam quando a pessoa chega nelas) */
  if (CJ.io) CJ.io.disconnect();
  if (anim) { const io = CJ.io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vista'); io.unobserve(e.target); } }), {threshold: .2}); el.querySelectorAll('.cj-c').forEach(x => io.observe(x)); }
}
/* faixa em cima do quadro de leads */
function cjHudPinta() {
  const el = $('#cj-hud'); if (!el) return;
  if (CJ.st !== 'ok') { el.innerHTML = CJ.st === 'erro' ? '' : `<div class="cj-hud carr" aria-hidden="true"></div>`; return; }
  const c = cjConta(), nm = cjMesNome(c.mes), novo = !el.firstElementChild || el.firstElementChild.classList.contains('carr');
  el.innerHTML = `<button type="button" class="cj-hud${novo ? ' anim' : ''}" data-a="cmarea" data-v="metas" aria-label="Abrir as metas: nível ${c.niv.n}, ${nn(c.seq, 'dia', 'dias')} de sequência, ${c.contHoje} de ${c.G} contatos hoje">
<span>${cjSelo(c.niv)}<span><small class="cj-n">Nível · ${cjPts(c.ptsMes)}</small><b>${c.niv.n}</b></span></span>
<span><span class="cj-fogo" aria-hidden="true"${c.seq ? '' : ' style="filter:grayscale(1);opacity:.45;animation:none"'}>🔥</span><span><small>Sequência</small><b class="cj-n">${nn(c.seq, 'dia', 'dias')}</b></span></span>
<span class="mi"><span class="cj-ah">${cjAnel(c.contHoje, c.G)}</span><span><small>Missão de hoje</small><b class="cj-n">${c.contHoje} de ${c.G} contatos</b></span></span>
<span class="hm"><span><small>Meta de ${nm}</small><b class="cj-n">${c.meta ? `${cmDinheiro(c.fechCents)} <em>de ${cmDinheiro(c.meta)}</em>` : `${cmDinheiro(c.fechCents)} <em>sem meta ainda</em>`}</b></span>${c.meta ? `<span class="cj-bar"><i style="--p:${cjPct(c.fechCents, c.meta)}"></i></span>` : ''}</span>
<span class="ir">Ver metas${ic('caret-right')}</span></button>`;
}
const cjAtu = () => { if ($('#cj')) cjPinta(); cjHudPinta(); };

/* leitura: contatos da janela (em páginas de 1.000) e as metas guardadas */
async function cjCarrega() {
  const g = CM.g; if (CJ.st !== 'ok') { CJ.st = 'carr'; cjAtu(); } /* atualizando: os números de antes ficam na tela até os novos chegarem */
  const desde = new Date(cjMais(cjDia(new Date()), -CJ_JANELA) + 'T00:00:00-03:00').toISOString(), todas = [];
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
  CJ.notas = todas; CJ.cfg = cf || CJ.cfg || {}; CJ.st = 'ok'; cjAtu();
}
A.cjTenta = () => cjCarrega();
function cjSair() { Object.assign(CJ, {st: 'ini', notas: [], cfg: {}}); cjFestaFecha(); }

/* antes e depois de um clique que mexe no jogo (registrar contato, fechar): pontos no aviso e festa quando bate algo */
const cjAntes = () => CJ.st === 'ok' ? cjConta() : null;
function cjDepois(a, l) {
  if (!a || CJ.st !== 'ok') return '';
  const d = cjConta(), ganho = d.ptsMes - a.ptsMes, novas = d.meds.filter(m => m.ok && !a.meds[m.i].ok), subiu = d.niv.i > a.niv.i, missao = d.contHoje >= d.G && a.contHoje < a.G;
  const ls = [...novas.map(m => `${m.e} Conquista nova: ${m.n}`), subiu ? `Subiu pra ${d.niv.n}, nível ${d.niv.i + 1}` : '', missao ? `🔥 Missão do dia batida: ${d.contHoje} de ${d.G}` : ''].filter(Boolean);
  if (l) {
    const v = Number(l.valor_proposta_cents) || 0;
    cjFesta({e: '🏆', t: 'Contrato fechado!', s: `${esc(l.name || 'Lead')}${v ? ' · ' + cmDinheiro(v) : ''}${v ? '' : '<br>Ponha o valor da proposta na ficha pra contar na meta.'}`, pts: ganho, ls, meta: d.meta ? [a.fechCents, d.fechCents, d.meta] : null});
    return '';
  }
  if (novas.length) { cjFesta({hex: novas[0].e, t: novas.length > 1 ? 'Conquistas novas!' : 'Conquista nova!', s: novas.map(m => `<b>${m.n}</b>: ${m.como.charAt(0).toLowerCase() + m.como.slice(1)}`).join('<br>'), pts: ganho, ls: ls.filter(x => !x.includes('Conquista nova'))}); return ''; }
  if (subiu) { cjFesta({selo: d.niv, t: `Subiu pra ${d.niv.n}!`, s: `Nível ${d.niv.i + 1} de ${CJ_NIV.length} em ${cjMesNome(d.mes)}.`, pts: ganho, ls: ls.filter(x => !x.includes('Subiu'))}); return ''; }
  if (missao) { cjFesta({e: '🔥', t: 'Missão do dia batida!', s: `${d.contHoje} restaurantes hoje. ${d.seq > 1 ? `Sequência de ${d.seq} dias.` : 'A sequência acendeu.'}`, pts: ganho}); return ''; }
  return ganho > 0 ? ` +${cjPts(ganho)}.` : '';
}
/* festa: tela cheia com confete de emoji, fecha sozinha em 7 s, no Esc ou num toque em qualquer lugar */
function cjFesta({e, hex, selo, t, s, pts, ls = [], meta}) {
  let f = $('#cj-festa');
  if (!f) { document.body.insertAdjacentHTML('beforeend', '<div id="cj-festa" class="cj-festa" role="dialog" aria-modal="true" aria-labelledby="cj-ft" data-a="cjFestaFecha" hidden></div>'); f = $('#cj-festa'); }
  const em = ['🔥', '💰', '🎉', '🏆', '🔥', '🥳'], conf = Array.from({length: 28}, (_, i) => `<span style="--x:${(i * 37 + Math.random() * 18) % 100}%;--s:${20 + Math.random() * 16}px;--d:${2.4 + Math.random() * 1.8}s;--w:${(Math.random() * .9).toFixed(2)}s;--r:${Math.round(Math.random() * 540 - 270)}deg">${em[i % em.length]}</span>`).join('');
  const mb = meta ? `<div class="cj-fm"><small><span>Meta de ${cjMesNome(cjDia(new Date()).slice(0, 7))}</span><span>${cmDinheiro(meta[1])} de ${cmDinheiro(meta[2])}</span></small><span class="cj-bar"><i style="--p:${cjPct(meta[0], meta[2])}" data-p="${cjPct(meta[1], meta[2])}"></i></span></div>` : '';
  f.innerHTML = `<div class="cj-conf" aria-hidden="true">${conf}</div><div class="cj-fc">${cmAneis}<div class="cj-fe" aria-hidden="true">${selo ? cjSelo(selo) : hex ? cjHex(hex) : e}</div><h3 id="cj-ft">${t}</h3>${s ? `<p>${s}</p>` : ''}
${pts > 0 ? `<span class="cj-fp">+${cjPts(pts)}</span>` : ''}${ls.length ? `<ul class="cj-fl">${ls.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${mb}<button type="button" class="bt pri cj-fb" data-a="cjFestaFecha"><span>Bora pro próximo</span></button></div>`;
  f.hidden = false; f.querySelector('.cj-fb').focus({preventScroll: true});
  const bi = f.querySelector('.cj-fm .cj-bar>i'); if (bi) requestAnimationFrame(() => requestAnimationFrame(() => bi.style.setProperty('--p', bi.dataset.p)));
  clearTimeout(CJ.ft); CJ.ft = setTimeout(cjFestaFecha, 7000);
}
function cjFestaFecha() { clearTimeout(CJ.ft); const f = $('#cj-festa'); if (f && !f.hidden) { f.hidden = true; f.innerHTML = ''; } }
A.cjFestaFecha = cjFestaFecha;
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && $('#cj-festa') && !$('#cj-festa').hidden) { ev.stopImmediatePropagation(); ev.preventDefault(); cjFestaFecha(); } }, true);

/* atalhos do "pra hoje": vão pro quadro já filtrado */
A.cjIr = v => {
  CM.area = 'leads'; CM.k = ''; Object.assign(CM, {q: '', fuf: '', fcid: '', ff: [], etp: ''});
  if (v === 'site') { cmSegVai('site'); CM.cv = 'kanban'; CM.met = 'novos'; } else { CM.cv = 'follow'; CM.met = ''; }
  R.comercial(); scrollTo(0, 0);
};
/* metas e pontos: o valor é do mês aberto; missão, pontos e níveis valem dali pra frente e recontam o mês inteiro */
A.cjMetas = () => {
  const mes = cjDia(new Date()).slice(0, 7), nm = cjMesNome(mes), v = cjMeta(mes), P = cjP(), nv = cjNivel(0).ls.slice(1);
  const num = (n, l, val, min = 0, max = 100000) => `<label>${l}<input name="${n}" type="number" min="${min}" max="${max}" step="1" inputmode="numeric" required value="${val}"></label>`;
  const sec = (t, h) => `<fieldset class="pg-fs"><legend>${t}</legend><div class="two">${h}</div></fieldset>`;
  abre(`${gh(ic('target'), 'Comercial')}<h3>Metas e pontos</h3><p class="meta">Mudou ponto ou nível, o mês inteiro é contado de novo, até o que já foi feito.</p>
<form class="fm cj-fmp" data-f="cjmetas">
${sec(`Metas de ${nm}`, `<label>Contratos novos no mês (R$)<input name="v" type="number" min="0" step="any" inputmode="decimal" placeholder="8000" value="${v ? v / 100 : ''}"></label>${num('c', 'Missão: contatos por dia', cjG(), 1, 300)}`)}
${sec('Pontos por contato registrado', CJ_RES.map(([r], i) => num('r' + i, r, P.res[i])).join(''))}
${sec('Pontos extras', num('pm', 'Missão do dia batida', P.missao) + num('pr', 'Lead do site em até 15 min', P.rapido) + num('pf', 'Contrato fechado', P.fecha) + num('pv', 'Contrato: +1 ponto a cada (R$)', P.reais, 1))}
${sec('Pontos no mês pra chegar em cada nível', nv.map(x => num('n' + x.i, x.n, x.min, 1)).join(''))}
<button class="bt pri w" type="submit">Salvar</button></form>`);
};
SUB.cjmetas = async fd => {
  const mes = cjDia(new Date()).slice(0, 7), v = cmCents(fd.get('v')), n = cmInt(fd.get('c')), I = k => cmInt(fd.get(k));
  if (!n || n < 1) return toast('Ponha quantos contatos por dia valem a missão.', 3000, 'error');
  if (v != null && v < 0) return toast('A meta não pode ser negativa.', 3000, 'error');
  const pontos = {res: CJ_RES.map((_, i) => I('r' + i)), missao: I('pm'), rapido: I('pr'), fecha: I('pf'), reais: I('pv')};
  if ([...pontos.res, pontos.missao, pontos.rapido, pontos.fecha].some(x => x == null || x < 0)) return toast('Ponha os pontos em números inteiros, de 0 pra cima.', 3500, 'error');
  if (!pontos.reais || pontos.reais < 1) return toast('No contrato, diga a cada quantos reais entra 1 ponto.', 3500, 'error');
  const niveis = CJ_NIV.slice(1).map((_, i) => I('n' + (i + 1)));
  if (niveis.some((x, i) => x == null || x < 1 || (i > 0 && x <= niveis[i - 1]))) return toast('Cada nível precisa pedir mais pontos que o anterior.', 3500, 'error');
  const p = {contatosDia: n, metas: {[mes]: v || 0}, pontos, niveis, atualizadoEm: firebase.firestore.FieldValue.serverTimestamp(), atualizadoPor: pjGetFirstName()};
  try { await pjC('app_config').doc('comercial').set(p, {merge: true}); } catch (_) { return toast('Não deu para salvar. Tente de novo.', 3500, 'error'); }
  CJ.cfg = {...CJ.cfg, contatosDia: n, metas: {...(CJ.cfg.metas || {}), [mes]: v || 0}, pontos, niveis};
  fecha(); cjAtu(); toast('Metas e pontos salvos.');
};
